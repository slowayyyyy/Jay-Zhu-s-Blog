import musicPlaylist from "@/data/music-playlist.json";
import { musicLibrary } from "@/lib/music-library.mjs";

export function GET(): Response {
	return Response.json(
		musicLibrary(musicPlaylist.playlist).map(({ id, name, artist, cover }) => ({
			id,
			name,
			artist,
			cover,
		})),
	);
}
