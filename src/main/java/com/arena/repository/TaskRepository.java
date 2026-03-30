package com.arena.repository;

import com.arena.enums.TaskType;
import com.arena.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByTaskType(TaskType taskType);
    List<Task> findByDifficulty(String difficulty);
    List<Task> findByTaskTypeAndDifficulty(TaskType taskType, String difficulty);
}
