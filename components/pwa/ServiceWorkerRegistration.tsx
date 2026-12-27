"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
	useEffect(() => {
		if (
			process.env.NODE_ENV !== "production" ||
			typeof window === "undefined" ||
			!("serviceWorker" in navigator)
		) {
			return;
		}

		// On the first visit there is no old version to replace.
		let hadController = Boolean(navigator.serviceWorker.controller);
		let reloading = false;
		const handleControllerChange = () => {
			if (!hadController) {
				hadController = true;
				return;
			}
			if (reloading) return;
			reloading = true;
			window.location.reload();
		};

		navigator.serviceWorker.addEventListener(
			"controllerchange",
			handleControllerChange,
		);

		void navigator.serviceWorker
			.register("/sw.js", { updateViaCache: "none" })
			.then((registration) => registration.update())
			// Offline, or blocked by the browser: the app works without it.
			.catch(() => {});

		return () => {
			navigator.serviceWorker.removeEventListener(
				"controllerchange",
				handleControllerChange,
			);
		};
	}, []);

	return null;
}
