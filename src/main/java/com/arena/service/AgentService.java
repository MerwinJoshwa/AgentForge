package com.arena.service;

import com.arena.dto.request.CreateAgentRequest;
import com.arena.dto.response.AgentResponse;
import com.arena.enums.EvaluationStatus;
import com.arena.model.Agent;
import com.arena.repository.AgentRepository;
import com.arena.repository.EvaluationSessionRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class AgentService {

    private final AgentRepository agentRepository;
    private final EvaluationSessionRepository evalRepo;
    private final WebClient.Builder webClientBuilder;
    private final ObjectMapper objectMapper;

    public AgentResponse createAgent(CreateAgentRequest req) {
        Agent agent = new Agent();
        agent.setName(req.getName());
        agent.setDescription(req.getDescription());
        agent.setEndpointUrl(req.getEndpointUrl());
        agent.setAgentType(req.getAgentType());
        agent.setStatus("ACTIVE");
        agent.setVersion("v1");
        agent = agentRepository.save(agent);
        log.info("Created agent: {} (id={})", agent.getName(), agent.getId());
        return toResponse(agent);
    }

    public List<AgentResponse> getAllAgents() {
        return agentRepository.findAll().stream().map(this::toResponseWithStats).collect(Collectors.toList());
    }

    public AgentResponse getAgent(Long id) {
        return toResponseWithStats(findById(id));
    }

    public AgentResponse updateAgent(Long id, CreateAgentRequest req) {
        Agent agent = findById(id);
        agent.setName(req.getName());
        agent.setDescription(req.getDescription());
        agent.setEndpointUrl(req.getEndpointUrl());
        agent.setAgentType(req.getAgentType());
        return toResponse(agentRepository.save(agent));
    }

    public void deleteAgent(Long id) {
        agentRepository.deleteById(id);
        log.info("Deleted agent id={}", id);
    }

    public String callAgentEndpoint(Agent agent, String input) {
        String url = agent.getEndpointUrl();
        if (url == null || url.isBlank()) {
            throw new RuntimeException("Agent '" + agent.getName() + "' has no endpoint URL configured.");
        }
        log.info("Calling agent '{}' at {}", agent.getName(), url);
        try {
            String rawBody = webClientBuilder.build()
                    .post().uri(url)
                    .header("Content-Type", "application/json")
                    .bodyValue(Map.of("input", input))
                    .retrieve().bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(60)).block();

            if (rawBody == null || rawBody.isBlank()) return "";

            try {
                JsonNode node = objectMapper.readTree(rawBody);
                for (String field : new String[]{"output","response","text","answer","result","content"}) {
                    if (node.has(field) && !node.get(field).isNull()) {
                        return node.get(field).asText("").strip();
                    }
                }
                return rawBody;
            } catch (Exception e) {
                return rawBody.strip();
            }
        } catch (WebClientResponseException e) {
            throw new RuntimeException("Agent HTTP " + e.getStatusCode() + ": " + e.getResponseBodyAsString());
        } catch (Exception e) {
            throw new RuntimeException("Agent call failed: " + e.getMessage(), e);
        }
    }

    public Agent findById(Long id) {
        return agentRepository.findById(id).orElseThrow(() -> new RuntimeException("Agent not found: " + id));
    }

    public void bumpVersion(Agent agent) {
        String v = agent.getVersion();
        try { agent.setVersion("v" + (Integer.parseInt(v.replace("v","").trim()) + 1)); }
        catch (NumberFormatException e) { agent.setVersion(v + ".1"); }
        agentRepository.save(agent);
    }

    private AgentResponse toResponse(Agent a) {
        AgentResponse r = new AgentResponse();
        r.setId(a.getId()); r.setName(a.getName()); r.setDescription(a.getDescription());
        r.setEndpointUrl(a.getEndpointUrl()); r.setAgentType(a.getAgentType());
        r.setStatus(a.getStatus()); r.setVersion(a.getVersion()); r.setCreatedAt(a.getCreatedAt());
        return r;
    }

    private AgentResponse toResponseWithStats(Agent a) {
        Double avg   = evalRepo.avgScoreByAgentAndStatus(a.getId(), EvaluationStatus.COMPLETED);
        Long   count = evalRepo.countByAgentAndStatus(a.getId(), EvaluationStatus.COMPLETED);
        AgentResponse r = toResponse(a);
        r.setAvgScore(avg); r.setTotalEvaluations(count);
        return r;
    }
}
