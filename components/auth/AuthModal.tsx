"use client";

import { XIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import ForgotPasswordForm from "./ForgotPasswordForm";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

interface AuthModalProps {
	isOpen: boolean;
	onClose: () => void;
	initialMode?: "login" | "register";
}

export default function AuthModal({
	isOpen,
	onClose,
	initialMode = "login",
}: AuthModalProps) {
	const [mode, setMode] = useState<"login" | "register" | "forgot">(
		initialMode,
	);

	useEffect(() => {
		if (isOpen) setMode(initialMode);
	}, [isOpen, initialMode]);
	const t = useTranslations("auth");

	if (!isOpen) return null;

	return (
		<Modal onClose={onClose}>
			<div className="modal-box max-w-md">
				<div className="mb-6">
					<div className="flex items-center justify-between gap-4">
						<h3 className="font-bold text-lg">{t(`${mode}.title`)}</h3>
						<button
							type="button"
							className="btn btn-ghost btn-sm btn-circle"
							onClick={onClose}
							aria-label={t("session.close")}
						>
							<XIcon size={20} />
						</button>
					</div>
					{mode === "forgot" && (
						<p className="mt-1 text-sm text-base-content/70">
							{t("forgot.subtitle")}
						</p>
					)}
				</div>

				{mode === "login" ? (
					<LoginForm
						onToggleForm={() => setMode("register")}
						onForgotPassword={() => setMode("forgot")}
						onSuccess={onClose}
					/>
				) : mode === "register" ? (
					<RegisterForm
						onToggleForm={() => setMode("login")}
						onSuccess={onClose}
					/>
				) : (
					<ForgotPasswordForm onBack={() => setMode("login")} />
				)}
			</div>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; the modal has its own close controls */}
			<div className="modal-backdrop" onClick={onClose}></div>
		</Modal>
	);
}
