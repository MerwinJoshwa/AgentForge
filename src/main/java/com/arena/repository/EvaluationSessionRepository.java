package com.arena.repository;

import com.arena.enums.EvaluationStatus;
import com.arena.model.EvaluationSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EvaluationSessionRepository extends JpaRepository<EvaluationSession, Long> {

    List<EvaluationSession> findByAgentIdOrderByCreatedAtDesc(Long agentId);
    List<EvaluationSession> findByStatus(EvaluationStatus status);

    @Query("SELECT AVG(e.score) FROM EvaluationSession e WHERE e.agent.id = :agentId AND e.status = :status")
    Double avgScoreByAgentAndStatus(@Param("agentId") Long agentId, @Param("status") EvaluationStatus status);

    @Query("SELECT COUNT(e) FROM EvaluationSession e WHERE e.agent.id = :agentId AND e.status = :status")
    Long countByAgentAndStatus(@Param("agentId") Long agentId, @Param("status") EvaluationStatus status);

    @Query("SELECT e FROM EvaluationSession e WHERE e.agent.id = :agentId AND e.score IS NOT NULL AND e.score < :threshold ORDER BY e.createdAt DESC")
    List<EvaluationSession> findLowScoringSessions(@Param("agentId") Long agentId, @Param("threshold") double threshold);

    @Query("SELECT e.task.taskType, AVG(e.score), COUNT(e) FROM EvaluationSession e WHERE e.agent.id = :agentId AND e.score IS NOT NULL GROUP BY e.task.taskType")
    List<Object[]> scoreBreakdownByTaskType(@Param("agentId") Long agentId);
}
