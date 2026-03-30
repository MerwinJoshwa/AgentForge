"""
╔══════════════════════════════════════════════════════════════╗
║   AI Agent Training Arena — Flask Agent Wrapper              ║
║                                                              ║
║   POST http://127.0.0.1:8000/infer                           ║
║   Request:  { "input": "task text here" }                    ║
║   Response: { "output": "agent answer here" }                ║
║                                                              ║
║   Run:  python agent.py                                      ║
║   Deps: pip install flask transformers torch                 ║
╚══════════════════════════════════════════════════════════════╝
"""

from flask import Flask, request, jsonify
import traceback
import time

app = Flask(__name__)

# ─────────────────────────────────────────────────────────────
# MODEL SETUP
# Choose ONE of the sections below and comment out the rest.
# ─────────────────────────────────────────────────────────────

# ── Option A: HuggingFace Transformers (local model) ──────────
# Uses distilgpt2 by default — swap MODEL_NAME for any HF model.
# First run will download the model (~350MB for distilgpt2).

from transformers import pipeline, AutoTokenizer, AutoModelForCausalLM

MODEL_NAME = "distilgpt2"   # swap: "gpt2", "facebook/opt-125m", "TinyLlama/TinyLlama-1.1B-Chat-v1.0" etc.
MAX_NEW_TOKENS = 200
TEMPERATURE = 0.7

print(f"[Arena Agent] Loading model: {MODEL_NAME} ...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model     = AutoModelForCausalLM.from_pretrained(MODEL_NAME)
generator = pipeline(
    "text-generation",
    model=model,
    tokenizer=tokenizer,
    max_new_tokens=MAX_NEW_TOKENS,
    temperature=TEMPERATURE,
    do_sample=True,
    pad_token_id=tokenizer.eos_token_id,
)
print(f"[Arena Agent] Model loaded. Listening on http://127.0.0.1:8000")


# ── Option B: OpenAI-compatible API (e.g. LM Studio, Ollama) ──
# Uncomment this block and comment out Option A above.
#
# import requests as req_lib
# OPENAI_BASE = "http://localhost:11434/v1"   # Ollama / LM Studio URL
# OPENAI_MODEL = "llama3"
#
# def call_model(prompt: str) -> str:
#     resp = req_lib.post(f"{OPENAI_BASE}/chat/completions", json={
#         "model": OPENAI_MODEL,
#         "messages": [{"role": "user", "content": prompt}],
#         "max_tokens": 300,
#     }, timeout=30)
#     resp.raise_for_status()
#     return resp.json()["choices"][0]["message"]["content"].strip()


# ── Option C: Rule-based / Echo (no model needed) ─────────────
# Uncomment for quick testing without any model.
#
# def call_model(prompt: str) -> str:
#     return f"[RuleAgent] Received: {prompt[:100]}... (implement your logic here)"


# ─────────────────────────────────────────────────────────────
# INFERENCE FUNCTION (used by Option A)
# ─────────────────────────────────────────────────────────────

def call_model(prompt: str) -> str:
    """Run the loaded HuggingFace model on the given prompt."""
    result = generator(prompt, return_full_text=False)
    text = result[0]["generated_text"].strip()
    return text if text else "[No output generated]"


# ─────────────────────────────────────────────────────────────
# ARENA-COMPATIBLE ENDPOINT
# Arena sends: POST /infer  { "input": "..." }
# Arena expects: { "output": "..." }
# ─────────────────────────────────────────────────────────────

@app.route("/infer", methods=["POST"])
def infer():
    try:
        data = request.get_json(force=True, silent=True) or {}
        prompt = data.get("input", "").strip()

        if not prompt:
            return jsonify({"output": "", "error": "No input provided"}), 400

        print(f"[Arena Agent] Prompt ({len(prompt)} chars): {prompt[:120]}...")
        start = time.time()

        output = call_model(prompt)

        elapsed = round(time.time() - start, 2)
        print(f"[Arena Agent] Output ({elapsed}s): {output[:120]}...")

        return jsonify({
            "output": output,
            "model":  MODEL_NAME,
            "elapsed_seconds": elapsed,
        })

    except Exception as e:
        tb = traceback.format_exc()
        print(f"[Arena Agent] ERROR: {e}\n{tb}")
        return jsonify({"output": "", "error": str(e)}), 500


# ─────────────────────────────────────────────────────────────
# HEALTH CHECK — Arena can ping this to verify the agent is up
# GET http://127.0.0.1:8000/health
# ─────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": MODEL_NAME, "endpoint": "/infer"})


# ─────────────────────────────────────────────────────────────
# ROOT — quick info page
# ─────────────────────────────────────────────────────────────

@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "name":     "Arena Agent",
        "model":    MODEL_NAME,
        "endpoints": {
            "infer":  "POST /infer  — { input: str } → { output: str }",
            "health": "GET  /health — liveness check",
        }
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=False)
