import type { UseFormRegisterReturn } from "react-hook-form";

interface FormCheckboxProps {
	label: string;
	description: string;
	registration: UseFormRegisterReturn;
	disabled?: boolean;
}

export default function FormCheckbox({
	label,
	description,
	registration,
	disabled,
}: FormCheckboxProps) {
	return (
		<label className="flex items-start gap-3 p-4 rounded-xl border border-base-300 cursor-pointer hover:bg-base-200/50 transition-colors">
			<input
				type="checkbox"
				className="checkbox checkbox-primary mt-0.5"
				{...registration}
				disabled={disabled}
			/>
			<span>
				<span className="block font-medium">{label}</span>
				<span className="block text-sm text-base-content/60">
					{description}
				</span>
			</span>
		</label>
	);
}
