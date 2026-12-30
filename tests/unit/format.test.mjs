import assert from "node:assert/strict";
import { test } from "node:test";
import {
	formatCurrency,
	formatNumber,
	formatPercent,
} from "../../lib/format.ts";
import { relevantInstallments } from "../../lib/installmentWindow.ts";
import { yearTickIndexes } from "../../lib/metrics.ts";

test("amounts always carry the thousands separator and two decimals", () => {
	assert.equal(formatNumber(9074.5, 2, "es-ES"), "9.074,50");
	assert.equal(formatCurrency(1200, "EUR", "es-ES"), "1.200,00\u00a0€");
	assert.equal(
		formatCurrency(1200, "EUR", "es-ES", "no_decimals"),
		"1.200\u00a0€",
	);
});

test("percentages follow the locale", () => {
	assert.equal(formatPercent(62.4, "es-ES"), "62\u00a0%");
	assert.equal(formatPercent(62.4, "en-US", 1), "62.4%");
});

test("year ticks never sit closer than their label", () => {
	const periods = Array.from(
		{ length: 48 },
		(_, i) =>
			`${2024 + Math.floor(i / 12)}-${`${(i % 12) + 1}`.padStart(2, "0")}`,
	);
	assert.deepEqual(yearTickIndexes(periods, 20), [0, 12, 24, 36]);
	const narrow = yearTickIndexes(periods, 2);
	assert.ok(narrow.length < 4);
	assert.ok(narrow.every((index) => periods[index].endsWith("-01")));
});

const rows = (paid, overdue, pending) => [
	...Array(paid).fill({ status: "paid" }),
	...Array(overdue).fill({ status: "overdue" }),
	...Array(pending).fill({ status: "pending" }),
];

test("the collapsed list keeps every overdue installment", () => {
	const shown = relevantInstallments(rows(20, 3, 30));
	assert.equal(shown.filter((r) => r.status === "overdue").length, 3);
	assert.equal(shown.filter((r) => r.status === "paid").length, 2);
	assert.equal(shown.filter((r) => r.status === "pending").length, 4);
});

test("short lists are not collapsed", () => {
	assert.equal(relevantInstallments(rows(1, 0, 5)), null);
});
