package com.arena.dto.request;

import lombok.Data;

@Data
public class AgentInferRequest {
    private String input;
    private String systemPrompt;
}
