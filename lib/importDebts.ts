import { parseDateOnly } from "@/lib/dateOnly";
import {
	calculateNumberOfPayments,
	resolveFinalPaymentDate,
} from "@/lib/debtDates";
import { type CreateDebtFormData, createDebtSchema } from "@/lib/schemas";

/** Same limit as the import route in pocketbase/pb_hooks/create-debt.pb.js. */
export const MAX_IMPORT_ROWS = 100;

export const IMPORT_COLUMNS = [
	"name",
	"entity",
	"first_payment_date",
	"monthly_amount",
	"number_of_payments",
	"final_payment_date",
	"down_payment",
	"final_payment",
	"financed_amount",
	"tin",
	"tae",
	"opening_fee",
	"is_shared",
	"autopay",
] as const;
export type ImportColumn = (typeof IMPORT_COLUMNS)[number];

const REQUIRED_COLUMNS: ImportColumn[] = [
	"name",
	"entity",
	"first_payment_date",
	"monthly_amount",
];

export type ImportedDebt = Omit<CreateDebtFormData, "number_of_payments"> & {
	number_of_payments: number;
};

export interface ImportRow {
	/** Line in the file, the header being the first. */
	line: number;
	name: string;
	debt: ImportedDebt | null;
	/** The columns with something wrong in them. */
	errors: ImportColumn[];
	isDuplicate: boolean;
}

export type ImportResult =
	| { status: "ok"; rows: ImportRow[] }
	| { status: "empty" }
	| { status: "tooMany" }
	| { status: "missingColumns"; columns: ImportColumn[] };

// Spanish and English always work; the caller adds the user's own language.
const ALIASES: Record<ImportColumn, string[]> = {
	name: ["nombre", "producto", "financiacion", "deuda", "debt", "loan"],
	entity: ["entidad", "banco", "bank", "lender"],
	first_payment_date: [
		"primera cuota",
		"fecha primera cuota",
		"fecha inicio",
		"first installment",
		"start date",
	],
	monthly_amount: [
		"cuota",
		"cuota mensual",
		"importe mensual",
		"mensualidad",
		"monthly payment",
		"installment",
	],
	number_of_payments: [
		"numero de cuotas",
		"n cuotas",
		"cuotas",
		"plazo",
		"installments",
		"payments",
	],
	final_payment_date: [
		"ultima cuota",
		"fecha ultima cuota",
		"fecha fin",
		"last installment",
		"end date",
	],
	down_payment: ["entrada", "pago inicial"],
	final_payment: ["cuota final", "pago final", "importe final", "balloon"],
	financed_amount: ["importe financiado", "capital", "principal"],
	tin: ["interes", "interest rate"],
	tae: ["apr"],
	opening_fee: ["comision de apertura", "comision", "fee"],
	is_shared: ["compartida", "shared"],
	autopay: ["domiciliada", "domiciliado", "direct debit"],
};

const normalize = (text: string) =>
	text
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

/** Reads a CSV file saved by any spreadsheet, whatever its encoding. */
export function decodeCsv(buffer: ArrayBuffer): string {
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
	} catch {
		// What Excel writes on Windows with plain "CSV".
		return new TextDecoder("windows-1252").decode(buffer);
	}
}

