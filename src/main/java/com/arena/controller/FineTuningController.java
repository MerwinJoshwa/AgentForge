package com.arena.controller;

import com.arena.dto.request.FineTuneRequest;
import com.arena.dto.response.ApiResponse;
import com.arena.dto.response.FineTuningJobResponse;
import com.arena.service.FineTuningService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fine-tuning")
@RequiredArgsConstructor
public class FineTuningController {

    private final FineTuningService fineTuningService;

    @PostMapping("/trigger")
    public ResponseEntity<ApiResponse<FineTuningJobResponse>> trigger(@Valid @RequestBody FineTuneRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Fine-tuning job created", fineTuningService.triggerFineTuning(req)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<FineTuningJobResponse>>> getAllJobs() {
        return ResponseEntity.ok(ApiResponse.ok(fineTuningService.getAllJobs()));
    }

    @GetMapping("/agent/{agentId}")
    public ResponseEntity<ApiResponse<List<FineTuningJobResponse>>> getJobsByAgent(@PathVariable Long agentId) {
        return ResponseEntity.ok(ApiResponse.ok(fineTuningService.getJobsByAgent(agentId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<FineTuningJobResponse>> getJob(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(fineTuningService.getJob(id)));
    }
}
