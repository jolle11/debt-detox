import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import PocketBase from "pocketbase";
import { BASE_URL, startServer, stopServer } from "./helpers.mjs";

let admin;
let user;
let friend;

const status = (code) => (error) => error?.status === code;
const today = new Date().toISOString().slice(0, 10);

/** The 10th of the month, `offset` months away from the current one. */
function monthDate(offset, day = "10") {
	const date = new Date();
	return new Date(
		Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1),
	)
		.toISOString()
		.slice(0, 8)
		.concat(day);
}

async function signUp(email, name) {
	await admin.collection("users").create({
		email,
		name,
		password: "long-password",
		passwordConfirm: "long-password",
	});
	const client = new PocketBase(BASE_URL);
	await client.collection("users").authWithPassword(email, "long-password");
	return client;
}

async function createDebt(values = {}) {
	const { debt } = await user.send("/api/debt-detox/debts", {
		method: "POST",
		body: {
			name: "Car",
			entity: "Secret Bank",
			first_payment_date: monthDate(-2),
			monthly_amount: 100,
			number_of_payments: 12,
			...values,
		},
	});
	return debt;
}

const paymentsOf = (id) =>
	user
		.collection("payments")
		.getFullList({ filter: `debt_id = "${id}"`, sort: "year,month" });
const getDebt = (id) => user.collection("debts").getOne(id);
const mark = (id, date, body = {}) =>
	user.send(
		`/api/debt-detox/debts/${id}/payments/${Number(date.slice(0, 4))}/${Number(date.slice(5, 7))}`,
		{ method: "PUT", body },
	);
const extra = (id, amount, strategy = "none") =>
	user.send(`/api/debt-detox/debts/${id}/extra-payment`, {
		method: "POST",
		body: { amount, strategy },
	});
const complete = (id) =>
	user.send(`/api/debt-detox/debts/${id}/complete`, { method: "POST" });
const paidTotal = (payments) =>
	payments
		.filter((payment) => payment.paid)
		.reduce((sum, payment) => sum + payment.actual_amount, 0);

before(async () => {
	admin = await startServer();
	user = await signUp("owner@test.dev", "Owner");
	friend = await signUp("Friend@Test.dev", "Secret Friend");
});
after(stopServer);

// --- Public links ---

async function shareDebt(debtId, options) {
	const token = `token-for-${debtId}-0123456789abcdef`;
	await user.collection("shared_debts").create({
		debt_id: debtId,
		user_id: user.authStore.record.id,
		token,
		expires_at: "2099-01-01",
		...options,
	});
	return { headers: { "x-share-token": token } };
}

test("a share token does not open any collection", async () => {
	const debt = await createDebt();
	const options = await shareDebt(debt.id, { show_amounts: true });
	const visitor = new PocketBase(BASE_URL);
	for (const name of ["debts", "payments", "shared_debts", "shared_profiles"])
		assert.equal(
			(await visitor.collection(name).getFullList(options)).length,
			0,
			name,
		);
	await assert.rejects(
		visitor.collection("users").getOne(user.authStore.record.id, options),
		status(404),
	);
});

test("a shared debt leaves out everything its owner hid", async () => {
	const debt = await createDebt({ monthly_amount: 123.45 });
	await mark(debt.id, monthDate(-2));
	const hidden = await shareDebt(debt.id, {});
	const visitor = new PocketBase(BASE_URL);
	const shared = await visitor.send("/api/debt-detox/share/debt", hidden);
	const text = JSON.stringify(shared);
	assert.ok(!text.includes("Secret Bank"));
	assert.ok(!text.includes("123.45"));
	assert.ok(!text.includes(monthDate(-2).slice(0, 7)));
	assert.equal(shared.amounts, undefined);
	assert.deepEqual(shared.progress, { percentage: 8, paid: 1, total: 12 });
	assert.deepEqual(
		shared.installments.slice(0, 2).map((entry) => entry.status),
		["paid", "overdue"],
	);
});

test("a shared debt shows what its owner allowed", async () => {
	const debt = await createDebt();
	await mark(debt.id, monthDate(-2));
	const options = await shareDebt(debt.id, {
		show_amounts: true,
		show_entity: true,
		show_dates: true,
	});
	const shared = await new PocketBase(BASE_URL).send(
		"/api/debt-detox/share/debt",
		options,
	);
	assert.equal(shared.entity, "Secret Bank");
	assert.deepEqual(
		[shared.amounts.total, shared.amounts.paid, shared.amounts.remaining],
		[1200, 100, 1100],
	);
	assert.equal(shared.installments[0].period, monthDate(-2).slice(0, 7));
});

