import integrations from "../data/integrations.json";
import type { CommentConfig } from "../types/commentConfig";

const comment = integrations.comment;

export const commentConfig: CommentConfig = {
	type: (["none", "twikoo", "waline", "giscus", "disqus", "artalk"].includes(
		comment.type,
	)
		? comment.type
		: "none") as CommentConfig["type"],

	twikoo: {
		envId: comment.twikooEnvId?.trim() || "https://twikoo.vercel.app",
		lang: "zh-CN",
		visitorCount: true,
		jsUrl: "https://cdn.jsdelivr.net/npm/twikoo@1.7.13/dist/twikoo.min.js",
		cssUrl: "/assets/css/twikoo-custom.css",
	},

	waline: {
		serverURL: comment.walineServerUrl?.trim() || "",
		lang: "zh-CN",
		emoji: [
			"https://unpkg.com/@waline/emojis@1.4.0/weibo",
			"https://unpkg.com/@waline/emojis@1.4.0/bilibili",
			"https://unpkg.com/@waline/emojis@1.4.0/bmoji",
		],
		login: (["enable", "force", "disable"].includes(comment.walineLogin)
			? comment.walineLogin
			: "enable") as "enable" | "force" | "disable",
		requiredMeta: ["nick", "mail"],
		visitorCount: true,
	},

	artalk: {
		server: comment.artalkServer?.trim() || "https://artalk.example.com/",
		locale: "zh-CN",
		visitorCount: true,
	},

	giscus: {
		repo: comment.giscusRepo?.trim() || "slowayyyyy/Jay-Zhu-s-Blog",
		repoId: comment.giscusRepoId?.trim() || "",
		category: comment.giscusCategory?.trim() || "General",
		categoryId: comment.giscusCategoryId?.trim() || "",
		mapping: "title",
		strict: "0",
		reactionsEnabled: "1",
		emitMetadata: "1",
		inputPosition: "top",
		lang: "zh-CN",
		loading: "lazy",
	},

	disqus: {
		shortname: comment.disqusShortname?.trim() || "",
	},
};
