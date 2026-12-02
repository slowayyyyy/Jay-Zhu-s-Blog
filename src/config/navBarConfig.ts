import navigationPages from "../data/navigation-pages.json";
import {
	type NavBarConfig,
	type NavBarLink,
	type NavBarSearchConfig,
	NavBarSearchMethod,
} from "../types/navBarConfig";

const labels = navigationPages.navLabels;
const label = (value: string | undefined, fallback: string) =>
	value?.trim() || fallback;

export const LinkPresets: Record<string, NavBarLink> = {
	Home: {
		name: label(labels.home, "主页"),
		url: "/",
		icon: "material-symbols:home",
	},
	Archive: {
		name: label(labels.archive, "归档"),
		url: "/archive/",
		icon: "material-symbols:archive",
	},
	Categories: {
		name: label(labels.categories, "分类"),
		url: "/categories/",
		icon: "material-symbols:folder-open-rounded",
	},
	Tags: {
		name: label(labels.tags, "标签"),
		url: "/tags/",
		icon: "material-symbols:tag-rounded",
	},
	Tools: {
		name: label(labels.tools, "工具"),
		url: "/tools/",
		icon: "material-symbols:construction-rounded",
	},
	Dynamic: {
		name: label(labels.dynamic, "说说"),
		url: "/dynamic/",
		icon: "material-symbols:forum-rounded",
	},
	Music: {
		name: label(labels.music, "乐境"),
		url: "/music/",
		icon: "material-symbols:headphones-rounded",
	},
	Changelog: {
		name: label(labels.changelog, "更新日志"),
		url: "/changelog/",
		icon: "material-symbols:history-edu-rounded",
	},
	Friends: {
		name: label(labels.friends, "友链"),
		url: "/friends/",
		icon: "material-symbols:group",
		pageKey: "friends",
	},
	Moments: {
		name: label(labels.moments, "朋友圈"),
		url: "/moments/",
		icon: "material-symbols:rss-feed-rounded",
	},
	Sponsor: {
		name: label(labels.sponsor, "打赏"),
		url: "/sponsor/",
		icon: "material-symbols:favorite",
		pageKey: "sponsor",
	},
	Guestbook: {
		name: label(labels.guestbook, "留言"),
		url: "/guestbook/",
		icon: "material-symbols:chat",
		pageKey: "guestbook",
	},
	About: {
		name: label(labels.about, "关于我"),
		url: "/about/",
		icon: "material-symbols:person",
	},
	Bangumi: {
		name: label(labels.bangumi, "番组计划"),
		url: "/bangumi/",
		icon: "material-symbols:movie",
		pageKey: "bangumi",
	},
	Gallery: {
		name: label(labels.gallery, "相册"),
		url: "/gallery/",
		icon: "material-symbols:photo-library",
		pageKey: "gallery",
	},
	Anime: {
		name: label(labels.anime, "追番"),
		url: "/anime/",
		icon: "material-symbols:live-tv",
		pageKey: "anime",
	},
};

const getDynamicNavBarConfig = (): NavBarConfig => {
	const links: NavBarLink[] = [
		LinkPresets.Home,
		LinkPresets.Dynamic,
		LinkPresets.Music,
		{
			name: label(labels.articlesGroup, "文章"),
			url: "#",
			icon: "material-symbols:article",
			children: [
				LinkPresets.Archive,
				LinkPresets.Categories,
				LinkPresets.Tags,
			],
		},
		LinkPresets.Changelog,
		LinkPresets.Friends,
		LinkPresets.Moments,
		LinkPresets.Guestbook,
		{
			name: label(labels.myGroup, "我的"),
			url: "#",
			icon: "material-symbols:person",
			children: [
				LinkPresets.Gallery,
				LinkPresets.Anime,
				LinkPresets.Bangumi,
				LinkPresets.Tools,
			],
		},
		{
			name: label(labels.aboutGroup, "关于"),
			url: "#",
			icon: "material-symbols:info",
			children: [LinkPresets.Sponsor, LinkPresets.About],
		},
	];

	return { links } as NavBarConfig;
};

export const navBarSearchConfig: NavBarSearchConfig = {
	method: NavBarSearchMethod.PageFind,
};

export const navBarConfig: NavBarConfig = getDynamicNavBarConfig();
