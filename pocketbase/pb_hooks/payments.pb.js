routerAdd(
	"PUT",
	"/api/debt-detox/debts/{id}/payments/{year}/{month}",
	(e) => {
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);

		const data = new DynamicModel({
			actual_amount: -0,
			paid_date: "",
		});
		e.bindBody(data);

		const year = parseInt(e.request.pathValue("year"), 10);
		const month = parseInt(e.request.pathValue("month"), 10);
		if (!(year >= 2000 && year <= 9999 && month >= 1 && month <= 12)) {
			throw new BadRequestError("Invalid payment period");
		}

		let payment = null;
		let debt = null;
		e.app.runInTransaction((app) => {
			debt = debts.accessible(app, e.request.pathValue("id"), e.auth.id);
			payment = plan.markPaid(app, debt, e.auth, {
				year,
				month,
				amount: data.actual_amount,
				paidDate: dates.isDateOnly(data.paid_date)
					? data.paid_date
					: dates.today(e),
				payments: plan.activePayments(app, debt),
				action: "payment_marked",
			});
		});

		return e.json(200, { payment, debt });
	},
	$apis.requireAuth("users"),
);

// Registers several payments, from any of the user's debts, in one go. Overdue
// ones are dated on their due date.
routerAdd(
	"POST",
	"/api/debt-detox/payments/bulk",
	(e) => {
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);
		const MAX_ITEMS = 500;

		let body;
		try {
			body = JSON.parse(toString(e.request.body));
		} catch (_) {
			throw new BadRequestError("Invalid payments");
		}
		const requested = body && body.items;
		if (
			!Array.isArray(requested) ||
			!requested.length ||
			requested.length > MAX_ITEMS
		)
			throw new BadRequestError("Invalid payments");

		const today = dates.today(e);
		const byDebt = {};
		for (const entry of requested) {
			const id = String((entry && entry.debt_id) || "");
			if (!byDebt[id]) byDebt[id] = [];
			byDebt[id].push(
				dates.periodOf(
					parseInt(entry && entry.year, 10),
					parseInt(entry && entry.month, 10),
				),
			);
		}

		let marked = 0;
		e.app.runInTransaction((app) => {
			for (const id in byDebt) {
				const debt = debts.accessible(app, id, e.auth.id);
				const payments = plan.activePayments(app, debt);
				const planItems = plan.items(debt);
				for (const period of byDebt[id].sort()) {
					const entry = planItems.find((item) => item.period === period);
					if (!entry)
						throw new BadRequestError(
							"Payment period is outside the debt plan",
						);
					// Someone may have registered it since the list was loaded.
					if (
						payments.some(
							(payment) =>
								payment.get("paid") &&
								!payment.get("is_extra_payment") &&
								plan.periodOfPayment(payment) === period,
						)
					)
						continue;
					plan.markPaid(app, debt, e.auth, {
						year: entry.year,
						month: entry.month,
						paidDate: entry.date < today ? entry.date : today,
						payments,
						plan: planItems,
						action: "payment_marked",
					});
					marked += 1;
				}
			}
		});
		return e.json(200, { marked });
	},
	$apis.requireAuth("users"),
);

routerAdd(
	"POST",
	"/api/debt-detox/payments/{id}/unmark",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const paymentId = e.request.pathValue("id");
		let savedPayment = null;
		let savedDebt = null;

		e.app.runInTransaction((app) => {
			const payment = app.findRecordById("payments", paymentId);
			const debt = app.findRecordById("debts", payment.get("debt_id"));
			if (
				!collaboration.isMember(debt, e.auth.id) ||
				payment.getString("deleted") ||
				payment.get("is_extra_payment")
			) {
				throw new NotFoundError("Payment not found");
			}

			payment.set("paid", false);
			payment.set("paid_date", null);
			payment.set("actual_amount", null);
			collaboration.stamp(payment, debt, e.auth);
			app.save(payment);
			collaboration.log(
				app,
				debt,
				e.auth,
				"payment_unmarked",
				{ year: payment.get("year"), month: payment.get("month") },
			);

			// An unpaid installment means the debt is no longer complete.
			if (debt.getString("completed_at")) {
				debt.set("completed_at", null);
				app.save(debt);
			}

			savedPayment = payment;
			savedDebt = debt;
		});

		return e.json(200, { payment: savedPayment, debt: savedDebt });
	},
	$apis.requireAuth("users"),
);

