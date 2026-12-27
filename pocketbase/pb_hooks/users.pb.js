// People can be invited before they have an account: the invitation waits for
// whoever registers with that address.
onRecordAfterCreateSuccess((e) => {
	const collaboration = require(`${__hooks}/lib/collaboration.js`);
	collaboration.claimInvitations(e.app, e.record);
	e.next();
}, "users");
