package com.arena.service;

import com.arena.model.EvaluationSession;
import com.arena.model.TrainingData;
import com.arena.repository.EvaluationSessionRepository;
import com.arena.repository.TrainingDataRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.FileWriter;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class DatasetBuilderService {

    private final EvaluationSessionRepository evalRepo;
    private final TrainingDataRepository trainingDataRepo;
    private final ObjectMapper objectMapper;

    @Value("${arena.learning.dataset-export-path:./exports}")
    private String exportPath;

    /**
     * Convert evaluation sessions into training data records.
     */
    public List<TrainingData> buildFromAgent(Long agentId) {
        List<EvaluationSession> sessions = evalRepo.findByAgentIdOrderByCreatedAtDesc(agentId);
        List<TrainingData> saved = new ArrayList<>();

        for (EvaluationSession s : sessions) {
            if (s.getAgentOutput() == null || s.getScore() == null) continue;

            // Check if this session was already processed
            List<TrainingData> existing = trainingDataRepo.findByAgentId(agentId);
            boolean alreadyProcessed = existing.stream()
                    .anyMatch(td -> td.getSession() != null
                            && td.getSession().getId() != null
                            && td.getSession().getId().equals(s.getId()));
            if (alreadyProcessed) continue;

            double score = s.getScore().doubleValue();
            String prompt = buildPrompt(s);

            // 1. Standard or corrected record
            String completion = score >= 7.0 ? s.getAgentOutput() : s.getCorrectAnswer();
            if (completion != null && !completion.isBlank()) {
                TrainingData td = new TrainingData();
                td.setSession(s);
                td.setPrompt(prompt);
                td.setCompletion(completion);
                td.setDataType(score >= 7.0 ? "STANDARD" : "FEEDBACK");
                td.setQualityScore(s.getScore());
                td.setExported(false);
                saved.add(trainingDataRepo.save(td));
            }

            // 2. Contrastive record (wrong → correct) when score < 7
            if (score < 7.0
                    && s.getAgentOutput() != null
                    && s.getCorrectAnswer() != null
                    && !s.getCorrectAnswer().isBlank()) {

                String contrastivePrompt = buildContrastivePrompt(s);
                TrainingData td2 = new TrainingData();
                td2.setSession(s);
                td2.setPrompt(contrastivePrompt);
                td2.setCompletion(s.getCorrectAnswer());
                td2.setDataType("CONTRASTIVE");
                td2.setQualityScore(BigDecimal.valueOf(score));
                td2.setExported(false);
                saved.add(trainingDataRepo.save(td2));
            }
        }
        log.info("Built {} training records for agent {}", saved.size(), agentId);
        return saved;
    }

    /**
     * Export all un-exported training data as HuggingFace JSONL.
     */
    public String exportDataset(Long agentId) throws IOException {
        List<TrainingData> records = trainingDataRepo.findByAgentId(agentId)
                .stream()
                .filter(td -> !Boolean.TRUE.equals(td.getExported()))
                .collect(Collectors.toList());

        if (records.isEmpty()) {
            throw new RuntimeException("No un-exported training data found for agent " + agentId);
        }

        Path dir = Paths.get(exportPath);
        Files.createDirectories(dir);

        String filename = String.format("agent_%d_dataset_%s.jsonl",
                agentId, LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")));
        Path filePath = dir.resolve(filename);

        try (FileWriter writer = new FileWriter(filePath.toFile())) {
            for (TrainingData td : records) {
                ObjectNode line = objectMapper.createObjectNode();
                line.put("prompt", td.getPrompt());
                line.put("completion", td.getCompletion());
                line.put("type", td.getDataType());
                if (td.getQualityScore() != null) {
                    line.put("quality_score", td.getQualityScore().doubleValue());
                }
                writer.write(objectMapper.writeValueAsString(line) + "\n");
                td.setExported(true);
                trainingDataRepo.save(td);
            }
        }
        log.info("Exported {} records to {}", records.size(), filePath);
        return filePath.toString();
    }

    /**
     * Export as OpenAI-compatible JSONL messages format.
     */
    public String exportOpenAIFormat(Long agentId) throws IOException {
        List<TrainingData> records = trainingDataRepo.findByAgentId(agentId);
        if (records.isEmpty()) throw new RuntimeException("No data for agent " + agentId);

        Path dir = Paths.get(exportPath);
        Files.createDirectories(dir);
        String filename = String.format("agent_%d_openai_%s.jsonl",
                agentId, LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")));
        Path filePath = dir.resolve(filename);

        try (FileWriter writer = new FileWriter(filePath.toFile())) {
            for (TrainingData td : records) {
                ObjectNode root = objectMapper.createObjectNode();
                ArrayNode messages = objectMapper.createArrayNode();

                ObjectNode sys = objectMapper.createObjectNode();
                sys.put("role", "system");
                sys.put("content", "You are a helpful AI agent. Answer the task accurately.");
                messages.add(sys);

                ObjectNode user = objectMapper.createObjectNode();
                user.put("role", "user");
                user.put("content", td.getPrompt());
                messages.add(user);

                ObjectNode assistant = objectMapper.createObjectNode();
                assistant.put("role", "assistant");
                assistant.put("content", td.getCompletion());
                messages.add(assistant);

                root.set("messages", messages);
                writer.write(objectMapper.writeValueAsString(root) + "\n");
            }
        }
        log.info("Exported {} OpenAI-format records to {}", records.size(), filePath);
        return filePath.toString();
    }

    public List<TrainingData> getDatasetByAgent(Long agentId) {
        return trainingDataRepo.findByAgentId(agentId);
    }

    public long countUnexported(Long agentId) {
        return trainingDataRepo.countUnexportedByAgent(agentId);
    }

    // ─── Helpers ──────────────────────────────────────────────────────

    private String buildPrompt(EvaluationSession s) {
        String taskType = s.getTask() != null ? s.getTask().getTaskType().toString() : "UNKNOWN";
        String difficulty = s.getTask() != null ? s.getTask().getDifficulty() : "UNKNOWN";
        String input = s.getTask() != null ? s.getTask().getInputData() : "";
        return "Task Type: " + taskType + "\nDifficulty: " + difficulty + "\n\nQuestion:\n" + input;
    }

    private String buildContrastivePrompt(EvaluationSession s) {
        String taskType = s.getTask() != null ? s.getTask().getTaskType().toString() : "UNKNOWN";
        String difficulty = s.getTask() != null ? s.getTask().getDifficulty() : "UNKNOWN";
        String input = s.getTask() != null ? s.getTask().getInputData() : "";
        return "Task Type: " + taskType + "\nDifficulty: " + difficulty
                + "\n\nQuestion:\n" + input
                + "\n\n[WRONG ANSWER TO AVOID]:\n" + s.getAgentOutput()
                + "\n\nMistakes in wrong answer: " + s.getMistakes()
                + "\n\nNow provide the correct answer:";
    }
}
