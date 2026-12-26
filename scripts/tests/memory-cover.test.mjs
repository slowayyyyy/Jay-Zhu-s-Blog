import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "yaml";
import {
	coverOptions,
	coverStyle,
	dialArt,
	dialColumns,
	dialPalette,
	photoMoment,
	titleColumns,
} from "../../src/lib/memory-cover.mjs";

test("standalone albums and collected moments expose the same per-entry cover widget", () => {
	const { collections } = parse(
		readFileSync("public/admin/config.yml", "utf8"),
	);
	const fields = collections.flatMap((group) => group.files || []);
	const albums = fields.find((file) => file.name === "memory_albums").fields;
	const memory = albums.find((field) => field.name === "memories").fields;
	const moment = collections.flatMap((group) => group.fields || []);
	for (const field of [
		memory.find((field) => field.name === "coverStyle"),
		moment.find((field) => field.name === "memoryCoverStyle"),
	]) {
		assert.equal(field.widget, "memory-cover");
		assert.equal(field.default, coverStyle(undefined));
	}
	assert.deepEqual(
		coverOptions.map((option) => coverStyle(option.value)),
		["letter", "sleeve", "dial"],
	);
	assert.equal(coverStyle("other"), "letter");
});

test("the day ring follows the capture time including midnight, never invents missing time", () => {
	const a = photoMoment("11.28　14:56");
	const b = photoMoment("2026-11-28 16:21");
	assert.equal(a.day, b.day);
	assert.equal(b.angle - a.angle, 85 / 4);
	assert.equal(photoMoment("12.19 00:00").angle, 0);
	assert.equal(photoMoment("9月2日 8：05").time, "08:05");
	assert.equal(photoMoment("2026-11-28").angle, null);
	assert.equal(photoMoment("11.28 24:61").angle, null);
	assert.equal(photoMoment("", 3).label, "No. 03");
});

test("the ring takes samples left to right and has a neutral fallback", () => {
	const pixels = Buffer.alloc(dialColumns * 3 * 2, 0);
	pixels[0] = 255;
	pixels[pixels.length - 1] = 255;
	const encoded = dialPalette(pixels);
	assert.equal(encoded.length, dialColumns * 8);
	assert.equal(encoded.slice(0, 6), "800000");
	assert.equal(encoded.slice(-8, -2), "000080");
	const art = dialArt(encoded);
	assert.notEqual(art.rays[0].tone, art.rays.at(-1).tone);
	assert.notEqual(art.paper, dialArt().paper);
	assert.equal(dialArt().rays.length, dialColumns);
});

test("vertical columns respect punctuation and retain the entire title", () => {
	assert.deepEqual(titleColumns("秋天，隔了两页"), ["秋天，", "隔了两页"]);
	assert.deepEqual(titleColumns("秋天有多长"), ["秋天", "有多长"]);
	assert.deepEqual(titleColumns("一封写给十一月二十八日的信"), []);
	assert.deepEqual(titleColumns("November / 11 月"), []);
});
