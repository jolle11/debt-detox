// Validation and creation of debts, shared by the create, edit and import routes.
const collaboration = require(`${__hooks}/lib/collaboration.js`);
const dates = require(`${__hooks}/lib/dates.js`);
const financing = require(`${__hooks}/lib/financing.js`);
const plan = require(`${__hooks}/lib/plan.js`);

// A hundred years; every payment of the plan is looped over on each request.
const MAX_PAYMENTS = 1200;

// "-0" makes DynamicModel read the field as a decimal number.
const defaults = {
	name: "",
	entity: "",
	down_payment: -0,
	first_payment_date: "",
	monthly_amount: -0,
	is_shared: false,
	autopay: false,
	invite_email: "",
	number_of_payments: 0,
	final_payment: -0,
	final_payment_date: "",
	...financing.defaults,
};

function countPayments(firstDate, finalDate, hasFinalPayment) {
	const month = (date) =>
		parseInt(date.slice(0, 4), 10) * 12 + parseInt(date.slice(5, 7), 10);
	const count = month(finalDate) - month(firstDate) + (hasFinalPayment ? 0 : 1);
	if (finalDate < firstDate || count < 1)
		throw new BadRequestError("Invalid payment dates");
	return count;
}

/** Checks the plan in place. `derive` also takes the count from the dates. */
function validate(data, derive) {
	financing.validate(data);
	data.name = data.name.trim();
	data.entity = data.entity.trim();
	data.first_payment_date = String(data.first_payment_date).slice(0, 10);
	data.final_payment_date = String(data.final_payment_date).slice(0, 10);
	if (
		!dates.isDateOnly(data.first_payment_date) ||
		(data.final_payment_date && !dates.isDateOnly(data.final_payment_date))
	)
		throw new BadRequestError("Invalid payment dates");
	if (data.down_payment < 0 || data.final_payment < 0)
		throw new BadRequestError("Amounts cannot be negative");
	if (derive && data.final_payment_date) {
		const count = countPayments(
			data.first_payment_date,
			data.final_payment_date,
			data.final_payment > 0,
		);
		const given = data.number_of_payments;
		// A separate final payment may come some months after the last installment.
		const matches =
			data.final_payment > 0 ? given <= count : given === count;
		if (given > 0 && !matches)
			throw new BadRequestError("Payment count does not match payment dates");
		if (!(given > 0)) data.number_of_payments = count;
	}
	if (!data.name || !data.entity)
		throw new BadRequestError("Name and entity are required");
	for (const name of ["down_payment", "monthly_amount", "final_payment"])
		data[name] = plan.round(data[name]);
	if (
		!(data.monthly_amount > 0) ||
		data.number_of_payments < 1 ||
		data.number_of_payments > MAX_PAYMENTS
	)
		throw new BadRequestError("Invalid payment plan");
}

function applyPlan(debt, data) {
	for (const name of [
		"name",
		"entity",
		"down_payment",
		"first_payment_date",
		"monthly_amount",
		"number_of_payments",
		"final_payment",
	])
		debt.set(name, data[name]);
	financing.apply(debt, data);
	debt.set(
		"final_payment_date",
		dates.planEndDate(
			data.first_payment_date,
			data.number_of_payments,
			data.final_payment,
			data.final_payment_date,
		),
	);
}

/** Only installments due from today on are registered automatically. */
function setAutopay(debt, enabled, today) {
	if (enabled && !debt.get("autopay")) debt.set("autopay_since", today);
	if (!enabled) debt.set("autopay_since", null);
	debt.set("autopay", enabled);
}

function create(app, actor, data, today) {
	validate(data, true);
	const debt = new Record(app.findCollectionByNameOrId("debts"));
	debt.set("user_id", actor.id);
	debt.set("is_shared", data.is_shared);
	applyPlan(debt, data);
	debt.set("original_monthly_amount", data.monthly_amount);
	debt.set("original_number_of_payments", data.number_of_payments);
	setAutopay(debt, data.autopay, today);
	app.save(debt);
	return debt;
}

const historicalItems = (debt, today) =>
	plan.items(debt).filter((entry) => entry.period < today.slice(0, 7));

/** Registers what was due before this month, on its own due date. */
function confirmHistory(app, debt, actor, today) {
	const payments = plan.activePayments(app, debt);
	const paid = {};
	for (const payment of payments)
		if (payment.get("paid") && !payment.get("is_extra_payment"))
			paid[plan.periodOfPayment(payment)] = true;
	const planItems = plan.items(debt);
	let created = 0;
	for (const entry of historicalItems(debt, today)) {
		if (paid[entry.period]) continue;
		plan.markPaid(app, debt, actor, {
			year: entry.year,
			month: entry.month,
			paidDate: entry.date,
			payments,
			plan: planItems,
		});
		created += 1;
	}
	if (created) collaboration.log(app, debt, actor, "historical_confirmed");
	return created;
}

/** Loads a debt that `userId` owns and hasn't deleted. */
function owned(app, debtId, userId) {
	const debt = app.findRecordById("debts", debtId);
	if (debt.getString("user_id") !== userId || debt.getString("deleted"))
		throw new NotFoundError("Debt not found");
	return debt;
}

/** Same, for anyone who takes part in the debt. */
function accessible(app, debtId, userId) {
	const debt = app.findRecordById("debts", debtId);
	if (!collaboration.isMember(debt, userId))
		throw new NotFoundError("Debt not found");
	return debt;
}

module.exports = {
	accessible,
	applyPlan,
	confirmHistory,
	create,
	defaults,
	historicalItems,
	owned,
	setAutopay,
	validate,
};
