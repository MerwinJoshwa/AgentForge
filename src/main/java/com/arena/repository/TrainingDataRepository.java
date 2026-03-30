package com.arena.repository;

import com.arena.model.TrainingData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TrainingDataRepository extends JpaRepository<TrainingData, Long> {

    List<TrainingData> findByExportedFalse();
    List<TrainingData> findByDataType(String dataType);

    // Uses LEFT JOIN so records with null session are still included
    @Query("SELECT t FROM TrainingData t LEFT JOIN t.session s LEFT JOIN s.agent a WHERE a.id = :agentId ORDER BY t.createdAt DESC")
    List<TrainingData> findByAgentId(@Param("agentId") Long agentId);

    @Query("SELECT COUNT(t) FROM TrainingData t LEFT JOIN t.session s LEFT JOIN s.agent a WHERE a.id = :agentId AND t.exported = false")
    Long countUnexportedByAgent(@Param("agentId") Long agentId);
}
