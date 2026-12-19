import { resolve } from "node:path";
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { getMemories } from "@/utils/memories";

// Only selected local photos have a derivative. Full-size originals remain available.
export const getStaticPaths: GetStaticPaths = async () => {
	const photos = (await getMemories()).flatMap((memory) => memory.photos);
	return [
		...new Set(
			photos
				.filter((photo) => photo.preview !== photo.src)
				.map((photo) => photo.src),
		),
	].map((src) => ({ params: { name: src.split("/").pop()! }, props: { src } }));
};

export const GET: APIRoute = async ({ props }) => {
	const file = resolve("public", props.src.slice(1));
	const bytes = await sharp(file)
		.rotate()
		.resize({
			width: 1440,
			height: 1440,
			fit: "inside",
			withoutEnlargement: true,
		})
		.webp({ quality: 86 })
		.toBuffer();
	return new Response(new Uint8Array(bytes), {
		headers: { "Content-Type": "image/webp" },
	});
};
