import { type ReactNode, useEffect, useState } from "react";

interface DisclosureProps {
	title: string;
	defaultOpen?: boolean;
	/** Opens it, so an error is never left out of sight. */
	hasError?: boolean;
	children: ReactNode;
}

export default function Disclosure({
	title,
	defaultOpen = false,
	hasError = false,
	children,
}: DisclosureProps) {
	const [isOpen, setIsOpen] = useState(defaultOpen || hasError);

	useEffect(() => {
		if (hasError) setIsOpen(true);
	}, [hasError]);

	return (
		<details
			className="rounded-xl border border-base-300 p-4"
			open={isOpen}
			onToggle={(event) => {
				if (event.target === event.currentTarget)
					setIsOpen(event.currentTarget.open);
			}}
			// The browser can't point at an invalid field while it is hidden.
			onInvalidCapture={() => setIsOpen(true)}
		>
			<summary className="cursor-pointer font-medium">{title}</summary>
			<div className="mt-3 space-y-4">{children}</div>
		</details>
	);
}
