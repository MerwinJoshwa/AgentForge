package com.arena.controller;

import com.arena.dto.request.CreateTaskRequest;
import com.arena.dto.request.GenerateTaskRequest;
import com.arena.dto.response.ApiResponse;
import com.arena.dto.response.TaskResponse;
import com.arena.enums.TaskType;
import com.arena.service.TaskEngineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskEngineService taskService;

    @PostMapping
    public ResponseEntity<ApiResponse<TaskResponse>> createTask(@Valid @RequestBody CreateTaskRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Task created", taskService.createTask(req)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getAllTasks(
            @RequestParam(required = false) TaskType type,
            @RequestParam(required = false) String difficulty) {
        List<TaskResponse> result;
        if (type != null && difficulty != null) {
            result = taskService.getAllTasks().stream()
                    .filter(t -> t.getTaskType() == type && t.getDifficulty().equalsIgnoreCase(difficulty))
                    .toList();
        } else if (type != null) {
            result = taskService.getByType(type);
        } else if (difficulty != null) {
            result = taskService.getByDifficulty(difficulty);
        } else {
            result = taskService.getAllTasks();
        }
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TaskResponse>> getTask(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(taskService.getTask(id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
        return ResponseEntity.ok(ApiResponse.ok("Task deleted", null));
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> generateTasks(@RequestBody GenerateTaskRequest req) {
        List<TaskResponse> generated = taskService.generateTasks(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Generated " + generated.size() + " tasks via Gemini", generated));
    }
}
