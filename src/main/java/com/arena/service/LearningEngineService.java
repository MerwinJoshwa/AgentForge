package com.arena.service;

import com.arena.client.GeminiClient;
import com.arena.model.Agent;
import com.arena.model.EvaluationSession;
import com.arena.model.SystemPrompt;
import com.arena.repository.AgentRepository;
import com.arena.repository.EvaluationSessionRepository;
import com.arena.repository.SystemPromptRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class LearningEngineService {

    private final EvaluationSessionRepository evalRepo;
    private final SystemPromptRepository promptRepo;
    private final AgentRepository agentRepository;
    private final GeminiClient geminiClient;

    public String buildEnhancedPrompt(Long agentId, String currentInput) {
        List<EvaluationSession> failures = evalRepo.findLowScoringSessions(agentId, 6.0);

        if (failures.isEmpty()) {
            log.info("No failures found for agent {}. Returning plain input.", agentId);
            return currentInput;
        }

        List<EvaluationSession> context = failures.stream().limit(5).collect(Collectors.toList());

        StringBuilder sb = new StringBuilder("=== PAST MISTAKES (Learn from these) ===\n");
        for (int i = 0; i < context.size(); i++) {
            EvaluationSession s = context.get(i);
            sb.append(String.format(
                "[Mistake %d]\nTask: %s\nYour Answer: %s\nScore: %s/10\nWhat was wrong: %s\nCorrect Answer: %s\nSuggestion: %s\n\n",
                i + 1,
                s.getTask() != null ? s.getTask().getInputData() : "N/A",
                s.getAgentOutput(),
                s.getScore(),
                s.getMistakes(),
                s.getCorrectAnswer(),
                s.getSuggestions()
            ));
        }
        sb.append("=== CURRENT TASK ===\n").append(currentInput);

        log.info("Built RAG-enhanced prompt for agent {} with {} past failures", agentId, context.size());
        return sb.toString();
    }

    public String optimizeSystemPrompt(Long agentId) {
        List<EvaluationSession> sessions = evalRepo.findByAgentIdOrderByCreatedAtDesc(agentId);

        if (sessions.isEmpty()) {
            return "You are a helpful AI assistant. Answer all questions clearly and correctly.";
        }

        String feedbackSummary = sessions.stream()
                .filter(s -> s.getMistakes() != null && !s.getMistakes().isBlank())
                .limit(20)
                .map(s -> "- Task type: "
                        + (s.getTask() != null ? s.getTask().getTaskType() : "UNKNOWN")
                        + " | Score: " + s.getScore()
                        + " | Mistakes: " + s.getMistakes()
                        + " | Suggestions: " + s.getSuggestions())
                .collect(Collectors.joining("\n"));

        double avgScore = sessions.stream()
                .filter(s -> s.getScore() != null)
                .mapToDouble(s -> s.getScore().doubleValue())
                .average().orElse(0.0);

        String systemMeta = "You are an AI prompt engineer. Analyze AI agent performance data and generate an improved system prompt.";
        String userPrompt = String.format(
            "An AI agent has an average score of %.2f/10.\n"
            + "Here is a summary of its recent mistakes:\n\n%s\n\n"
            + "Generate a new improved system prompt that:\n"
            + "1. Addresses recurring mistakes directly\n"
            + "2. Includes specific instructions for weak areas\n"
            + "3. Is concise (max 300 words)\n"
            + "4. Starts with \"You are a highly capable AI agent...\"\n\n"
            + "Return ONLY the system prompt text, no JSON, no explanation.",
            avgScore, feedbackSummary
        );

        log.info("Running prompt optimization for agent {} (avg score: {})", agentId, avgScore);
        String newPrompt = geminiClient.generate(systemMeta, userPrompt);

        // Deactivate existing prompts
        promptRepo.findByAgentIdOrderByVersionDesc(agentId).forEach(p -> {
            p.setActive(false);
            promptRepo.save(p);
        });

        // Get next version number
        List<SystemPrompt> existing = promptRepo.findByAgentIdOrderByVersionDesc(agentId);
        int nextVersion = existing.isEmpty() ? 1 : existing.get(0).getVersion() + 1;

        // Fetch real managed Agent reference
        Agent agent = agentRepository.findById(agentId)
                .orElseThrow(() -> new RuntimeException("Agent not found: " + agentId));

        SystemPrompt sp = new SystemPrompt();
        sp.setAgent(agent);
        sp.setContent(newPrompt);
        sp.setVersion(nextVersion);
        sp.setActive(true);
        promptRepo.save(sp);

        log.info("Saved new system prompt v{} for agent {}", nextVersion, agentId);
        return newPrompt;
    }

    public Optional<String> getActiveSystemPrompt(Long agentId) {
        return promptRepo.findByAgentIdAndActiveTrue(agentId)
                .map(SystemPrompt::getContent);
    }

    public Map<String, Object> getWeaknessAnalysis(Long agentId) {
        // First get stats from DB
        List<Object[]> rows = evalRepo.scoreBreakdownByTaskType(agentId);

        // Also compute from sessions directly for recent scores + pass rate
        List<EvaluationSession> sessions = evalRepo.findByAgentIdOrderByCreatedAtDesc(agentId)
                .stream().filter(s -> s.getScore() != null).collect(Collectors.toList());

        Map<String, Object> result = new LinkedHashMap<>();

        // Per task-type breakdown
        Map<String, Double> byType = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String type = row[0].toString();
            double avg  = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
            byType.put(type, Math.round(avg * 100.0) / 100.0);
        }
        result.put("scoreByTaskType", byType);

        if (!sessions.isEmpty()) {
            double avg   = sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).average().orElse(0);
            long   passed = sessions.stream().filter(s -> s.getScore().doubleValue() >= 7).count();

            result.put("totalEvaluations", sessions.size());
            result.put("avgScore", Math.round(avg * 100.0) / 100.0);
            result.put("passRate", Math.round((double) passed / sessions.size() * 100) + "%");

            List<Double> recent = sessions.stream().limit(5)
                    .map(s -> s.getScore().doubleValue()).collect(Collectors.toList());
            result.put("recentScores", recent);
        }

        return result;
    }
}
