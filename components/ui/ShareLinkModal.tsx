"use client";

import {
	CheckIcon,
	CopyIcon,
	LinkSimpleIcon,
	TrashIcon,
	XIcon,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import SegmentedControl from "@/components/ui/SegmentedControl";
import type { ExpiresIn } from "@/hooks/useShareDebt";
import { useToast } from "@/hooks/useToast";

const EXPIRATIONS: ExpiresIn[] = ["24h", "7d", "30d", "never"];

interface ShareLinkModalProps<T extends string> {
	title: string;
	/** What the link shows no matter the options. */
	alwaysVisible: string;
	/** Optional fields, with their starting value. */
	fields: Record<T, { label: string; visible: boolean }>;
	activeLinks: { id?: string; token: string; expires_at: string }[];
	isCreating: boolean;
	onCreate: (
		expiresIn: ExpiresIn,
		visible: Record<T, boolean>,
	) => Promise<string>;
	onRevoke: (id: string) => Promise<void>;
	onClose: () => void;
}

/** Creates and lists public links. Render it only while it is open. */
export default function ShareLinkModal<T extends string>({
	title,
	alwaysVisible,
	fields,
	activeLinks,
	isCreating,
	onCreate,
	onRevoke,
	onClose,
}: ShareLinkModalProps<T>) {
	const t = useTranslations("share");
	const tc = useTranslations("common");
	const locale = useLocale();
	const toast = useToast();
	const names = Object.keys(fields) as T[];
	const [expiresIn, setExpiresIn] = useState<ExpiresIn>("7d");
	const [visible, setVisible] = useState(
		() =>
			Object.fromEntries(
				names.map((name) => [name, fields[name].visible]),
			) as Record<T, boolean>,
	);
	const [link, setLink] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);

	const handleCreate = async () => {
		try {
			setLink(await onCreate(expiresIn, visible));
			setCopied(false);
		} catch {
			toast.error("shareLinkError");
		}
	};

	const handleCopy = async () => {
		if (!link) return;
		try {
			await navigator.clipboard.writeText(link);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			toast.error("clipboardError");
		}
	};

	const handleRevoke = async (id: string) => {
		try {
			await onRevoke(id);
		} catch {
			toast.error("revokeLinkError");
		}
	};

	const formatExpiration = (date: string) =>
		new Date(date).toLocaleDateString(locale, {
			day: "numeric",
			month: "short",
			year: "numeric",
		});

	return (
		<Modal onClose={onClose}>
			<div className="modal-box max-w-lg space-y-5">
				<div className="flex items-center justify-between gap-2">
					<h3 className="text-lg font-bold">{title}</h3>
					<button
						type="button"
						className="btn btn-ghost btn-sm btn-circle"
						onClick={onClose}
						aria-label={tc("close")}
					>
						<XIcon size={20} />
					</button>
				</div>

				<div className="space-y-3">
					<div>
						<h4 className="font-semibold">{t("visibleFields")}</h4>
						<p className="text-sm text-base-content/70">{alwaysVisible}</p>
					</div>
					{names.map((name) => (
						<label
							key={name}
							className="flex cursor-pointer items-center justify-between text-sm"
						>
							{fields[name].label}
							<input
								type="checkbox"
								className="toggle toggle-sm"
								checked={visible[name]}
								onChange={(event) =>
									setVisible((current) => ({
										...current,
										[name]: event.target.checked,
									}))
								}
							/>
						</label>
					))}
				</div>

				<div className="space-y-2">
					<h4 className="font-semibold">{t("expiration")}</h4>
					<SegmentedControl
						label={t("expiration")}
						options={EXPIRATIONS.map((id) => ({
							id,
							label: t(`expiresIn.${id}`),
						}))}
						value={expiresIn}
						onChange={setExpiresIn}
						className="w-full"
					/>
				</div>

				<button
					type="button"
					className="btn btn-primary w-full"
					onClick={handleCreate}
					disabled={isCreating}
				>
					{isCreating ? (
						<span className="loading loading-spinner loading-sm" />
					) : (
						<LinkSimpleIcon className="h-4 w-4" />
					)}
					{t("generate")}
				</button>

				{link && (
					<div className="flex items-center gap-2">
						<input
							type="text"
							aria-label={title}
							className="input input-sm input-bordered min-w-0 flex-1"
							value={link}
							readOnly
						/>
						<button
							type="button"
							className="btn btn-outline btn-sm"
							onClick={handleCopy}
						>
							{copied ? (
								<CheckIcon className="h-4 w-4" />
							) : (
								<CopyIcon className="h-4 w-4" />
							)}
							{t(copied ? "copied" : "copy")}
						</button>
					</div>
				)}

				{activeLinks.length > 0 && (
					<div>
						<h4 className="font-semibold">{t("activeLinks")}</h4>
						<ul className="divide-y divide-base-300">
							{activeLinks.map((active) => (
								<li
									key={active.id}
									className="flex items-center justify-between gap-3 py-2 text-sm"
								>
									<span>
										<span className="font-mono">{active.token.slice(-8)}</span>
										<span className="ml-3 text-base-content/70">
											{new Date(active.expires_at).getFullYear() >= 9999
												? t("neverExpires")
												: `${t("expiresAt")} ${formatExpiration(active.expires_at)}`}
										</span>
									</span>
									<button
										type="button"
										className="btn btn-ghost btn-sm btn-square"
										onClick={() => handleRevoke(active.id ?? "")}
										title={t("revoke")}
										aria-label={t("revoke")}
									>
										<TrashIcon className="h-4 w-4" />
									</button>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
			<button
				type="button"
				className="modal-backdrop"
				aria-label={tc("close")}
				onClick={onClose}
			/>
		</Modal>
	);
}
