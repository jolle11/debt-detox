routerAdd(
	"POST",
	"/api/debt-detox/debts/{id}/extra-payment",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);

		const data = new DynamicModel({
			amount: -0,
			strategy: "none",
		});
		e.bindBody(data);
		const amount = plan.round(data.amount);

		if (!(amount > 0)) {
			throw new BadRequestError("Amount must be greater than zero");
		}
		if (
			!["none", "reduce_amount", "reduce_installments"].includes(data.strategy)
		) {
			throw new BadRequestError("Invalid extra payment strategy");
		}

		let payment = null;
		let debt = null;
		e.app.runInTransaction((app) => {
			debt = debts.owned(app, e.request.pathValue("id"), e.auth.id);
			const state = plan.balance(debt, plan.activePayments(app, debt));
			if (debt.getString("completed_at") || amount > state.remaining)
				throw new BadRequestError("Amount exceeds the remaining balance");

			const today = dates.today(e);
			payment = new Record(app.findCollectionByNameOrId("payments"));
			payment.set("debt_id", debt.id);
			payment.set("month", parseInt(today.slice(5, 7), 10));
			payment.set("year", parseInt(today.slice(0, 4), 10));
			payment.set("planned_amount", 0);
			payment.set("actual_amount", amount);
			payment.set("paid", true);
			payment.set("paid_date", today);
			payment.set("is_extra_payment", true);

			if (amount === state.remaining) {
				// Nothing left to redistribute: the plan stays as it was.
				debt.set("completed_at", today);
				app.save(debt);
			} else if (data.strategy !== "none") {
				const before = {
					monthly_amount: debt.get("monthly_amount"),
					number_of_payments: debt.get("number_of_payments"),
					final_payment_date: debt.getString("final_payment_date"),
				};
				for (const name of ["monthly_amount", "number_of_payments"])
					if (!debt.get(`original_${name}`))
						debt.set(`original_${name}`, before[name]);

				// The separate final payment keeps its own amount, so only the
				// balance owed through monthly installments is redistributed.
				const left = Math.max(
					0,
					plan.round(state.installmentsRemaining - amount),
				);
				const pending = before.number_of_payments - state.paidInstallments;
				if (data.strategy === "reduce_amount" && left > 0) {
					// At least a cent: the installment can't be zero.
					if (pending > 0)
						debt.set(
							"monthly_amount",
							Math.max(0.01, plan.round(left / pending)),
						);
				} else {
					// Also when only the final payment is left to pay.
					const count = Math.max(
						1,
						state.paidInstallments +
							Math.ceil(plan.round(left / before.monthly_amount)),
					);
					debt.set("number_of_payments", count);
					debt.set(
						"final_payment_date",
						dates.addMonthsToDateOnly(
							debt.getString("first_payment_date"),
							count - (debt.get("final_payment") > 0 ? 0 : 1),
						),
					);
				}
				payment.set("strategy_snapshot", {
					strategy: data.strategy,
					...before,
					// Tells a later deletion whether the plan was edited since.
					result: {
						monthly_amount: debt.get("monthly_amount"),
						number_of_payments: debt.get("number_of_payments"),
					},
				});
				app.save(debt);
			}

			collaboration.stamp(payment, debt, e.auth);
			app.save(payment);
			collaboration.log(app, debt, e.auth, "extra_added", { amount });
		});

		return e.json(200, { payment, debt });
	},
	$apis.requireAuth("users"),
);
