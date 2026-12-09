CREATE TABLE `audit_logs` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`actor_type` text NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text NOT NULL,
	`details` text NOT NULL,
	`metadata` text,
	`created_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `audit_logs_org_env_idx` ON `audit_logs` (`organization_id`,`environment`);--> statement-breakpoint
CREATE INDEX `audit_logs_created_idx` ON `audit_logs` (`organization_id`,`environment`,`created_at`);--> statement-breakpoint
CREATE TABLE `customers` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`external_customer_id` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`lifetime_value` real DEFAULT 0 NOT NULL,
	`subscription_age_months` integer DEFAULT 0 NOT NULL,
	`preferred_payment_method` text NOT NULL,
	`preferred_payment_window` text DEFAULT '19:00-22:00' NOT NULL,
	`churn_score` real DEFAULT 0 NOT NULL,
	`customer_segment` text NOT NULL,
	`success_rate` real DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `customers_org_env_idx` ON `customers` (`organization_id`,`environment`);--> statement-breakpoint
CREATE UNIQUE INDEX `customers_org_external_idx` ON `customers` (`organization_id`,`environment`,`external_customer_id`);--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`organization_id` text NOT NULL,
	`role` text DEFAULT 'viewer' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `memberships_user_org_idx` ON `memberships` (`user_id`,`organization_id`);--> statement-breakpoint
CREATE INDEX `memberships_org_idx` ON `memberships` (`organization_id`);--> statement-breakpoint
CREATE TABLE `merchant_policies` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`maximum_retry_attempts` integer DEFAULT 3 NOT NULL,
	`maximum_contact_attempts` integer DEFAULT 3 NOT NULL,
	`automatic_recovery_limit` real DEFAULT 50000 NOT NULL,
	`high_value_approval_threshold` real DEFAULT 45000 NOT NULL,
	`allow_plan_downgrades` integer DEFAULT true NOT NULL,
	`allowed_actions` text NOT NULL,
	`blocked_actions` text NOT NULL,
	`require_approval_for_high_risk` integer DEFAULT true NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `merchant_policies_org_env_idx` ON `merchant_policies` (`organization_id`,`environment`);--> statement-breakpoint
CREATE TABLE `merchants` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`name` text NOT NULL,
	`razorpay_key_id` text,
	`environment` text NOT NULL,
	`connection_status` text NOT NULL,
	`webhook_configured` integer DEFAULT false NOT NULL,
	`last_webhook_received_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`),
	FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `merchants_org_env_idx` ON `merchants` (`organization_id`,`environment`);--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`razorpay_webhook_secret` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `organizations_slug_idx` ON `organizations` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `organizations_webhook_secret_idx` ON `organizations` (`razorpay_webhook_secret`);--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`external_payment_id` text NOT NULL,
	`external_order_id` text,
	`customer_id` text NOT NULL,
	`customer_name` text NOT NULL,
	`amount` real NOT NULL,
	`currency` text DEFAULT 'INR' NOT NULL,
	`status` text NOT NULL,
	`method` text NOT NULL,
	`failure_reason` text NOT NULL,
	`failure_code` text,
	`retry_count` integer DEFAULT 0 NOT NULL,
	`subscription_id` text,
	`plan_name` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `payments_org_env_idx` ON `payments` (`organization_id`,`environment`);--> statement-breakpoint
CREATE UNIQUE INDEX `payments_org_external_idx` ON `payments` (`organization_id`,`environment`,`external_payment_id`);--> statement-breakpoint
CREATE INDEX `payments_customer_idx` ON `payments` (`customer_id`);--> statement-breakpoint
CREATE TABLE `recovery_cases` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`payment_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`status` text NOT NULL,
	`diagnosis` text NOT NULL,
	`prediction` text NOT NULL,
	`customer_context` text NOT NULL,
	`strategy` text NOT NULL,
	`guardrail` text NOT NULL,
	`execution` text,
	`recovery_probability` real DEFAULT 0 NOT NULL,
	`expected_recovery_value` real DEFAULT 0 NOT NULL,
	`actual_recovered_amount` real,
	`is_demo_case` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `recovery_cases_org_env_idx` ON `recovery_cases` (`organization_id`,`environment`);--> statement-breakpoint
CREATE INDEX `recovery_cases_status_idx` ON `recovery_cases` (`organization_id`,`environment`,`status`);--> statement-breakpoint
CREATE INDEX `recovery_cases_payment_idx` ON `recovery_cases` (`payment_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`user_id` text NOT NULL,
	`organization_id` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_hash_idx` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `strategy_outcomes` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`recovery_case_id` text NOT NULL,
	`strategy` text NOT NULL,
	`customer_segment` text NOT NULL,
	`failure_type` text NOT NULL,
	`result` text NOT NULL,
	`recovered_amount` real DEFAULT 0 NOT NULL,
	`recovery_time_seconds` real DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE INDEX `strategy_outcomes_org_env_idx` ON `strategy_outcomes` (`organization_id`,`environment`);--> statement-breakpoint
CREATE INDEX `strategy_outcomes_strategy_idx` ON `strategy_outcomes` (`strategy`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `webhook_events` (
	`id` text NOT NULL,
	`organization_id` text NOT NULL,
	`environment` text NOT NULL,
	`external_event_id` text NOT NULL,
	`event_type` text NOT NULL,
	`payload` text NOT NULL,
	`signature_valid` integer NOT NULL,
	`processing_status` text NOT NULL,
	`received_at` text NOT NULL,
	`processed_at` text,
	`error` text,
	PRIMARY KEY(`organization_id`, `id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `webhook_events_org_event_idx` ON `webhook_events` (`organization_id`,`external_event_id`);--> statement-breakpoint
CREATE INDEX `webhook_events_received_idx` ON `webhook_events` (`organization_id`,`received_at`);