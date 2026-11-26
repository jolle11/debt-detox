export const SCENARIO_COLORS = [
	"var(--color-primary)",
	"var(--color-secondary)",
	"var(--color-accent)",
	"var(--color-info)",
	"var(--color-success)",
	"var(--color-warning)",
];

export const scenarioColor = (index: number) =>
	SCENARIO_COLORS[index % SCENARIO_COLORS.length];
