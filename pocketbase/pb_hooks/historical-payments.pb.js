routerAdd(
	"POST",
	"/api/debt-detox/debts/{id}/historical-payments",
	(e) => {
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);

		let created = 0;
		e.app.runInTransaction((app) => {
			const debt = debts.owned(app, e.request.pathValue("id"), e.auth.id);
			created = debts.confirmHistory(app, debt, e.auth, dates.today(e));
		});
		return e.json(200, { created });
	},
	$apis.requireAuth("users"),
);
