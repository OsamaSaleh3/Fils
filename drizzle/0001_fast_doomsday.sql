CREATE TABLE `goal_deposits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`goal_id` integer NOT NULL,
	`amount_fils` integer NOT NULL,
	`transaction_id` integer NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `deposit_tx_idx` ON `goal_deposits` (`transaction_id`);--> statement-breakpoint
CREATE INDEX `deposit_goal_idx` ON `goal_deposits` (`goal_id`);--> statement-breakpoint
ALTER TABLE `goals` ADD `monthly_fils` integer;