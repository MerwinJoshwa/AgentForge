package com.arena.dto.response;

import com.arena.enums.TaskType;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class TaskResponse {
    private Long id;
    private String title;
    private String description;
    private TaskType taskType;
    private String difficulty;
    private String inputData;
    private String expectedOutput;
    private Integer maxScore;
    private LocalDateTime createdAt;
}
