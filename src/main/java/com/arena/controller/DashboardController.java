package com.arena.controller;

import com.arena.dto.response.*;
import com.arena.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<DashboardResponse>> getOverview() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getOverview()));
    }

    @GetMapping("/leaderboard")
    public ResponseEntity<ApiResponse<List<LeaderboardEntry>>> getLeaderboard() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.buildLeaderboard()));
    }

    @GetMapping("/learning-curve/{agentId}")
    public ResponseEntity<ApiResponse<List<ScoreDataPoint>>> getLearningCurve(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getLearningCurve(agentId)));
    }

    @GetMapping("/agent/{agentId}/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAgentStats(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getAgentStats(agentId)));
    }
}
