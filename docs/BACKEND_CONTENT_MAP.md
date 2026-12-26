# 后台与前台内容对照

更新：2026-12-02。后台地址：`/admin/`（支持快捷键 `Alt+K` 或顶部“前台位置速查”一键直达任何配置）。

## 后台分区总览（4 大分区 · 8 个集合）

后台已告别原先把 11 类配置塞进“全部前台文案与歌单”的做法，按日常使用场景清晰拆分为 4 大组：

1. **日常创作**
   - **归档文章** (`posts`)：所有博客正文、摘要、置顶/隐藏/密码保护、系列文章、代码高亮、LaTeX 公式与 Mermaid 图表。
   - **说说动态** (`dynamic`)：短想法与多图九宫格随拍（右侧实时九宫格预览）。
   - **文章分区** (`category_settings`)：文章所属分区管理。
   - **文章标签** (`tag_settings`)：写作时自动同步创建，也可单独补充说明。
2. **首页与视觉**
   - **首页与全局外观** (`site_appearance`)：按位置拆为 4 个独立文件：
     - `站点信息、主题与页脚` (`src/data/site-appearance.json`)：网站名称/SEO/运行起算日期、默认主题色相与深浅模式、页面宽度、卡片边框、导航栏 Logo 与毛玻璃样式、樱花与飘雪（默认效果、访客切换、雪量、速度和范围）、右下角欢迎弹窗、文章默认许可协议、底部页脚与备案说明。
     - `首页横幅与壁纸` (`src/data/home-banner.json`)：首页主标题与打字机节奏、沉浸首屏与按需导航、最近文章区标题导语、回廊时刻短句池、壁纸模式/遮罩/水波纹/轮播动画、桌面与手机轮播取景、背景视频。
     - `侧栏、公告与小组件` (`src/data/sidebar-widgets.json`)：侧栏公告、今日一言词句池、时段问候 6 段文案与风景图、时间进度卡片文案、左右侧栏布局及 12 个侧栏小卡片独立开关。
     - `页面开关、导航与排版` (`src/data/navigation-pages.json`)：友链/打赏/留言板/相册/追番/番组总开关、顶部导航栏全部菜单文字自定义、首页与归档文章列表排版（网格/列表/列宽/瀑布流/每页条数/标签与摘要行数）及文章详情页设置。
   - **音乐与聆听室** (`music_studio`)：所有音乐内容集中在同一分区，拆为 2 个互不干扰的文件：
     - `音乐曲库与歌单` (`src/data/music-playlist.json`)：全站播放器默认设置（导航栏音乐按钮、音量、播放模式、歌词开关与无歌词提示）+ 全部歌曲列表（R2 音频上传、封面、唱片架去白边取景、逐字/LRC 歌词、逐行中文翻译、单曲听歌手记、临时隐藏与排序）。
     - `乐境门厅与聆听室` (`src/data/music-room.json`)：`/music/` 门厅标题/导语/动图/精选歌曲，以及 `/music/room/` 夜海聆听室背景取景、文字配色、黑胶尺寸、唱臂、歌词字号、情境歌单与全部界面按钮文字。
3. **独立页面**
   - **个人与独立页面** (`pages_content`)：一页对应一项，告别跨区寻找：
     - `个人资料与项目卡片` (`src/data/profile.json`)：头像、姓名、签名、社交链接（侧栏/首页/关于页/页脚共用）、兴趣、技术栈、项目卡片与最近动态。
     - `关于我 · 正文与头图文案` (`src/content/spec/about.md`)：紧邻个人资料，管理 `/about/` 头图、角色标签、引言、README 正文与结尾。
     - `画廊与相册` (`src/data/gallery.json`)：画廊页标题、列宽、相册封面、照片列表与访问密码。
     - `友链列表与页面设置` (`src/data/friends.json`)：友链标题、介绍、顶部推荐导语、随机排序与友链卡片。
     - `友链补充正文（高级 MDX）` (`src/content/spec/friends.mdx`)：紧邻友链列表，编辑申请模板。
     - `留言板页面` (`src/content/spec/guestbook.md`)：`/guestbook/` 标题、副标题与留言须知正文。
     - `更新日志` (`src/data/changelog.json`)：`/changelog/` 里程碑时间线（最新 4 条同步展示在关于页）。
     - `工具页` (`src/data/tools.json`)：`/tools/` 工具分组与卡片。
     - `打赏支持页面` (`src/data/sponsor.json`)：`/sponsor/` 用途说明、收款方式二维码、文章底部打赏按钮开关与鸣谢名单。
     - `其他页面文案` (`src/data/pages-copy.json`)：集中维护说说页（含时间线/卡片样式与空状态）、朋友圈、追番、番组计划、归档/分类/标签/搜索、RSS 订阅页和 404 页面的标题与导语。
4. **系统与素材**
   - **系统集成与素材库** (`system_assets`)：
     - `外部服务、评论与统计` (`src/data/integrations.json`)：Bilibili UID、Bangumi 用户/模式/API、Umami 公开统计、评论系统（Waline/Twikoo/Giscus/Artalk/Disqus）公开配置、随机文章封面回退设置。**请勿写入私密 Token 或 API 密钥。**
     - `视觉素材索引` (`src/data/media-library.json`)：图片/动图名称和用途台账，方便取景器按名称搜索复用；修改台账不会自动替换页面图片，也不会删除文件。

## 保存后如何生效

- **线上模式**：点击保存/发布将改动提交到 GitHub `main` 分支，Cloudflare Pages 自动构建完成（约 1–3 分钟）后刷新前台即可看到更新。
- **数据安全**：旧 `opening`、旧首页分支文案、旧音乐手记归档和未渲染的 `musicPage.reference*` 均已隐藏保留在对应 JSON 中，不会误导编辑，也不会丢失历史数据。R2 音频文件不会因保存、替换或隐藏而自动删除。
- **Typora 文章导入**：后台顶栏点击“导入 Typora”进入 `/admin/typora/`，支持一次提交 Markdown 与本地图片，默认导入为隐藏草稿。

## 回归检查命令

```sh
node --test scripts/tests/*.test.mjs
pnpm exec tsx --test scripts/tests/series.test.ts
pnpm check
pnpm type-check
pnpm build
```
