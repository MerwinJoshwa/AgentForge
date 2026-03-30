package com.arena.service;

import com.arena.dto.response.*;
import com.arena.enums.EvaluationStatus;
import com.arena.model.Agent;
import com.arena.model.EvaluationSession;
import com.arena.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class DashboardService {

    private final AgentRepository agentRepo;
    private final TaskRepository taskRepo;
    private final EvaluationSessionRepository evalRepo;
    private final TrainingDataRepository trainingDataRepo;

    public DashboardResponse getOverview() {
        DashboardResponse r = new DashboardResponse();
        r.setTotalAgents(agentRepo.count());
        r.setTotalTasks(taskRepo.count());
        r.setTotalEvaluations(evalRepo.count());
        r.setTotalTrainingRecords(trainingDataRepo.count());
        r.setPlatformAvgScore(Math.round(evalRepo.findAll().stream()
                .filter(e -> e.getScore() != null)
                .mapToDouble(e -> e.getScore().doubleValue())
                .average().orElse(0.0) * 100.0) / 100.0);
        r.setLeaderboard(buildLeaderboard());
        r.setScoreByTaskType(scoreByTaskType());
        r.setRecentScoreTrend(recentTrend(20));
        return r;
    }

    public List<LeaderboardEntry> buildLeaderboard() {
        List<LeaderboardEntry> entries = new ArrayList<>();
        for (Agent agent : agentRepo.findAll()) {
            List<EvaluationSession> sessions = evalRepo.findByAgentIdOrderByCreatedAtDesc(agent.getId())
                    .stream().filter(s -> s.getScore() != null).collect(Collectors.toList());
            if (sessions.isEmpty()) continue;
            double avg = sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).average().orElse(0);
            LeaderboardEntry e = new LeaderboardEntry();
            e.setAgentId(agent.getId()); e.setAgentName(agent.getName()); e.setVersion(agent.getVersion());
            e.setTotalEvaluations((long) sessions.size());
            e.setAvgScore(Math.round(avg * 100.0) / 100.0);
            e.setBestScore(sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).max().orElse(0));
            e.setWorstScore(sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).min().orElse(0));
            entries.add(e);
        }
        entries.sort(Comparator.comparingDouble(LeaderboardEntry::getAvgScore).reversed());
        for (int i = 0; i < entries.size(); i++) entries.get(i).setRank(i + 1);
        return entries;
    }

    public List<ScoreDataPoint> getLearningCurve(Long agentId) {
        return evalRepo.findByAgentIdOrderByCreatedAtDesc(agentId).stream()
                .filter(s -> s.getScore() != null && s.getEvaluatedAt() != null)
                .sorted(Comparator.comparing(EvaluationSession::getEvaluatedAt))
                .map(s -> { ScoreDataPoint p = new ScoreDataPoint();
                    p.setTimestamp(s.getEvaluatedAt()); p.setScore(s.getScore().doubleValue());
                    p.setAgentName(s.getAgent() != null ? s.getAgent().getName() : null);
                    p.setTaskTitle(s.getTask() != null ? s.getTask().getTitle() : null); return p; })
                .collect(Collectors.toList());
    }

    public Map<String, Object> getAgentStats(Long agentId) {
        List<EvaluationSession> sessions = evalRepo.findByAgentIdOrderByCreatedAtDesc(agentId)
                .stream().filter(s -> s.getScore() != null).collect(Collectors.toList());
        if (sessions.isEmpty()) return Map.of("message", "No evaluations yet");
        double avg = sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).average().orElse(0);
        long passed = sessions.stream().filter(s -> s.getScore().doubleValue() >= 7.0).count();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("agentId", agentId);
        result.put("totalEvaluations", sessions.size());
        result.put("avgScore", Math.round(avg * 100.0) / 100.0);
        result.put("bestScore", sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).max().orElse(0));
        result.put("worstScore", sessions.stream().mapToDouble(s -> s.getScore().doubleValue()).min().orElse(0));
        result.put("passRate", Math.round((double) passed / sessions.size() * 100) + "%");
        result.put("scoreByTaskType", sessions.stream().filter(s -> s.getTask() != null)
                .collect(Collectors.groupingBy(s -> s.getTask().getTaskType().name(),
                        Collectors.averagingDouble(s -> s.getScore().doubleValue()))));
        result.put("recentScores", sessions.stream().limit(5).map(s -> s.getScore().doubleValue()).collect(Collectors.toList()));
        return result;
    }

    private Map<String, Double> scoreByTaskType() {
        return evalRepo.findAll().stream().filter(s -> s.getScore() != null && s.getTask() != null)
                .collect(Collectors.groupingBy(s -> s.getTask().getTaskType().name(),
                        Collectors.averagingDouble(s -> s.getScore().doubleValue())));
    }

    private List<ScoreDataPoint> recentTrend(int limit) {
        return evalRepo.findAll().stream()
                .filter(s -> s.getScore() != null && s.getEvaluatedAt() != null)
                .sorted(Comparator.comparing(EvaluationSession::getEvaluatedAt).reversed()).limit(limit)
                .map(s -> { ScoreDataPoint p = new ScoreDataPoint();
                    p.setTimestamp(s.getEvaluatedAt()); p.setScore(s.getScore().doubleValue());
                    p.setAgentName(s.getAgent() != null ? s.getAgent().getName() : null);
                    p.setTaskTitle(s.getTask() != null ? s.getTask().getTitle() : null); return p; })
                .sorted(Comparator.comparing(ScoreDataPoint::getTimestamp))
                .collect(Collectors.toList());
    }
}
