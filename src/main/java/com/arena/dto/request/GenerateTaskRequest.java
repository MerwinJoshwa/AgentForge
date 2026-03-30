package com.arena.dto.request;

import com.arena.enums.TaskType;
import lombok.Data;

@Data
public class GenerateTaskRequest {
    private TaskType taskType = TaskType.CODING;
    private String difficulty = "MEDIUM";
    private String topic;
    private int count = 3;
}
