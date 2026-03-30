package com.arena.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class FineTuneRequest {
    @NotNull(message = "Agent ID is required")
    private Long agentId;
    private Integer epochs = 3;
    private Double learningRate = 2e-5;
    private String method = "LoRA";
    private Integer batchSize = 4;
    @JsonProperty("exportOnly")
    private Boolean exportOnly = false;
}
