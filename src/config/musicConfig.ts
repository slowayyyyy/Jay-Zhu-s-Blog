import musicPlaylist from "../data/music-playlist.json";
import { musicLibrary } from "../lib/music-library.mjs";
import type { MusicPlayerConfig } from "../types/musicConfig";

const player = musicPlaylist.player;
const rawVolume = Number(player?.volume);
const volume = Number.isFinite(rawVolume)
	? Math.max(0, Math.min(1, rawVolume > 1 ? rawVolume / 100 : rawVolume))
	: 0.65;

export const musicPlayerConfig: MusicPlayerConfig = {
	showInNavbar: player?.showInNavbar !== false,
	mode: "local",
	volume,
	playMode: (["list", "one", "random"].includes(player?.playMode)
		? player.playMode
		: "list") as "list" | "one" | "random",
	showLyrics: player?.showLyrics !== false,
	meting: {
		api: "https://api.i-meto.com/meting/api?server=:server&type=:type&id=:id&r=:r",
		server: "netease",
		type: "playlist",
		id: "",
		auth: "",
		fallbackApis: [],
	},
	local: {
		playlist: musicLibrary(musicPlaylist.playlist).map((track) => ({
			name: track.name,
			artist: track.artist,
			url: track.src,
			cover: track.cover,
			lrc: track.lrc,
			translations: track.translations,
		})),
	},
};
