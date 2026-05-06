// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';

const m0000 = `CREATE TABLE \`alarms\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`task_id\` text NOT NULL,
	\`trigger_at\` text NOT NULL,
	\`label\` text,
	FOREIGN KEY (\`task_id\`) REFERENCES \`tasks\`(\`id\`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE \`categories\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`name\` text NOT NULL,
	\`color\` text DEFAULT '#6366f1' NOT NULL,
	\`icon\` text DEFAULT 'folder',
	\`sort_order\` integer DEFAULT 0,
	\`created_at\` text
);
--> statement-breakpoint
CREATE TABLE \`settings\` (
	\`key\` text PRIMARY KEY NOT NULL,
	\`value\` text
);
--> statement-breakpoint
CREATE TABLE \`sub_tasks\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`task_id\` text NOT NULL,
	\`title\` text NOT NULL,
	\`is_completed\` integer DEFAULT false,
	\`sort_order\` integer DEFAULT 0,
	FOREIGN KEY (\`task_id\`) REFERENCES \`tasks\`(\`id\`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE \`tasks\` (
	\`id\` text PRIMARY KEY NOT NULL,
	\`title\` text NOT NULL,
	\`note\` text,
	\`category_id\` text,
	\`due_date\` text,
	\`priority\` text DEFAULT 'none',
	\`is_completed\` integer DEFAULT false,
	\`completed_at\` text,
	\`repeat_rule\` text,
	\`tags\` text,
	\`deleted_at\` text,
	\`created_at\` text,
	\`updated_at\` text,
	FOREIGN KEY (\`category_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE no action
);`;

export default {
  journal,
  migrations: {
    m0000,
  },
};
