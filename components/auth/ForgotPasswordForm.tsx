"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import FormInput from "@/components/ui/FormInput";
import pb from "@/lib/pocketbase";
import {
	type ForgotPasswordFormData,
	forgotPasswordSchema,
} from "@/lib/schemas";

export default function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
	const t = useTranslations("auth.forgot");
	const tv = useTranslations("validation");
	const [result, setResult] = useState<"sent" | "tooMany" | "error" | null>(
		null,
	);
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ForgotPasswordFormData>({
		resolver: zodResolver(forgotPasswordSchema),
	});

	const onSubmit = async ({ email }: ForgotPasswordFormData) => {
		try {
			await pb.collection("users").requestPasswordReset(email.trim());
			// The same answer whether or not the account exists.
			setResult("sent");
		} catch (error) {
			setResult(
				(error as { status?: number }).status === 429 ? "tooMany" : "error",
			);
		}
	};

	return (
		<div className="w-full max-w-md mx-auto space-y-6">
			{result === "sent" ? (
				<output className="alert alert-success">{t("sent")}</output>
			) : (
				<form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
					{result && (
						<div role="alert" className="alert alert-error">
							{t(result)}
						</div>
					)}
					<FormInput
						type="email"
						label={t("email")}
						autoComplete="email"
						registration={register("email")}
						error={errors.email && tv("email")}
					/>
					<button
						type="submit"
						className="btn btn-primary w-full"
						disabled={isSubmitting}
					>
						{isSubmitting && (
							<span className="loading loading-spinner loading-sm" />
						)}
						{t("submit")}
					</button>
				</form>
			)}
			<button
				type="button"
				className="link link-primary link-hover text-sm font-medium block mx-auto"
				onClick={onBack}
			>
				{t("back")}
			</button>
		</div>
	);
}
