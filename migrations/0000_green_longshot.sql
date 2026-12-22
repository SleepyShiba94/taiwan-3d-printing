CREATE TABLE IF NOT EXISTS `models` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`creator_name` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`license` text NOT NULL,
	`test_printed` integer DEFAULT false NOT NULL,
	`rights_confirmed_at` integer NOT NULL,
	`filename` text NOT NULL,
	`declared_size` integer NOT NULL,
	`storage_key` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `models_owner_status_idx` ON `models` (`owner_id`,`status`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `models_created_idx` ON `models` (`created_at`);
