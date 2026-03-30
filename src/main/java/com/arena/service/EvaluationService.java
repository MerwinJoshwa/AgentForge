package com.arena.service;

import com.arena.client.GeminiClient;
import com.arena.dto.request.EvaluateRequest;
import com.arena.dto.response.EvaluationResponse;
import com.arena.enums.EvaluationStatus;
import com.arena.model.Agent;
import com.arena.model.EvaluationSession;
import com.arena.model.Task;
import com.arena.repository.EvaluationSessionRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class EvaluationService {

    private final EvaluationSessionRepository evalRepo;
    private final AgentService agentService;
    private final TaskEngineService taskService;
    private final GeminiClient geminiClient;
    private final ObjectMapper objectMapper;

    public EvaluationResponse evaluate(EvaluateRequest req) {
        Agent agent = agentService.findById(req.getAgentId());
        Task  task  = taskService.findById(req.getTaskId());

        EvaluationSession session = new EvaluationSession();
        session.setAgent(agent);
        session.setTask(task);
        session.setStatus(EvaluationStatus.PENDING);
        session = evalRepo.save(session);

        try {
            // Step 1: Get agent output
            String agentOutput;
            if (req.getAgentOutput() != null && !req.getAgentOutput().isBlank()) {
                agentOutput = req.getAgentOutput();
                log.info("Using provided agent output for session {}", session.getId());
            } else {
                agentOutput = agentService.callAgentEndpoint(agent, task.getInputData());
                log.info("Called agent '{}' for task '{}'", agent.getName(), task.getTitle());
            }
            session.setAgentOutput(agentOutput);

            // Step 2: Gemini evaluation
            GeminiEvalResult result = callGeminiEvaluator(task, agentOutput);

            // Step 3: Save result
            session.setScore(result.score());
            session.setMistakes(result.mistakes());
            session.setCorrectAnswer(result.correctAnswer());
            session.setSuggestions(result.suggestions());
            session.setRawFeedback(result.rawFeedback());
            session.setStatus(EvaluationStatus.COMPLETED);
            session.setEvaluatedAt(LocalDateTime.now());
            session = evalRepo.save(session);

            log.info("Evaluation complete — session={}, score={}", session.getId(), session.getScore());
            return toResponse(session);

        } catch (Exception e) {
            log.error("Evaluation failed for session {}: {}", session.getId(), e.getMessage());
            session.setStatus(EvaluationStatus.FAILED);
            session.setRawFeedback("ERROR: " + e.getMessage());
            evalRepo.save(session);
            throw new RuntimeException("Evaluation failed: " + e.getMessage(), e);
        }
    }

    public List<EvaluationResponse> evaluateBatch(Long agentId, List<Long> taskIds) {
        return taskIds.stream().map(taskId -> {
            EvaluateRequest req = new EvaluateRequest();
            req.setAgentId(agentId);
            req.setTaskId(taskId);
            try {
                return evaluate(req);
            } catch (Exception e) {
                log.error("Batch eval failed for task {}: {}", taskId, e.getMessage());
                return null;
            }
        }).filter(r -> r != null).collect(Collectors.toList());
    }

    public List<EvaluationResponse> getSessionsByAgent(Long agentId) {
        return evalRepo.findByAgentIdOrderByCreatedAtDesc(agentId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public EvaluationResponse getSession(Long id) {
        return toResponse(evalRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Session not found: " + id)));
    }

    // ── Gemini evaluator ──────────────────────────────────────────────

    private GeminiEvalResult callGeminiEvaluator(Task task, String agentOutput) {
        String systemPrompt = "You are an expert AI evaluator inside an AI Agent Training Arena. "
                + "Evaluate the student agent's answer and respond ONLY with valid JSON — no markdown, no extra text.";

        String userPrompt = "Evaluate the following student agent response:\n\n"
                + "TASK TYPE: " + task.getTaskType() + "\n"
                + "DIFFICULTY: " + task.getDifficulty() + "\n\n"
                + "TASK / QUESTION:\n" + task.getInputData() + "\n\n"
                + "EXPECTED OUTPUT:\n" + (task.getExpectedOutput() != null ? task.getExpectedOutput() : "Not specified") + "\n\n"
                + "STUDENT AGENT OUTPUT:\n" + agentOutput + "\n\n"
                + "Respond with this exact JSON structure:\n"
                + "{\n"
                + "  \"score\": <number from 0.0 to 10.0>,\n"
                + "  \"mistakes\": \"<describe specific mistakes made, or None if perfect>\",\n"
                + "  \"correctAnswer\": \"<the ideal correct answer>\",\n"
                + "  \"suggestions\": \"<concrete improvement suggestions for the agent>\"\n"
                + "}";

        String raw = geminiClient.generate(systemPrompt, userPrompt);

        try {
            String cleaned = raw.replaceAll("```json", "").replaceAll("```", "").trim();
            if (!cleaned.startsWith("{")) {
                int s = cleaned.indexOf('{'), e = cleaned.lastIndexOf('}');
                if (s >= 0 && e > s) cleaned = cleaned.substring(s, e + 1);
            }
            JsonNode node = objectMapper.readTree(cleaned);
            return new GeminiEvalResult(
                    new BigDecimal(String.valueOf(node.path("score").asDouble(5.0))),
                    node.path("mistakes").asText(""),
                    node.path("correctAnswer").asText(""),
                    node.path("suggestions").asText(""),
                    raw
            );
        } catch (Exception e) {
            log.error("Failed to parse Gemini eval response: {}", raw);
            return new GeminiEvalResult(new BigDecimal("5.0"), "Parse error", "", "Check Gemini response", raw);
        }
    }

    private record GeminiEvalResult(
            BigDecimal score, String mistakes, String correctAnswer,
            String suggestions, String rawFeedback) {}

    private EvaluationResponse toResponse(EvaluationSession s) {
        EvaluationResponse r = new EvaluationResponse();
        r.setSessionId(s.getId());
        r.setAgentId(s.getAgent() != null ? s.getAgent().getId() : null);
        r.setAgentName(s.getAgent() != null ? s.getAgent().getName() : null);
        r.setTaskId(s.getTask() != null ? s.getTask().getId() : null);
        r.setTaskTitle(s.getTask() != null ? s.getTask().getTitle() : null);
        r.setAgentOutput(s.getAgentOutput());
        r.setScore(s.getScore());
        r.setMistakes(s.getMistakes());
        r.setCorrectAnswer(s.getCorrectAnswer());
        r.setSuggestions(s.getSuggestions());
        r.setStatus(s.getStatus());
        r.setEvaluatedAt(s.getEvaluatedAt());
        r.setCreatedAt(s.getCreatedAt());
        return r;
    }
}
