CREATE TABLE `changes` (
	`owner` text NOT NULL,
	`revision` integer NOT NULL,
	`happened` text NOT NULL,
	`payload` text NOT NULL,
	PRIMARY KEY(`owner`, `revision`)
);
