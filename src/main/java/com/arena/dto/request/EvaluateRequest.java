package com.arena.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class EvaluateRequest {
    @NotNull(message = "Agent ID is required")
    private Long agentId;
    @NotNull(message = "Task ID is required")
    private Long taskId;
    private String agentOutput;
}
