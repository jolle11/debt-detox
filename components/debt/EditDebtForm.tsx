"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import FinancingFields from "@/components/debt/FinancingFields";
import FormCheckbox from "@/components/ui/FormCheckbox";
import FormInput from "@/components/ui/FormInput";
import { useCurrency } from "@/hooks/useCurrency";
import type { EditDebtInput } from "@/hooks/useEditDebt";
import { usePayments } from "@/hooks/usePayments";
import { getTodayDateOnly, normalizeDateOnlyString } from "@/lib/dateOnly";
import {
	calculateNumberOfPayments,
	resolveFinalPaymentDate,
} from "@/lib/debtDates";
import { suggestMonthlyAmount } from "@/lib/financing";
import { type EditDebtFormData, editDebtSchema } from "@/lib/schemas";
import type { Debt } from "@/lib/types";
import { hasParticipants } from "@/utils/debtCalculations";

interface EditDebtFormProps {
	debt: Debt;
	onSubmit: (debt: EditDebtInput) => void;
	onCancel: () => void;
	isSubmitting?: boolean;
}

/** The payments that fit up to the end date, or 0 if it comes too early. */
function countPayments(data: EditDebtFormData): number {
	try {
		return calculateNumberOfPayments({
			first_payment_date: data.first_payment_date,
			final_payment_date: data.final_payment_date ?? "",
			final_payment: data.final_payment,
		});
	} catch {
		return 0;
	}
}

function toFormValues(debt: Debt): EditDebtFormData {
	return {
		name: debt.name || "",
		entity: debt.entity || "",
		down_payment: debt.down_payment ?? undefined,
		first_payment_date: normalizeDateOnlyString(debt.first_payment_date || ""),
		monthly_amount: debt.monthly_amount,
		is_shared: debt.is_shared ?? false,
		autopay: debt.autopay ?? false,
		correct_total: true,
		number_of_payments: debt.number_of_payments,
		final_payment: debt.final_payment ?? undefined,
		final_payment_date: normalizeDateOnlyString(debt.final_payment_date || ""),
		financed_amount: debt.financed_amount || undefined,
		tin: debt.tin || undefined,
		tae: debt.tae || undefined,
		opening_fee: debt.opening_fee || undefined,
	};
}

