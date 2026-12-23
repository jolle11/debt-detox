"use client";

import {
	CalculatorIcon,
	FileCodeIcon,
	FileCsvIcon,
	PlusIcon,
	TableIcon,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import AuthModal from "@/components/auth/AuthModal";
import CreateDebtModal from "@/components/debt/CreateDebtModal";
import LanguageSelector from "@/components/LanguageSelector";
import BrandLogo from "@/components/ui/BrandLogo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { Link } from "@/i18n/routing";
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
import { scenarioColor } from "./scenarioColors";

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
										name: base.name ? `${base.name} (2)` : "",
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

	const monthLabel = (period: string) =>
		new Date(`${period}-01T00:00:00`).toLocaleDateString(locale, {
			month: "short",
			year: "numeric",
		});

	const isGuest = !loading && !user;

	return (
		<div className={isGuest ? "min-h-screen bg-base-200" : undefined}>
			{isGuest && (
				<header className="bg-base-100/80 backdrop-blur border-b border-base-300 sticky top-0 z-30">
					<div className="container mx-auto px-2 sm:px-4 h-14 flex items-center gap-1 sm:gap-2">
						<Link
							href="/"
							className="btn btn-ghost text-lg font-bold px-2 shrink-0"
							aria-label="Debt Detox"
						>
							<BrandLogo nameClassName="hidden sm:inline" />
						</Link>
						<div className="flex-1 min-w-0" />
						<LanguageSelector />
						<ThemeToggle />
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
					</div>
				</header>
			)}

			<div className={`space-y-6 ${isGuest ? "container mx-auto p-4" : ""}`}>
				<div className="flex flex-col sm:flex-row sm:items-end gap-3 justify-between">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
							<CalculatorIcon className="w-7 h-7 text-primary" />
							{t("title")}
						</h1>
						<p className="text-base-content/70 mt-1">{t("subtitle")}</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							className="btn btn-sm btn-ghost gap-1"
							onClick={exportCsv}
							disabled={series.length === 0}
						>
							<FileCsvIcon className="w-4 h-4" />
							CSV
						</button>
						<button
							type="button"
							className="btn btn-sm btn-ghost gap-1"
							onClick={exportJson}
							disabled={series.length === 0}
						>
							<FileCodeIcon className="w-4 h-4" />
							JSON
						</button>
						<button
							type="button"
							className="btn btn-sm btn-primary gap-1"
							onClick={() => add()}
							disabled={scenarios.length >= MAX_SCENARIOS}
							title={
								scenarios.length >= MAX_SCENARIOS
									? t("maxScenarios", { max: MAX_SCENARIOS })
									: undefined
							}
						>
							<PlusIcon className="w-4 h-4" />
							{t("addScenario")}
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
							className="card border-2 border-dashed border-base-300 min-h-48 flex items-center justify-center gap-2 text-base-content/60 hover:border-primary hover:text-primary transition-colors"
							onClick={() => add()}
						>
							<PlusIcon className="w-8 h-8" />
							<span className="font-medium">{t("addScenario")}</span>
						</button>
					)}
				</div>

				{series.length > 0 && (
					<>
						<ScenarioComparison items={items} formatCurrency={formatCurrency} />
						<div className="grid gap-6 lg:grid-cols-2">
							<BalanceChart series={series} formatCurrency={formatCurrency} />
							<CostChart series={series} formatCurrency={formatCurrency} />
						</div>
					</>
				)}

				{scheduleItem?.result && (
					<section className="card bg-base-100 border border-base-300">
						<div className="card-body p-4 sm:p-6 gap-3">
							<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
								<h2 className="card-title text-lg">
									<TableIcon className="w-5 h-5" />
									{t("schedule.title")}
								</h2>
								{series.length > 1 && (
									<div className="join">
										{series.map((s) => (
											<button
												key={s.id}
												type="button"
												className={`btn btn-xs join-item ${s.id === scheduleItem.scenario.id ? "btn-active" : ""}`}
												onClick={() => setScheduleId(s.id)}
											>
												<span
													className="w-2 h-2 rounded-full"
													style={{ background: scenarioColor(s.index) }}
												/>
												{s.name}
											</button>
										))}
									</div>
								)}
							</div>
							<div className="max-h-96 overflow-y-auto">
								<table className="table table-xs table-pin-rows">
									<thead>
										<tr>
											<th>#</th>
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
												<td className="text-base-content/50">{i + 1}</td>
												<td>{monthLabel(row.period)}</td>
												<td className="text-right">
													{formatCurrency(row.payment)}
												</td>
												<td className="text-right text-error/80">
													{formatCurrency(row.interest)}
												</td>
												<td className="text-right">
													{formatCurrency(row.capital)}
												</td>
												<td className="text-right font-medium">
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

				<p className="text-xs text-base-content/50 text-center pb-4">
					{t("disclaimer")}
				</p>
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