routerAdd(
	"POST",
	"/api/debt-detox/payments/{id}/reactivate",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const dates = require(`${__hooks}/lib/dates.js`);
		const plan = require(`${__hooks}/lib/plan.js`);
		const { addMonthsToDateOnly } = dates;

		const paymentId = e.request.pathValue("id");
		let savedPayment = null;
		let savedDebt = null;
		e.app.runInTransaction((app) => {
			const payment = app.findRecordById("payments", paymentId);
			const debt = app.findRecordById("debts", payment.get("debt_id"));
			if (
				!collaboration.isMember(debt, e.auth.id) ||
				payment.getString("deleted") ||
				payment.get("is_extra_payment")
			) {
				throw new NotFoundError("Payment not found");
			}

			payment.set("paid", false);
			payment.set("paid_date", null);
			payment.set("actual_amount", null);
			collaboration.stamp(payment, debt, e.auth);
			app.save(payment);
			collaboration.log(
				app,
				debt,
				e.auth,
				"debt_reactivated",
				{ year: payment.get("year"), month: payment.get("month") },
			);

			// A separate final payment stays due at the original contract end;
			// otherwise the plan ends with the current last installment, which
			// extra payments may have moved earlier.
			const hasFinalPayment = (debt.get("final_payment") || 0) > 0;
			const paymentCount = hasFinalPayment
				? debt.get("original_number_of_payments") ||
					debt.get("number_of_payments")
				: debt.get("number_of_payments");
			const finalMonthOffset = paymentCount - 1 + (hasFinalPayment ? 1 : 0);
			const finalPeriod = dates.finalPaymentDate(debt).slice(0, 7);
			const finalIsPaid = plan
				.activePayments(app, debt)
				.some(
					(entry) =>
						entry.get("paid") &&
						!entry.get("is_extra_payment") &&
						plan.periodOfPayment(entry) === finalPeriod,
				);
			// Moving a final payment already made would leave it unrecognised.
			if (!finalIsPaid)
				debt.set(
					"final_payment_date",
					addMonthsToDateOnly(
						debt.getString("first_payment_date"),
						Math.max(finalMonthOffset, 0),
					),
				);
			debt.set("completed_at", null);
			app.save(debt);

			savedPayment = payment;
			savedDebt = debt;
		});

		return e.json(200, { payment: savedPayment, debt: savedDebt });
	},
	$apis.requireAuth("users"),
);

routerAdd(
	"PATCH",
	"/api/debt-detox/payments/{id}/amount",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const plan = require(`${__hooks}/lib/plan.js`);
		const data = new DynamicModel({ amount: -0 });
		e.bindBody(data);
		data.amount = plan.round(data.amount);
		if (!(data.amount > 0)) {
			throw new BadRequestError("Amount must be greater than zero");
		}

		const paymentId = e.request.pathValue("id");
		let savedPayment = null;
		e.app.runInTransaction((app) => {
			const payment = app.findRecordById("payments", paymentId);
			const debt = app.findRecordById("debts", payment.get("debt_id"));
			if (
				!collaboration.isMember(debt, e.auth.id) ||
				payment.getString("deleted") ||
				!payment.get("paid") ||
				(payment.get("is_extra_payment") &&
					debt.getString("user_id") !== e.auth.id)
			) {
				throw new NotFoundError("Payment not found");
			}

			if (payment.get("is_extra_payment")) {
				const others = plan
					.activePayments(app, debt)
					.filter((entry) => entry.id !== payment.id);
				if (data.amount > plan.balance(debt, others).remaining)
					throw new BadRequestError("Amount exceeds the remaining balance");
			}

			payment.set("actual_amount", data.amount);
			collaboration.stamp(payment, debt, e.auth);
			app.save(payment);
			collaboration.log(
				app,
				debt,
				e.auth,
				"amount_changed",
				{
					year: payment.get("year"),
					month: payment.get("month"),
					amount: data.amount,
				},
			);
			savedPayment = payment;
		});

		return e.json(200, { payment: savedPayment });
	},
	$apis.requireAuth("users"),
);

routerAdd(
	"DELETE",
	"/api/debt-detox/payments/{id}/extra",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const paymentId = e.request.pathValue("id");
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);
		let deletedAt = "";
		let planRestored = true;

		e.app.runInTransaction((app) => {
			const payment = app.findRecordById("payments", paymentId);
			const debt = debts.owned(app, payment.getString("debt_id"), e.auth.id);
			if (!payment.get("is_extra_payment")) {
				throw new NotFoundError("Extra payment not found");
			}

			deletedAt = payment.getString("deleted");
			if (!deletedAt) {
				const snapshot = JSON.parse(
					payment.getString("strategy_snapshot") || "null",
				);
				if (snapshot) {
					// Later strategies were computed on top of this one, so they
					// must be undone first to restore a consistent plan.
					const laterStrategies = app.findRecordsByFilter(
						"payments",
						"debt_id = {:debt} && is_extra_payment = true && deleted = null && strategy_snapshot != null && id != {:id} && created > {:created}",
						"",
						1,
						0,
						{
							debt: debt.id,
							id: payment.id,
							created: payment.getString("created"),
						},
					);
					if (laterStrategies.length > 0) {
						throw new BadRequestError(
							"Delete newer extra payments that changed the plan first",
						);
					}
					// A plan edited after this payment is the user's latest word.
					planRestored =
						!snapshot.result ||
						(snapshot.result.monthly_amount === debt.get("monthly_amount") &&
							snapshot.result.number_of_payments ===
								debt.get("number_of_payments"));
					if (planRestored) {
						debt.set("monthly_amount", snapshot.monthly_amount);
						debt.set("number_of_payments", snapshot.number_of_payments);
						debt.set("final_payment_date", snapshot.final_payment_date);
						app.save(debt);
					}
				}

				deletedAt = new Date().toISOString().replace("T", " ");
				payment.set("deleted", deletedAt);
				collaboration.stamp(payment, debt, e.auth);
				app.save(payment);
				if (
					debt.getString("completed_at") &&
					plan.balance(debt, plan.activePayments(app, debt)).remaining > 0
				) {
					debt.set("completed_at", null);
					app.save(debt);
				}
				collaboration.log(
					app,
					debt,
					e.auth,
					"extra_deleted",
					{ amount: payment.get("actual_amount") },
				);
			}
		});

		return e.json(200, { deleted: true, deletedAt, planRestored });
	},
	$apis.requireAuth("users"),
);
