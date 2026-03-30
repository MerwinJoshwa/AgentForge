package com.arena.service;

import com.arena.client.GeminiClient;
import com.arena.dto.request.CreateTaskRequest;
import com.arena.dto.request.GenerateTaskRequest;
import com.arena.dto.response.TaskResponse;
import com.arena.enums.TaskType;
import com.arena.model.Task;
import com.arena.repository.TaskRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class TaskEngineService {

    private final TaskRepository taskRepository;
    private final GeminiClient geminiClient;
    private final ObjectMapper objectMapper;

    public TaskResponse createTask(CreateTaskRequest req) {
        // Support correctAnswer as alias for expectedOutput
        String expectedOutput = req.getExpectedOutput() != null
                ? req.getExpectedOutput()
                : req.getCorrectAnswer();

        Task task = Task.builder()
                .title(req.getTitle())
                .description(req.getDescription() != null ? req.getDescription() : req.getTitle())
                .taskType(req.getTaskType())
                .difficulty(req.getDifficulty() != null ? req.getDifficulty() : "MEDIUM")
                .inputData(req.getInputData())
                .expectedOutput(expectedOutput)
                .maxScore(req.getMaxScore() != null ? req.getMaxScore() : 10)
                .metadata(req.getMetadata())
                .build();
        return toResponse(taskRepository.save(task));
    }

    public List<TaskResponse> getAllTasks() {
        return taskRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    public TaskResponse getTask(Long id) {
        return toResponse(taskRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Task not found: " + id)));
    }

    public List<TaskResponse> getByType(TaskType type) {
        return taskRepository.findByTaskType(type).stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<TaskResponse> getByDifficulty(String difficulty) {
        return taskRepository.findByDifficulty(difficulty).stream().map(this::toResponse).collect(Collectors.toList());
    }

    public Task findById(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Task not found: " + id));
    }

    public void deleteTask(Long id) {
        taskRepository.deleteById(id);
    }

    public List<TaskResponse> generateTasks(GenerateTaskRequest req) {
        String systemPrompt = "You are a task generator for an AI training platform. "
                + "Your job is to create challenging, well-structured tasks for training small AI agents. "
                + "Always respond ONLY with valid JSON — no markdown, no explanation.";

        String topicClause = (req.getTopic() != null && !req.getTopic().isBlank())
                ? " about the topic: " + req.getTopic() : "";

        String userPrompt = String.format(
            "Generate %d task(s) of type '%s' with difficulty '%s'%s.\n\n"
            + "Return a JSON array. Each task must follow this exact schema:\n"
            + "[\n"
            + "  {\n"
            + "    \"title\": \"Short task title\",\n"
            + "    \"description\": \"Full task description\",\n"
            + "    \"inputData\": \"The actual prompt/problem to give the AI agent\",\n"
            + "    \"expectedOutput\": \"The correct expected answer\",\n"
            + "    \"difficulty\": \"%s\",\n"
            + "    \"taskType\": \"%s\"\n"
            + "  }\n"
            + "]\n\n"
            + "Rules:\n"
            + "- CODING tasks: ask for Python/Java code with clear requirements\n"
            + "- REASONING tasks: classic logic/deduction problems\n"
            + "- QA tasks: factual questions with clear correct answers\n"
            + "- MATH tasks: calculation problems with numeric answers",
            req.getCount(), req.getTaskType(), req.getDifficulty(), topicClause,
            req.getDifficulty(), req.getTaskType()
        );

        log.info("Generating {} {} tasks via Gemini...", req.getCount(), req.getTaskType());
        String raw = geminiClient.generate(systemPrompt, userPrompt);

        List<TaskResponse> results = new ArrayList<>();
        try {
            String cleaned = raw.replaceAll("```json", "").replaceAll("```", "").trim();
            if (!cleaned.startsWith("[")) {
                int start = cleaned.indexOf('[');
                int end = cleaned.lastIndexOf(']');
                if (start >= 0 && end > start) cleaned = cleaned.substring(start, end + 1);
            }
            JsonNode arr = objectMapper.readTree(cleaned);
            if (arr.isArray()) {
                for (JsonNode node : arr) {
                    Task task = Task.builder()
                            .title(node.path("title").asText("Generated Task"))
                            .description(node.path("description").asText(""))
                            .taskType(req.getTaskType())
                            .difficulty(req.getDifficulty())
                            .inputData(node.path("inputData").asText(""))
                            .expectedOutput(node.path("expectedOutput").asText(""))
                            .maxScore(10)
                            .build();
                    results.add(toResponse(taskRepository.save(task)));
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse generated tasks: {}", e.getMessage());
            throw new RuntimeException("Task generation parsing failed: " + e.getMessage());
        }
        log.info("Generated and saved {} tasks", results.size());
        return results;
    }

    private TaskResponse toResponse(Task t) {
        TaskResponse r = new TaskResponse();
        r.setId(t.getId());
        r.setTitle(t.getTitle());
        r.setDescription(t.getDescription());
        r.setTaskType(t.getTaskType());
        r.setDifficulty(t.getDifficulty());
        r.setInputData(t.getInputData());
        r.setExpectedOutput(t.getExpectedOutput());
        r.setMaxScore(t.getMaxScore());
        r.setCreatedAt(t.getCreatedAt());
        return r;
    }
}
