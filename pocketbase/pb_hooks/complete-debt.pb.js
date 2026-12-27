routerAdd(
	"POST",
	"/api/debt-detox/debts/{id}/complete",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);

		let debt = null;
		e.app.runInTransaction((app) => {
			debt = debts.owned(app, e.request.pathValue("id"), e.auth.id);
			const today = dates.today(e);
			const payments = plan.activePayments(app, debt);
			const planItems = plan.items(debt);

			// Registers only what is still owed: extra payments may already have
			// settled some installments, and counting them would pay them twice.
			for (const entry of planItems) {
				const state = plan.balance(debt, payments);
				const left = entry.isFinal
					? state.remaining
					: state.installmentsRemaining;
				const existing = payments.find(
					(payment) =>
						!payment.get("is_extra_payment") &&
						plan.periodOfPayment(payment) === entry.period,
				);
				if (left <= 0 || (existing && existing.get("paid"))) continue;
				plan.markPaid(app, debt, e.auth, {
					year: entry.year,
					month: entry.month,
					paidDate: today,
					payments,
					plan: planItems,
				});
			}

			if (!debt.getString("completed_at")) debt.set("completed_at", today);
			app.save(debt);
			collaboration.log(app, debt, e.auth, "debt_completed");
		});

		return e.json(200, { debt });
	},
	$apis.requireAuth("users"),
);
