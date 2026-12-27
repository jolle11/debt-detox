import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createTranslator } from "next-intl";

const folder = new URL("../../messages/", import.meta.url);
const languages = readdirSync(folder).map((file) => ({
	locale: file.replace(".json", ""),
	messages: JSON.parse(readFileSync(new URL(file, folder), "utf8")),
}));

function flatten(value, path = "") {
	return Object.entries(value).flatMap(([key, entry]) =>
		typeof entry === "string"
			? [[`${path}${key}`, entry]]
			: flatten(entry, `${path}${key}.`),
	);
}
const placeholders = (text) =>
	[
		...new Set(
			[...text.matchAll(/(?<!(?:=\d+|one|other) ?)\{(\w+)[,}]/g)].map(
				(match) => match[1],
			),
		),
	].sort();

const reference = new Map(
	flatten(languages.find(({ locale }) => locale === "es").messages),
);

for (const { locale, messages } of languages) {
	test(`${locale} has every message, and they all can be formatted`, () => {
		const entries = flatten(messages);
		assert.deepEqual(
			entries.map(([key]) => key).sort(),
			[...reference.keys()].sort(),
		);
		const t = createTranslator({
			locale,
			messages,
			onError: (error) => {
				throw error;
			},
		});
		for (const [key, text] of entries) {
			const names = placeholders(text);
			assert.deepEqual(names, placeholders(reference.get(key)), key);
			if (text.includes("<")) continue;
			t(key, Object.fromEntries(names.map((name) => [name, 2])));
		}
	});
}
