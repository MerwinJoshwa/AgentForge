package com.arena.dto.response;

import com.arena.enums.FineTuningStatus;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class FineTuningJobResponse {
    private Long id;
    private Long agentId;
    private String agentName;
    private Integer datasetSize;
    private FineTuningStatus status;
    private String modelPath;
    private String trainingArgs;
    private String errorMessage;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;
}
