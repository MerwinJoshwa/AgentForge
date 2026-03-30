package com.arena.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "training_data")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TrainingData {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "session_id")
    private EvaluationSession session;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String prompt;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String completion;

    @Column(name = "data_type", nullable = false)
    @Builder.Default
    private String dataType = "STANDARD";

    @Column(name = "quality_score", precision = 4, scale = 2)
    private BigDecimal qualityScore;

    @Column(nullable = false)
    @Builder.Default
    private Boolean exported = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
