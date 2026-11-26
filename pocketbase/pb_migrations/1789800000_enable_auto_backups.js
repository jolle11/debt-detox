/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const settings = app.settings();
		settings.backups.cron = "0 3 * * *";
		settings.backups.cronMaxKeep = 7;
		app.save(settings);
	},
	(app) => {
		const settings = app.settings();
		settings.backups.cron = "";
		settings.backups.cronMaxKeep = 3;
		app.save(settings);
	},
);
