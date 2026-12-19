import { unified } from "unified";
import remarkParse from "remark-parse";
import { visit } from "unist-util-visit";
import { toString } from "mdast-util-to-string";

const parser = unified().use(remarkParse);

// The CMS and site resolve the selection against the same Markdown, never a copy of an album.
export function readMoment(body = "") {
	const tree = parser.parse(body);
	const photos = new Map();
	visit(tree, "image", ({ url, title, alt }) => {
		if (!/^(?:\/(?!\/)|https?:\/\/)/i.test(url)) return;
		const caption = title || alt?.split("|")[0].trim() || "";
		photos.set(url, {
			src: url,
			caption: /^粘贴图片\s*\d*$/.test(caption) ? "" : caption,
		});
	});
	const line = tree.children
		.map((node) => toString(node, { includeImageAlt: false }).trim())
		.find(Boolean);
	return { photos, line: line?.replace(/^“(.+)”$/u, "$1") || "" };
}
