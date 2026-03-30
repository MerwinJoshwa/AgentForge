package com.arena.dto.response;

import com.arena.enums.EvaluationStatus;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class EvaluationResponse {
    private Long sessionId;
    private Long agentId;
    private String agentName;
    private Long taskId;
    private String taskTitle;
    private String agentOutput;
    private BigDecimal score;
    private String mistakes;
    private String correctAnswer;
    private String suggestions;
    private EvaluationStatus status;
    private LocalDateTime evaluatedAt;
    private LocalDateTime createdAt;
}
