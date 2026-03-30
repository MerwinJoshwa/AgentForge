package com.arena.repository;

import com.arena.enums.FineTuningStatus;
import com.arena.model.FineTuningJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface FineTuningJobRepository extends JpaRepository<FineTuningJob, Long> {
    List<FineTuningJob> findByAgentIdOrderByCreatedAtDesc(Long agentId);
    boolean existsByAgentIdAndStatus(Long agentId, FineTuningStatus status);
}
