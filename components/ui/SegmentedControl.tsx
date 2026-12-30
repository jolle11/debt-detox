interface SegmentedControlProps<T extends string> {
	/** Names the group for screen readers. */
	label: string;
	options: readonly { id: T; label: string; count?: number }[];
	value: T;
	onChange: (value: T) => void;
	size?: "sm" | "md";
	disabled?: boolean;
	className?: string;
}

/** One choice out of a few. Neutral, so it never competes with the main button. */
export default function SegmentedControl<T extends string>({
	label,
	options,
	value,
	onChange,
	size = "sm",
	disabled,
	className = "",
}: SegmentedControlProps<T>) {
	return (
		<fieldset
			aria-label={label}
			disabled={disabled}
			className={`inline-flex max-w-full gap-1 rounded-lg bg-base-200 p-1 ${className}`}
		>
			{options.map((option) => (
				<button
					type="button"
					key={option.id}
					onClick={() => onChange(option.id)}
					aria-pressed={value === option.id}
					className={`flex-1 cursor-pointer whitespace-nowrap rounded-sm font-medium ${size === "md" ? "px-3 py-2 text-sm sm:px-4" : "px-2.5 py-1 text-xs"} ${
						value === option.id
							? "bg-base-100 ring-1 ring-base-300"
							: "text-base-content/70 hover:text-base-content"
					}`}
				>
					{option.label}
					{option.count ? (
						<span className="ml-1.5 font-normal text-base-content/70">
							{option.count}
						</span>
					) : null}
				</button>
			))}
		</fieldset>
	);
}