export default function EditDebtForm({
	debt,
	onSubmit,
	onCancel,
	isSubmitting = false,
}: EditDebtFormProps) {
	const t = useTranslations();
	const tv = useTranslations("validation");
	const tc = useTranslations("collaboration");
	const { formatCurrency } = useCurrency();

	const {
		register,
		handleSubmit,
		watch,
		setValue,
		setError,
		formState: { errors, dirtyFields },
	} = useForm<EditDebtFormData>({
		resolver: zodResolver(editDebtSchema),
		values: toFormValues(debt),
	});

	// Once a plan has started its original terms set the total owed, so ask whether
	// new figures fix a mistake. Extra payments that changed the plan rule it out.
	const { payments } = usePayments(debt.id);
	const hasStarted =
		normalizeDateOnlyString(debt.first_payment_date) <= getTodayDateOnly() ||
		payments.some((payment) => payment.paid);
	const asksAboutTotal =
		hasStarted &&
		!payments.some((payment) => payment.strategy_snapshot) &&
		(Number(watch("monthly_amount")) !== debt.monthly_amount ||
			Number(watch("number_of_payments")) !== debt.number_of_payments ||
			Boolean(dirtyFields.final_payment_date));

	const suggestedMonthly = suggestMonthlyAmount(
		watch("financed_amount"),
		watch("tin"),
		watch("number_of_payments"),
		watch("final_payment"),
	);

	const onFormSubmit = (data: EditDebtFormData) => {
		const { first_payment_date, final_payment, final_payment_date } = data;
		let { number_of_payments } = data;
		if (final_payment_date && dirtyFields.final_payment_date) {
			const byDate = countPayments(data);
			// A new end date moves the number of payments, unless both were changed
			// or it is the date of a separate final payment.
			if (!final_payment && !dirtyFields.number_of_payments && byDate)
				number_of_payments = byDate;
			const matches = final_payment
				? byDate >= number_of_payments
				: byDate === number_of_payments;
			if (!matches) {
				setError("final_payment_date", {
					message: byDate ? "mismatch" : "order",
				});
				return;
			}
		}

		const debtData: EditDebtInput = {
			correct_total: asksAboutTotal && data.correct_total,
			id: debt.id,
			user_id: debt.user_id,
			name: data.name,
			entity: data.entity,
			down_payment: data.down_payment || undefined,
			first_payment_date: data.first_payment_date,
			monthly_amount: data.monthly_amount,
			is_shared: data.is_shared,
			autopay: data.autopay,
			invite_email: data.invite_email,
			number_of_payments,
			final_payment: data.final_payment || undefined,
			final_payment_date: resolveFinalPaymentDate({
				first_payment_date,
				number_of_payments,
				final_payment,
				final_payment_date: final_payment_date || undefined,
			}),
			financed_amount: data.financed_amount || undefined,
			tin: data.tin || undefined,
			tae: data.tae || undefined,
			opening_fee: data.opening_fee || undefined,
		};

		onSubmit(debtData);
	};

	return (
		<div className="card bg-base-100 shadow-xl">
			<div className="card-body">
				<form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<FormInput
							label={t("debt.create.name")}
							registration={register("name")}
							placeholder={t("debt.create.namePlaceholder")}
							error={errors.name?.message ? tv("required") : undefined}
						/>

						<FormInput
							label={t("debt.create.entity")}
							registration={register("entity")}
							placeholder={t("debt.create.entityPlaceholder")}
							error={errors.entity?.message ? tv("required") : undefined}
						/>
					</div>

					{/* Entrada */}
					<div className="grid grid-cols-1 gap-4">
						<FormInput
							label={t("debt.create.downPayment")}
							type="number"
							step="0.01"
							min="0"
							registration={register("down_payment")}
							placeholder="0.00"
						/>
					</div>

					{/* Fechas de cuotas */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<FormInput
							label={t("debt.create.firstPaymentDate")}
							type="date"
							registration={register("first_payment_date")}
							error={
								errors.first_payment_date?.message ? tv("required") : undefined
							}
						/>

						<FormInput
							label={t("debt.create.finalPaymentDate")}
							type="date"
							registration={register("final_payment_date")}
							error={
								errors.final_payment_date
									? tv(
											errors.final_payment_date.message === "mismatch"
												? "paymentPlanMismatch"
												: "finalDateAfterFirst",
										)
									: undefined
							}
						/>
					</div>

					{/* Importes y cuotas */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<FormInput
							label={t("debt.create.monthlyAmount")}
							type="number"
							step="0.01"
							min="0.01"
							registration={register("monthly_amount")}
							placeholder="0.00"
							error={
								errors.monthly_amount?.message ? tv("positive") : undefined
							}
						/>

						<FormInput
							label={t("debt.create.numberOfPayments")}
							type="number"
							step="1"
							min="1"
							registration={register("number_of_payments")}
							placeholder="12"
							error={
								errors.number_of_payments?.message ? tv("positive") : undefined
							}
						/>
					</div>

					<div className="grid grid-cols-1 gap-4">
						<FormInput
							label={t("debt.create.finalPayment")}
							type="number"
							step="0.01"
							min="0"
							registration={register("final_payment")}
							placeholder="0.00"
						/>
					</div>

					{asksAboutTotal && (
						<FormCheckbox
							label={t("debt.edit.correctTotal")}
							description={t("debt.edit.correctTotalDescription")}
							registration={register("correct_total")}
						/>
					)}

					<FinancingFields
						fields={{
							financed_amount: {
								registration: register("financed_amount"),
								error: errors.financed_amount ? tv("positive") : undefined,
							},
							tin: {
								registration: register("tin"),
								error: errors.tin ? tv("positive") : undefined,
							},
							tae: {
								registration: register("tae"),
								error: errors.tae ? tv("positive") : undefined,
							},
							opening_fee: {
								registration: register("opening_fee"),
								error: errors.opening_fee ? tv("positive") : undefined,
							},
						}}
						defaultOpen={Boolean(debt.financed_amount || debt.tin || debt.tae)}
						suggestedMonthly={suggestedMonthly}
						suggestedLabel={
							suggestedMonthly === null
								? null
								: formatCurrency(suggestedMonthly)
						}
						onUseSuggestion={(amount) =>
							setValue("monthly_amount", amount, { shouldValidate: true })
						}
					/>

					<FormCheckbox
						label={t("debt.create.autopay")}
						description={t("debt.create.autopayDescription")}
						registration={register("autopay")}
					/>

					<FormCheckbox
						label={t("debt.create.shared")}
						description={t("debt.create.sharedDescription")}
						registration={register("is_shared")}
						disabled={hasParticipants(debt)}
					/>

					<div className="rounded-xl border border-base-300 p-4 space-y-2">
						<FormInput
							label={tc("optionalEmail")}
							type="email"
							registration={register("invite_email")}
							error={errors.invite_email ? tv("email") : undefined}
						/>
						<p className="text-sm text-base-content/60">
							{tc("inviteFormHelp")}
						</p>
					</div>

					<div className="card-actions justify-end mt-8">
						<button
							type="button"
							className="btn btn-ghost"
							onClick={onCancel}
							disabled={isSubmitting}
						>
							{t("common.cancel")}
						</button>
						<button
							type="submit"
							className="btn btn-primary"
							disabled={isSubmitting}
						>
							{isSubmitting ? t("debt.edit.submitting") : t("debt.edit.submit")}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
