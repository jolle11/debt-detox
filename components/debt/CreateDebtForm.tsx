"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import FinancingFields from "@/components/debt/FinancingFields";
import FormInput from "@/components/ui/FormInput";
import { useCurrency } from "@/hooks/useCurrency";
import {
	calculateNumberOfPayments,
	resolveFinalPaymentDate,
} from "@/lib/debtDates";
import { suggestMonthlyAmount } from "@/lib/financing";
import { type CreateDebtFormData, createDebtSchema } from "@/lib/schemas";
import type { Debt } from "@/lib/types";

interface CreateDebtFormProps {
	onSubmit: (
		debt: Omit<Debt, "id" | "user_id" | "created" | "updated" | "deleted">,
	) => void;
	onCancel: () => void;
	isSubmitting?: boolean;
	initialValues?: Partial<CreateDebtFormData>;
}

export default function CreateDebtForm({
	onSubmit,
	onCancel,
	isSubmitting = false,
	initialValues,
}: CreateDebtFormProps) {
	const t = useTranslations();
	const tv = useTranslations("validation");
	const tc = useTranslations("collaboration");
	const { formatCurrency } = useCurrency();

	const {
		register,
		handleSubmit,
		watch,
		setValue,
		formState: { errors },
	} = useForm<CreateDebtFormData>({
		resolver: zodResolver(createDebtSchema),
		defaultValues: {
			name: "",
			entity: "",
			down_payment: undefined,
			first_payment_date: "",
			monthly_amount: undefined,
			is_shared: false,
			number_of_payments: undefined,
			final_payment: undefined,
			final_payment_date: "",
			...initialValues,
		},
	});

	const suggestedMonthly = suggestMonthlyAmount(
		watch("financed_amount"),
		watch("tin"),
		watch("number_of_payments"),
		watch("final_payment"),
	);

	const onFormSubmit = (data: CreateDebtFormData) => {
		const numberOfPayments =
			data.number_of_payments ??
			calculateNumberOfPayments({
				first_payment_date: data.first_payment_date,
				final_payment_date: data.final_payment_date || "",
				final_payment: data.final_payment,
			});
		let finalPaymentDate = data.final_payment_date || "";
		if (data.first_payment_date && numberOfPayments) {
			finalPaymentDate = resolveFinalPaymentDate({
				first_payment_date: data.first_payment_date,
				number_of_payments: numberOfPayments,
				final_payment: data.final_payment,
				final_payment_date: data.final_payment_date || undefined,
			});
		}

		const debtData: Omit<
			Debt,
			"id" | "user_id" | "created" | "updated" | "deleted"
		> = {
			name: data.name,
			entity: data.entity,
			down_payment: data.down_payment || undefined,
			first_payment_date: data.first_payment_date,
			monthly_amount: data.monthly_amount,
			is_shared: data.is_shared,
			invite_email: data.invite_email,
			number_of_payments: numberOfPayments,
			final_payment: data.final_payment || undefined,
			final_payment_date: finalPaymentDate || undefined,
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
								errors.final_payment_date?.message
									? errors.final_payment_date.message.includes("follow")
										? tv("finalDateAfterFirst")
										: tv("paymentPlanRequired")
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
								errors.number_of_payments?.message
									? errors.number_of_payments.message.includes("required")
										? tv("paymentPlanRequired")
										: errors.number_of_payments.message.includes("match")
											? tv("paymentPlanMismatch")
											: tv("positive")
									: undefined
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

					<label className="flex items-start gap-3 p-4 rounded-xl border border-base-300 cursor-pointer hover:bg-base-200/50 transition-colors">
						<input
							type="checkbox"
							className="checkbox checkbox-primary mt-0.5"
							{...register("is_shared")}
						/>
						<span>
							<span className="block font-medium">
								{t("debt.create.shared")}
							</span>
							<span className="block text-sm text-base-content/60">
								{t("debt.create.sharedDescription")}
							</span>
						</span>
					</label>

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
							{isSubmitting
								? t("debt.create.submitting")
								: t("debt.create.submit")}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