/** Cells of a CSV text, with the separator its first line uses the most. */
export function parseCsv(
	text: string,
): Array<{ line: number; cells: string[] }> {
	const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
	const header = source
		.trimStart()
		.split("\n", 1)[0]
		.replace(/"[^"]*"/g, "");
	const separator = [";", ",", "\t"].reduce((best, candidate) =>
		header.split(candidate).length > header.split(best).length
			? candidate
			: best,
	);

	const rows: Array<{ line: number; cells: string[] }> = [];
	let cells: string[] = [];
	let cell = "";
	let isQuoted = false;
	let line = 1;
	let startLine = 1;
	const endCell = () => {
		cells.push(cell.trim());
		cell = "";
	};
	const endRow = () => {
		endCell();
		if (cells.some((value) => value !== ""))
			rows.push({ line: startLine, cells });
		cells = [];
		startLine = line + 1;
	};
	for (let index = 0; index < source.length; index += 1) {
		const char = source[index];
		if (isQuoted) {
			if (char === '"' && source[index + 1] === '"') {
				cell += '"';
				index += 1;
			} else if (char === '"') isQuoted = false;
			else cell += char;
		} else if (char === '"' && cell.trim() === "") {
			cell = "";
			isQuoted = true;
		} else if (char === separator) endCell();
		else if (char === "\n") endRow();
		else cell += char;
		if (char === "\n") line += 1;
	}
	endRow();
	return rows;
}

/**
 * Reads 1.234,56 and 1,234.56 alike. A lone separator with three digits after
 * it groups thousands, except in percentages, which do use three decimals.
 * Returns NaN if it isn't a number.
 */
