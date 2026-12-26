import playlist from "../data/music-playlist.json";
import { musicLibrary, selectTracks } from "../lib/music-library.mjs";
import { readMoment } from "../lib/memory-photos.mjs";

import { coverOptions, coverStyle } from "../lib/memory-cover.mjs";
import { home } from "../data/scenes.json";

// Small inline illustrations also work inside Decap's preview iframe.
function coverSample(h, style) {
	const element = (tag, props) => h(tag, props);
	const paper = (fill) =>
		element("rect", { width: 110, height: 76, rx: 7, fill });
	const line = (d, stroke, width) =>
		element("path", {
			d,
			stroke,
			strokeWidth: width,
			fill: "none",
			strokeLinecap: "round",
		});
	const circle = (cx, cy, r, fill) => element("circle", { cx, cy, r, fill });
	const art = {
		letter: [
			paper("#f8f3e6"),
			element("rect", {
				x: 70,
				y: 9,
				width: 29,
				height: 34,
				fill: "#54765c",
				stroke: "#fff",
				strokeWidth: 3,
				transform: "rotate(7 84 26)",
			}),
			line("M72 29L84 20 95 30", "#c9d4a3", 3),
			line(
				"M47 36h25M47 40h25M72 38a12 12 0 1 1 -24 0 12 12 0 1 1 24 0",
				"#b85844",
				1.2,
			),
			line("M12 14h21M12 35h20M12 42h25M12 57h80", "#324c61", 2.6),
			...Array.from({ length: 10 }, (_, n) =>
				line("M" + (6 + n * 10) + " 73l3-4", n % 2 ? "#49667c" : "#bc6455", 3),
			),
		],
		sleeve: [
			paper("#182d49"),
			circle(70, 38, 24, "#0d1117"),
			circle(70, 38, 12, "#326398"),
			element("rect", { x: 15, y: 12, width: 51, height: 52, fill: "#f8f3e6" }),
			element("rect", { x: 20, y: 16, width: 41, height: 41, fill: "#c8b17d" }),
			line("M22 48l17-14 6 7 9-4 5 5", "#f6e6c4", 3),
			line("M26 14v48", "#334360", 7),
		],
		dial: [
			paper("#e7eeec"),
			...Array.from({ length: 48 }, (_, n) =>
				element("path", {
					transform: "rotate(" + n * 7.5 + " 39 38)",
					d: "M39 12v" + (n % 4 === 0 ? 11 : 8),
					stroke: ["#917648", "#56746b", "#4e675c", "#73855d"][
						Math.floor(n / 12)
					],
					strokeWidth: 1.7,
				}),
			),
			line("M39 26v12l11 4", "#426475", 2),
			line("M50 49l10 10", "#ab4830", 2),
			line("M87 15v24M79 25v32", "#273a4b", 3),
		],
	};
	return h(
		"svg",
		{ viewBox: "0 0 110 76", width: 88, "aria-hidden": true },
		...art[style],
	);
}

function registerCoverWidget({ CMS, h, createClass }) {
	const Control = createClass({
		render() {
			const selected = coverStyle(this.props.value);
			return h(
				"div",
				{
					role: "group",
					id: this.props.forID,
					"aria-label": "首页选页装帧",
					className: "jay-memory-covers",
				},
				...coverOptions.map(({ value, label, hint }) => {
					const active = selected === value;
					return h(
						"button",
						{
							key: value,
							type: "button",
							"aria-pressed": active,
							onClick: () => this.props.onChange(value),
						},
						coverSample(h, value),
						h("strong", {}, label),
						h("small", {}, hint),
					);
				}),
			);
		},
	});
	CMS.registerWidget("memory-cover", Control, ({ value }) =>
		h("span", {}, coverName(value)),
	);
}

function coverName(value) {
	return coverOptions.find((option) => option.value === coverStyle(value))
		.label;
}

