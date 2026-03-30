package com.arena.dto.response;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ScoreDataPoint {
    private LocalDateTime timestamp;
    private Double score;
    private String agentName;
    private String taskTitle;
}
