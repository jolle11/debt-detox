const CACHE_NAME = "debt-detox-v3";
const MAX_ENTRIES = 200;
const APP_SHELL = [
	"/",
	"/manifest.webmanifest",
	"/pwa-192x192.png",
	"/pwa-512x512.png",
	"/apple-touch-icon.png",
];
// Pages with a secret in their address, or that show someone else's data.
const PRIVATE_PATHS = ["/share", "/reset-password"];

async function store(request, response) {
	// An error page saved here would come back every time the network fails.
	if (!response.ok || response.redirected) return;
	const copy = response.clone();
	const cache = await caches.open(CACHE_NAME);
	await cache.put(request, copy);
	// Every release brings new files: drop the oldest, but keep the shell.
	const keys = await cache.keys();
	if (keys.length <= MAX_ENTRIES) return;
	const removable = keys.filter(
		(key) => !APP_SHELL.includes(new URL(key.url).pathname),
	);
	await Promise.all(
		removable
			.slice(0, keys.length - MAX_ENTRIES)
			.map((key) => cache.delete(key)),
	);
}

async function fetchAndStore(event) {
	const response = await fetch(event.request);
	event.waitUntil(store(event.request, response.clone()));
	return response;
}

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
	);
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE_NAME)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const { request } = event;
	if (request.method !== "GET") return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	if (request.mode === "navigate") {
		if (PRIVATE_PATHS.some((path) => url.pathname.startsWith(path))) return;
		event.respondWith(
			fetchAndStore(event).catch(
				async () =>
					(await caches.match(request)) ||
					(await caches.match("/")) ||
					Response.error(),
			),
		);
		return;
	}

	// The names of these files change with their content.
	if (url.pathname.startsWith("/_next/static/")) {
		event.respondWith(
			caches.match(request).then((cached) => cached || fetchAndStore(event)),
		);
		return;
	}

	// Icons keep their name: answer from the cache and refresh it for next time.
	if (/\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
		event.respondWith(
			caches.match(request).then((cached) => {
				const fresh = fetchAndStore(event);
				if (!cached) return fresh;
				event.waitUntil(fresh.catch(() => {}));
				return cached;
			}),
		);
	}
});
