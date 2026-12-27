import assert from "node:assert/strict";
import { test } from "node:test";
import { getMonthPaymentStatus } from "../../lib/paymentPlan.ts";
import { comparePayoffStrategies } from "../../lib/payoffStrategy.ts";
import { groupUpcomingPayments } from "../../lib/upcomingPayments.ts";

const TODAY = "2026-03-10";
const debt = (id, values = {}) => ({
	id,
	user_id: "me",
	name: id,
	entity: "Bank",
	first_payment_date: "2026-01-15",
	monthly_amount: 100,
	number_of_payments: 6,
	...values,
});
const paid = (debt_id, month, values = {}) => ({
	id: `${debt_id}-${month}`,
	debt_id,
	year: 2026,
	month,
	planned_amount: 100,
	actual_amount: 100,
	paid: true,
	...values,
});

test("upcoming payments split into late, this month and next month", () => {
	const groups = groupUpcomingPayments(
		[
			debt("phone"),
			debt("car", { first_payment_date: "2026-03-05", is_shared: true }),
			debt("done", { completed_at: "2026-02-01" }),
		],
		[paid("phone", 1)],
		TODAY,
	);
	const summary = (group) =>
		group.map((entry) => [entry.debt.id, entry.date, entry.myAmount]);
	assert.deepEqual(summary(groups.overdue), [
		["phone", "2026-02-15", 100],
		["car", "2026-03-05", 50],
	]);
	assert.deepEqual(summary(groups.thisMonth), [["phone", "2026-03-15", 100]]);
	assert.deepEqual(summary(groups.nextMonth), [
		["car", "2026-04-05", 50],
		["phone", "2026-04-15", 100],
	]);
});

test("the status of a debt follows this month's payment", () => {
	const status = (values, payments, today = TODAY) =>
		getMonthPaymentStatus(debt("phone", values), payments, today);
	const january = paid("phone", 1);
	const february = paid("phone", 2);
	assert.equal(status({}, [january, february]).status, "due");
	assert.equal(status({}, [january, february]).due.month, 3);
	assert.equal(
		status({}, [january, february, paid("phone", 3)]).status,
		"paid",
	);
	const late = status({}, [january, paid("phone", 3)]);
	assert.deepEqual([late.status, late.overdueCount], ["overdue", 1]);
	assert.equal(status({ completed_at: "2026-02-01" }, []).status, "completed");
	assert.equal(
		status({ first_payment_date: "2026-05-01" }, []).status,
		"notStarted",
	);
	// An extra payment is not this month's installment.
	const extra = paid("phone", 3, { is_extra_payment: true, actual_amount: 10 });
	assert.equal(status({}, [january, february, extra]).status, "due");
});

test("without extra money the strategies still roll freed installments over", () => {
	const debts = [
		debt("small", { first_payment_date: TODAY, number_of_payments: 2 }),
		debt("large", { first_payment_date: TODAY, number_of_payments: 10 }),
	];
	const result = comparePayoffStrategies(debts, [], 0, TODAY);
	assert.equal(result.baseline.period, "2026-12");
	// 1000 = 2 × 100 + 4 × 200
	assert.equal(result.snowball.lastMonth, 5);
	assert.equal(result.snowball.period, "2026-08");
	assert.equal(result.withoutRate, 2);
});

test("extra money clears the smallest balance or the dearest debt first", () => {
	const debts = [
		debt("cheap", {
			first_payment_date: TODAY,
			number_of_payments: 6,
			financed_amount: 600,
		}),
		debt("dear", {
			first_payment_date: TODAY,
			number_of_payments: 24,
			tin: 24,
		}),
	];
	const { baseline, snowball, avalanche } = comparePayoffStrategies(
		debts,
		[],
		200,
		TODAY,
	);
	assert.equal(snowball.steps[0].id, "cheap");
	assert.equal(avalanche.steps[0].id, "cheap");
	assert.ok(avalanche.interest < snowball.interest);
	assert.ok(snowball.interest < baseline.interest);
	assert.ok(avalanche.lastMonth < baseline.lastMonth);
	assert.equal(baseline.lastMonth, 23);
	// 24 payments of 100 at 2 % a month are worth 1891.39 today.
	assert.equal(baseline.interest, 508.61);
});

test("late payments, final payments and future debts take part", () => {
	const result = comparePayoffStrategies(
		[
			debt("late", { number_of_payments: 2 }),
			debt("balloon", {
				first_payment_date: TODAY,
				number_of_payments: 2,
				final_payment: 500,
			}),
			debt("future", {
				first_payment_date: "2026-08-01",
				number_of_payments: 1,
			}),
		],
		[],
		50,
		TODAY,
	);
	assert.deepEqual(
		result.baseline.steps.map((step) => [step.id, step.period]),
		[
			["late", "2026-03"],
			["balloon", "2026-05"],
			["future", "2026-08"],
		],
	);
	assert.equal(result.snowball.steps.at(-1).period, "2026-08");
	assert.equal(comparePayoffStrategies([], [], 50, TODAY), null);
});
