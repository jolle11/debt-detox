routerAdd(
	"PATCH",
	"/api/debt-detox/debts/{id}",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);

		const data = new DynamicModel({
			...debts.defaults,
			correct_total: false,
		});
		e.bindBody(data);
		debts.validate(data, false);
		const today = dates.today(e);

		let debt = null;
		e.app.runInTransaction((app) => {
			debt = debts.owned(app, e.request.pathValue("id"), e.auth.id);
			const payments = plan.activePayments(app, debt);
			const hasRecordedPayments = payments.some(
				(payment) => payment.get("paid") || payment.get("is_extra_payment"),
			);
			const hasStarted =
				debt.getString("first_payment_date").slice(0, 10) <= today;

			// Once started, the original plan sets the total owed. It only follows
			// the new figures when the user is fixing a mistake, not a new plan.
			if (data.correct_total || (!hasStarted && !hasRecordedPayments)) {
				if (
					data.correct_total &&
					payments.some(
						(payment) =>
							(payment.getString("strategy_snapshot") || "null") !== "null",
					)
				)
					throw new BadRequestError(
						"Delete the extra payments that changed the plan first",
					);
				debt.set("original_monthly_amount", data.monthly_amount);
				debt.set("original_number_of_payments", data.number_of_payments);
			} else {
				for (const name of ["monthly_amount", "number_of_payments"])
					if (!debt.get(`original_${name}`))
						debt.set(`original_${name}`, debt.get(name));
			}

			debt.set(
				"is_shared",
				collaboration.participants(debt).length ? true : data.is_shared,
			);
			debts.applyPlan(debt, data);
			// Older clients don't send the field; that must not switch it off.
			if (e.requestInfo().body.autopay !== undefined)
				debts.setAutopay(debt, data.autopay, today);

			const expectedAmounts = {};
			for (const entry of plan.items(debt))
				expectedAmounts[entry.period] = entry.amount;
			const deletedAt = new Date().toISOString();
			for (const payment of payments) {
				if (payment.get("is_extra_payment") || payment.get("paid")) continue;
				const expected = expectedAmounts[plan.periodOfPayment(payment)];
				if (expected !== undefined) payment.set("planned_amount", expected);
				else payment.set("deleted", deletedAt);
				app.save(payment);
			}

			app.save(debt);
			collaboration.log(app, debt, e.auth, "debt_edited");
			if (data.invite_email.trim())
				collaboration.invite(app, debt, e.auth, data.invite_email);
			plan.runAutopay(app, debt, e.auth, today);
		});

		return e.json(200, { debt });
	},
	$apis.requireAuth("users"),
);
