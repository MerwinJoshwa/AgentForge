package com.arena.scheduler;

import com.arena.dto.request.FineTuneRequest;
import com.arena.enums.FineTuningStatus;
import com.arena.model.Agent;
import com.arena.repository.AgentRepository;
import com.arena.repository.FineTuningJobRepository;
import com.arena.repository.TrainingDataRepository;
import com.arena.service.DatasetBuilderService;
import com.arena.service.FineTuningService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class TrainingScheduler {

    private final AgentRepository agentRepo;
    private final TrainingDataRepository trainingDataRepo;
    private final FineTuningJobRepository ftJobRepo;
    private final DatasetBuilderService datasetBuilder;
    private final FineTuningService fineTuningService;

    @Value("${arena.fine-tuning.trigger-threshold:50}")
    private int threshold;

    @Scheduled(fixedRateString = "3600000")
    public void autoTriggerFineTuning() {
        log.info("[Scheduler] Checking fine-tuning triggers...");
        for (Agent agent : agentRepo.findByStatus("ACTIVE")) {
            try {
                long unexported = trainingDataRepo.countUnexportedByAgent(agent.getId());
                boolean running = ftJobRepo.existsByAgentIdAndStatus(agent.getId(), FineTuningStatus.RUNNING);
                if (unexported >= threshold && !running) {
                    log.info("[Scheduler] Triggering fine-tune for '{}'", agent.getName());
                    FineTuneRequest req = new FineTuneRequest();
                    req.setAgentId(agent.getId()); req.setEpochs(3);
                    req.setLearningRate(2e-5); req.setMethod("LoRA");
                    req.setBatchSize(4); req.setExportOnly(false);
                    fineTuningService.triggerFineTuning(req);
                }
            } catch (Exception e) {
                log.error("[Scheduler] Error for '{}': {}", agent.getName(), e.getMessage());
            }
        }
    }

    @Scheduled(fixedRateString = "21600000")
    public void rebuildDatasets() {
        agentRepo.findByStatus("ACTIVE").forEach(agent -> {
            try {
                var built = datasetBuilder.buildFromAgent(agent.getId());
                if (!built.isEmpty()) log.info("[Scheduler] Built {} records for '{}'", built.size(), agent.getName());
            } catch (Exception e) {
                log.error("[Scheduler] Rebuild failed for '{}': {}", agent.getName(), e.getMessage());
            }
        });
    }
}
