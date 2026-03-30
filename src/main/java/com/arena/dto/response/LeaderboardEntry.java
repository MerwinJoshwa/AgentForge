package com.arena.dto.response;

import lombok.Data;

@Data
public class LeaderboardEntry {
    private Long agentId;
    private String agentName;
    private String version;
    private Long totalEvaluations;
    private Double avgScore;
    private Double bestScore;
    private Double worstScore;
    private int rank;
}
