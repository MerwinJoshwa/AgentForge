package com.arena.controller;

import com.arena.dto.request.AgentInferRequest;
import com.arena.dto.request.CreateAgentRequest;
import com.arena.dto.response.AgentResponse;
import com.arena.dto.response.ApiResponse;
import com.arena.model.Agent;
import com.arena.service.AgentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/agents")
@RequiredArgsConstructor
public class AgentController {

    private final AgentService agentService;

    @PostMapping
    public ResponseEntity<ApiResponse<AgentResponse>> createAgent(@Valid @RequestBody CreateAgentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Agent registered successfully", agentService.createAgent(req)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<AgentResponse>>> getAllAgents() {
        return ResponseEntity.ok(ApiResponse.ok(agentService.getAllAgents()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AgentResponse>> getAgent(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(agentService.getAgent(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<AgentResponse>> updateAgent(
            @PathVariable Long id, @Valid @RequestBody CreateAgentRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Agent updated", agentService.updateAgent(id, req)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteAgent(@PathVariable Long id) {
        agentService.deleteAgent(id);
        return ResponseEntity.ok(ApiResponse.ok("Agent deleted", null));
    }

    @PostMapping("/{id}/infer")
    public ResponseEntity<ApiResponse<String>> testInfer(
            @PathVariable Long id, @RequestBody AgentInferRequest req) {
        Agent agent = agentService.findById(id);
        String output = agentService.callAgentEndpoint(agent, req.getInput() != null ? req.getInput() : "");
        return ResponseEntity.ok(ApiResponse.ok("Inference complete", output));
    }
}
