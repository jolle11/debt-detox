import { execFileSync } from "node:child_process";
import PocketBase from "pocketbase";

const IMAGE = "debt-detox-pocketbase:integration";
const CONTAINER = "debt-detox-pocketbase-integration";
const VOLUME = "debt-detox-pocketbase-integration-data";
export const BASE_URL = "http://127.0.0.1:18094";
const SUPERUSER_EMAIL = "integration-admin@debt-detox.test";
const SUPERUSER_PASSWORD = "integration-admin-password";

function docker(...args) {
	return execFileSync("docker", args, {
		cwd: process.cwd(),
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
}

async function waitForPocketBase() {
	for (let attempt = 0; attempt < 50; attempt++) {
		try {
			const response = await fetch(`${BASE_URL}/api/debt-detox/health`);
			if (response.ok) return;
		} catch {
			// The container is still starting.
		}
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	throw new Error("PocketBase integration container did not become healthy.");
}

function cleanup() {
	try {
		docker("rm", "-f", CONTAINER);
	} catch {
		// The container may not have been created.
	}
	try {
		docker("volume", "rm", "-f", VOLUME);
	} catch {
		// The volume may not have been created.
	}
}

/** Starts a disposable server and returns a superuser client. */
export async function startServer() {
	cleanup();
	docker("build", "-q", "-t", IMAGE, "./pocketbase");
	docker("volume", "create", VOLUME);
	docker(
		"run",
		"--rm",
		"-v",
		`${VOLUME}:/pb/pb_data`,
		IMAGE,
		"./pocketbase",
		"superuser",
		"upsert",
		SUPERUSER_EMAIL,
		SUPERUSER_PASSWORD,
	);
	docker(
		"run",
		"-d",
		"--name",
		CONTAINER,
		"-p",
		"18094:8080",
		"-v",
		`${VOLUME}:/pb/pb_data`,
		IMAGE,
	);
	await waitForPocketBase();

	const admin = new PocketBase(BASE_URL);
	await admin
		.collection("_superusers")
		.authWithPassword(SUPERUSER_EMAIL, SUPERUSER_PASSWORD);
	return admin;
}

export function stopServer() {
	if (process.env.PB_TEST_DEBUG === "1") {
		console.log(docker("logs", CONTAINER));
	}
	cleanup();
}
