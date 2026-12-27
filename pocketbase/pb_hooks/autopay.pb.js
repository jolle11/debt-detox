// Registers direct-debit installments on their due date. It catches up on its
// own if the server was down, since it looks at every installment due so far.
cronAdd("debt_detox_autopay", "15 5 * * *", () => {
	const plan = require(`${__hooks}/lib/plan.js`);
	const today = new Date().toISOString().slice(0, 10);
	const debts = $app.findRecordsByFilter(
		"debts",
		"autopay = true && deleted = null && completed_at = null",
		"",
		0,
		0,
	);
	for (const { id } of debts) {
		try {
			$app.runInTransaction((app) => {
				const debt = app.findRecordById("debts", id);
				const owner = app.findRecordById("users", debt.getString("user_id"));
				plan.runAutopay(app, debt, owner, today);
			});
		} catch (error) {
			// One broken debt must not stop the rest.
			$app.logger().error("Autopay failed", "debt", id, "error", `${error}`);
		}
	}
});
