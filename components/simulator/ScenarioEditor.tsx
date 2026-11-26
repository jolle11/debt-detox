"use client";

import { CopyIcon, PlusCircleIcon, TrashIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type {
	SimulationResult,
	SimulationScenario,
} from "@/lib/financingSimulator";
import { scenarioColor } from "./scenarioColors";

type NumericField =
	| "price"
	| "downPayment"
	| "tin"
	| "months"
	| "openingFee"
	| "finalPayment";

const NUMERIC_FIELDS: { field: NumericField; step: string; suffix: string }[] =
	[
		{ field: "price", step: "0.01", suffix: "€" },
		{ field: "downPayment", step: "0.01", suffix: "€" },
		{ field: "tin", step: "0.01", suffix: "%" },
		{ field: "months", step: "1", suffix: "" },
		{ field: "openingFee", step: "0.01", suffix: "€" },
		{ field: "finalPayment", step: "0.01", suffix: "€" },
	];

interface ScenarioEditorProps {
	index: number;
	scenario: SimulationScenario;
	result: SimulationResult | null;
	formatCurrency: (value: number) => string;
	canRemove: boolean;
	canDuplicate: boolean;
	onChange: (scenario: SimulationScenario) => void;
	onRemove: () => void;
	onDuplicate: () => void;
	onCreateDebt: () => void;
}

export default function ScenarioEditor({
	index,
	scenario,
	result,
	formatCurrency,
	canRemove,
	canDuplicate,
	onChange,
	onRemove,
	onDuplicate,
	onCreateDebt,
}: ScenarioEditorProps) {
	const t = useTranslations("financingSimulator");
	const color = scenarioColor(index);

	const setNumber = (field: NumericField, raw: string) => {
		const value = Number.parseFloat(raw.replace(",", "."));
		onChange({ ...scenario, [field]: Number.isFinite(value) ? value : 0 });
	};

	return (
		<article
			className="card bg-base-100 border border-base-300 border-t-4"
			style={{ borderTopColor: color }}
		>
			<div className="card-body p-4 gap-3">
				<div className="flex items-center gap-2">
					<span
						className="w-3 h-3 rounded-full shrink-0"
						style={{ background: color }}
						aria-hidden
					/>
					<input
						className="input input-ghost input-sm font-semibold flex-1 min-w-0 px-1"
						value={scenario.name}
						placeholder={t("defaultName", { number: index + 1 })}
						aria-label={t("name")}
						onChange={(event) =>
							onChange({ ...scenario, name: event.target.value })
						}
					/>
					<button
						type="button"
						className="btn btn-ghost btn-xs btn-square"
						title={t("duplicate")}
						aria-label={t("duplicate")}
						disabled={!canDuplicate}
						onClick={onDuplicate}
					>
						<CopyIcon className="w-4 h-4" />
					</button>
					<button
						type="button"
						className="btn btn-ghost btn-xs btn-square text-error"
						title={t("remove")}
						aria-label={t("remove")}
						disabled={!canRemove}
						onClick={onRemove}
					>
						<TrashIcon className="w-4 h-4" />
					</button>
				</div>

				<div className="grid grid-cols-2 gap-2">
					{NUMERIC_FIELDS.map(({ field, step, suffix }) => (
						<label key={field} className="form-control">
							<span className="label-text text-xs text-base-content/70 mb-1">
								{t(`fields.${field}`)}
							</span>
							<label className="input input-sm input-bordered flex items-center gap-1 w-full">
								<input
									type="number"
									inputMode="decimal"
									min="0"
									step={step}
									className="grow min-w-0"
									value={scenario[field] || ""}
									placeholder="0"
									onChange={(event) => setNumber(field, event.target.value)}
								/>
								{suffix && (
									<span className="text-base-content/50 text-xs">{suffix}</span>
								)}
							</label>
						</label>
					))}
					<label className="form-control col-span-2">
						<span className="label-text text-xs text-base-content/70 mb-1">
							{t("fields.firstPaymentDate")}
						</span>
						<input
							type="date"
							className="input input-sm input-bordered w-full"
							value={scenario.firstPaymentDate}
							onChange={(event) =>
								onChange({ ...scenario, firstPaymentDate: event.target.value })
							}
						/>
					</label>
				</div>

				{result ? (
					<div className="rounded-xl bg-base-200 p-3 text-center">
						<div className="text-xs text-base-content/60">
							{t("results.monthly")}
						</div>
						<div className="text-2xl font-bold" style={{ color }}>
							{formatCurrency(result.monthly)}
						</div>
						<div className="text-xs text-base-content/60 mt-1">
							{t("results.monthlyDetail", {
								months: result.rows.length,
								total: formatCurrency(result.totalPaid),
							})}
						</div>
					</div>
				) : (
					<div className="alert alert-warning text-sm py-2">{t("invalid")}</div>
				)}

				<button
					type="button"
					className="btn btn-outline btn-sm gap-2"
					disabled={!result}
					onClick={onCreateDebt}
				>
					<PlusCircleIcon className="w-4 h-4" />
					{t("createDebt")}
				</button>
			</div>
		</article>
	);
}
