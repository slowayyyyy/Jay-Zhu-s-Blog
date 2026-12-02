import type { SiteConfig } from "@/types/siteConfig";
import integrations from "../data/integrations.json";
import navigationPages from "../data/navigation-pages.json";
import siteAppearance from "../data/site-appearance.json";

const SITE_LANG = "zh_CN";

const logoType =
	siteAppearance.theme.navbarLogoType === "image" &&
	siteAppearance.theme.navbarLogoImage?.trim()
		? "image"
		: "icon";

export const siteConfig: SiteConfig = {
	title: siteAppearance.site.title,
	subtitle: siteAppearance.site.subtitle,
	themeVersion: siteAppearance.site.themeVersion || "Roxy Edition",
	site_url: "https://jay-zhu-s-blog.pages.dev",
	description: siteAppearance.site.description,
	keywords: siteAppearance.site.keywords,

	themeColor: {
		hue: Number.isFinite(siteAppearance.theme.hue)
			? Math.max(0, Math.min(360, siteAppearance.theme.hue))
			: 220,
		fixed: Boolean(siteAppearance.theme.fixed),
		defaultMode: (["light", "dark", "system"].includes(
			siteAppearance.theme.defaultMode,
		)
			? siteAppearance.theme.defaultMode
			: "system") as "light" | "dark" | "system",
	},

	pageWidth: Number.isFinite(siteAppearance.theme.pageWidth)
		? Math.max(70, Math.min(120, siteAppearance.theme.pageWidth))
		: 96,

	card: {
		border: siteAppearance.theme.cardBorder !== false,
		followTheme: Boolean(siteAppearance.theme.cardFollowTheme),
	},

	favicon: [
		{ src: "/favicon/azure-corridor-192.png", sizes: "192x192" },
		{ src: "/favicon/azure-corridor-32.png", sizes: "32x32" },
	],

	navbar: {
		logo:
			logoType === "image"
				? {
						type: "image",
						value: siteAppearance.theme.navbarLogoImage.trim(),
						alt: siteAppearance.site.title,
					}
				: {
						type: "icon",
						value:
							siteAppearance.theme.navbarLogoIcon?.trim() ||
							"material-symbols:water-drop-outline-rounded",
					},
		title:
			siteAppearance.theme.navbarTitle?.trim() || siteAppearance.site.title,
		widthFull: Boolean(siteAppearance.theme.navbarWidthFull),
		menuAlign:
			siteAppearance.theme.navbarMenuAlign === "left" ? "left" : "center",
		followTheme: Boolean(siteAppearance.theme.navbarFollowTheme),
		stickyNavbar: siteAppearance.theme.stickyNavbar !== false,
	},

	siteStartDate: siteAppearance.site.startDate,
	timezone: "Asia/Shanghai",

	pages: {
		friends: navigationPages.pages.friends !== false,
		sponsor: Boolean(navigationPages.pages.sponsor),
		guestbook: navigationPages.pages.guestbook !== false,
		bangumi: navigationPages.pages.bangumi !== false,
		gallery: navigationPages.pages.gallery !== false,
		anime: navigationPages.pages.anime !== false,
	},

	categoryBar: navigationPages.postList.categoryBar !== false,
	foldArticle: navigationPages.postList.foldArticle !== false,

	postListLayout: {
		defaultMode:
			navigationPages.postList.defaultMode === "list" ? "list" : "grid",
		mobileDefaultMode:
			navigationPages.postList.mobileDefaultMode === "list" ? "list" : "grid",
		showTags: navigationPages.postList.showTags !== false,
		tagCount: Number.isFinite(navigationPages.postList.tagCount)
			? Math.max(1, Math.min(6, navigationPages.postList.tagCount))
			: 2,
		descriptionLines: Number.isFinite(navigationPages.postList.descriptionLines)
			? Math.max(0, Math.min(6, navigationPages.postList.descriptionLines))
			: 2,
		showStatsIcons: navigationPages.postList.showStatsIcons !== false,
		allowSwitch: navigationPages.postList.allowSwitch !== false,
		grid: {
			masonry: Boolean(navigationPages.postList.gridMasonry),
			columnWidth: Number.isFinite(navigationPages.postList.gridColumnWidth)
				? Math.max(240, Math.min(460, navigationPages.postList.gridColumnWidth))
				: 340,
		},
	},

	post: {
		rehypeCallouts: {
			theme: "github",
			enablePythonMarkdownAdmonitions: false,
		},
		showLastModified: navigationPages.postDetail.showLastModified !== false,
		outdatedThreshold: Number.isFinite(
			navigationPages.postDetail.outdatedThreshold,
		)
			? Math.max(1, navigationPages.postDetail.outdatedThreshold)
			: 30,
		sharePoster: navigationPages.postDetail.sharePoster !== false,
		generateOgImages: false,
	},

	bangumi: {
		userId: integrations.bangumi.userId?.trim() || "",
		mode: integrations.bangumi.mode === "static" ? "static" : "dynamic",
		apiUrl: integrations.bangumi.apiUrl?.trim() || "https://bgmapi.anibt.net",
		subjectBaseUrl:
			integrations.bangumi.subjectBaseUrl?.trim() ||
			"https://bgmmi.anibt.net/subject/",
		categoryOrder: (integrations.bangumi.categoryOrder?.length
			? integrations.bangumi.categoryOrder
			: ["anime", "book", "music", "game"]) as (
			| "anime"
			| "book"
			| "music"
			| "game"
		)[],
	},

	anime: {
		bilibili: {
			uid: integrations.bilibiliUid?.trim() || "",
		},
	},

	pagination: {
		postsPerPage: Number.isFinite(navigationPages.postList.postsPerPage)
			? Math.max(4, Math.min(36, navigationPages.postList.postsPerPage))
			: 12,
	},

	imageOptimization: {
		formats: "webp",
		quality: 85,
		noReferrerDomains: ["*.hdslb.com", "*.bilibili.com"],
	},

	lang: SITE_LANG,
};
