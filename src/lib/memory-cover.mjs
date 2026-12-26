// Shared by the CMS, server-rendered cover and the photo strip.
export const coverOptions = [
	{ value: "letter", label: "A · 季节来信", hint: "照片邮票与日期邮戳" },
	{ value: "sleeve", label: "B · 唱片折页", hint: "照片纸套与黑胶唱片" },
	{ value: "dial", label: "C · 光阴刻度", hint: "照片取色与拍摄时刻" },
];

export function coverStyle(value) {
	return value === "dial" || value === "sleeve" ? value : "letter";
}

// Keep arbitrary captions such as “去年秋天” on the print, but never infer a time.
export function photoMoment(raw = "", page = 1) {
	const text = (raw || "").trim();
	const match = /(?:^|[\sT])([01]?\d|2[0-3])[:：]([0-5]\d)(?::[0-5]\d)?$/u.exec(
		text,
	);
	const date = (match ? text.slice(0, match.index) : text).trim();
	const calendar = /^(?:(\d{4})[./年-])?(\d{1,2})[./月-](\d{1,2})日?$/u.exec(
		date,
	);
	const day = calendar
		? calendar[2].padStart(2, "0") + "." + calendar[3].padStart(2, "0")
		: Array.from(date).length <= 6
			? date
			: "";
	const time = match ? match[1].padStart(2, "0") + ":" + match[2] : "";
	return {
		date,
		day,
		time,
		year: calendar?.[1] || "",
		label: day || "No. " + String(page).padStart(2, "0"),
		angle: match ? (+match[1] * 60 + +match[2]) / 4 : null,
	};
}

// Long titles and mixed scripts stay horizontal. Never split a word to fill a column.
export function titleColumns(title) {
	const text = title.trim();
	if (!/^[\p{Script=Han}，。？！、]{1,9}$/u.test(text)) return [];
	const chars = Array.from(text);
	if (chars.length <= 4) return [text];
	const comma = chars.findIndex((c) => /[，、]/u.test(c));
	const cut = comma < 0 ? Math.floor(chars.length / 2) : comma + 1;
	if (cut > 5 || chars.length - cut > 5 || chars.length === cut) return [];
	return [chars.slice(0, cut).join(""), chars.slice(cut).join("")];
}

export const dialColumns = 120;

// One ray per image column. Its colour is the mean RGB, its length reflects
// variation in luminance. Store only a colour and a contrast byte per ray.
export function dialPalette(rgb) {
	const height = rgb.length / (dialColumns * 3);
	const hex = (n) => Math.round(n).toString(16).padStart(2, "0");
	let result = "";
	for (let x = 0; x < dialColumns; x++) {
		let r = 0,
			g = 0,
			b = 0,
			squares = 0;
		for (let y = 0; y < height; y++) {
			const k = (x + y * dialColumns) * 3;
			r += rgb[k];
			g += rgb[k + 1];
			b += rgb[k + 2];
			squares += (rgb[k] * 0.27 + rgb[k + 1] * 0.66 + rgb[k + 2] * 0.07) ** 2;
		}
		const mean = (r * 0.27 + g * 0.66 + b * 0.07) / height;
		result +=
			hex(r / height) +
			hex(g / height) +
			hex(b / height) +
			hex(Math.sqrt(Math.max(0, squares / height - mean ** 2)));
	}
	return result;
}

export function dialArt(palette = "") {
	const sums = [0, 0, 0];
	const rays = Array.from({ length: dialColumns }, (_, i) => {
		const swatch = palette.slice(i * 8, i * 8 + 8) || "69828b28";
		const [r, g, b, contrast] = swatch
			.match(/../g)
			.map((v) => Number.parseInt(v, 16));
		const light = r * 0.27 + g * 0.66 + b * 0.07;
		const rgb = [r, g, b].map((v, k) => {
			sums[k] += v;
			return Math.min(
				229,
				Math.max(0, Math.round((v - light) * 1.28 + light * 0.94 + 6)),
			);
		});
		const inner = 56 - Math.min(8, contrast * 0.092);
		const outer =
			43 -
			Math.min(23, contrast * 0.215 + light * 0.048) -
			(i % 5 === 0 ? 3 : 0);
		return {
			tone: "rgb(" + rgb.join(" ") + ")",
			d: "M120 " + inner.toFixed(1) + "V" + outer.toFixed(1),
		};
	});
	const paper = sums.map((sum) =>
		Math.round((sum / dialColumns) * 0.115 + 251 * 0.885),
	);
	return { rays, paper: "rgb(" + paper.join(" ") + ")" };
}
