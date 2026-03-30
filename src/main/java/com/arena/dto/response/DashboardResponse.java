package com.arena.dto.response;

import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class DashboardResponse {
    private long totalAgents;
    private long totalTasks;
    private long totalEvaluations;
    private long totalTrainingRecords;
    private double platformAvgScore;
    private List<LeaderboardEntry> leaderboard;
    private Map<String, Double> scoreByTaskType;
    private List<ScoreDataPoint> recentScoreTrend;
}
