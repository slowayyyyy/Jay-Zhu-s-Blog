import { resolve, sep } from "node:path";
import sharp from "sharp";
import { dialColumns, dialPalette } from "@/lib/memory-cover.mjs";

// Sample only the home selection, during rendering. Do not fetch remote photos
// on the build server or read pixels in the visitor's browser.
export async function memoryPalette(src: string): Promise<string> {
	const root = resolve("public");
	const path = resolve(root, src.slice(1));
	if (
		!/^\/(?!\/).+\.(jpe?g|png|webp|avif|gif)$/i.test(src) ||
		!path.startsWith(root + sep)
	)
		return "";
	try {
		const pixels = await sharp(path)
			.rotate()
			.resize(dialColumns, 128, { fit: "fill" })
			.removeAlpha()
			.toColourspace("srgb")
			.raw()
			.toBuffer();
		return dialPalette(pixels);
	} catch {
		console.warn("无法提取相册照片色彩，使用默认刻度", src);
		return "";
	}
}
