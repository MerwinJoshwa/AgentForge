package com.arena.controller;

import com.arena.dto.response.ApiResponse;
import com.arena.service.DatasetBuilderService;
import com.arena.service.LearningEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/learn")
@RequiredArgsConstructor
public class LearningController {

    private final LearningEngineService learningEngine;
    private final DatasetBuilderService datasetBuilder;

    @PostMapping("/rag/{agentId}")
    public ResponseEntity<ApiResponse<String>> buildRagPrompt(
            @PathVariable Long agentId, @RequestBody Map<String, String> body) {
        String enhanced = learningEngine.buildEnhancedPrompt(agentId, body.getOrDefault("input", ""));
        return ResponseEntity.ok(ApiResponse.ok("RAG-enhanced prompt ready", enhanced));
    }

    @PostMapping("/optimize/{agentId}")
    public ResponseEntity<ApiResponse<String>> optimizePrompt(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok("Prompt optimized", learningEngine.optimizeSystemPrompt(agentId)));
    }

    @GetMapping("/prompt/{agentId}")
    public ResponseEntity<ApiResponse<String>> getActivePrompt(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(learningEngine.getActiveSystemPrompt(agentId).orElse("No prompt set.")));
    }

    @GetMapping("/weakness/{agentId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getWeakness(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(learningEngine.getWeaknessAnalysis(agentId)));
    }

    @PostMapping("/build-dataset/{agentId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> buildDataset(@PathVariable Long agentId) {
        var records = datasetBuilder.buildFromAgent(agentId);
        return ResponseEntity.ok(ApiResponse.ok("Dataset built",
                Map.of("newRecords", records.size(), "totalUnexported", datasetBuilder.countUnexported(agentId))));
    }

    @PostMapping("/export/{agentId}")
    public ResponseEntity<ApiResponse<String>> exportDataset(@PathVariable Long agentId) {
        try {
            return ResponseEntity.ok(ApiResponse.ok("Exported", datasetBuilder.exportDataset(agentId)));
        } catch (IOException e) { throw new RuntimeException("Export failed: " + e.getMessage()); }
    }

    @PostMapping("/export-openai/{agentId}")
    public ResponseEntity<ApiResponse<String>> exportOpenAI(@PathVariable Long agentId) {
        try {
            return ResponseEntity.ok(ApiResponse.ok("OpenAI format exported", datasetBuilder.exportOpenAIFormat(agentId)));
        } catch (IOException e) { throw new RuntimeException("Export failed: " + e.getMessage()); }
    }

    @GetMapping("/dataset/{agentId}")
    public ResponseEntity<ApiResponse<List<?>>> getDataset(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(datasetBuilder.getDatasetByAgent(agentId)));
    }
}
