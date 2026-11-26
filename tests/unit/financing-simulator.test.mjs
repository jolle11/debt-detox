import assert from "node:assert/strict";
import { test } from "node:test";
import {
	buildSimulationCsv,
	buildSimulationJson,
	createScenario,
	scenarioToDebt,
	simulateScenario,
} from "../../lib/financingSimulator.ts";

const near = (actual, expected, margin = 0.02) =>
	assert.ok(Math.abs(actual - expected) <= margin, `${actual} ≉ ${expected}`);

const base = createScenario({
	name: "Car",
	price: 12000,
	downPayment: 2000,
	tin: 6,
	months: 24,
	firstPaymentDate: "2027-01-15",
});

test("a 6% loan over 24 months yields the French installment", () => {
	const result = simulateScenario(base);
	near(result.financed, 10000);
	near(result.monthly, 443.21);
	near(result.interest, 637.04, 0.2);
	near(result.tae, 6.17);
	assert.equal(result.rows.length, 24);
	assert.equal(result.rows.at(-1).balance, 0);
	assert.equal(result.lastPaymentDate, "2028-12-15");
});

test("the opening fee raises the TAE and the total cost", () => {
	const plain = simulateScenario(base);
	const withFee = simulateScenario({ ...base, openingFee: 300 });
	assert.ok(withFee.tae > plain.tae);
	near(withFee.totalCost, plain.totalCost + 300);
});

test("a zero-rate loan splits the capital evenly", () => {
	const result = simulateScenario({ ...base, tin: 0 });
	near(result.monthly, 416.67);
	near(result.interest, 0, 0.1);
});

test("a balloon payment lowers the installment", () => {
	const result = simulateScenario({ ...base, finalPayment: 4000 });
	assert.ok(result.monthly < 443.21);
	assert.equal(result.rows.length, 25);
});

test("incomplete scenarios produce no result", () => {
	assert.equal(
		simulateScenario({ ...base, price: 1000, downPayment: 2000 }),
		null,
	);
	assert.equal(simulateScenario({ ...base, months: 0 }), null);
	assert.equal(simulateScenario({ ...base, firstPaymentDate: "" }), null);
});

test("the scenario maps onto the create-debt fields", () => {
	const debt = scenarioToDebt({ ...base, openingFee: 150 });
	assert.equal(debt.financed_amount, 10000);
	assert.equal(debt.down_payment, 2000);
	assert.equal(debt.number_of_payments, 24);
	assert.equal(debt.opening_fee, 150);
	assert.equal(debt.tin, 6);
});

test("exports carry every scenario's schedule", () => {
	const items = [
		{ scenario: base, result: simulateScenario(base) },
		{ scenario: { ...base, name: "Bank, B" }, result: simulateScenario(base) },
	];
	const csv = buildSimulationCsv(items, {
		scenario: "Scenario",
		period: "Month",
		payment: "Payment",
		interest: "Interest",
		capital: "Capital",
		balance: "Balance",
	});
	const lines = csv.split("\r\n");
	assert.equal(lines.length, 49);
	assert.ok(lines[25].startsWith('"Bank, B",2027-01'));

	const json = JSON.parse(buildSimulationJson(items, new Date("2026-11-26")));
	assert.equal(json.version, 1);
	assert.equal(json.scenarios.length, 2);
	assert.equal(json.scenarios[0].input.id, undefined);
	assert.equal(json.scenarios[0].result.schedule.length, 24);
});
