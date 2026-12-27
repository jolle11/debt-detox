// The payment plan of a debt and its balance. Every route reads them from here
// and `lib/paymentPlan.ts` mirrors the same rules in the app: only registered
// payments count, whether or not an installment is overdue.
const dates = require(`${__hooks}/lib/dates.js`);
const collaboration = require(`${__hooks}/lib/collaboration.js`);

const round = (value) => Math.round(value * 100) / 100;

// PocketBase stores 0 for empty numbers and paid amounts are always above 0.
const paidAmount = (payment) =>
	payment.get("actual_amount") || payment.get("planned_amount") || 0;
const periodOfPayment = (payment) =>
	dates.periodOf(payment.get("year"), payment.get("month"));

function item(date, amount, isFinal) {
	return {
		date,
		period: date.slice(0, 7),
		year: parseInt(date.slice(0, 4), 10),
		month: parseInt(date.slice(5, 7), 10),
		amount,
		isFinal,
	};
}

/** Every payment of the plan in order, the separate final one included. */
function items(debt) {
	const first = debt.getString("first_payment_date");
	const monthly = debt.get("monthly_amount");
	const list = [];
	for (let offset = 0; offset < debt.get("number_of_payments"); offset += 1)
		list.push(item(dates.addMonthsToDateOnly(first, offset), monthly, false));
	const finalDate = dates.finalPaymentDate(debt);
	if (finalDate) list.push(item(finalDate, debt.get("final_payment"), true));
	return list;
}

function activePayments(app, debt) {
	return app.findRecordsByFilter(
		"payments",
		"debt_id = {:debt} && deleted = null",
		"",
		0,
		0,
		{ debt: debt.id },
	);
}

function balance(debt, payments) {
	const total = round(
		(debt.get("down_payment") || 0) +
			(debt.get("original_monthly_amount") || debt.get("monthly_amount")) *
				(debt.get("original_number_of_payments") ||
					debt.get("number_of_payments")) +
			(debt.get("final_payment") || 0),
	);
	const paidPayments = payments.filter((payment) => payment.get("paid"));
	const paid = round(
		paidPayments.reduce(
			(sum, payment) => sum + paidAmount(payment),
			debt.get("down_payment") || 0,
		),
	);
	const finalPeriod = dates.finalPaymentDate(debt).slice(0, 7);
	const isFinal = (payment) =>
		!payment.get("is_extra_payment") &&
		finalPeriod !== "" &&
		periodOfPayment(payment) === finalPeriod;
	const finalPending =
		finalPeriod && !paidPayments.some(isFinal) ? debt.get("final_payment") : 0;
	const remaining = Math.max(0, round(total - paid));
	return {
		total,
		paid: Math.min(paid, total),
		remaining,
		// What is still owed through monthly installments.
		installmentsRemaining: Math.max(0, round(remaining - finalPending)),
		paidInstallments: paidPayments.filter(
			(payment) => !payment.get("is_extra_payment") && !isFinal(payment),
		).length,
	};
}

/** The user's part of the totals and of the installment, as in the dashboard. */
function shares(debt, userId) {
	const list = collaboration.participants(debt);
	if (list.length > 1) {
		const person = list.find((entry) => entry.user_id === userId);
		const share = (person ? person.percent : 0) / 100;
		return { total: share, monthly: share };
	}
	return { total: 1, monthly: debt.get("is_shared") ? 0.5 : 1 };
}

/**
 * Registers one payment of the plan and completes the debt with the last one.
 * Without an amount it takes the planned one, or what is left if that is less.
 * `payments` holds the debt's active payments and is kept up to date.
 */
function markPaid(app, debt, actor, options) {
	const { year, month, amount, paidDate, payments, action } = options;
	const plan = options.plan || items(debt);
	const period = dates.periodOf(year, month);
	const planned = plan.find((entry) => entry.period === period);
	if (!planned)
		throw new BadRequestError("Payment period is outside the debt plan");

	let payment = payments.find(
		(entry) =>
			!entry.get("is_extra_payment") && periodOfPayment(entry) === period,
	);
	// The first person to register a shared installment is the one that counts.
	if (
		payment &&
		payment.get("paid") &&
		collaboration.participants(debt).length
	)
		return payment;
	if (!payment) {
		payment = new Record(app.findCollectionByNameOrId("payments"));
		payment.set("debt_id", debt.id);
		payment.set("year", year);
		payment.set("month", month);
		payment.set("is_extra_payment", false);
		payments.push(payment);
	}

	let due = planned.amount;
	if (!(amount > 0)) {
		const others = payments.filter((entry) => entry !== payment);
		const state = balance(debt, others);
		const left = planned.isFinal
			? state.remaining
			: state.installmentsRemaining;
		if (left > 0) due = Math.min(due, left);
	}
	payment.set("planned_amount", planned.amount);
	payment.set("actual_amount", amount > 0 ? round(amount) : due);
	payment.set("paid", true);
	payment.set("paid_date", paidDate);
	collaboration.stamp(payment, debt, actor);
	app.save(payment);
	if (action)
		collaboration.log(app, debt, actor, action, {
			year,
			month,
			amount: payment.get("actual_amount"),
		});

	const paidPeriods = {};
	for (const entry of payments)
		if (entry.get("paid") && !entry.get("is_extra_payment"))
			paidPeriods[periodOfPayment(entry)] = true;
	if (
		!debt.getString("completed_at") &&
		plan.every((entry) => paidPeriods[entry.period])
	) {
		debt.set("completed_at", paidDate);
		app.save(debt);
	}
	return payment;
}

/**
 * Registers the direct-debit installments already due. An installment the user
 * unmarked keeps its record, so it is not registered again.
 */
function runAutopay(app, debt, actor, today) {
	const since = debt.getString("autopay_since").slice(0, 10);
	if (
		!debt.get("autopay") ||
		!since ||
		debt.getString("completed_at") ||
		debt.getString("deleted")
	)
		return 0;
	const payments = activePayments(app, debt);
	const known = {};
	for (const payment of payments)
		if (!payment.get("is_extra_payment")) known[periodOfPayment(payment)] = true;
	const plan = items(debt);
	let count = 0;
	for (const entry of plan) {
		if (entry.isFinal || entry.date < since || known[entry.period]) continue;
		if (entry.date > today) break;
		// Extra payments may have settled the last installments early.
		if (balance(debt, payments).installmentsRemaining <= 0) break;
		markPaid(app, debt, actor, {
			year: entry.year,
			month: entry.month,
			paidDate: entry.date,
			payments,
			plan,
			action: "autopay_marked",
		});
		count += 1;
	}
	return count;
}

module.exports = {
	activePayments,
	balance,
	items,
	markPaid,
	paidAmount,
	periodOfPayment,
	round,
	runAutopay,
	shares,
};
