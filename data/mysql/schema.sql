-- CryptoWeb NTUA partial logical export: schema and known migration markers only.

-- Select a NEW empty MySQL database before executing this file.

-- Contains no exported application data. No database or table is dropped.

SET NAMES utf8mb4;

SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS;

SET FOREIGN_KEY_CHECKS=0;

CREATE TABLE `schema_migrations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `filename` varchar(255) NOT NULL,
  `executed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `filename` (`filename`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('user','admin') DEFAULT 'user',
  `is_active` tinyint(1) DEFAULT '1',
  `email_verified` tinyint(1) DEFAULT '0',
  `phone_verified` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `refresh_tokens` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `revoked` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  CONSTRAINT `fk_rt_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `security_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) DEFAULT NULL,
  `event_type` varchar(50) NOT NULL,
  `ip` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `metadata` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `ledger_block_height` int DEFAULT NULL,
  `ledger_block_hash` varchar(64) DEFAULT NULL,
  `ledger_commit_key` varchar(64) DEFAULT NULL,
  `ledger_item_idx` int DEFAULT NULL,
  `ledger_committed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user_time` (`user_id`,`created_at`),
  KEY `idx_event_time` (`event_type`,`created_at`),
  KEY `idx_security_logs_ledger` (`ledger_block_height`,`ledger_item_idx`),
  CONSTRAINT `fk_sl_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `kyc_applications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `level` enum('L1','L2') DEFAULT 'L1',
  `status` enum('NOT_SUBMITTED','PENDING','APPROVED','REJECTED') DEFAULT 'NOT_SUBMITTED',
  `full_name` varchar(255) DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `country` varchar(2) DEFAULT NULL,
  `doc_type` enum('PASSPORT') DEFAULT NULL,
  `doc_number_hash` varchar(255) DEFAULT NULL,
  `submitted_at` timestamp NULL DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `review_notes` text,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `doc_number_last4` varchar(4) DEFAULT NULL,
  `doc_number_enc` blob,
  `doc_number_iv` varbinary(12) DEFAULT NULL,
  `doc_number_tag` varbinary(16) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  UNIQUE KEY `uq_doc_hash` (`doc_number_hash`),
  CONSTRAINT `fk_ka_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `chk_kyc_required_when_submitted` CHECK (((`status` = _utf8mb4'NOT_SUBMITTED') or ((`full_name` is not null) and (`full_name` <> _utf8mb4'') and (`dob` is not null) and (`country` is not null) and (`country` <> _utf8mb4'') and (`doc_type` is not null) and (`doc_number_hash` is not null) and (`doc_number_hash` <> _utf8mb4'') and (`submitted_at` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `kyc_documents` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `kyc_application_id` bigint NOT NULL,
  `doc_side` enum('FRONT','BACK','SELFIE') NOT NULL,
  `storage_key` varchar(512) NOT NULL,
  `mime_type` varchar(100) NOT NULL,
  `file_size` int NOT NULL,
  `sha256` varchar(64) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ka` (`kyc_application_id`),
  CONSTRAINT `fk_kd_ka` FOREIGN KEY (`kyc_application_id`) REFERENCES `kyc_applications` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `user_devices` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `device_id` varchar(128) NOT NULL,
  `first_seen` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `user_agent` text,
  `last_ip` varchar(45) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_device` (`user_id`,`device_id`),
  KEY `idx_user_lastseen` (`user_id`,`last_seen`),
  CONSTRAINT `fk_ud_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `user_ip_history` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `ip` varchar(45) NOT NULL,
  `first_seen` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_ip` (`user_id`,`ip`),
  KEY `idx_user_ip_lastseen` (`user_id`,`last_seen`),
  CONSTRAINT `fk_uih_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `wallets` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `balance` decimal(18,2) NOT NULL DEFAULT '0.00',
  `currency` char(10) NOT NULL DEFAULT 'USDT',
  `status` enum('LOCKED','ACTIVE') NOT NULL DEFAULT 'LOCKED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wallet_user` (`user_id`),
  CONSTRAINT `fk_wallet_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `wallet_transactions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `type` enum('DEPOSIT','BUY','SELL','WITHDRAW','ADJUST') NOT NULL,
  `amount` decimal(18,2) NOT NULL,
  `balance_after` decimal(18,2) NOT NULL,
  `currency` char(10) NOT NULL DEFAULT 'USDT',
  `description` varchar(255) NOT NULL,
  `reference_id` varchar(64) DEFAULT NULL,
  `request_id` varchar(64) DEFAULT NULL,
  `actor_user_id` char(36) DEFAULT NULL,
  `actor_role` varchar(20) DEFAULT NULL,
  `actor_ip` varchar(45) DEFAULT NULL,
  `actor_user_agent` text,
  `actor_device_id` varchar(128) DEFAULT NULL,
  `ledger_block_height` int DEFAULT NULL,
  `ledger_block_hash` varchar(64) DEFAULT NULL,
  `ledger_commit_key` varchar(64) DEFAULT NULL,
  `ledger_item_idx` int DEFAULT NULL,
  `ledger_committed_at` timestamp NULL DEFAULT NULL,
  `status` enum('PENDING','CONFIRMED','REVERSED') NOT NULL DEFAULT 'CONFIRMED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wt_user_ref` (`user_id`,`reference_id`),
  UNIQUE KEY `uq_wallet_tx_request_id` (`request_id`),
  KEY `idx_wt_user_time` (`user_id`,`created_at`),
  KEY `idx_wt_ref` (`reference_id`),
  KEY `idx_wallet_tx_user_created` (`user_id`,`created_at`),
  KEY `idx_wallet_tx_ledger` (`ledger_block_height`,`ledger_item_idx`),
  CONSTRAINT `fk_wt_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `withdrawal_accounts` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `bank_name` varchar(100) NOT NULL,
  `account_number` varchar(50) NOT NULL,
  `iban` varchar(34) DEFAULT NULL,
  `bic` varchar(11) DEFAULT NULL,
  `ifsc_code` varchar(20) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_withdraw_user` (`user_id`),
  CONSTRAINT `fk_wa_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `wallet_transaction_lines` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `tx_id` bigint NOT NULL,
  `account` varchar(32) NOT NULL,
  `user_id` char(36) DEFAULT NULL,
  `currency` char(10) NOT NULL,
  `delta` decimal(18,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wtl_tx` (`tx_id`),
  KEY `idx_wtl_user_created` (`user_id`,`created_at`),
  CONSTRAINT `fk_wtl_tx` FOREIGN KEY (`tx_id`) REFERENCES `wallet_transactions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `portfolio_holdings` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `symbol` varchar(20) NOT NULL,
  `quantity` decimal(36,18) NOT NULL DEFAULT '0.000000000000000000',
  `avg_cost` decimal(18,8) NOT NULL DEFAULT '0.00000000',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hold_user_symbol` (`user_id`,`symbol`),
  KEY `idx_hold_user` (`user_id`),
  KEY `idx_hold_symbol` (`symbol`),
  CONSTRAINT `fk_hold_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `chk_hold_avg_nonneg` CHECK ((`avg_cost` >= 0)),
  CONSTRAINT `chk_hold_qty_nonneg` CHECK ((`quantity` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `trade_fills` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` char(36) NOT NULL,
  `side` enum('BUY','SELL') NOT NULL,
  `symbol` varchar(20) NOT NULL,
  `qty` decimal(36,18) NOT NULL,
  `price` decimal(18,8) NOT NULL,
  `gross_quote` decimal(18,2) NOT NULL,
  `fee_quote` decimal(18,2) NOT NULL DEFAULT '0.00',
  `net_quote` decimal(18,2) NOT NULL,
  `wallet_tx_id` bigint DEFAULT NULL,
  `reference_id` char(36) NOT NULL,
  `request_id` char(36) DEFAULT NULL,
  `status` enum('FILLED','REVERSED') NOT NULL DEFAULT 'FILLED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `ledger_block_height` int DEFAULT NULL,
  `ledger_item_idx` int DEFAULT NULL,
  `ledger_block_hash` varchar(64) DEFAULT NULL,
  `ledger_commit_key` varchar(64) DEFAULT NULL,
  `ledger_committed_at` timestamp NULL DEFAULT NULL,
  `reversed_at` timestamp NULL DEFAULT NULL,
  `reversed_by` char(36) DEFAULT NULL,
  `reversal_reference_id` varchar(64) DEFAULT NULL,
  `reversal_wallet_tx_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trade_user_ref` (`user_id`,`reference_id`),
  UNIQUE KEY `uq_trade_fills_reversal_reference_id` (`reversal_reference_id`),
  KEY `idx_trade_user_time` (`user_id`,`created_at`),
  KEY `idx_trade_symbol_time` (`symbol`,`created_at`),
  KEY `idx_trade_wallet_tx` (`wallet_tx_id`),
  KEY `idx_trade_ledger_ptr` (`ledger_block_height`,`ledger_item_idx`),
  KEY `idx_trade_ledger_height` (`ledger_block_height`),
  KEY `idx_trade_ledger_commit` (`ledger_commit_key`),
  KEY `idx_trade_fills_user_symbol_id` (`user_id`,`symbol`,`id`),
  CONSTRAINT `fk_trade_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_trade_wallet_tx` FOREIGN KEY (`wallet_tx_id`) REFERENCES `wallet_transactions` (`id`),
  CONSTRAINT `chk_trade_fee_nonneg` CHECK ((`fee_quote` >= 0)),
  CONSTRAINT `chk_trade_gross_nonneg` CHECK ((`gross_quote` >= 0)),
  CONSTRAINT `chk_trade_price_pos` CHECK ((`price` > 0)),
  CONSTRAINT `chk_trade_qty_pos` CHECK ((`qty` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `auth_sessions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `device_id` varchar(128) DEFAULT NULL,
  `ip` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `context_hash` char(64) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `started_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NULL DEFAULT NULL,
  `ended_at` timestamp NULL DEFAULT NULL,
  `ended_reason` varchar(64) DEFAULT NULL,
  `last_risk_score` int DEFAULT NULL,
  `last_action` enum('ALLOW','STEP_UP_REQUIRED','BLOCK_SENSITIVE') DEFAULT NULL,
  `last_scored_at` timestamp NULL DEFAULT NULL,
  `active_device_key` varchar(128) GENERATED ALWAYS AS (if(`is_active`,`device_id`,NULL)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_active_device` (`user_id`,`active_device_key`),
  KEY `idx_user_active` (`user_id`,`is_active`,`last_seen`),
  KEY `idx_session_exp` (`expires_at`),
  CONSTRAINT `fk_as_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `session_risk_scores` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `session_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `risk_score` int NOT NULL,
  `action` enum('ALLOW','STEP_UP_REQUIRED','BLOCK_SENSITIVE') NOT NULL,
  `rule_version` varchar(32) NOT NULL,
  `ml_version` varchar(32) DEFAULT NULL,
  `factors` json DEFAULT NULL,
  `ctx` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_session_time` (`session_id`,`created_at`),
  KEY `idx_user_time` (`user_id`,`created_at`),
  CONSTRAINT `fk_srs_session` FOREIGN KEY (`session_id`) REFERENCES `auth_sessions` (`id`),
  CONSTRAINT `fk_srs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `session_ml_anomaly_scores` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `session_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `intent` varchar(64) DEFAULT NULL,
  `anomaly_score` decimal(10,6) NOT NULL,
  `model_version` varchar(32) DEFAULT NULL,
  `features` json NOT NULL,
  `raw_response` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_smas_session_time` (`session_id`,`created_at`),
  KEY `idx_smas_user_time` (`user_id`,`created_at`),
  KEY `idx_smas_score_time` (`anomaly_score`,`created_at`),
  CONSTRAINT `fk_smas_session` FOREIGN KEY (`session_id`) REFERENCES `auth_sessions` (`id`),
  CONSTRAINT `fk_smas_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `v_user_wallet_transactions` AS select `wallet_transactions`.`id` AS `id`,`wallet_transactions`.`user_id` AS `user_id`,`wallet_transactions`.`type` AS `type`,`wallet_transactions`.`amount` AS `amount`,`wallet_transactions`.`balance_after` AS `balance_after`,`wallet_transactions`.`description` AS `description`,`wallet_transactions`.`reference_id` AS `reference_id`,`wallet_transactions`.`created_at` AS `created_at` from `wallet_transactions` where (`wallet_transactions`.`status` = 'CONFIRMED');

CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `v_admin_kyc_applications` AS select `u`.`id` AS `user_id`,`u`.`email` AS `email`,`u`.`phone` AS `phone`,`ka`.`level` AS `level`,`ka`.`status` AS `status`,`ka`.`full_name` AS `full_name`,`ka`.`dob` AS `dob`,`ka`.`country` AS `country`,`ka`.`doc_type` AS `doc_type`,`ka`.`doc_number_last4` AS `doc_number_last4`,`ka`.`submitted_at` AS `submitted_at`,`ka`.`reviewed_by` AS `reviewed_by`,`ka`.`review_notes` AS `review_notes`,`ka`.`updated_at` AS `updated_at` from (`kyc_applications` `ka` join `users` `u` on((`u`.`id` = `ka`.`user_id`)));

CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `v_portfolio_holdings` AS select `portfolio_holdings`.`id` AS `id`,`portfolio_holdings`.`user_id` AS `user_id`,`portfolio_holdings`.`symbol` AS `symbol`,`portfolio_holdings`.`quantity` AS `quantity`,`portfolio_holdings`.`avg_cost` AS `avg_cost`,`portfolio_holdings`.`created_at` AS `created_at`,`portfolio_holdings`.`updated_at` AS `updated_at` from `portfolio_holdings`;

CREATE ALGORITHM=UNDEFINED SQL SECURITY DEFINER VIEW `v_trade_fills` AS select `trade_fills`.`id` AS `id`,`trade_fills`.`user_id` AS `user_id`,`trade_fills`.`side` AS `side`,`trade_fills`.`symbol` AS `symbol`,`trade_fills`.`qty` AS `qty`,`trade_fills`.`price` AS `price`,`trade_fills`.`gross_quote` AS `gross_quote`,`trade_fills`.`fee_quote` AS `fee_quote`,`trade_fills`.`net_quote` AS `net_quote`,`trade_fills`.`wallet_tx_id` AS `wallet_tx_id`,`trade_fills`.`reference_id` AS `reference_id`,`trade_fills`.`request_id` AS `request_id`,`trade_fills`.`status` AS `status`,`trade_fills`.`created_at` AS `created_at`,`trade_fills`.`ledger_block_height` AS `ledger_block_height`,`trade_fills`.`ledger_item_idx` AS `ledger_item_idx`,`trade_fills`.`ledger_block_hash` AS `ledger_block_hash`,`trade_fills`.`ledger_commit_key` AS `ledger_commit_key`,`trade_fills`.`ledger_committed_at` AS `ledger_committed_at` from `trade_fills`;

SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;

-- Source-known migration names only; IDs and times are generated on restoration.

INSERT INTO schema_migrations (filename) VALUES
('001_init.sql'),
('002_security_tracking.sql'),
('003_phone_not_null.sql'),
('004_kyc_required.sql'),
('005_wallet.sql'),
('006_wallet_idempotency.sql'),
('007_admin_kyc_view.sql'),
('008_wallet_tx_schema.sql'),
('009_trading.sql'),
('010_trade_views_and_ledger_pointers.sql'),
('011_trade_fills_ledger_pointers.sql'),
('012_trade_reversal_hardening.sql'),
('013_sessions_and_risk_scoring.sql'),
('014_stagec_ml_anomaly_scores.sql'),
('015_withdrawal_accounts_ifsc.sql'),
('016_kyc_doc_number_encrypt.sql');
