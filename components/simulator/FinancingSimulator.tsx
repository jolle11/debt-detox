"use client";

import { PlusIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import AuthModal from "@/components/auth/AuthModal";
import CreateDebtModal from "@/components/debt/CreateDebtModal";
import LanguageSelector from "@/components/LanguageSelector";
import BrandLogo from "@/components/ui/BrandLogo";
import SegmentedControl from "@/components/ui/SegmentedControl";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { Link } from "@/i18n/routing";
import { displayMonth } from "@/lib/dateOnly";
import { downloadFile } from "@/lib/exportDebts";
import {
	buildSimulationCsv,
	buildSimulationJson,
	createScenario,
	MAX_SCENARIOS,
	type SimulationScenario,
	scenarioToDebt,
	simulateScenario,
} from "@/lib/financingSimulator";
import type { CreateDebtFormData } from "@/lib/schemas";
import BalanceChart from "./BalanceChart";
import CostChart from "./CostChart";
import ScenarioComparison from "./ScenarioComparison";
import ScenarioEditor from "./ScenarioEditor";

const STORAGE_KEY = "debt-detox:financing-simulator";
// Signing in swaps the page layout and remounts it, so the pending debt waits here.
const PENDING_KEY = "debt-detox:financing-simulator:pending-debt";

function readPending(): Partial<CreateDebtFormData> | null {
	try {
		const raw = sessionStorage.getItem(PENDING_KEY);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}

function writePending(debt: Partial<CreateDebtFormData> | null) {
	try {
		if (debt) sessionStorage.setItem(PENDING_KEY, JSON.stringify(debt));
		else sessionStorage.removeItem(PENDING_KEY);
	} catch {
		// Without storage the flow still works as long as the page stays mounted.
	}
}

function defaultScenarios(): SimulationScenario[] {
	return [
		createScenario({ tin: 7, months: 48 }),
		createScenario({ tin: 5.5, months: 60, openingFee: 250 }),
	];
}

function loadScenarios(): SimulationScenario[] | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : null;
		if (!Array.isArray(parsed) || parsed.length === 0) return null;
		return parsed
			.slice(0, MAX_SCENARIOS)
			.map((item) => createScenario(item as Partial<SimulationScenario>));
	} catch {
		return null;
	}
}

