package com.arena.repository;

import com.arena.model.SystemPrompt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SystemPromptRepository extends JpaRepository<SystemPrompt, Long> {
    List<SystemPrompt> findByAgentIdOrderByVersionDesc(Long agentId);
    Optional<SystemPrompt> findByAgentIdAndActiveTrue(Long agentId);
}