export function setupSceneWidgets() {
	const { CMS, h, createClass } = window;
	registerCoverWidget({ CMS, h, createClass });
	const choices = window.__JAY_SCENE_CHOICES__ || [];
	const Source = createClass({
		render() {
			const selected = this.props.value || "";
			return h(
				"select",
				{
					id: this.props.forID,
					value: selected,
					onChange: (e) => this.props.onChange(e.target.value),
					style: { width: "100%", padding: 16, fontSize: 16 },
				},
				h("option", { value: "" }, "不展示精选，直接进入文章列表"),
				selected &&
					!choices.some((x) => x.value === selected) &&
					h(
						"option",
						{ value: selected },
						"原内容已撤下或尚未更新，前台暂不展示",
					),
				...choices.map((x) =>
					h("option", { key: x.value, value: x.value }, x.label),
				),
			);
		},
	});
	CMS.registerWidget("scene-source", Source, ({ value }) =>
		h("p", {}, choices.find((x) => x.value === value)?.label || "不展示精选"),
	);
	const Photos = createClass({
		getInitialState() {
			return { body: this.props.entry?.getIn(["data", "body"]) || "" };
		},
		componentDidMount() {
			this.onBody = (event) => this.setState({ body: event.detail });
			window.addEventListener("jay:moment-body", this.onBody);
		},
		componentWillUnmount() {
			window.removeEventListener("jay:moment-body", this.onBody);
		},
		render() {
			const { photos } = readMoment(this.state.body);
			const value = this.props.value?.toJS?.() || this.props.value || [];
			const selected = value.filter((src) => photos.has(src));
			const choose = (src, cover) => {
				const others = selected.filter((item) => item !== src);
				this.props.onChange(
					cover
						? [src, ...others]
						: selected.includes(src)
							? others
							: [...selected, src],
				);
			};
			return h(
				"div",
				{ style: { padding: 14 } },
				h(
					"p",
					{ style: { marginBottom: 12 } },
					photos.size
						? "按点选顺序翻页，第一张为封面。再次点击可移除。"
						: "先在上方正文中插入照片，再勾选要收入相册的图片。",
				),
				h(
					"div",
					{ style: { display: "flex", flexWrap: "wrap", gap: 12 } },
					...Array.from(photos, ([src, photo]) => {
						const pos = selected.indexOf(src);
						const asset = this.props.getAsset?.(src);
						return h(
							"div",
							{ key: src, style: { width: 146, textAlign: "center" } },
							h(
								"button",
								{
									type: "button",
									"aria-pressed": pos !== -1,
									onClick: () => choose(src, false),
									style: {
										width: "100%",
										background: pos === -1 ? "#fff" : "#e0f5fa",
										padding: 6,
										borderRadius: 9,
										cursor: "pointer",
										border: pos === -1 ? "1px solid #ccc" : "2px solid #187895",
									},
								},
								h("img", {
									src: asset?.toString() || src,
									alt: photo.caption,
									style: {
										width: "100%",
										height: 100,
										objectFit: "cover",
										borderRadius: 5,
									},
								}),
								h(
									"div",
									{},
									(pos === 0
										? "封面 · "
										: pos > 0
											? String(pos + 1) + " · "
											: "") + (photo.caption || "照片"),
								),
							),
							pos > 0 &&
								h(
									"button",
									{
										type: "button",
										onClick: () => choose(src, true),
										style: {
											color: "#146383",
											background: "transparent",
											border: 0,
											cursor: "pointer",
											padding: 8,
										},
									},
									"设为封面",
								),
						);
					}),
				),
			);
		},
	});
	CMS.registerWidget("memory-photos", Photos, () => null);

	const AlbumPreview = createClass({
		render() {
			const field = this.props.entry.getIn(["data", "memories"]);
			const albums = field?.toJS?.() ?? field ?? [];
			const tracks =
				window.__JAY_MUSIC_TRACKS__ || musicLibrary(playlist.playlist);
			return h(
				"div",
				{ style: { padding: 16 } },
				h("h2", {}, this.props.entry.getIn(["data", "title"])),
				h("p", {}, this.props.entry.getIn(["data", "subtitle"])),
				...albums.map((album, i) => {
					const multi = album.mode === "playlist";
					const ids = multi
						? album.tracks || []
						: album.track
							? [album.track]
							: [];
					const songs = selectTracks(tracks, ids);
					const mode = multi
						? album.order === "random"
							? "随机播放"
							: "顺序循环"
						: "单曲";
					return h(
						"article",
						{
							key: i,
							style: {
								background: "#1c354e",
								color: "#fff",
								padding: 24,
								borderRadius: 16,
								marginBottom: 20,
							},
						},
						h(
							"small",
							{},
							[
								album.hidden ? "已隐藏" : "音乐记忆馆",
								album.date,
								album.location,
							]
								.filter(Boolean)
								.join("　·　"),
						),
						h(
							"h2",
							{ style: { color: "inherit", margin: "16px 0" } },
							album.title || "未命名相册",
						),
						h(
							"div",
							{
								style: {
									display: "flex",
									alignItems: "center",
									gap: 12,
									margin: "12px 0",
									color: "#e2f1ff",
								},
							},
							coverSample(h, coverStyle(album.coverStyle)),
							h(
								"span",
								{},
								(!album.hidden && home.source === "memory:album-" + album.id
									? "当前首页选页 · "
									: "首页装帧 · ") + coverName(album.coverStyle),
							),
						),
						h(
							"p",
							{ style: { whiteSpace: "pre-wrap", lineHeight: 1.75 } },
							album.intro,
						),
						h(
							"p",
							{ style: { margin: "16px 0", color: "#c5eaff" } },
							songs.length
								? (songs.length === 1 ? "单曲" : mode) +
										" · " +
										songs.length +
										" 首"
								: "无配乐",
							...songs.map((song) =>
								h(
									"span",
									{ key: song.id, style: { display: "block", marginTop: 6 } },
									"♫　" + song.name + "　/　" + song.artist,
								),
							),
							ids.length > songs.length &&
								h("small", {}, "部分歌曲已隐藏或移除，前台将跳过。"),
						),
						h(
							"div",
							{
								style: {
									display: "grid",
									gridTemplateColumns:
										"repeat(auto-fit,minmax(min(175px,100%),1fr))",
									gap: 14,
								},
							},
							...(album.photos || []).map((photo, n) => {
								const src = photo.src;
								const asset = src && this.props.getAsset?.(src);
								return h(
									"figure",
									{
										key: n,
										style: {
											margin: 0,
											padding: 9,
											background: "#fffefa",
											color: "#24384d",
										},
									},
									src &&
										h("img", {
											src: asset?.toString() || src,
											alt: photo.caption || "",
											style: {
												display: "block",
												width: "100%",
												maxHeight: 300,
												objectFit: "contain",
											},
										}),
									h(
										"figcaption",
										{ style: { marginTop: 10, fontSize: 14 } },
										photo.caption,
									),
									h(
										"small",
										{ style: { color: "#56687a" } },
										[n === 0 ? "封面" : n + 1, photo.date]
											.filter(Boolean)
											.join(" · "),
									),
								);
							}),
						),
					);
				}),
			);
		},
	});
	CMS.registerPreviewTemplate("memory_albums", AlbumPreview);
}
