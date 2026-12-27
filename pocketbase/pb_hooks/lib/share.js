const plan = require(`${__hooks}/lib/plan.js`);

/** The live link for the token in the X-Share-Token header. */
function findLink(e, collection) {
	const token = e.request.header.get("X-Share-Token");
	const links = token
		? e.app.findRecordsByFilter(
				collection,
				"token = {:token} && deleted = null && expires_at > @now",
				"",
				1,
				0,
				{ token },
			)
		: [];
	if (!links.length) throw new NotFoundError("Link not found");
	return links[0];
}

function owner(app, link) {
	return app.findRecordById("users", link.getString("user_id"));
}

function summarize(debt, payments) {
	const completed = !!debt.getString("completed_at");
	const state = plan.balance(debt, payments);
	const total = plan.items(debt).length;
	const paid = payments.filter(
		(payment) => payment.get("paid") && !payment.get("is_extra_payment"),
	).length;
	return {
		total: state.total,
		paid: completed ? state.total : state.paid,
		remaining: completed ? 0 : state.remaining,
		progress: {
			percentage: completed
				? 100
				: state.total > 0
					? Math.round((state.paid / state.total) * 100)
					: 0,
			paid: Math.min(paid, total),
			total,
		},
	};
}

module.exports = { findLink, owner, summarize };
