"use client";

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
			<div className="modal-box relative max-w-lg">
				<button
					className="btn btn-sm btn-circle absolute right-2 top-2 z-10"
					onClick={onClose}
					aria-label={t("session.close")}
				>
					✕
				</button>

				<div className="text-center mb-6">
					<h3 className="font-bold text-2xl mb-2">{t(`${mode}.title`)}</h3>
					<p className="text-base-content/70 text-sm">
						{t(`${mode}.subtitle`)}
					</p>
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
