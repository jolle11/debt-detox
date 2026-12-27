const SITE_URL = "https://debtdetox.app";
const OWN_LINKS = "@request.auth.id != '' && user_id = @request.auth.id";
const MEMBER_DEBTS =
	"deleted = null && @request.auth.id != '' && (user_id = @request.auth.id || member_ids.id ?= @request.auth.id)";
const MEMBER_PAYMENTS =
	"deleted = null && debt_id.deleted = null && @request.auth.id != '' && (debt_id.user_id = @request.auth.id || debt_id.member_ids.id ?= @request.auth.id)";
const EMAIL_INDEX = /^CREATE UNIQUE INDEX .*\(`email`\)/;

function setReadRule(app, name, rule) {
	const collection = app.findCollectionByNameOrId(name);
	collection.listRule = rule;
	collection.viewRule = rule;
	app.save(collection);
}

migrate(
	(app) => {
		// Share tokens no longer open the collections: they ignored what the owner
		// chose to hide. Public links are served by /api/debt-detox/share/*.
		setReadRule(app, "debts", MEMBER_DEBTS);
		setReadRule(app, "payments", MEMBER_PAYMENTS);
		setReadRule(app, "shared_debts", OWN_LINKS);
		setReadRule(app, "shared_profiles", OWN_LINKS);

		const users = app.findCollectionByNameOrId("users");
		users.viewRule = "id = @request.auth.id";

		// Same account whatever the capitals. Two accounts that only differ in
		// that keep the strict index, as the new one would fail.
		const repeated = new DynamicModel({ total: 0 });
		app
			.db()
			.newQuery(
				"SELECT COUNT(*) AS total FROM (SELECT 1 FROM users WHERE email != '' GROUP BY LOWER(email) HAVING COUNT(*) > 1)",
			)
			.one(repeated);
		if (!repeated.total)
			users.indexes = users.indexes.map((index) =>
				EMAIL_INDEX.test(index)
					? index.replace("(`email`)", "(`email` COLLATE NOCASE)")
					: index,
			);

		// The token goes after "#" so it never reaches server logs.
		users.resetPasswordTemplate.subject =
			"Debt Detox: nueva contraseña / password reset";
		users.resetPasswordTemplate.body = [
			"<p>Hola:</p>",
			"<p>Pulsa el botón para elegir una nueva contraseña. Si no lo has pedido tú, ignora este mensaje.</p>",
			"<p><em>Use the button to choose a new password. If you didn't ask for it, ignore this message.</em></p>",
			`<p><a class="btn" href="${SITE_URL}/reset-password#{TOKEN}" target="_blank" rel="noopener">Cambiar contraseña / Reset password</a></p>`,
			"<p>Debt Detox</p>",
		].join("\n");
		app.save(users);

		const debts = app.findCollectionByNameOrId("debts");
		debts.fields.add(new BoolField({ name: "autopay" }));
		debts.fields.add(new DateField({ name: "autopay_since" }));
		app.save(debts);

		const activity = app.findCollectionByNameOrId("debt_activity");
		const action = activity.fields.getByName("action");
		action.values = [...action.values, "autopay_marked"];
		app.save(activity);

		// Invitations may wait for an account that doesn't exist yet.
		const invitations = app.findCollectionByNameOrId("debt_invitations");
		invitations.fields.getByName("recipient_id").required = false;
		invitations.fields.add(
			new TextField({ name: "recipient_email", max: 255 }),
		);
		app.save(invitations);

		// Railway's proxy puts the visitor's address in X-Real-IP; without it
		// everyone would share a single limit.
		const settings = app.settings();
		settings.trustedProxy.headers = ["X-Real-IP"];
		settings.rateLimits.enabled = true;
		settings.rateLimits.rules = [
			{
				label: "users:authWithPassword",
				audience: "",
				duration: 60,
				maxRequests: 10,
			},
			{
				label: "users:requestPasswordReset",
				audience: "",
				duration: 300,
				maxRequests: 5,
			},
			{ label: "users:create", audience: "", duration: 3600, maxRequests: 20 },
			{ label: "/api/", audience: "", duration: 10, maxRequests: 300 },
		];
		app.save(settings);
	},
	(app) => {
		// The public access by share token is not restored: it leaked hidden data.
		const settings = app.settings();
		settings.trustedProxy.headers = [];
		settings.rateLimits.enabled = false;
		app.save(settings);

		const invitations = app.findCollectionByNameOrId("debt_invitations");
		invitations.fields.removeByName("recipient_email");
		app.save(invitations);

		const activity = app.findCollectionByNameOrId("debt_activity");
		const action = activity.fields.getByName("action");
		action.values = action.values.filter((value) => value !== "autopay_marked");
		app.save(activity);

		const debts = app.findCollectionByNameOrId("debts");
		debts.fields.removeByName("autopay");
		debts.fields.removeByName("autopay_since");
		app.save(debts);
	},
);
