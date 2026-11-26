import { addMonthsToDateOnly, parseDateOnly } from "@/lib/dateOnly";
import {
	type AmortizationRow,
	analyzeFinancing,
	suggestMonthlyAmount,
} from "@/lib/financing";
import type { Debt } from "@/lib/types";

/** A loan offer as the user types it; every amount is optional while editing. */
export interface SimulationScenario {
	id: string;
	name: string;
	price: number;
	downPayment: number;
	tin: number;
	months: number;
	openingFee: number;
	finalPayment: number;
	/** "YYYY-MM-DD", date of the first installment. */
	firstPaymentDate: string;
}

export interface SimulationResult {
	financed: number;
	monthly: number;
	totalPaid: number;
	interest: number;
	totalCost: number;
	costPercent: number;
	tae: number | null;
	lastPaymentDate: string;
	rows: AmortizationRow[];
}

export const MAX_SCENARIOS = 6;
export const SIMULATION_EXPORT_VERSION = 1;

const round = (value: number) => Math.round(value * 100) / 100;
const positive = (value: number) =>
	Number.isFinite(value) && value > 0 ? value : 0;

export function createScenario(
	overrides: Partial<SimulationScenario> = {},
	today = new Date(),
): SimulationScenario {
	const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
	const firstPaymentDate = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`;
	return {
		id: Math.random().toString(36).slice(2, 10),
		name: "",
		price: 15000,
		downPayment: 0,
		tin: 7,
		months: 48,
		openingFee: 0,
		finalPayment: 0,
		firstPaymentDate,
		...overrides,
	};
}

/** The scenario as a debt, so it can be analysed and later created as one. */
export function scenarioToDebt(
	scenario: SimulationScenario,
): Omit<Debt, "id" | "user_id" | "created" | "updated" | "deleted"> | null {
	const financed = positive(scenario.price) - positive(scenario.downPayment);
	const months = Math.floor(positive(scenario.months));
	const balloon = positive(scenario.finalPayment);
	if (financed <= 0 || months <= 0 || !parseDateOnly(scenario.firstPaymentDate))
		return null;

	const tin = positive(scenario.tin);
	const monthly =
		tin > 0
			? suggestMonthlyAmount(financed, tin, months, balloon)
			: round((financed - balloon) / months);
	if (monthly === null || monthly <= 0) return null;

	return {
		name: scenario.name,
		entity: "",
		down_payment: positive(scenario.downPayment) || undefined,
		first_payment_date: scenario.firstPaymentDate,
		monthly_amount: monthly,
		number_of_payments: months,
		final_payment: balloon || undefined,
		financed_amount: financed,
		tin: tin || undefined,
		opening_fee: positive(scenario.openingFee) || undefined,
	};
}

export function simulateScenario(
	scenario: SimulationScenario,
): SimulationResult | null {
	const debt = scenarioToDebt(scenario);
	if (!debt) return null;
	const { plan } = analyzeFinancing({ ...debt, user_id: "" });
	if (!plan) return null;

	const totalPaid = round(
		plan.rows.reduce((sum, row) => sum + row.payment, 0) + plan.fee,
	);
	return {
		financed: plan.financed,
		monthly: debt.monthly_amount,
		totalPaid,
		interest: plan.interest,
		totalCost: plan.totalCost,
		costPercent: plan.costPercent,
		tae: plan.impliedTae,
		lastPaymentDate: addMonthsToDateOnly(
			scenario.firstPaymentDate,
			plan.rows.length - 1,
		),
		rows: plan.rows,
	};
}

export interface SimulationCsvLabels {
	scenario: string;
	period: string;
	payment: string;
	interest: string;
	capital: string;
	balance: string;
}

function csvCell(value: string | number) {
	const text = String(value);
	return /[",;\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** One amortization table with a scenario column, ready to pivot in a sheet. */
export function buildSimulationCsv(
	items: { scenario: SimulationScenario; result: SimulationResult | null }[],
	labels: SimulationCsvLabels,
): string {
	const header = [
		labels.scenario,
		labels.period,
		labels.payment,
		labels.interest,
		labels.capital,
		labels.balance,
	];
	const lines = items.flatMap(({ scenario, result }) =>
		(result?.rows ?? []).map((row) =>
			[
				scenario.name,
				row.period,
				row.payment.toFixed(2),
				row.interest.toFixed(2),
				row.capital.toFixed(2),
				row.balance.toFixed(2),
			]
				.map(csvCell)
				.join(","),
		),
	);
	// The BOM makes Excel open accented names as UTF-8.
	return `﻿${[header.map(csvCell).join(","), ...lines].join("\r\n")}`;
}

export function buildSimulationJson(
	items: { scenario: SimulationScenario; result: SimulationResult | null }[],
	exportedAt = new Date(),
): string {
	return JSON.stringify(
		{
			version: SIMULATION_EXPORT_VERSION,
			exportedAt: exportedAt.toISOString(),
			scenarios: items.map(({ scenario, result }) => {
				const { id: _id, ...input } = scenario;
				return {
					input,
					result: result && {
						financed: result.financed,
						monthly: result.monthly,
						totalPaid: result.totalPaid,
						interest: result.interest,
						totalCost: result.totalCost,
						costPercent: result.costPercent,
						tae: result.tae,
						lastPaymentDate: result.lastPaymentDate,
						schedule: result.rows,
					},
				};
			}),
		},
		null,
		"\t",
	);
}