test("a shared profile respects its options and registered payments", async () => {
	const owner = await signUp("profile@test.dev", "Profile");
	const { debt } = await owner.send("/api/debt-detox/debts", {
		method: "POST",
		body: {
			name: "Hidden loan",
			entity: "Hidden bank",
			first_payment_date: monthDate(-6),
			monthly_amount: 100,
			number_of_payments: 12,
		},
	});
	const open = async (options, id) => {
		const token = `profile-token-${id}-0123456789abcdefghij`;
		await owner.collection("shared_profiles").create({
			user_id: owner.authStore.record.id,
			token,
			expires_at: "2099-01-01",
			...options,
		});
		return new PocketBase(BASE_URL).send("/api/debt-detox/share/profile", {
			headers: { "x-share-token": token },
		});
	};
	const hidden = await open({}, "a");
	assert.ok(!JSON.stringify(hidden).includes("Hidden"));
	assert.equal(hidden.amounts, undefined);
	assert.equal(hidden.completed_count, undefined);
	assert.equal(hidden.active_count, 1);

	const shown = await open({ show_amounts: true, show_debt_list: true }, "b");
	// Nothing registered, so nothing counts as paid even if it is overdue.
	assert.equal(shown.amounts.remaining, 1200);
	assert.equal(shown.average_progress, 0);
	assert.equal(shown.active[0].name, "Hidden loan");
	assert.ok(debt.id);
});

// --- Accounts and invitations ---

test("emails work whatever their capitals", async () => {
	const client = new PocketBase(BASE_URL);
	await client
		.collection("users")
		.authWithPassword("friend@test.dev", "long-password");
	await assert.rejects(
		admin.collection("users").create({
			email: "FRIEND@test.dev",
			password: "long-password",
			passwordConfirm: "long-password",
		}),
		status(400),
	);
	const debt = await createDebt();
	await user.send(`/api/debt-detox/debts/${debt.id}/invite`, {
		method: "POST",
		body: { email: "friend@test.dev" },
	});
	assert.equal(
		(
			await friend
				.collection("debt_invitations")
				.getFullList({ filter: `debt_id = "${debt.id}"` })
		).length,
		1,
	);
});

test("an invitation reveals neither names nor whether the account exists", async () => {
	const invite = async (email) => {
		const debt = await createDebt();
		const { invitation } = await user.send(
			`/api/debt-detox/debts/${debt.id}/invite`,
			{ method: "POST", body: { email } },
		);
		return invitation;
	};
	const known = await invite("friend@test.dev");
	const unknown = await invite("nobody@test.dev");
	assert.ok(!JSON.stringify(known).includes("Secret Friend"));
	assert.equal(unknown.recipient_name, "nobody@test.dev");
	assert.equal(known.recipient_name, "friend@test.dev");
	// The recipient id would give it away just as much as the name.
	assert.equal(known.recipient_id, unknown.recipient_id);
	const [listed] = await user
		.collection("debt_invitations")
		.getFullList({ filter: `id = "${known.id}"` });
	assert.ok(!listed.recipient_id);

	const late = await signUp("nobody@test.dev", "Late");
	const inbox = await late.collection("debt_invitations").getFullList();
	assert.deepEqual(
		inbox.map((entry) => entry.id),
		[unknown.id],
	);
	await late.send(`/api/debt-detox/invitations/${unknown.id}/respond`, {
		method: "POST",
		body: { action: "accept" },
	});
	assert.equal(
		(await late.collection("debts").getOne(unknown.debt_id)).my_percent,
		50,
	);
});

// --- Balance and plan ---

test("the final payment is registered with its own amount", async () => {
	const debt = await createDebt({ number_of_payments: 6, final_payment: 1000 });
	const { payment } = await mark(debt.id, monthDate(4));
	assert.equal(payment.planned_amount, 1000);
	assert.equal(payment.actual_amount, 1000);
	assert.equal((await getDebt(debt.id)).completed_at, "");
});

