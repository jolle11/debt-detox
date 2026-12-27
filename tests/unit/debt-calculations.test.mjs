import assert from "node:assert/strict";
import { test } from "node:test";
import {
	calculatePaymentProgressWithPayments,
	calculateRemainingAmountWithPayments,
} from "../../lib/format.ts";
import {
	buildInstallmentRows,
	getPendingPayments,
} from "../../lib/paymentPlan.ts";
import { simulateExtraPayment } from "../../lib/simulator.ts";
import { calculatePaymentStats } from "../../utils/debtCalculations.ts";

const debt = {
	id: "debt",
	name: "Loan",
	entity: "Bank",
	first_payment_date: "2020-01-15",
	monthly_amount: 100,
	number_of_payments: 12,
	original_monthly_amount: 100,
	original_number_of_payments: 12,
};

function payment(month, amount, extra = false, year = 2020) {
	return {
		debt_id: "debt",
		month,
		year,
		planned_amount: extra ? 0 : 100,
		actual_amount: amount,
		paid: true,
		is_extra_payment: extra,
	};
}

test("registered payments count at their actual amount, extras included", () => {
	const stats = calculatePaymentStats({ ...debt, down_payment: 300 }, [
		payment(1, 100),
		payment(2, 120),
		payment(2, 50, true),
	]);
	assert.equal(stats.paidPayments, 2);
	assert.equal(stats.paidAmount, 570);
	assert.equal(stats.pendingPayments, 10);
	assert.equal(stats.pendingAmount, 1500 - 570);
});

test("overdue installments stay owed, and the card agrees with the detail", () => {
	const loan = { ...debt, final_payment: 1000 };
	assert.equal(calculatePaymentStats(loan, []).pendingAmount, 2200);
	assert.equal(calculateRemainingAmountWithPayments(loan, []), 2200);
	// The final payment is due long ago, but only counts once registered.
	const paid = [payment(1, 1000, false, 2021)];
	assert.equal(calculatePaymentStats(loan, paid).pendingAmount, 1200);
	assert.equal(calculatePaymentStats(loan, paid).paidInstallments, 0);
	assert.deepEqual(calculatePaymentProgressWithPayments(loan, paid), {
		percentage: 45,
		paidPayments: 1,
		totalPayments: 13,
	});
});

test("total amount uses the original plan after a reduction", () => {
	const stats = calculatePaymentStats(
		{ ...debt, monthly_amount: 80, final_payment: 500 },
		[payment(1, 100, true)],
	);
	assert.equal(stats.pendingAmount, 1200 + 500 - 100);
});

test("paid amount never exceeds the debt total and pending never goes negative", () => {
	const stats = calculatePaymentStats({ ...debt, number_of_payments: 1 }, [
		payment(1, 5000),
		payment(2, 100),
	]);
	assert.equal(stats.paidAmount, 1200);
	assert.equal(stats.pendingAmount, 0);
	assert.equal(stats.pendingPayments, 0);
});

test("a debt paid in full owes exactly zero, whatever its cents", () => {
	for (let cents = 1; cents < 20000; cents += 7) {
		const amount = cents / 100;
		const payments = Array.from({ length: 12 }, (_, index) =>
			payment(index + 1, amount),
		);
		const loan = {
			...debt,
			monthly_amount: amount,
			original_monthly_amount: amount,
		};
		assert.equal(calculatePaymentStats(loan, payments).pendingAmount, 0);
		assert.equal(
			simulateExtraPayment(loan, calculatePaymentStats(loan, []), amount)
				.reduce_installments.remainingInstallments,
			11,
			`${amount}`,
		);
	}
});

test("extra payments shorten what is pending from the end", () => {
	const loan = {
		...debt,
		number_of_payments: 4,
		original_number_of_payments: 4,
	};
	const extras = [payment(1, 100), payment(1, 150, true)];
	assert.deepEqual(
		getPendingPayments({ ...loan, final_payment: 500 }, extras).map((entry) => [
			entry.period,
			entry.amount,
			entry.isFinal,
		]),
		[
			["2020-02", 100, false],
			["2020-03", 50, false],
			["2020-05", 500, true],
		],
	);
	assert.deepEqual(
		buildInstallmentRows(loan, extras, "2020-02-20").map((row) => row.status),
		["paid", "overdue", "pending", "settled"],
	);
	assert.deepEqual(
		getPendingPayments({ ...loan, completed_at: "2020-02-01" }, extras),
		[],
	);
});
