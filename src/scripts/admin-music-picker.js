import { musicLibrary } from '../lib/music-library.mjs';
import musicPlaylist from '../data/music-playlist.json';

const unwrap = (value) => value?.toJS?.() ?? value;
const choices = () => window.__JAY_MUSIC_TRACKS__ || musicLibrary(musicPlaylist.playlist);

export function setupMusicPicker() {
	const { h, createClass, CMS } = window;
	if (!CMS) return;
	const Control = createClass({
		getInitialState() {
			return { query: '', tracks: choices(), error: '' };
		},
		componentDidMount() {
			this.alive = true;
			this.onTracks = () => this.setState({ tracks: choices() });
			window.addEventListener('jay:music-library', this.onTracks);
		},
		componentWillUnmount() {
			this.alive = false;
			window.removeEventListener('jay:music-library', this.onTracks);
		},
		async refresh() {
			try {
				const response = await fetch('/music/library.json?refresh=' + Date.now(), {
					cache: 'no-store',
				});
				if (!response.ok) throw new Error('fetch');
				const tracks = await response.json();
				if (!this.alive) return;
				window.__JAY_MUSIC_TRACKS__ = tracks;
				this.setState({ tracks, error: '' });
			} catch {
				if (this.alive) {
					this.setState({
						error: '暂时无法刷新。已选歌曲不会被删除；新音乐发布完成后可重试。',
					});
				}
			}
		},
		render() {
			const multiple = this.props.field?.get?.('multiple') !== false;
			const raw = unwrap(this.props.value);
			const selected = multiple ? (Array.isArray(raw) ? raw : []) : raw ? [raw] : [];
			const change = (id) =>
				this.props.onChange(
					multiple
						? selected.includes(id)
							? selected.filter((value) => value !== id)
							: [...selected, id]
						: selected.includes(id)
							? ''
							: id,
				);
			const ordered = multiple && this.props.field?.get?.('ordered');
			const move = (pos, step) => {
				const ids = [...selected];
				ids.splice(pos + step, 0, ids.splice(pos, 1)[0]);
				this.props.onChange(ids);
			};
			const filtered = this.state.tracks.filter((track) =>
				`${track.name} ${track.artist}`
					.toLocaleLowerCase()
					.includes(this.state.query.toLocaleLowerCase()),
			);
			return h(
				'div',
				{
					className: this.props.classNameWrapper,
					style: {
						padding: '14px',
						border: '1px solid #dde5ef',
						borderRadius: '12px',
						background: '#f7f9fc',
					},
				},
				h(
					'p',
					{ style: { fontSize: '13px', color: '#475d73', margin: '0 0 10px', lineHeight: 1.55 } },
					multiple
						? `按歌名选曲，可选多首（已选 ${selected.length} 首）。音频、封面与歌词在“音乐与聆听室 → 音乐曲库与歌单”维护。`
						: '选择一首歌，再次点击可取消。',
				),
				h(
					'div',
					{ style: { display: 'flex', gap: '8px', marginBottom: '12px' } },
					h('input', {
						type: 'search',
						value: this.state.query,
						placeholder: '查找歌名或歌手',
						'aria-label': '查找歌曲',
						onChange: (event) => this.setState({ query: event.target.value }),
						style: {
							flex: 1,
							minWidth: 0,
							minHeight: '38px',
							padding: '8px 11px',
							border: '1px solid #c2d1e0',
							borderRadius: '8px',
							background: '#fff',
							color: '#132234',
							fontSize: '14px',
						},
					}),
					h(
						'button',
						{
							type: 'button',
							onClick: () => this.refresh(),
							style: {
								padding: '8px 12px',
								border: '1px solid #c2d1e0',
								borderRadius: '8px',
								background: '#fff',
								color: '#1d6fa5',
								fontWeight: 600,
								cursor: 'pointer',
							},
						},
						'刷新歌曲',
					),
				),
				this.state.error
					? h('p', { role: 'status', style: { color: '#ab2f2b', fontSize: '13px' } }, this.state.error)
					: null,
				ordered && selected.map((id, pos) => {
					const song = this.state.tracks.find(track => track.id === id);
					return h('div', {
						key: 'sort-' + id,
						style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0' },
					},
						h('span', { style: { flex: 1 } }, (pos + 1) + '. ' + (song?.name || '不可用')),
						...[-1, 1].map(step => h('button', {
							key: step, type: 'button',
							disabled: !selected[pos + step],
							onClick: () => move(pos, step),
							style: { padding: 6, cursor: 'pointer' },
						}, step < 0 ? '上移' : '下移')),
						h('button', { type: 'button', onClick: () => change(id) }, '移除')
					);
				}),
				...selected
					.filter((id) => !this.state.tracks.some((track) => track.id === id))
					.map((id) =>
						h(
							'div',
							{
								key: id,
								style: {
									padding: '8px 10px',
									marginBottom: '6px',
									borderRadius: '8px',
									background: '#fff6e6',
									border: '1px solid #f0d7a8',
									color: '#8a5210',
									fontSize: '12.5px',
								},
							},
							'已选歌曲已隐藏或暂未找到：' + id + '（关联保留，恢复显示后自动生效）',
							h(
								'button',
								{
									type: 'button',
									onClick: () => change(id),
									style: {
										marginLeft: '8px',
										padding: '2px 8px',
										border: '1px solid #d9b677',
										borderRadius: '6px',
										background: '#fff',
										color: '#8a5210',
										cursor: 'pointer',
									},
								},
								'移除',
							),
						),
					),
				h(
					'div',
					{
						style: {
							maxHeight: '320px',
							overflowY: 'auto',
							border: '1px solid #dde5ef',
							borderRadius: '10px',
							background: '#fff',
						},
					},
					...filtered.map((track) => {
						const active = selected.includes(track.id);
						return h(
							'label',
							{
								key: track.id,
								style: {
									display: 'flex',
									alignItems: 'center',
									gap: '12px',
									padding: '9px 12px',
									borderBottom: '1px solid #eef2f7',
									background: active ? '#eaf4fb' : '#fff',
									cursor: 'pointer',
								},
							},
							h('input', {
								type: multiple ? 'checkbox' : 'radio',
								name: this.props.forID,
								checked: active,
								style: { accentColor: '#1d6fa5' },
								onClick: () => {
									if (!multiple && active) change(track.id);
								},
								onChange: () => change(track.id),
							}),
							track.cover
								? h('img', {
										src: track.cover,
										alt: '',
										style: {
											width: '40px',
											height: '40px',
											objectFit: 'cover',
											borderRadius: '7px',
											flexShrink: 0,
										},
									})
								: null,
							h(
								'span',
								{ style: { minWidth: 0 } },
								h(
									'strong',
									{ style: { display: 'block', fontSize: '13.5px', color: '#132234' } },
									track.name,
								),
								h('small', { style: { color: '#62788e', fontSize: '12px' } }, track.artist),
							),
						);
					}),
				),
			);
		},
	});
	CMS.registerWidget('music-track-picker', Control);
}
