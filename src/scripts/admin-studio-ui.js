// 苍蓝回廊内容控制台：顶部导航栏、侧栏分区图标增强、以及“前台位置速查”一键定位面板。

export const ADMIN_SIDEBAR_SECTIONS = [
	{
		group: "日常创作",
		collections: [
			{
				name: "posts",
				icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
			},
			{
				name: "dynamic",
				icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
			},
			{
				name: "category_settings",
				icon: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
			},
			{
				name: "tag_settings",
				icon: '<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
			},
		],
	},
	{
		group: "首页与视觉",
		collections: [
			{
				name: "site_appearance",
				icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
			},
			{
				name: "music_studio",
				icon: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
			},
		],
	},
	{
		group: "独立页面",
		collections: [
			{
				name: "pages_content",
				icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
			},
		],
	},
	{
		group: "系统与素材",
		collections: [
			{
				name: "system_assets",
				icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/>',
			},
		],
	},
];

export const ADMIN_QUICK_ROUTES = [
	{
		group: "首页与全站外观",
		title: "站点配色、飘落特效、欢迎弹窗与页脚",
		desc: "修改网站名称、SEO、主题色相、导航栏 Logo/样式、樱花与飘雪、欢迎弹窗、版权协议与底部页脚",
		path: "首页与全局外观 → 站点信息、主题与页脚",
		collection: "site_appearance",
		entry: "site_core",
		keywords: "标题 副标题 seo 主题色 暗色 亮色 导航栏 logo 樱花 飘雪 下雪 轻雪 风雪 特效 欢迎弹窗 版权 页脚 备案 运行时间",
	},
	{
		group: "首页与全站外观",
		title: "首页首屏大图、横幅文字与轮播壁纸",
		desc: "修改首页主标题、短句池、洛琪希、鲁迪、艾莉丝和希露菲的互动彩蛋、文章区导语、桌面和手机壁纸取景、水波纹与背景视频",
		path: "首页与全局外观 → 首页横幅与壁纸",
		collection: "site_appearance",
		entry: "home_banner",
		keywords: "首页 横幅 主标题 短句 打字机 壁纸 轮播图 手机壁纸 水波纹 渐变 背景视频 最近文章 小人物 洛琪希 鲁迪 艾莉丝 希露菲 Roxy Rudy Eris Sylphy 菲兹 墨镜 白花 叶蝶 猫耳 斗篷 练剑 拖动 长拖 彩蛋 对话 气泡 台词",
	},
	{
		group: "首页与全站外观",
		title: "侧栏公告、一页诗笺、时段问候与小卡片开关",
		desc: "编辑公告内容、诗词选句与落款、时段问候语和风景图、时间进度卡片，以及 12 个侧栏组件开关",
		path: "首页与全局外观 → 侧栏、公告与小组件",
		collection: "site_appearance",
		entry: "sidebar_widgets",
		keywords: "侧栏 侧边栏 公告 今日一言 诗词 一页诗笺 诗句 时段问候 时钟 风景图 时间进度 日历 热力图 目录 统计 开关",
	},
	{
		group: "首页与全站外观",
		title: "功能页面开关、顶部导航名称与文章列表排版",
		desc: "开启或关闭友链/打赏/留言板/相册/追番/番组，重命名导航栏文字，调整网格/列表与每页文章数",
		path: "首页与全局外观 → 页面开关、导航与排版",
		collection: "site_appearance",
		entry: "navigation_pages",
		keywords: "页面开关 导航栏 菜单名称 网格 列表 分页 瀑布流 分类栏 归档折叠 分享海报 过期提醒",
	},
	{
		group: "音乐与聆听室",
		title: "音乐曲库、R2 音频、封面、歌词与单曲手记",
		desc: "新增/排序/隐藏歌曲，上传音频到 R2，配置封面去白边、逐字/LRC 歌词、中文翻译与听歌手记",
		path: "音乐与聆听室 → 音乐曲库与歌单",
		collection: "music_studio",
		entry: "music_playlist",
		keywords: "音乐 歌单 曲库 r2 音频 mp3 封面 歌词 lrc krc 翻译 手记 音量 播放器 隐藏歌曲",
	},
	{
		group: "音乐与聆听室",
		title: "乐境门厅与夜海聆听室视觉",
		desc: "编辑 /music/ 门厅页文案动图与精选曲目，以及 /music/room/ 聆听室背景、文字色、黑胶与情境歌单",
		path: "音乐与聆听室 → 乐境门厅与聆听室",
		collection: "music_studio",
		entry: "music_room",
		keywords: "乐境 门厅 聆听室 夜海 水母 背景 黑胶 唱臂 歌词字号 情境歌单 抽屉 精选",
	},
	{
		group: "日常内容创作",
		title: "写文章 / 管理归档文章",
		desc: "新建、置顶、加密、隐藏或编辑博客文章，支持代码高亮、LaTeX 公式、Mermaid 图表与系列导航",
		path: "归档文章",
		collection: "posts",
		keywords: "文章 博客 写作 论文 草稿 隐藏 置顶 密码 系列",
	},
	{
		group: "日常内容创作",
		title: "发说说 / 管理动态片段",
		desc: "记录简短随想和多图生活片段，预览九宫格，为音乐记忆馆与相册选择照片、封面和配乐",
		path: "说说动态",
		collection: "dynamic",
		keywords: "说说 动态 碎碎念 九宫格 照片 地点 音乐回忆 相册 封面 配乐",
	},
	{
		group: "日常内容创作",
		title: "文章分区与标签管理",
		desc: "新增或维护文章分类分区；文章标签也可在写作时随手创建自动同步",
		path: "文章分区 / 文章标签",
		collection: "category_settings",
		keywords: "分区 分类 标签 categories tags",
	},
	{
		group: "个人与独立页面",
		title: "头像、姓名、签名、社交链接与项目卡片",
		desc: "一次修改同步更新侧栏个人卡、首页横幅、关于我页和页脚联系入口",
		path: "个人与独立页面 → 个人资料与项目卡片",
		collection: "pages_content",
		entry: "profile",
		keywords: "头像 姓名 昵称 签名 社交 github 邮箱 rss 兴趣 技术栈 项目 最近动态",
	},
	{
		group: "个人与独立页面",
		title: "首页精选与关于我对话",
		desc: "挑选首页第二屏的回忆或文章，调整见面背景、问答、配乐和跳转入口",
		path: "个人与独立页面 → 首页精选与关于我对话",
		collection: "pages_content",
		entry: "scenes",
		keywords: "关于我 对话 视觉小说 首页第二屏 精选 音乐回忆 相册",
	},
	{
		group: "个人与独立页面",
		title: "关于我 · 信件正文与资料",
		desc: "修改「读一封信」里的自述、引言、兴趣介绍和原资料页文案",
		path: "个人与独立页面 → 关于我 · 信件正文与资料",
		collection: "pages_content",
		entry: "about",
		keywords: "关于 关于我 about readme 自我介绍",
	},
	{
		group: "个人与独立页面",
		title: "音乐记忆馆与相册",
		desc: "逐本选择首页装帧，管理相册、图注、单曲或歌单与播放顺序",
		path: "个人与独立页面 → 音乐记忆馆与相册",
		collection: "pages_content",
		entry: "memory_albums",
		keywords: "相册 画廊 音乐 回忆 图片 配乐 时间 封面 首页 装帧 季节来信 唱片折页 光阴刻度",
	},
	{
		group: "个人与独立页面",
		title: "画廊与摄影相册",
		desc: "新建相册、更换封面、批量添加和排序相册照片、设置相册访问密码",
		path: "个人与独立页面 → 画廊与相册",
		collection: "pages_content",
		entry: "gallery",
		keywords: "相册 画廊 摄影 照片 瀑布流 gallery",
	},
	{
		group: "个人与独立页面",
		title: "友链列表与推荐导语",
		desc: "添加/停用友链卡片、排序权重、横幅推荐导语和随机排序开关",
		path: "个人与独立页面 → 友链列表与页面设置",
		collection: "pages_content",
		entry: "friends",
		keywords: "友链 友情链接 friends 卡片 漫游",
	},
	{
		group: "个人与独立页面",
		title: "留言板标题与须知",
		desc: "修改 /guestbook/ 页面标题、副标题和顶部留言须知正文",
		path: "个人与独立页面 → 留言板页面",
		collection: "pages_content",
		entry: "guestbook",
		keywords: "留言 留言板 guestbook",
	},
	{
		group: "个人与独立页面",
		title: "更新日志时间线",
		desc: "维护 /changelog/ 建站里程碑（最新 4 条会自动同步显示在“关于我”页面）",
		path: "个人与独立页面 → 更新日志",
		collection: "pages_content",
		entry: "changelog",
		keywords: "更新日志 changelog 里程碑 版本",
	},
	{
		group: "个人与独立页面",
		title: "工具导航页",
		desc: "编辑 /tools/ 页面中的工具分组、图标、强调色与快捷入口链接",
		path: "个人与独立页面 → 工具页",
		collection: "pages_content",
		entry: "tools",
		keywords: "工具 tools 导航 实用工具",
	},
	{
		group: "个人与独立页面",
		title: "打赏支持页面与二维码",
		desc: "管理 /sponsor/ 打赏用途说明、支付宝/微信二维码收款方式和鸣谢名单",
		path: "个人与独立页面 → 打赏支持页面",
		collection: "pages_content",
		entry: "sponsor",
		keywords: "打赏 赞助 二维码 支付宝 微信 sponsor",
	},
	{
		group: "个人与独立页面",
		title: "说说/朋友圈/追番/番组/归档/RSS/404 文案",
		desc: "集中修改其余全部前台页面的标题、导语、空状态与 404 提示文字",
		path: "个人与独立页面 → 其他页面文案",
		collection: "pages_content",
		entry: "pages_copy",
		keywords: "朋友圈 moments 追番 anime 番组 bangumi 归档 分类 标签 搜索 rss 404 说说样式",
	},
	{
		group: "系统集成与素材库",
		title: "Bilibili、Bangumi、Umami 与评论系统",
		desc: "配置 B 站 UID、Bangumi 账号、Umami 统计 ID、Waline/Twikoo/Giscus 评论及随机封面回退",
		path: "系统集成与素材库 → 外部服务、评论与统计",
		collection: "system_assets",
		entry: "integrations",
		keywords: "bilibili bangumi umami 统计 评论 waline twikoo giscus artalk disqus 随机封面",
	},
	{
		group: "系统集成与素材库",
		title: "站内视觉素材索引台账",
		desc: "登记图片/动图名称和用途，便于在壁纸与聆听室取景器中按名称搜索复用",
		path: "系统集成与素材库 → 视觉素材索引",
		collection: "system_assets",
		entry: "site_visual_assets",
		keywords: "素材 图片 动图 索引 media",
	},
];

