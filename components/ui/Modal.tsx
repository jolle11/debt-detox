"use client";

import { type ReactNode, useEffect, useRef } from "react";

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

// Only the modal on top reacts to the keyboard.
const openModals: HTMLElement[] = [];

interface ModalProps {
	/** Called with Escape. Leave it out while the modal can't be closed. */
	onClose?: () => void;
	children: ReactNode;
}

/**
 * Dialog semantics and keyboard handling around a DaisyUI modal: Escape closes,
 * Tab stays inside and the focus goes back where it was. The first heading
 * inside names the dialog. Render it only while it is open.
 */
export default function Modal({ onClose, children }: ModalProps) {
	const ref = useRef<HTMLDivElement>(null);
	const close = useRef(onClose);
	close.current = onClose;

	useEffect(() => {
		const modal = ref.current;
		if (!modal) return;
		const previous = document.activeElement as HTMLElement | null;
		openModals.push(modal);

		const heading = modal.querySelector("h2, h3");
		if (heading) {
			heading.id ||= `modal-title-${openModals.length}-${Date.now()}`;
			modal.setAttribute("aria-labelledby", heading.id);
		}
		if (!modal.contains(document.activeElement)) modal.focus();

		const onKeyDown = (event: KeyboardEvent) => {
			if (openModals.at(-1) !== modal) return;
			if (event.key === "Escape") {
				close.current?.();
				return;
			}
			if (event.key !== "Tab") return;
			const items = [...modal.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
				(item) => item.offsetParent !== null,
			);
			const first = items[0];
			const last = items.at(-1);
			if (!first || !last) return;
			const active = document.activeElement;
			if (event.shiftKey && (active === first || active === modal)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		};
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("keydown", onKeyDown);
			openModals.splice(openModals.indexOf(modal), 1);
			previous?.focus?.();
		};
	}, []);

	return (
		<div
			ref={ref}
			role="dialog"
			aria-modal="true"
			tabIndex={-1}
			className="modal modal-open outline-none"
		>
			{children}
		</div>
	);
}