test("an extra payment for the whole balance completes the debt once", async () => {
	for (const strategy of ["none", "reduce_amount", "reduce_installments"]) {
		const debt = await createDebt();
		await assert.rejects(extra(debt.id, 1200.01, strategy), status(400));
		const { payment } = await extra(debt.id, 1200, strategy);
		assert.ok((await getDebt(debt.id)).completed_at, strategy);
		await complete(debt.id);
		assert.equal(paidTotal(await paymentsOf(debt.id)), 1200, strategy);

		await user.send(`/api/debt-detox/payments/${payment.id}/extra`, {
			method: "DELETE",
		});
		assert.equal((await getDebt(debt.id)).completed_at, "", strategy);
	}
});

test("completing registers exactly what was left to pay", async () => {
	const debt = await createDebt({ final_payment: 500 });
	await mark(debt.id, monthDate(-2));
	await extra(debt.id, 250);
	await complete(debt.id);
	assert.equal(paidTotal(await paymentsOf(debt.id)), 1700);
});

test("paying off the installments early keeps only the final payment", async () => {
	const debt = await createDebt({ final_payment: 500 });
	await mark(debt.id, monthDate(-2));
	const result = await extra(debt.id, 1100, "reduce_amount");
	assert.equal(result.debt.number_of_payments, 1);
	assert.equal(result.debt.monthly_amount, 100);
	assert.equal(
		result.debt.final_payment_date.slice(0, 7),
		monthDate(-1).slice(0, 7),
	);
});

test("the last installment only asks for what is left", async () => {
	const debt = await createDebt({ number_of_payments: 3 });
	await extra(debt.id, 250);
	const { payment } = await mark(debt.id, monthDate(-2));
	assert.equal(payment.actual_amount, 50);
});

test("editing can correct the total or just change the plan", async () => {
	const debt = await createDebt();
	const edit = (body) =>
		user.send(`/api/debt-detox/debts/${debt.id}`, {
			method: "PATCH",
			body: {
				name: "Car",
				entity: "Bank",
				first_payment_date: debt.first_payment_date,
				number_of_payments: 12,
				...body,
			},
		});
	let result = await edit({ monthly_amount: 150 });
	assert.equal(result.debt.original_monthly_amount, 100);
	result = await edit({ monthly_amount: 150, correct_total: true });
	assert.equal(result.debt.original_monthly_amount, 150);

	result = await edit({ monthly_amount: 150, number_of_payments: 24 });
	assert.equal(
		result.debt.final_payment_date.slice(0, 7),
		monthDate(21).slice(0, 7),
	);

	await extra(debt.id, 100, "reduce_amount");
	await assert.rejects(
		edit({ monthly_amount: 90, correct_total: true }),
		status(400),
	);
});

test("deleting an extra payment keeps a plan edited afterwards", async () => {
	const debt = await createDebt();
	const { payment } = await extra(debt.id, 300, "reduce_amount");
	await user.send(`/api/debt-detox/debts/${debt.id}`, {
		method: "PATCH",
		body: {
			name: "Car",
			entity: "Bank",
			first_payment_date: debt.first_payment_date,
			monthly_amount: 200,
			number_of_payments: 20,
		},
	});
	const result = await user.send(
		`/api/debt-detox/payments/${payment.id}/extra`,
		{ method: "DELETE" },
	);
	assert.equal(result.planRestored, false);
	const saved = await getDebt(debt.id);
	assert.equal(saved.monthly_amount, 200);
	assert.equal(saved.number_of_payments, 20);
});

test("confirming the history keeps corrected amounts and can finish the debt", async () => {
	const debt = await createDebt({
		first_payment_date: monthDate(-6),
		number_of_payments: 3,
		final_payment: 500,
	});
	await mark(debt.id, monthDate(-6), { actual_amount: 77 });
	const result = await user.send(
		`/api/debt-detox/debts/${debt.id}/historical-payments`,
		{ method: "POST" },
	);
	assert.equal(result.created, 3);
	const payments = await paymentsOf(debt.id);
	assert.deepEqual(
		payments.map((payment) => payment.actual_amount),
		[77, 100, 100, 500],
	);
	assert.equal(
		(await getDebt(debt.id)).completed_at.slice(0, 10),
		monthDate(-3),
	);
});

