import playlist from "../data/music-playlist.json";
import { musicLibrary, selectTracks } from "../lib/music-library.mjs";
import { readMoment } from "../lib/memory-photos.mjs";

export function setupSceneWidgets() {
	const { CMS, h, createClass } = window;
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
							[album.hidden ? "已隐藏" : "音乐记忆馆", album.date, album.location]
								.filter(Boolean)
								.join("　·　"),
						),
						h(
							"h2",
							{ style: { color: "inherit", margin: "16px 0" } },
							album.title || "未命名相册",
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
