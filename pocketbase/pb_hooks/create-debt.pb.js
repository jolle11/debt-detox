routerAdd(
	"POST",
	"/api/debt-detox/debts",
	(e) => {
		const collaboration = require(`${__hooks}/lib/collaboration.js`);
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);

		const data = new DynamicModel(debts.defaults);
		e.bindBody(data);
		const today = dates.today(e);

		let debt = null;
		e.app.runInTransaction((app) => {
			debt = debts.create(app, e.auth, data, today);
			if (data.invite_email.trim())
				collaboration.invite(app, debt, e.auth, data.invite_email);
			plan.runAutopay(app, debt, e.auth, today);
		});

		const history = debts.historicalItems(debt, today);
		const finalPayment = history.find((entry) => entry.isFinal);
		return e.json(200, {
			debt,
			historicalInfo: history.length
				? {
						debtId: debt.id,
						count: history.length - (finalPayment ? 1 : 0),
						monthlyAmount: debt.get("monthly_amount"),
						firstPaymentDate: debt.getString("first_payment_date"),
						numberOfPayments: debt.get("number_of_payments"),
						finalPayment: finalPayment
							? { date: finalPayment.date, amount: finalPayment.amount }
							: null,
					}
				: null,
		});
	},
	$apis.requireAuth("users"),
);

// All or nothing: a file with a wrong row leaves no debts behind.
routerAdd(
	"POST",
	"/api/debt-detox/debts/import",
	(e) => {
		const dates = require(`${__hooks}/lib/dates.js`);
		const debts = require(`${__hooks}/lib/debts.js`);
		const plan = require(`${__hooks}/lib/plan.js`);
		const MAX_ROWS = 100;

		let body;
		try {
			body = JSON.parse(toString(e.request.body));
		} catch (_) {
			throw new BadRequestError("Invalid import");
		}
		const rows = body && body.debts;
		if (!Array.isArray(rows) || !rows.length || rows.length > MAX_ROWS)
			throw new BadRequestError("Invalid import");

		const today = dates.today(e);
		const ids = [];
		e.app.runInTransaction((app) => {
			rows.forEach((row, index) => {
				const data = {};
				for (const name in debts.defaults) {
					const type = typeof debts.defaults[name];
					const value = row ? row[name] : undefined;
					data[name] =
						value === undefined || value === null
							? debts.defaults[name]
							: type === "number"
								? Number(value)
								: type === "boolean"
									? value === true
									: String(value);
					if (type === "number" && !isFinite(data[name]))
						throw new BadRequestError(`Row ${index + 1}: Invalid payment plan`);
				}
				data.number_of_payments = Math.trunc(data.number_of_payments);
				let debt;
				try {
					debt = debts.create(app, e.auth, data, today);
				} catch (error) {
					throw new BadRequestError(
						`Row ${index + 1}: ${error.message || "Invalid debt"}`,
					);
				}
				if (body.mark_history === true)
					debts.confirmHistory(app, debt, e.auth, today);
				plan.runAutopay(app, debt, e.auth, today);
				ids.push(debt.id);
			});
		});
		return e.json(200, { created: ids.length, ids });
	},
	$apis.requireAuth("users"),
);
