package com.arena.dto.request;

import com.arena.enums.AgentType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateAgentRequest {
    @NotBlank(message = "Agent name is required")
    private String name;
    private String description;
    private String endpointUrl;
    @NotNull(message = "Agent type is required")
    private AgentType agentType;
    private String systemPrompt;
}
