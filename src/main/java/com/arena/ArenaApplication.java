package com.arena;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableAsync
public class ArenaApplication {
    public static void main(String[] args) {
        SpringApplication.run(ArenaApplication.class, args);
        System.out.println("""
            ╔══════════════════════════════════════════════════╗
            ║       AI AGENT TRAINING ARENA — RUNNING          ║
            ║                                                   ║
            ║  📡  http://localhost:8080                        ║
            ║  📋  API Endpoints:                               ║
            ║      POST  /api/agents          Register agent    ║
            ║      GET   /api/agents          List agents       ║
            ║      POST  /api/tasks/generate  AI task gen       ║
            ║      POST  /api/evaluate        Evaluate agent    ║
            ║      POST  /api/evaluate/batch  Batch eval        ║
            ║      POST  /api/learn/optimize  Optimize prompt   ║
            ║      POST  /api/fine-tuning/trigger  Fine-tune    ║
            ║      GET   /api/dashboard/overview  Dashboard     ║
            ║      GET   /api/dashboard/leaderboard  Rankings   ║
            ╚══════════════════════════════════════════════════╝
            """);
    }
}
