package com.arena.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;

@Component
@Slf4j
@RequiredArgsConstructor
public class GeminiClient {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    @Value("${gemini.api.max-tokens:4096}")
    private int maxTokens;

    @Value("${gemini.api.temperature:0.3}")
    private double temperature;

    private final WebClient.Builder webClientBuilder;
    private final ObjectMapper objectMapper;

    public String generate(String systemPrompt, String userPrompt) {
        try {
            ObjectNode body = objectMapper.createObjectNode();

            ObjectNode sysInstruction = objectMapper.createObjectNode();
            ArrayNode sysParts = objectMapper.createArrayNode();
            ObjectNode sysPart = objectMapper.createObjectNode();
            sysPart.put("text", systemPrompt);
            sysParts.add(sysPart);
            sysInstruction.set("parts", sysParts);
            body.set("systemInstruction", sysInstruction);

            ArrayNode contents = objectMapper.createArrayNode();
            ObjectNode msg = objectMapper.createObjectNode();
            msg.put("role", "user");
            ArrayNode parts = objectMapper.createArrayNode();
            ObjectNode part = objectMapper.createObjectNode();
            part.put("text", userPrompt);
            parts.add(part);
            msg.set("parts", parts);
            contents.add(msg);
            body.set("contents", contents);

            ObjectNode genConfig = objectMapper.createObjectNode();
            genConfig.put("temperature", temperature);
            genConfig.put("maxOutputTokens", maxTokens);
            body.set("generationConfig", genConfig);

            String fullUrl = apiUrl + "?key=" + apiKey;

            String rawResponse = webClientBuilder.build()
                    .post()
                    .uri(fullUrl)
                    .header("Content-Type", "application/json")
                    .bodyValue(body.toString())
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(60))
                    .block();

            JsonNode root = objectMapper.readTree(rawResponse);
            String result = root.path("candidates")
                    .path(0).path("content").path("parts").path(0).path("text").asText("");

            log.debug("Gemini response length: {} chars", result.length());
            return result;

        } catch (Exception e) {
            log.error("Gemini API call failed: {}", e.getMessage());
            throw new RuntimeException("Gemini API error: " + e.getMessage(), e);
        }
    }

    public String generate(String userPrompt) {
        return generate("You are a helpful AI assistant.", userPrompt);
    }
}
