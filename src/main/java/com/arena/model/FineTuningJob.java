package com.arena.model;

import com.arena.enums.FineTuningStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "fine_tuning_jobs")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FineTuningJob {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "agent_id", nullable = false)
    private Agent agent;

    @Column(name = "dataset_size")
    private Integer datasetSize;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private FineTuningStatus status = FineTuningStatus.QUEUED;

    @Column(name = "model_path", length = 500)
    private String modelPath;

    @Column(name = "training_args", columnDefinition = "TEXT")
    private String trainingArgs;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
