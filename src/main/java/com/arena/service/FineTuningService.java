package com.arena.service;

import com.arena.dto.request.FineTuneRequest;
import com.arena.dto.response.FineTuningJobResponse;
import com.arena.enums.FineTuningStatus;
import com.arena.model.Agent;
import com.arena.model.FineTuningJob;
import com.arena.repository.FineTuningJobRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class FineTuningService {

    private final FineTuningJobRepository jobRepo;
    private final AgentService agentService;
    private final DatasetBuilderService datasetBuilder;
    private final ObjectMapper objectMapper;

    @Value("${arena.learning.dataset-export-path:./exports}")
    private String exportPath;

    public FineTuningJobResponse triggerFineTuning(FineTuneRequest req) {
        Agent agent = agentService.findById(req.getAgentId());

        if (jobRepo.existsByAgentIdAndStatus(req.getAgentId(), FineTuningStatus.RUNNING)) {
            throw new RuntimeException("A fine-tuning job is already running for agent: " + agent.getName());
        }

        datasetBuilder.buildFromAgent(req.getAgentId());

        String datasetPath;
        try {
            datasetPath = datasetBuilder.exportDataset(req.getAgentId());
        } catch (IOException e) {
            throw new RuntimeException("Failed to export dataset: " + e.getMessage(), e);
        }

        long datasetSize = datasetBuilder.getDatasetByAgent(req.getAgentId()).size();

        ObjectNode args = objectMapper.createObjectNode();
        args.put("epochs", req.getEpochs());
        args.put("learning_rate", req.getLearningRate());
        args.put("method", req.getMethod());
        args.put("batch_size", req.getBatchSize());
        args.put("dataset_path", datasetPath);

        FineTuningJob job = new FineTuningJob();
        job.setAgent(agent);
        job.setDatasetSize((int) datasetSize);
        job.setStatus(FineTuningStatus.QUEUED);
        job.setTrainingArgs(args.toString());
        job = jobRepo.save(job);

        log.info("Fine-tuning job {} queued for agent '{}' with {} records", job.getId(), agent.getName(), datasetSize);

        if (Boolean.TRUE.equals(req.getExportOnly())) {
            job.setStatus(FineTuningStatus.COMPLETED);
            job.setCompletedAt(LocalDateTime.now());
            job.setModelPath(datasetPath + " (export only)");
            jobRepo.save(job);
        } else {
            runFineTuningAsync(job.getId(), datasetPath, req);
        }

        return toResponse(jobRepo.findById(job.getId()).orElse(job));
    }

    @Async
    public void runFineTuningAsync(Long jobId, String datasetPath, FineTuneRequest req) {
        FineTuningJob job = jobRepo.findById(jobId).orElseThrow();
        job.setStatus(FineTuningStatus.RUNNING);
        job.setStartedAt(LocalDateTime.now());
        jobRepo.save(job);

        try {
            String modelPath = exportPath + "/models/agent_" + job.getAgent().getId() + "_" + System.currentTimeMillis();
            String scriptPath = generateTrainingScript(datasetPath, modelPath, req);

            ProcessBuilder pb = new ProcessBuilder("python3", scriptPath);
            pb.redirectErrorStream(true);
            Process process = pb.start();
            String output = new String(process.getInputStream().readAllBytes());
            int exitCode = process.waitFor();

            if (exitCode == 0) {
                job.setStatus(FineTuningStatus.COMPLETED);
                job.setModelPath(modelPath);
                job.setCompletedAt(LocalDateTime.now());
                agentService.bumpVersion(job.getAgent());
                log.info("Fine-tuning completed for job {}", jobId);
            } else {
                job.setStatus(FineTuningStatus.FAILED);
                job.setErrorMessage("Exit code " + exitCode + ": " + output.substring(0, Math.min(400, output.length())));
                log.error("Fine-tuning failed for job {}: exit={}", jobId, exitCode);
            }
        } catch (Exception e) {
            log.error("Fine-tuning error for job {}: {}", jobId, e.getMessage());
            job.setStatus(FineTuningStatus.FAILED);
            job.setErrorMessage(e.getMessage());
        } finally {
            if (job.getCompletedAt() == null) job.setCompletedAt(LocalDateTime.now());
            jobRepo.save(job);
        }
    }

    private String generateTrainingScript(String datasetPath, String modelPath, FineTuneRequest req) throws IOException {
        java.nio.file.Path dir = java.nio.file.Paths.get(exportPath, "scripts");
        java.nio.file.Files.createDirectories(dir);
        String scriptPath = dir + "/finetune_" + System.currentTimeMillis() + ".py";

        String script =
            "#!/usr/bin/env python3\n"
            + "import json, os\n"
            + "from datasets import Dataset\n"
            + "from transformers import AutoTokenizer, AutoModelForCausalLM, TrainingArguments, Trainer, DataCollatorForSeq2Seq\n"
            + "try:\n"
            + "    from peft import LoraConfig, get_peft_model, TaskType; USE_LORA=True\n"
            + "except: USE_LORA=False\n\n"
            + "DATASET_PATH=\"" + datasetPath + "\"\n"
            + "MODEL_NAME=\"distilgpt2\"\n"
            + "OUTPUT_DIR=\"" + modelPath + "\"\n"
            + "EPOCHS=" + req.getEpochs() + "\n"
            + "LR=" + req.getLearningRate() + "\n"
            + "BATCH_SIZE=" + req.getBatchSize() + "\n\n"
            + "records=[]\n"
            + "with open(DATASET_PATH) as f:\n"
            + "    for line in f:\n"
            + "        obj=json.loads(line.strip())\n"
            + "        records.append({'text': obj['prompt']+'\\n\\n### Response:\\n'+obj['completion']})\n"
            + "dataset=Dataset.from_list(records)\n"
            + "tokenizer=AutoTokenizer.from_pretrained(MODEL_NAME)\n"
            + "tokenizer.pad_token=tokenizer.eos_token\n"
            + "model=AutoModelForCausalLM.from_pretrained(MODEL_NAME)\n"
            + "if USE_LORA and '" + req.getMethod() + "'=='LoRA':\n"
            + "    from peft import LoraConfig,get_peft_model,TaskType\n"
            + "    model=get_peft_model(model,LoraConfig(task_type=TaskType.CAUSAL_LM,r=16,lora_alpha=32,lora_dropout=0.05,bias='none'))\n"
            + "def tok(e):\n"
            + "    t=tokenizer(e['text'],truncation=True,max_length=512,padding='max_length')\n"
            + "    t['labels']=t['input_ids'].copy(); return t\n"
            + "tok_ds=dataset.map(tok)\n"
            + "args=TrainingArguments(output_dir=OUTPUT_DIR,num_train_epochs=EPOCHS,per_device_train_batch_size=BATCH_SIZE,learning_rate=LR,logging_steps=10,save_total_limit=2,fp16=False,report_to='none',overwrite_output_dir=True)\n"
            + "Trainer(model=model,args=args,train_dataset=tok_ds,tokenizer=tokenizer,data_collator=DataCollatorForSeq2Seq(tokenizer,model=model,padding=True)).train()\n"
            + "model.save_pretrained(OUTPUT_DIR); tokenizer.save_pretrained(OUTPUT_DIR)\n"
            + "print('[Arena] Fine-tuning COMPLETE!')\n";

        java.nio.file.Files.writeString(java.nio.file.Path.of(scriptPath), script);
        return scriptPath;
    }

    public List<FineTuningJobResponse> getJobsByAgent(Long agentId) {
        return jobRepo.findByAgentIdOrderByCreatedAtDesc(agentId).stream().map(this::toResponse).collect(Collectors.toList());
    }

    public FineTuningJobResponse getJob(Long id) {
        return toResponse(jobRepo.findById(id).orElseThrow(() -> new RuntimeException("Job not found: " + id)));
    }

    public List<FineTuningJobResponse> getAllJobs() {
        return jobRepo.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    private FineTuningJobResponse toResponse(FineTuningJob j) {
        FineTuningJobResponse r = new FineTuningJobResponse();
        r.setId(j.getId());
        r.setAgentId(j.getAgent() != null ? j.getAgent().getId() : null);
        r.setAgentName(j.getAgent() != null ? j.getAgent().getName() : null);
        r.setDatasetSize(j.getDatasetSize());
        r.setStatus(j.getStatus());
        r.setModelPath(j.getModelPath());
        r.setTrainingArgs(j.getTrainingArgs());
        r.setErrorMessage(j.getErrorMessage());
        r.setStartedAt(j.getStartedAt());
        r.setCompletedAt(j.getCompletedAt());
        r.setCreatedAt(j.getCreatedAt());
        return r;
    }
}
