import { existsSync } from "node:fs";
import { getCollection } from "astro:content";
import { readMoment } from "@/lib/memory-photos.mjs";
import { coverStyle } from "@/lib/memory-cover.mjs";
import { musicLibrary, selectTracks } from "@/lib/music-library.mjs";
import playlist from "@/data/music-playlist.json";
import albums from "@/data/memory-albums.json";

type Original = { src: string; caption?: string; date?: string };
type Photo = Original & { caption: string; preview: string };
type Track = {
	index: number;
	name: string;
	artist: string;
	cover: string;
	id: string;
};
const tracks: Track[] = musicLibrary(playlist.playlist);
export function findTrack(id?: string): Track | undefined {
	return tracks.find((track) => track.id === id);
}

export type Memory = {
	id: string;
	coverStyle: "letter" | "sleeve" | "dial";
	date: string;
	location?: string;
	title: string;
	intro?: string;
	momentId?: string;
	photos: Photo[];
	track?: Track;
	songs: Track[];
	random: boolean;
};

type Album = Omit<Memory, "photos" | "track" | "random" | "songs" | "coverStyle"> & {
	photos?: Original[];
	coverStyle?: string;
	hidden?: boolean;
	track?: string;
	mode?: string;
	tracks?: string[];
	order?: string;
};

function soundtrack({
	mode,
	track,
	tracks: ids,
	order,
}: Pick<Album, "mode" | "track" | "tracks" | "order">) {
	const songs: Track[] = selectTracks(
		tracks,
		mode === "playlist" ? ids || [] : track ? [track] : [],
	);
	return {
		songs,
		track: songs[0],
		random: songs.length > 1 && order === "random",
	};
}

function photoVariants(photos: Original[]): Photo[] {
	return photos.flatMap(({ src, caption, date }) => {
		if (!src || !/^(?:\/(?!\/)|https?:\/\/)/i.test(src)) return [];
		const file = /^\/uploads\/([a-z0-9_.-]+\.(?:jpe?g|png))$/i.exec(src);
		if (file && !existsSync("public" + src)) return [];
		return [
			{
				src,
				date,
				caption: caption || "",
				preview:
					file && !import.meta.env.DEV
						? "/memory-images/" + file[1] + ".webp"
						: src,
			},
		];
	});
}

export async function getMemories(): Promise<Memory[]> {
	const collection: Album[] = albums.memories || [];
	const output: Memory[] = [];
	for (const album of collection) {
		if (album.hidden || !album.id) continue;
		const photos = photoVariants(album.photos || []);
		if (photos.length)
			output.push({
				...album,
				date: album.date || "",
				id: "album-" + album.id,
				coverStyle: coverStyle(album.coverStyle),
				photos,
				...soundtrack(album),
			});
	}
	const entries = await getCollection(
		"dynamic",
		({ data }) => !!data.memoryEnabled,
	);
	for (const { data, body, id } of entries.sort(
		(a, b) => +b.data.published - +a.data.published,
	)) {
		const { photos, line } = readMoment(body);
		const selected = photoVariants(
			[...new Set(data.memoryPhotos)].flatMap((src) => photos.get(src) || []),
		);
		if (selected.length)
			output.push({
				id,
				momentId: id,
				coverStyle: coverStyle(data.memoryCoverStyle),
				title: data.memoryTitle?.trim() || line || data.location || "回忆",
				date: data.published.toISOString().slice(0, 10).replaceAll("-", "."),
				location: data.location,
				photos: selected,
				...soundtrack({
					mode: data.memoryMode,
					track: data.memoryTrack,
					tracks: data.memoryTracks,
					order: data.memoryOrder,
				}),
			});
	}
	return output;
}
