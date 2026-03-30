# ⚙️ AgentForge — AI Agent Training & Evaluation Platform

A full-stack platform where small AI agents are **deployed**, **benchmarked**, and **continuously improved** through automated feedback loops, RAG memory, Gemini-powered prompt optimization, and real LoRA fine-tuning pipelines.

---

## 🏗️ Architecture

```
User Request
    ↓
Task Engine  ──── Gemini Flash (task generation)
    ↓
AgentForge Orchestrator (Spring Boot)
    ↓              ↓
Small Agent     Gemini Flash
(Student)       (Teacher/Evaluator)
    ↓              ↓
        Evaluation Session
              ↓
        MySQL Database
              ↓
        Learning Engine
         ↙          ↘
  RAG Memory     Dataset Builder
  (past failures) (JSONL export)
         ↓          ↓
  Prompt Optimizer  Fine-Tuning (LoRA)
              ↓
        Improved Agent (v2, v3, ...)
```

---

## 🚀 Quick Start

### 1. Prerequisites
- Java 17+
- Maven 3.8+
- MySQL 8.0+
- Python 3.8+ (for fine-tuning)

### 2. Database Setup
```sql
CREATE DATABASE arena_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Configure `application.properties`
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/arena_db?useSSL=false&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD
```

### 4. Python Dependencies (for fine-tuning)
```bash
pip install transformers datasets peft torch accelerate
```

### 5. Run Backend
```bash
mvn spring-boot:run
# API available at http://localhost:8080
```

### 6. Run Frontend
```bash
cd frontend
npm install
npm run dev
# UI available at http://localhost:3000
```

---

## 📡 API Reference

### Agents — `/api/agents`
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/agents` | Register a new AI agent |
| `GET` | `/api/agents` | List all agents with stats |
| `GET` | `/api/agents/{id}` | Get agent by ID |
| `PUT` | `/api/agents/{id}` | Update agent |
| `DELETE` | `/api/agents/{id}` | Delete agent |
| `POST` | `/api/agents/{id}/infer` | Test agent endpoint |

#### Register Agent
```json
POST /api/agents
{
  "name": "distilledgpt",
  "description": "Fine-tuned GPT-2 agent",
  "endpointUrl": "http://127.0.0.1:8000/infer",
  "agentType": "API"
}
```
> `agentType`: `API` | `LOCAL` | `RULE_BASED`

---

### Tasks — `/api/tasks`
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/tasks` | Create task manually |
| `GET` | `/api/tasks` | List tasks (filter by `?type=CODING&difficulty=MEDIUM`) |
| `GET` | `/api/tasks/{id}` | Get task by ID |
| `DELETE` | `/api/tasks/{id}` | Delete task |
| `POST` | `/api/tasks/generate` | 🤖 AI-generate tasks via Gemini |

#### Generate Tasks with Gemini
```json
POST /api/tasks/generate
{
  "taskType": "CODING",
  "difficulty": "MEDIUM",
  "topic": "binary search trees",
  "count": 3
}
```

---

### Evaluation — `/api/evaluate`
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/evaluate` | Run evaluation (agent → Gemini → score) |
| `POST` | `/api/evaluate/batch` | Batch evaluate agent on multiple tasks |
| `GET` | `/api/evaluate/agent/{id}` | Get all sessions for agent |
| `GET` | `/api/evaluate/{id}` | Get single session |

#### Run Evaluation
```json
POST /api/evaluate
{
  "agentId": 1,
  "taskId": 2
}
```
> AgentForge calls your agent's endpoint, sends output to Gemini Flash,
> and returns score (0–10), mistakes, correct answer, and improvement suggestions.

#### Provide Output Directly (skip calling agent)
```json
POST /api/evaluate
{
  "agentId": 1,
  "taskId": 2,
  "agentOutput": "def binary_search(arr, t): ..."
}
```

#### Batch Evaluation
```json
POST /api/evaluate/batch
{
  "agentId": 1,
  "taskIds": [1, 2, 3, 4, 5]
}
```

---

### Learning Engine — `/api/learn`
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/learn/rag/{agentId}` | Build RAG-enhanced prompt from past failures |
| `POST` | `/api/learn/optimize/{agentId}` | Auto-optimize system prompt via Gemini |
| `GET` | `/api/learn/prompt/{agentId}` | Get active system prompt |
| `GET` | `/api/learn/weakness/{agentId}` | Weakness analysis by task type |
| `POST` | `/api/learn/build-dataset/{agentId}` | Build training dataset from sessions |
| `POST` | `/api/learn/export/{agentId}` | Export dataset as JSONL (HuggingFace) |
| `POST` | `/api/learn/export-openai/{agentId}` | Export in OpenAI messages format |
| `GET` | `/api/learn/dataset/{agentId}` | View all training records |

---

### Fine-Tuning — `/api/fine-tuning`
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/fine-tuning/trigger` | Trigger LoRA fine-tuning job |
| `GET` | `/api/fine-tuning` | List all jobs |
| `GET` | `/api/fine-tuning/agent/{agentId}` | Jobs for an agent |
| `GET` | `/api/fine-tuning/{id}` | Get job status |

#### Trigger Fine-Tuning
```json
POST /api/fine-tuning/trigger
{
  "agentId": 1,
  "epochs": 3,
  "learningRate": 2e-5,
  "method": "LoRA",
  "batchSize": 4,
  "exportOnly": false
}
```
> Set `exportOnly: true` to export the dataset only, without running the training script.

---

### Dashboard — `/api/dashboard`
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/dashboard/overview` | Full platform stats |
| `GET` | `/api/dashboard/leaderboard` | Agent rankings by score |
| `GET` | `/api/dashboard/learning-curve/{agentId}` | Score over time |
| `GET` | `/api/dashboard/agent/{agentId}/stats` | Detailed agent stats |

---

## 🔁 Continuous Improvement Loop

```
1. Register agent  →  POST /api/agents
2. Generate tasks  →  POST /api/tasks/generate
3. Evaluate        →  POST /api/evaluate/batch
4. Build dataset   →  POST /api/learn/build-dataset/{id}
5. Optimize prompt →  POST /api/learn/optimize/{id}
6. Fine-tune       →  POST /api/fine-tuning/trigger
7. Agent version bumps automatically → Repeat
```

The auto-scheduler checks every hour and triggers fine-tuning automatically
when an agent accumulates ≥ 50 un-exported training records.

---

## 🗄️ Database Schema

| Table | Purpose |
|-------|---------|
| `agents` | Registered AI agents and metadata |
| `tasks` | Challenge tasks across types and difficulties |
| `evaluation_sessions` | Agent outputs + Gemini scores + feedback |
| `training_data` | Prompt-completion pairs for fine-tuning |
| `system_prompts` | Versioned system prompts per agent |
| `fine_tuning_jobs` | LoRA training job tracking and status |

---

## 🧪 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.2, Java 17 |
| Frontend | React 18, Vite, Recharts, Framer Motion |
| Database | MySQL 8, Spring Data JPA / Hibernate |
| LLM | Google Gemini 2.5 Flash |
| HTTP Client | Spring WebFlux WebClient |
| Fine-Tuning | Python, HuggingFace Transformers, LoRA/PEFT |
| Build | Maven |

---

## ⚙️ Configuration

All settings in `src/main/resources/application.properties`:

```properties
# Fine-tuning auto-trigger threshold
arena.fine-tuning.trigger-threshold=50

# Dataset export path
arena.learning.dataset-export-path=./exports

# Gemini API settings
gemini.api.temperature=0.3
gemini.api.max-tokens=4096
```
