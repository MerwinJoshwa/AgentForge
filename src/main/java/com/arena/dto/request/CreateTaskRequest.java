package com.arena.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateTaskRequest {
    @NotBlank(message = "Title is required")
    private String title;
    private String description;
    @NotNull(message = "Task type is required")
    private com.arena.enums.TaskType taskType;
    private String difficulty = "MEDIUM";
    @NotBlank(message = "Input data is required")
    private String inputData;
    private String expectedOutput;
    private String correctAnswer;
    private Integer maxScore = 10;
    private String metadata;
}