test("deleted debts take no more changes and plans have a limit", async () => {
	const debt = await createDebt();
	await user.send(`/api/debt-detox/debts/${debt.id}`, { method: "DELETE" });
	await assert.rejects(extra(debt.id, 100), status(404));
	await assert.rejects(complete(debt.id), status(404));
	await assert.rejects(mark(debt.id, monthDate(0)), status(404));
	await assert.rejects(
		user.send(`/api/debt-detox/debts/${debt.id}/historical-payments`, {
			method: "POST",
		}),
		status(404),
	);
	await assert.rejects(createDebt({ number_of_payments: 1201 }), status(400));
});

// --- Bulk, autopay and import ---

test("several payments are registered at once, or none of them", async () => {
	const first = await createDebt();
	const second = await createDebt();
	const entry = (debt, offset) => ({
		debt_id: debt.id,
		year: Number(monthDate(offset).slice(0, 4)),
		month: Number(monthDate(offset).slice(5, 7)),
	});
	const send = (client, items) =>
		client.send("/api/debt-detox/payments/bulk", {
			method: "POST",
			body: { items },
		});
	await assert.rejects(
		send(user, [entry(first, -2), entry(second, 40)]),
		status(400),
	);
	await assert.rejects(send(friend, [entry(first, -2)]), status(404));
	assert.equal((await paymentsOf(first.id)).length, 0);

	const items = [entry(first, -2), entry(first, -1), entry(second, -2)];
	assert.equal((await send(user, items)).marked, 3);
	assert.equal((await send(user, items)).marked, 0);
	const payments = await paymentsOf(first.id);
	assert.equal(payments[0].paid_date.slice(0, 10), monthDate(-2));
});

test("autopay registers installments from its activation and respects unmarking", async () => {
	const debt = await createDebt({
		first_payment_date: monthDate(
			-2,
			today.slice(8, 10) > "28" ? "28" : today.slice(8, 10),
		),
		autopay: true,
		number_of_payments: 12,
	});
	await admin.collection("debts").update(debt.id, {
		autopay_since: monthDate(-1, "01"),
	});
	const run = async () => {
		await admin.send("/api/crons/debt_detox_autopay", { method: "POST" });
		await new Promise((resolve) => setTimeout(resolve, 300));
		return paymentsOf(debt.id);
	};
	let payments = await run();
	const paid = payments.filter((payment) => payment.paid);
	assert.equal(paid.length, 2);
	const periods = paid.map((payment) => payment.month);
	assert.ok(!periods.includes(Number(monthDate(-2).slice(5, 7))));

	await user.send(`/api/debt-detox/payments/${paid[0].id}/unmark`, {
		method: "POST",
	});
	payments = await run();
	assert.equal(payments.filter((payment) => payment.paid).length, 1);
	const activity = await user
		.collection("debt_activity")
		.getFullList({ filter: `debt_id = "${debt.id}"` });
	assert.ok(activity.some((entry) => entry.action === "autopay_marked"));
});

test("an import is atomic and can register the past", async () => {
	const row = {
		name: "Imported",
		entity: "Bank",
		first_payment_date: monthDate(-3),
		monthly_amount: 50.5,
		number_of_payments: 10,
	};
	const send = (debts, mark_history = true) =>
		user.send("/api/debt-detox/debts/import", {
			method: "POST",
			body: { debts, mark_history },
		});
	await assert.rejects(
		send([row, { ...row, monthly_amount: "abc" }]),
		(error) => error.status === 400 && /Row 2/.test(error.message),
	);
	const count = async () =>
		(
			await user
				.collection("debts")
				.getFullList({ filter: 'name = "Imported"' })
		).length;
	assert.equal(await count(), 0);
	const { ids } = await send([row, { ...row, user_id: "someone-else" }]);
	assert.equal(await count(), 2);
	assert.equal((await paymentsOf(ids[0])).length, 3);
});

// Last on purpose: it uses up the sign-in attempts of this address.
test("repeated sign-in attempts are blocked by the server", async () => {
	const attacker = new PocketBase(BASE_URL);
	const codes = [];
	for (let attempt = 0; attempt < 15; attempt += 1)
		await attacker
			.collection("users")
			.authWithPassword("owner@test.dev", "wrong")
			.catch((error) => codes.push(error.status));
	assert.equal(codes.at(-1), 429);
	assert.ok(codes.includes(400));
});