export function parseAmount(text: string, isPercent = false): number {
	const value = text.replace(/[\s\u00A0\u202F'’€$£%]/g, "");
	if (!/^-?[\d.,]*\d[\d.,]*$/.test(value)) return Number.NaN;
	const last = Math.max(value.lastIndexOf(","), value.lastIndexOf("."));
	if (last === -1) return Number(value);
	const separator = value[last];
	const isRepeated = value.indexOf(separator) !== last;
	const hasBoth = value.includes(",") && value.includes(".");
	const digitsAfter = value.length - last - 1;
	const isGrouping =
		!hasBoth && (isRepeated || (digitsAfter === 3 && !isPercent));
	if (isGrouping) return Number(value.replace(/[.,]/g, ""));
	return Number(
		`${value.slice(0, last).replace(/[.,]/g, "")}.${value.slice(last + 1)}`,
	);
}

/** "YYYY-MM-DD" from an ISO date or a day-first one; "" if it isn't a date. */
export function parseImportDate(text: string): string {
	const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(text);
	const dayFirst = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[T ].*)?$/.exec(
		text,
	);
	const parts = iso
		? [iso[1], iso[2], iso[3]]
		: dayFirst
			? [dayFirst[3], dayFirst[2], dayFirst[1]]
			: null;
	if (!parts) return "";
	const [year, month, day] = parts;
	const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
	// Dates that don't exist, like February 30, come back moved or empty.
	const parsed = parseDateOnly(date);
	return parsed &&
		parsed.getMonth() + 1 === Number(month) &&
		parsed.getDate() === Number(day)
		? date
		: "";
}

const YES = new Set([
	..."1 x true yes y si s sim oui ja bai".split(" "),
	"verdadero",
]);

interface ExistingDebt {
	name: string;
	entity: string;
	first_payment_date: string;
}

const identity = (debt: ExistingDebt) =>
	[
		normalize(debt.name),
		normalize(debt.entity),
		debt.first_payment_date.slice(0, 10),
	].join("|");

function readRow(
	cells: string[],
	columns: Map<ImportColumn, number>,
): { debt: ImportedDebt | null; errors: ImportColumn[] } {
	const text = (column: ImportColumn) => {
		const index = columns.get(column);
		return index === undefined ? "" : (cells[index] ?? "");
	};
	const errors = new Set<ImportColumn>();
	const number = (column: ImportColumn, isPercent = false) => {
		if (!text(column)) return undefined;
		const value = parseAmount(text(column), isPercent);
		if (!Number.isFinite(value)) errors.add(column);
		return value;
	};
	const date = (column: ImportColumn) => {
		const value = parseImportDate(text(column));
		if (text(column) && !value) errors.add(column);
		return value;
	};

	const values = {
		name: text("name"),
		entity: text("entity"),
		first_payment_date: date("first_payment_date"),
		monthly_amount: number("monthly_amount"),
		number_of_payments: number("number_of_payments"),
		final_payment_date: date("final_payment_date"),
		down_payment: number("down_payment"),
		final_payment: number("final_payment"),
		financed_amount: number("financed_amount"),
		tin: number("tin", true),
		tae: number("tae", true),
		opening_fee: number("opening_fee"),
		is_shared: YES.has(normalize(text("is_shared"))),
		autopay: YES.has(normalize(text("autopay"))),
	};
	const parsed = createDebtSchema.safeParse(values);
	if (!parsed.success)
		for (const issue of parsed.error.issues)
			errors.add(issue.path[0] as ImportColumn);
	// One of the two is enough: only blame the one that was filled in.
	if (errors.has("number_of_payments") && !text("final_payment_date"))
		errors.delete("final_payment_date");
	if (!parsed.success || errors.size > 0)
		return {
			debt: null,
			errors: IMPORT_COLUMNS.filter((column) => errors.has(column)),
		};

	const { data } = parsed;
	const count =
		data.number_of_payments ??
		calculateNumberOfPayments({
			first_payment_date: data.first_payment_date,
			final_payment_date: data.final_payment_date ?? "",
			final_payment: data.final_payment,
		});
	return {
		debt: {
			...data,
			number_of_payments: count,
			final_payment_date: resolveFinalPaymentDate({
				first_payment_date: data.first_payment_date,
				number_of_payments: count,
				final_payment: data.final_payment,
				final_payment_date: data.final_payment_date || undefined,
			}),
		},
		errors: [],
	};
}

/** Reads the debts of a CSV file, row by row, without failing on wrong ones. */
export function readDebtsCsv(
	text: string,
	labels: Partial<Record<ImportColumn, string>> = {},
	existing: ExistingDebt[] = [],
): ImportResult {
	const [header, ...body] = parseCsv(text);
	if (!header || body.length === 0) return { status: "empty" };
	if (body.length > MAX_IMPORT_ROWS) return { status: "tooMany" };

	const titles = header.cells.map(normalize);
	const columns = new Map<ImportColumn, number>();
	for (const column of IMPORT_COLUMNS) {
		const names = [column, labels[column] ?? "", ...ALIASES[column]]
			.map(normalize)
			.filter(Boolean);
		const name = names.find((candidate) => titles.includes(candidate));
		if (name !== undefined) columns.set(column, titles.indexOf(name));
	}
	const missing = REQUIRED_COLUMNS.filter((column) => !columns.has(column));
	if (!columns.has("number_of_payments") && !columns.has("final_payment_date"))
		missing.push("number_of_payments");
	if (missing.length > 0) return { status: "missingColumns", columns: missing };

	const seen = new Set(existing.map(identity));
	return {
		status: "ok",
		rows: body.map(({ line, cells }) => {
			const { debt, errors } = readRow(cells, columns);
			const key = debt && identity(debt);
			const isDuplicate = key !== null && seen.has(key);
			if (key) seen.add(key);
			return {
				line,
				name: cells[columns.get("name") ?? 0] ?? "",
				debt,
				errors,
				isDuplicate,
			};
		}),
	};
}

/** An example file, with the headers in the user's language. */
export function buildImportTemplate(
	labels: Record<ImportColumn, string>,
	today: string,
): string {
	const year = today.slice(0, 4);
	const example: Record<ImportColumn, string> = {
		name: "iPhone",
		entity: "Bank",
		first_payment_date: `${year}-01-15`,
		monthly_amount: "49.90",
		number_of_payments: "24",
		final_payment_date: "",
		down_payment: "0",
		final_payment: "0",
		financed_amount: "1100",
		tin: "8.5",
		tae: "",
		opening_fee: "0",
		is_shared: "no",
		autopay: "no",
	};
	const line = (cells: string[]) =>
		cells.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";");
	return `\uFEFF${line(IMPORT_COLUMNS.map((column) => labels[column]))}\r\n${line(IMPORT_COLUMNS.map((column) => example[column]))}\r\n`;
}
