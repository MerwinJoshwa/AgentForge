# Arena Agent — Flask Inference Server

This folder contains the Flask agent that connects to the **AI Agent Training Arena**.

## How it works

```
Arena Backend (Spring Boot :8080)
    ↓  POST { "input": "task text" }
Flask Agent (:8000/infer)
    ↓  POST { "output": "agent answer" }
Arena Backend
    ↓  sends output to Gemini Flash for scoring
```

## Quick Start

### 1. Install dependencies
```bash
cd arena/agent
pip install -r requirements.txt
```

### 2. Run the agent
```bash
python agent.py
# Server starts at http://127.0.0.1:8000
```

### 3. Test it manually
```bash
curl -X POST http://127.0.0.1:8000/infer \
  -H "Content-Type: application/json" \
  -d '{"input": "What is 2 + 2?"}'

# Expected: { "output": "4", "model": "distilgpt2", "elapsed_seconds": 0.5 }
```

### 4. Register in Arena
Go to `http://localhost:3000/agents` → **Register Agent**:
- **Name**: `distilledgpt` (or any name)
- **Type**: `API`
- **Endpoint URL**: `http://127.0.0.1:8000/infer`

## Swap your own model

Edit `agent.py` — change `MODEL_NAME`:

```python
MODEL_NAME = "gpt2"                                    # 500MB
MODEL_NAME = "facebook/opt-125m"                       # 250MB
MODEL_NAME = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"     # 2.2GB
MODEL_NAME = "microsoft/phi-2"                         # 5GB
```

## Use Ollama instead

```python
# In agent.py, replace call_model() with:
import requests as req_lib

def call_model(prompt: str) -> str:
    resp = req_lib.post("http://localhost:11434/v1/chat/completions", json={
        "model": "llama3",
        "messages": [{"role": "user", "content": prompt}],
    })
    return resp.json()["choices"][0]["message"]["content"]
```

## Response format

The Arena accepts any of these JSON response shapes from your agent:

| Field      | Example |
|------------|---------|
| `output`   | `{"output": "The answer is 42"}` ← **preferred** |
| `response` | `{"response": "The answer is 42"}` |
| `text`     | `{"text": "The answer is 42"}` |
| `answer`   | `{"answer": "The answer is 42"}` |
| plain text | `The answer is 42` (no JSON) |