export default function FinancingSimulator() {
	const t = useTranslations("financingSimulator");
	const locale = useLocale();
	const { user, loading } = useAuth();
	const { formatCurrency } = useCurrency();
	const [scenarios, setScenarios] =
		useState<SimulationScenario[]>(defaultScenarios);
	const [restored, setRestored] = useState(false);
	const [scheduleId, setScheduleId] = useState<string | null>(null);
	const [pendingDebt, setPendingDebt] =
		useState<Partial<CreateDebtFormData> | null>(null);
	const [showCreate, setShowCreate] = useState(false);
	const [showAuth, setShowAuth] = useState(false);

	useEffect(() => {
		const saved = loadScenarios();
		if (saved) setScenarios(saved);
		setPendingDebt(readPending());
		setRestored(true);
	}, []);

	useEffect(() => {
		if (!restored) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
		} catch {
			// Storage may be unavailable; the simulation still works.
		}
	}, [restored, scenarios]);

	// After signing up from "create financing", carry on where they left off.
	useEffect(() => {
		if (user && pendingDebt && !showCreate) {
			setShowAuth(false);
			setShowCreate(true);
		}
	}, [user, pendingDebt, showCreate]);

	const items = useMemo(
		() =>
			scenarios.map((scenario, index) => ({
				scenario,
				result: simulateScenario(scenario),
				name: scenario.name.trim() || t("defaultName", { number: index + 1 }),
			})),
		[scenarios, t],
	);
	const series = items.flatMap((item, index) =>
		item.result
			? [
					{
						id: item.scenario.id,
						name: item.name,
						index,
						result: item.result,
						downPayment: Math.max(0, item.scenario.downPayment),
					},
				]
			: [],
	);
	const scheduleItem =
		items.find((item) => item.scenario.id === scheduleId && item.result) ??
		items.find((item) => item.result);

	const update = (id: string, next: SimulationScenario) =>
		setScenarios((list) => list.map((s) => (s.id === id ? next : s)));
	const add = (base?: SimulationScenario) =>
		setScenarios((list) =>
			list.length >= MAX_SCENARIOS
				? list
				: [
						...list,
						createScenario(
							base
								? {
										...base,
										id: undefined,
										name: base.name ? `${base.name} 2` : "",
									}
								: {},
						),
					],
		);
	const remove = (id: string) =>
		setScenarios((list) => list.filter((s) => s.id !== id));

	const createDebt = (index: number) => {
		const item = items[index];
		const debt = scenarioToDebt(item.scenario);
		if (!debt) return;
		const pending = { ...debt, name: item.name };
		setPendingDebt(pending);
		writePending(pending);
		if (user) setShowCreate(true);
		else setShowAuth(true);
	};

	const exportItems = items.map(({ scenario, result, name }) => ({
		scenario: { ...scenario, name },
		result,
	}));
	const filename = `debt-detox-simulation-${new Date().toISOString().slice(0, 10)}`;
	const exportCsv = () =>
		downloadFile(
			buildSimulationCsv(exportItems, {
				scenario: t("export.columns.scenario"),
				period: t("export.columns.period"),
				payment: t("export.columns.payment"),
				interest: t("export.columns.interest"),
				capital: t("export.columns.capital"),
				balance: t("export.columns.balance"),
			}),
			`${filename}.csv`,
		);
	const exportJson = () =>
		downloadFile(
			buildSimulationJson(exportItems),
			`${filename}.json`,
			"application/json;charset=utf-8",
		);

	const monthLabel = (period: string) => displayMonth(period, locale);

	const isGuest = !loading && !user;

	return (
		<div className={isGuest ? "bg-base-200" : undefined}>
			{isGuest && (
				<header className="bg-base-100 border-b border-base-300 sticky top-0 z-30">
					<div className="navbar container mx-auto gap-1 sm:gap-2">
						<Link
							href="/"
							className="btn btn-ghost text-lg font-bold px-2 shrink-0"
							aria-label="Debt Detox"
						>
							<BrandLogo nameClassName="hidden sm:inline" />
						</Link>
						<div className="flex-1 min-w-0" />
						<LanguageSelector />
						<button
							type="button"
							className="btn btn-primary btn-sm whitespace-nowrap"
							onClick={() => {
								setPendingDebt(null);
								writePending(null);
								setShowAuth(true);
							}}
						>
							{t("signIn")}
						</button>
						<ThemeToggle />
					</div>
				</header>
			)}

			<div className={`space-y-4 ${isGuest ? "container mx-auto p-4" : ""}`}>
				<div className="flex flex-col sm:flex-row sm:items-end gap-3 justify-between">
					<div>
						<h1 className="text-2xl font-bold">{t("title")}</h1>
						<p className="text-base-content/70 mt-1">{t("subtitle")}</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							className="btn btn-sm btn-ghost"
							onClick={exportCsv}
							disabled={series.length === 0}
						>
							CSV
						</button>
						<button
							type="button"
							className="btn btn-sm btn-ghost"
							onClick={exportJson}
							disabled={series.length === 0}
						>
							JSON
						</button>
					</div>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{items.map((item, index) => (
						<ScenarioEditor
							key={item.scenario.id}
							index={index}
							scenario={item.scenario}
							result={item.result}
							formatCurrency={formatCurrency}
							canRemove={scenarios.length > 1}
							canDuplicate={scenarios.length < MAX_SCENARIOS}
							onChange={(next) => update(item.scenario.id, next)}
							onRemove={() => remove(item.scenario.id)}
							onDuplicate={() => add(item.scenario)}
							onCreateDebt={() => createDebt(index)}
						/>
					))}
					{scenarios.length < MAX_SCENARIOS && (
						<button
							type="button"
							className="card min-h-32 cursor-pointer items-center justify-center gap-2 border border-dashed border-base-content/40 text-base-content/70 hover:bg-base-100 hover:text-base-content"
							onClick={() => add()}
						>
							<PlusIcon className="h-5 w-5" />
							<span className="font-medium">{t("addScenario")}</span>
						</button>
					)}
				</div>

				{series.length > 0 && (
					<>
						<ScenarioComparison items={items} formatCurrency={formatCurrency} />
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
							<BalanceChart series={series} formatCurrency={formatCurrency} />
							<CostChart series={series} formatCurrency={formatCurrency} />
						</div>
					</>
				)}

				{scheduleItem?.result && (
					<section className="card panel">
						<div className="card-body p-4 sm:p-5 gap-3">
							<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
								<h2 className="card-title text-lg">{t("schedule.title")}</h2>
								{series.length > 1 && (
									<SegmentedControl
										label={t("schedule.title")}
										options={series.map(({ id, name }) => ({
											id,
											label: name,
										}))}
										value={scheduleItem.scenario.id}
										onChange={setScheduleId}
									/>
								)}
							</div>
							<div className="max-h-96 overflow-auto">
								<table className="table table-xs table-pin-rows">
									<thead>
										<tr>
											<th className="w-8" />
											<th>{t("export.columns.period")}</th>
											<th className="text-right">
												{t("export.columns.payment")}
											</th>
											<th className="text-right">
												{t("export.columns.interest")}
											</th>
											<th className="text-right">
												{t("export.columns.capital")}
											</th>
											<th className="text-right">
												{t("export.columns.balance")}
											</th>
										</tr>
									</thead>
									<tbody>
										{scheduleItem.result.rows.map((row, i) => (
											<tr key={row.period}>
												<td className="text-base-content/70">{i + 1}</td>
												<td>{monthLabel(row.period)}</td>
												<td className="font-mono text-right">
													{formatCurrency(row.payment)}
												</td>
												<td className="font-mono text-right">
													{formatCurrency(row.interest)}
												</td>
												<td className="font-mono text-right">
													{formatCurrency(row.capital)}
												</td>
												<td className="font-mono text-right font-medium">
													{formatCurrency(row.balance)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					</section>
				)}

				<p className="text-xs text-base-content/70">{t("disclaimer")}</p>
			</div>

			<AuthModal
				isOpen={showAuth}
				initialMode={pendingDebt ? "register" : "login"}
				onClose={() => setShowAuth(false)}
			/>
			<CreateDebtModal
				isOpen={showCreate}
				initialValues={pendingDebt ?? undefined}
				onClose={() => {
					setShowCreate(false);
					setPendingDebt(null);
					writePending(null);
				}}
			/>
		</div>
	);
}
