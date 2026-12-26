import sidebarWidgets from "../data/sidebar-widgets.json";
import type { SidebarLayoutConfig } from "../types/sidebarConfig";

const layout = sidebarWidgets.layout;
const widgets = layout.widgets;
const lines: { text: string; author?: string; hidden?: boolean }[] =
	sidebarWidgets.dailyQuotes?.items ?? [];
export const dailyPoems: { text: string; author: string }[] = lines
	.filter((item) => !item.hidden && item.text?.trim())
	.map(({ text, author }) => ({
		text: text.trim(),
		author: author?.trim() ?? "",
	}));
const showPoems = widgets.quoteOfTheDay !== false && dailyPoems.length > 0;
const buildPlatform =
	layout.buildPlatform?.trim() || "Cloudflare Pages · Astro 静态构建";
const categoriesCollapse = Number.isFinite(layout.categoriesCollapseThreshold)
	? Math.max(1, layout.categoriesCollapseThreshold)
	: 5;
const tagsCollapse = Number.isFinite(layout.tagsCollapseThreshold)
	? Math.max(1, layout.tagsCollapseThreshold)
	: 10;

export const sidebarLayoutConfig: SidebarLayoutConfig = {
	enable: layout.enable !== false,
	position: (["left", "right", "both"].includes(layout.position)
		? layout.position
		: "both") as "left" | "right" | "both",
	tabletSidebar: layout.tabletSidebar === "right" ? "right" : "left",
	hideSidebarOnPostPage: Boolean(layout.hideSidebarOnPostPage),
	showBothSidebarsOnPostPage: layout.showBothSidebarsOnPostPage !== false,

	leftComponents: [
		{
			type: "profile",
			enable: widgets.profile !== false,
			position: "top",
			showOnPostPage: true,
		},
		{
			type: "announcement",
			enable: widgets.announcement !== false,
			position: "top",
			showOnPostPage: true,
		},
		{
			type: "quoteOfTheDay",
			enable: showPoems,
			position: "top",
			showOnPostPage: false,
		},
		{
			type: "music",
			enable: widgets.music !== false,
			position: "sticky",
			showOnPostPage: true,
		},
		{
			type: "categories",
			enable: widgets.categories !== false,
			position: "sticky",
			showOnPostPage: true,
			specificConfig: {
				collapseThreshold: categoriesCollapse,
			},
		},
		{
			type: "tags",
			enable: widgets.tags !== false,
			position: "sticky",
			showOnPostPage: true,
			specificConfig: {
				collapseThreshold: tagsCollapse,
			},
		},
	],

	rightComponents: [
		{
			type: "timeGreeting",
			enable: widgets.timeGreeting !== false,
			position: "top",
			showOnPostPage: false,
		},
		{
			type: "stats",
			enable: widgets.stats !== false,
			position: "top",
			showOnPostPage: true,
		},
		{
			type: "siteInfo",
			enable: widgets.siteInfo !== false,
			position: "top",
			showOnPostPage: true,
			specificConfig: {
				siteInfo: {
					buildPlatform,
					unknownBuildPlatform: buildPlatform,
				},
			},
		},
		{
			type: "calendar",
			enable: widgets.calendar !== false,
			showTitle: false,
			position: "sticky",
			showOnPostPage: false,
			specificConfig: {
				calendar: {
					showHeatmap: layout.calendarShowHeatmap !== false,
				},
			},
		},
		{
			type: "sidebarToc",
			enable: widgets.sidebarToc !== false,
			position: "sticky",
			showOnPostPage: true,
			hideOnNonPostPage: true,
		},
		{
			type: "advertisement",
			enable: false,
			showTitle: false,
			position: "sticky",
			showOnPostPage: true,
			specificConfig: {
				ad: {
					image: {
						src: "/assets/images/ad/ad1.webp",
						alt: "广告横幅",
						link: "https://haoka.lot-ml.com/plugreg.html?agentid=1423316",
						external: true,
					},
					closable: false,
					displayCount: -1,
					padding: {
						all: "1rem",
					},
				},
			},
		},
		{
			type: "advertisement",
			enable: false,
			position: "sticky",
			showOnPostPage: true,
			specificConfig: {
				ad: {
					title: "支持博主",
					content:
						"如果您觉得本站内容对您有帮助，欢迎支持我们的创作！您的支持是我们持续更新的动力。",
					link: {
						text: "支持一下",
						url: "about/",
						external: false,
					},
					closable: false,
					displayCount: -1,
				},
			},
		},
		{
			type: "scheduleProgress",
			enable: widgets.scheduleProgress !== false,
			position: "sticky",
			showOnPostPage: false,
		},
	],

	mobileBottomComponents: [
		{
			type: "profile",
			enable: widgets.profile !== false,
			showOnPostPage: false,
		},
		{
			type: "announcement",
			enable: widgets.announcement !== false,
			showOnPostPage: false,
		},
		{
			type: "quoteOfTheDay",
			enable: showPoems,
			showOnPostPage: false,
		},
		{
			type: "music",
			enable: widgets.music !== false,
			showOnPostPage: false,
		},
		{
			type: "categories",
			enable: widgets.categories !== false,
			showOnPostPage: false,
			specificConfig: {
				collapseThreshold: categoriesCollapse,
			},
		},
		{
			type: "tags",
			enable: widgets.tags !== false,
			showOnPostPage: false,
			specificConfig: {
				collapseThreshold: tagsCollapse,
			},
		},
		{
			type: "stats",
			enable: widgets.stats !== false,
			showOnPostPage: false,
		},
		{
			type: "siteInfo",
			enable: widgets.siteInfo !== false,
			showOnPostPage: false,
			specificConfig: {
				siteInfo: {
					buildPlatform,
					unknownBuildPlatform: buildPlatform,
				},
			},
		},
	],
};
