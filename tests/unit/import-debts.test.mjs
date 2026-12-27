import assert from "node:assert/strict";
import { test } from "node:test";
import {
	buildImportTemplate,
	decodeCsv,
	IMPORT_COLUMNS,
	parseAmount,
	parseCsv,
	parseImportDate,
	readDebtsCsv,
} from "../../lib/importDebts.ts";

test("amounts are read in both notations", () => {
	for (const [text, value] of [
		["1.234,56", 1234.56],
		["1,234.56", 1234.56],
		["1 234,5 €", 1234.5],
		["49.90", 49.9],
		["49,9", 49.9],
		["1.200", 1200],
		["1.234.567", 1234567],
		["-3", -3],
	])
		assert.equal(parseAmount(text), value, text);
	assert.equal(parseAmount("5,125 %", true), 5.125);
	assert.ok(Number.isNaN(parseAmount("abc")));
	assert.ok(Number.isNaN(parseAmount("12 euros")));
});

test("dates are ISO or day first and have to exist", () => {
	assert.equal(parseImportDate("2026-01-05"), "2026-01-05");
	assert.equal(parseImportDate("5/1/2026"), "2026-01-05");
	assert.equal(parseImportDate("31.12.2026"), "2026-12-31");
	assert.equal(parseImportDate("30/02/2026"), "");
	assert.equal(parseImportDate("01/13/2026"), "");
	assert.equal(parseImportDate("soon"), "");
});

test("the CSV reader handles quotes, separators and line breaks", () => {
	assert.deepEqual(
		parseCsv('\uFEFFa;b\r\n"x;1";"say ""hi"""\r\n\r\n"two\nlines";z'),
		[
			{ line: 1, cells: ["a", "b"] },
			{ line: 2, cells: ["x;1", 'say "hi"'] },
			{ line: 4, cells: ["two\nlines", "z"] },
		],
	);
	assert.equal(
		decodeCsv(Uint8Array.from([0x4d, 0xf3, 0x76, 0x69, 0x6c]).buffer),
		"Móvil",
	);
});

const HEADER = "Nombre;Entidad;Primera cuota;Cuota mensual;Número de cuotas";

test("rows become debts and wrong ones say which column fails", () => {
	const result = readDebtsCsv(
		[
			HEADER,
			"Móvil;Banco;15/01/2026;49,90;24",
			"Coche;Banco;15/01/2026;gratis;24",
			"Sofá;;40/01/2026;10;0",
		].join("\n"),
	);
	assert.equal(result.status, "ok");
	const [phone, car, sofa] = result.rows;
	assert.equal(phone.debt.monthly_amount, 49.9);
	assert.equal(phone.debt.number_of_payments, 24);
	assert.equal(phone.debt.final_payment_date, "2027-12-15");
	assert.equal(car.debt, null);
	assert.deepEqual([car.line, car.errors], [3, ["monthly_amount"]]);
	assert.deepEqual(sofa.errors, [
		"entity",
		"first_payment_date",
		"number_of_payments",
	]);
});

test("the end date can replace the number of payments", () => {
	const result = readDebtsCsv(
		"name,entity,first payment date,monthly amount,final payment date\nTV,Shop,2026-01-31,20,2026-06-30",
	);
	assert.equal(result.rows[0].debt.number_of_payments, 6);
});

test("debts already there, or repeated in the file, are duplicates", () => {
	const line = "Móvil;Banco;15/01/2026;49,90;24";
	const result = readDebtsCsv(
		[HEADER, line, "TV;Banco;1/1/2026;5;5", "TV;Banco;1/1/2026;5;5"].join("\n"),
		{},
		[
			{
				name: "movil",
				entity: "BANCO",
				first_payment_date: "2026-01-15 00:00:00.000Z",
			},
		],
	);
	assert.deepEqual(
		result.rows.map((row) => row.isDuplicate),
		[true, false, true],
	);
});

test("files that can't be used say why", () => {
	assert.equal(readDebtsCsv("").status, "empty");
	assert.equal(readDebtsCsv(HEADER).status, "empty");
	assert.deepEqual(readDebtsCsv("Nombre;Cuota\nTV;5"), {
		status: "missingColumns",
		columns: ["entity", "first_payment_date", "number_of_payments"],
	});
	assert.equal(
		readDebtsCsv([HEADER, ...Array(101).fill("a;b;c;d;e")].join("\n")).status,
		"tooMany",
	);
});

test("the template can be imported back in any language", () => {
	const labels = Object.fromEntries(
		IMPORT_COLUMNS.map((column) => [column, `Título ${column}`]),
	);
	const result = readDebtsCsv(
		buildImportTemplate(labels, "2026-03-10"),
		labels,
	);
	assert.equal(result.rows[0].debt.monthly_amount, 49.9);
	assert.equal(result.rows[0].debt.tin, 8.5);
});
