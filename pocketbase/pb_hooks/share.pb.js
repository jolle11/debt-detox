// Public links. These routes are the only way in with a share token, and they
// answer with nothing but what the owner chose to show.
routerAdd("GET", "/api/debt-detox/share/debt", (e) => {
	const dates = require(`${__hooks}/lib/dates.js`);
	const plan = require(`${__hooks}/lib/plan.js`);
	const share = require(`${__hooks}/lib/share.js`);

	const link = share.findLink(e, "shared_debts");
	const debt = e.app.findRecordById("debts", link.getString("debt_id"));
	if (debt.getString("deleted")) throw new NotFoundError("Link not found");
	const show = {
		amounts: link.getBool("show_amounts"),
		entity: link.getBool("show_entity"),
		dates: link.getBool("show_dates"),
	};
	const payments = plan.activePayments(e.app, debt);
	const today = dates.today(e);
	const completed = !!debt.getString("completed_at");
	const summary = share.summarize(debt, payments);
	const paidByPeriod = {};
	for (const payment of payments)
		if (payment.get("paid") && !payment.get("is_extra_payment"))
			paidByPeriod[plan.periodOfPayment(payment)] = payment;

	// Extra payments settle installments from the end, as in the app.
	const balance = plan.balance(debt, payments);
	let installmentsLeft = balance.installmentsRemaining;
	const amountDue = (entry) => {
		if (completed) return 0;
		const amount = plan.round(
			Math.min(
				entry.amount,
				entry.isFinal ? balance.remaining : installmentsLeft,
			),
		);
		if (!entry.isFinal) installmentsLeft = plan.round(installmentsLeft - amount);
		return amount;
	};

	const result = {
		name: debt.getString("name"),
		currency: share.owner(e.app, link).getString("currency"),
		show,
		completed,
		progress: summary.progress,
		installments: plan.items(debt).map((entry) => {
			const payment = paidByPeriod[entry.period];
			const due = payment ? 0 : amountDue(entry);
			const row = {
				is_final: entry.isFinal,
				status: payment
					? "paid"
					: !due
						? "settled"
						: entry.date < today
							? "overdue"
							: "pending",
			};
			if (show.dates) {
				row.period = entry.period;
				if (payment) row.paid_date = payment.getString("paid_date");
			}
			if (show.amounts) {
				row.planned = payment ? payment.get("planned_amount") : due;
				if (payment) row.actual = plan.paidAmount(payment);
			}
			return row;
		}),
		extras: payments
			.filter(
				(payment) => payment.get("paid") && payment.get("is_extra_payment"),
			)
			.map((payment) => {
				const row = {};
				if (show.dates) row.paid_date = payment.getString("paid_date");
				if (show.amounts) row.amount = plan.paidAmount(payment);
				return row;
			}),
	};
	if (show.entity) result.entity = debt.getString("entity");
	if (show.dates) {
		result.first_payment_date = debt.getString("first_payment_date");
		result.final_payment_date = debt.getString("final_payment_date");
	}
	if (show.amounts)
		result.amounts = {
			total: summary.total,
			paid: summary.paid,
			remaining: summary.remaining,
			monthly: debt.get("monthly_amount"),
			down_payment: debt.get("down_payment"),
			final_payment: debt.get("final_payment"),
		};
	return e.json(200, result);
});

routerAdd("GET", "/api/debt-detox/share/profile", (e) => {
	const plan = require(`${__hooks}/lib/plan.js`);
	const share = require(`${__hooks}/lib/share.js`);

	const link = share.findLink(e, "shared_profiles");
	const owner = share.owner(e.app, link);
	const show = {
		amounts: link.getBool("show_amounts"),
		debt_list: link.getBool("show_debt_list"),
		completed: link.getBool("show_completed"),
	};
	const payments = {};
	for (const payment of e.app.findRecordsByFilter(
		"payments",
		"debt_id.user_id = {:user} && debt_id.deleted = null && deleted = null",
		"",
		0,
		0,
		{ user: owner.id },
	)) {
		const id = payment.getString("debt_id");
		if (!payments[id]) payments[id] = [];
		payments[id].push(payment);
	}

	const active = [];
	const completed = [];
	for (const debt of e.app.findRecordsByFilter(
		"debts",
		"user_id = {:user} && deleted = null",
		"-created",
		0,
		0,
		{ user: owner.id },
	)) {
		const summary = share.summarize(debt, payments[debt.id] || []);
		const part = plan.shares(debt, owner.id);
		(debt.getString("completed_at") ? completed : active).push({
			name: debt.getString("name"),
			entity: debt.getString("entity"),
			progress: summary.progress,
			total: plan.round(summary.total * part.total),
			remaining: plan.round(summary.remaining * part.total),
			monthly: plan.round(debt.get("monthly_amount") * part.monthly),
		});
	}

	const sum = (list, name) =>
		plan.round(list.reduce((total, entry) => total + entry[name], 0));
	const listed = (entry) => {
		const row = {
			name: entry.name,
			entity: entry.entity,
			progress: entry.progress,
		};
		if (show.amounts)
			for (const name of ["total", "remaining", "monthly"])
				row[name] = entry[name];
		return row;
	};
	const result = {
		name: owner.getString("name"),
		currency: owner.getString("currency"),
		show,
		active_count: active.length,
		average_progress: active.length
			? Math.round(
					active.reduce((total, entry) => total + entry.progress.percentage, 0) /
						active.length,
				)
			: 0,
	};
	if (show.completed) result.completed_count = completed.length;
	if (show.amounts) {
		const total = sum(active, "total");
		const remaining = sum(active, "remaining");
		result.amounts = {
			total,
			remaining,
			paid: plan.round(total - remaining),
			monthly: sum(active, "monthly"),
		};
		if (show.completed) result.amounts.completed = sum(completed, "total");
	}
	if (show.debt_list) {
		result.active = active.map(listed);
		if (show.completed) result.completed = completed.map(listed);
	}
	return e.json(200, result);
});