const buildRouteHash = (route) =>
	route.entry
		? `#/collections/${route.collection}/entries/${route.entry}`
		: `#/collections/${route.collection}`;

const createSvgIcon = (innerPath) => {
	const span = document.createElement("span");
	span.className = "jay-nav-icon";
	span.setAttribute("aria-hidden", "true");
	span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${innerPath}</svg>`;
	return span;
};

export function filterQuickRoutes(query) {
	const needle = String(query || "")
		.trim()
		.toLocaleLowerCase("zh-CN");
	if (!needle) return ADMIN_QUICK_ROUTES;
	return ADMIN_QUICK_ROUTES.filter((item) =>
		`${item.group} ${item.title} ${item.desc} ${item.path} ${item.keywords}`
			.toLocaleLowerCase("zh-CN")
			.includes(needle),
	);
}

export function setupAdminStudioUi({ isLocalPreview = false } = {}) {
	if (typeof document === "undefined" || window.__jayAdminStudioMounted) return;
	window.__jayAdminStudioMounted = true;

	// 1. 顶部工作台工具栏
	if (!document.getElementById("jay-studio-bar")) {
		const bar = document.createElement("div");
		bar.id = "jay-studio-bar";
		bar.className = "jay-studio-bar";
		bar.setAttribute("role", "banner");
		bar.innerHTML = `
			<div class="jay-studio-brand-wrap">
				<a class="jay-studio-brand" href="#/collections/posts" title="回到归档文章">
					<span class="jay-studio-brand__mark" aria-hidden="true">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
					</span>
					<span class="jay-studio-brand__title">苍蓝回廊</span>
					<span class="jay-studio-brand__sub">内容控制台</span>
				</a>
				<span class="jay-studio-env" data-mode="${isLocalPreview ? "local" : "online"}">
					<span class="jay-studio-env__dot" aria-hidden="true"></span>
					<span>${isLocalPreview ? "本地预览模式" : "线上同步模式 · GitHub"}</span>
				</span>
			</div>
			<div class="jay-studio-actions">
				<button type="button" class="jay-studio-btn jay-studio-btn--primary" id="jay-qf-trigger" aria-haspopup="dialog" title="搜索想修改的前台内容并一键直达（Alt+K）">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
					<span>前台位置速查</span>
					<kbd class="jay-studio-kbd">Alt+K</kbd>
				</button>
				<a class="jay-studio-btn" href="/admin/typora/" aria-label="导入 Typora Markdown 文章">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
					<span>导入 Typora</span>
				</a>
				<a class="jay-studio-btn" href="/" target="_blank" rel="noopener noreferrer">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
					<span>查看博客</span>
				</a>
			</div>
		`;
		document.body.prepend(bar);
	}

	// 2. 前台位置速查 Dialog（使用原生 <dialog>，不依赖任何外部浮层）
	let dialog = document.getElementById("jay-quick-finder");
	if (!dialog) {
		dialog = document.createElement("dialog");
		dialog.id = "jay-quick-finder";
		dialog.className = "jay-quick-finder";
		dialog.setAttribute("aria-label", "前台位置速查");
		dialog.innerHTML = `
			<div class="jay-qf-head">
				<input type="search" class="jay-qf-search" id="jay-qf-search" placeholder="输入想修改的前台内容，例如：轮播图、页脚、导航、歌单、聆听室、打赏、留言板…" aria-label="搜索前台内容对应的后台位置" />
				<button type="button" class="jay-qf-close" id="jay-qf-close">关闭</button>
			</div>
			<div class="jay-qf-body" id="jay-qf-body"></div>
			<div class="jay-qf-foot">
				<span>点击任意卡片直接跳转到对应后台配置页</span>
				<span>Esc 关闭 · Alt+K 随时呼出</span>
			</div>
		`;
		document.body.append(dialog);
	}

	const searchInput = dialog.querySelector("#jay-qf-search");
	const bodyEl = dialog.querySelector("#jay-qf-body");
	const closeBtn = dialog.querySelector("#jay-qf-close");
	const triggerBtn = document.getElementById("jay-qf-trigger");

	const renderRoutes = (query = "") => {
		const matched = filterQuickRoutes(query);
		if (!matched.length) {
			bodyEl.innerHTML = `<p class="jay-qf-empty">没有找到与“${query.replace(/[<>&"]/g, "")}”匹配的条目，可以换个关键词试试。</p>`;
			return;
		}
		const grouped = new Map();
		for (const item of matched) {
			const list = grouped.get(item.group) || [];
			list.push(item);
			grouped.set(item.group, list);
		}
		bodyEl.replaceChildren();
		for (const [groupName, items] of grouped.entries()) {
			const section = document.createElement("section");
			section.className = "jay-qf-group";
			const heading = document.createElement("h3");
			heading.textContent = groupName;
			const grid = document.createElement("div");
			grid.className = "jay-qf-grid";

			for (const item of items) {
				const btn = document.createElement("button");
				btn.type = "button";
				btn.className = "jay-qf-item";
				const strong = document.createElement("strong");
				strong.textContent = item.title;
				const span = document.createElement("span");
				span.textContent = item.desc;
				const small = document.createElement("small");
				small.textContent = item.path;
				btn.append(strong, span, small);
				btn.addEventListener("click", () => {
					dialog.close();
					const targetHash = buildRouteHash(item);
					// 避免 Decap CMS 3.x 从一个条目编辑器直接跳往另一集合条目时复用旧编辑器状态
					if (
						window.location.hash.includes("/entries/") &&
						window.location.hash !== targetHash
					) {
						window.location.hash = `#/collections/${item.collection}`;
						window.setTimeout(() => {
							window.location.hash = targetHash;
						}, 80);
					} else {
						window.location.hash = targetHash;
					}
				});
				grid.append(btn);
			}
			section.append(heading, grid);
			bodyEl.append(section);
		}
	};

	const openFinder = () => {
		if (!dialog.open) {
			searchInput.value = "";
			renderRoutes("");
			dialog.showModal();
			window.requestAnimationFrame(() => searchInput.focus());
		}
	};

	triggerBtn?.addEventListener("click", openFinder);
	closeBtn?.addEventListener("click", () => dialog.close());
	searchInput?.addEventListener("input", () => renderRoutes(searchInput.value));
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});

	window.addEventListener("keydown", (event) => {
		if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "k") {
			event.preventDefault();
			if (dialog.open) dialog.close();
			else openFinder();
		}
	});

	// 3. 侧栏视觉分组标题 + 统一矢量图标增强
	const collectionIconMap = new Map();
	const groupFirstCollectionMap = new Map();
	for (const section of ADMIN_SIDEBAR_SECTIONS) {
		if (section.collections[0]) {
			groupFirstCollectionMap.set(section.collections[0].name, section.group);
		}
		for (const item of section.collections) {
			collectionIconMap.set(item.name, item.icon);
		}
	}

	let sidebarRaf = 0;
	const enhanceSidebar = () => {
		sidebarRaf = 0;
		const navList = document.querySelector('#nc-root [class*="SidebarNavList"]');
		if (!navList) return;

		const links = [...navList.querySelectorAll('a[href*="#/collections/"]')];
		for (const link of links) {
			const match = (link.getAttribute("href") || "").match(/#\/collections\/([^/?#]+)/u);
			if (!match) continue;
			const colName = match[1];

			// 注入统一矢量图标（幂等）
			if (!link.querySelector(".jay-nav-icon")) {
				const iconPath = collectionIconMap.get(colName);
				if (iconPath) {
					link.prepend(createSvgIcon(iconPath));
				}
			}

			// 在每组首个集合前插入分组标签（幂等）
			const groupLabel = groupFirstCollectionMap.get(colName);
			const listItem = link.closest("li");
			if (groupLabel && listItem && listItem.parentElement === navList) {
				const prev = listItem.previousElementSibling;
				if (!prev || prev.dataset?.jaySidebarGroup !== groupLabel) {
					const existing = navList.querySelector(
						`li[data-jay-sidebar-group="${groupLabel}"]`,
					);
					if (existing) existing.remove();
					const headerLi = document.createElement("li");
					headerLi.className = "jay-sidebar-group-label";
					headerLi.dataset.jaySidebarGroup = groupLabel;
					headerLi.setAttribute("aria-hidden", "true");
					headerLi.textContent = groupLabel;
					navList.insertBefore(headerLi, listItem);
				}
			}
		}
	};

	const scheduleEnhanceSidebar = () => {
		if (sidebarRaf) return;
		sidebarRaf = window.requestAnimationFrame(enhanceSidebar);
	};

	const observer = new MutationObserver((mutations) => {
		if (mutations.some((m) => m.addedNodes.length > 0)) {
			scheduleEnhanceSidebar();
		}
	});
	observer.observe(document.body, { childList: true, subtree: true });
	scheduleEnhanceSidebar();
}
