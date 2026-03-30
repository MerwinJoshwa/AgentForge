package com.arena.controller;

import com.arena.dto.request.EvaluateRequest;
import com.arena.dto.response.ApiResponse;
import com.arena.dto.response.EvaluationResponse;
import com.arena.service.DatasetBuilderService;
import com.arena.service.EvaluationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/evaluate")
@RequiredArgsConstructor
public class EvaluationController {

    private final EvaluationService evalService;
    private final DatasetBuilderService datasetBuilder;

    @PostMapping
    public ResponseEntity<ApiResponse<EvaluationResponse>> evaluate(@Valid @RequestBody EvaluateRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Evaluation complete", evalService.evaluate(req)));
    }

    @PostMapping("/batch")
    public ResponseEntity<ApiResponse<List<EvaluationResponse>>> evaluateBatch(@RequestBody Map<String, Object> body) {
        Long agentId = Long.valueOf(body.get("agentId").toString());
        @SuppressWarnings("unchecked")
        List<Integer> rawIds = (List<Integer>) body.get("taskIds");
        List<Long> taskIds = rawIds.stream().map(Long::valueOf).toList();
        List<EvaluationResponse> results = evalService.evaluateBatch(agentId, taskIds);
        datasetBuilder.buildFromAgent(agentId);
        return ResponseEntity.ok(ApiResponse.ok("Batch complete: " + results.size() + " evaluations", results));
    }

    @GetMapping("/agent/{agentId}")
    public ResponseEntity<ApiResponse<List<EvaluationResponse>>> getByAgent(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(evalService.getSessionsByAgent(agentId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<EvaluationResponse>> getSession(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(evalService.getSession(id)));
    }
}
