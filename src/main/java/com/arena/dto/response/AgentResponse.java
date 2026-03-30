package com.arena.dto.response;

import com.arena.enums.AgentType;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AgentResponse {
    private Long id;
    private String name;
    private String description;
    private String endpointUrl;
    private AgentType agentType;
    private String status;
    private String version;
    private LocalDateTime createdAt;
    private Double avgScore;
    private Long totalEvaluations;
}
