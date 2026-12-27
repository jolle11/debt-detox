"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import BrandLogo from "@/components/ui/BrandLogo";
import FormInput from "@/components/ui/FormInput";
import pb from "@/lib/pocketbase";
import { type ResetPasswordFormData, resetPasswordSchema } from "@/lib/schemas";

export default function ResetPasswordForm() {
	const t = useTranslations("auth.reset");
	const tv = useTranslations("validation");
	const [token, setToken] = useState<string | null>(null);
	const [status, setStatus] = useState<
		"form" | "done" | "invalid" | "unavailable"
	>("form");
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ResetPasswordFormData>({
		resolver: zodResolver(resetPasswordSchema),
	});

	// The token travels after the #, which never reaches the server, and leaves
	// the address bar as soon as it is read.
	useEffect(() => {
		const value = window.location.hash.slice(1);
		if (value) {
			setToken(value);
			window.history.replaceState(null, "", window.location.pathname);
		} else {
			setToken((current) => current ?? "");
		}
	}, []);

	const onSubmit = async (data: ResetPasswordFormData) => {
		try {
			await pb
				.collection("users")
				.confirmPasswordReset(token ?? "", data.password, data.passwordConfirm);
			// The new password ends every open session, this one included.
			pb.authStore.clear();
			setStatus("done");
		} catch (error) {
			setStatus(
				(error as { status?: number }).status === 400
					? "invalid"
					: "unavailable",
			);
		}
	};

	if (token === null) return null;
	const isInvalid = token === "" || status === "invalid";

	return (
		<div className="card bg-base-100 shadow-xl w-full max-w-md">
			<div className="card-body gap-4">
				<BrandLogo small />
				<h1 className="text-2xl font-bold">{t("title")}</h1>
				{status === "done" ? (
					<output className="alert alert-success">{t("done")}</output>
				) : isInvalid ? (
					<div role="alert" className="alert alert-error">
						{t("invalid")}
					</div>
				) : (
					<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
						{status === "unavailable" && (
							<div role="alert" className="alert alert-error">
								{t("unavailable")}
							</div>
						)}
						<FormInput
							type="password"
							label={t("password")}
							autoComplete="new-password"
							registration={register("password")}
							error={errors.password && tv("minLength", { min: 8 })}
						/>
						<FormInput
							type="password"
							label={t("confirmPassword")}
							autoComplete="new-password"
							registration={register("passwordConfirm")}
							error={errors.passwordConfirm && tv("passwordMismatch")}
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
				{(status === "done" || isInvalid) && (
					<a href="/" className="btn btn-primary">
						{t("goHome")}
					</a>
				)}
			</div>
		</div>
	);
}
