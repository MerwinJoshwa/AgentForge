-- ============================================================
-- AI Agent Training Arena — MySQL Schema V1
-- ============================================================

CREATE TABLE IF NOT EXISTS agents (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    description  TEXT,
    endpoint_url VARCHAR(500),
    agent_type   VARCHAR(50)  NOT NULL DEFAULT 'API',
    status       VARCHAR(30)  NOT NULL DEFAULT 'ACTIVE',
    version      VARCHAR(20)  NOT NULL DEFAULT 'v1',
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    task_type       VARCHAR(50)  NOT NULL,
    difficulty      VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM',
    input_data      TEXT         NOT NULL,
    expected_output TEXT,
    max_score       INT          NOT NULL DEFAULT 10,
    metadata        JSON,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evaluation_sessions (
    id             BIGINT          AUTO_INCREMENT PRIMARY KEY,
    agent_id       BIGINT          NOT NULL,
    task_id        BIGINT          NOT NULL,
    agent_output   TEXT,
    score          DECIMAL(4,2),
    mistakes       TEXT,
    correct_answer TEXT,
    suggestions    TEXT,
    raw_feedback   TEXT,
    status         VARCHAR(30)     NOT NULL DEFAULT 'PENDING',
    evaluated_at   DATETIME,
    created_at     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id)  REFERENCES tasks(id)  ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS training_data (
    id            BIGINT       AUTO_INCREMENT PRIMARY KEY,
    session_id    BIGINT       NULL,
    prompt        TEXT         NOT NULL,
    completion    TEXT         NOT NULL,
    data_type     VARCHAR(30)  NOT NULL DEFAULT 'STANDARD',
    quality_score DECIMAL(4,2),
    exported      TINYINT(1)   NOT NULL DEFAULT 0,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES evaluation_sessions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS system_prompts (
    id         BIGINT       AUTO_INCREMENT PRIMARY KEY,
    agent_id   BIGINT       NOT NULL,
    content    TEXT         NOT NULL,
    version    INT          NOT NULL DEFAULT 1,
    is_active  TINYINT(1)   NOT NULL DEFAULT 1,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS fine_tuning_jobs (
    id             BIGINT       AUTO_INCREMENT PRIMARY KEY,
    agent_id       BIGINT       NOT NULL,
    dataset_size   INT,
    status         VARCHAR(30)  NOT NULL DEFAULT 'QUEUED',
    model_path     VARCHAR(500),
    training_args  JSON,
    started_at     DATETIME,
    completed_at   DATETIME,
    error_message  TEXT,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_eval_agent  ON evaluation_sessions(agent_id);
CREATE INDEX idx_eval_task   ON evaluation_sessions(task_id);
CREATE INDEX idx_eval_status ON evaluation_sessions(status);
CREATE INDEX idx_td_exported ON training_data(exported);
CREATE INDEX idx_td_session  ON training_data(session_id);
CREATE INDEX idx_ft_agent    ON fine_tuning_jobs(agent_id);
CREATE INDEX idx_ft_status   ON fine_tuning_jobs(status);
