import { defineCollection } from "astro:content";
import type { CollectionConfig } from "astro/content/config";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

type PostData = {
	title: string;
	published: Date;
	updated?: Date;
	draft: boolean;
	description: string;
	aiSummary: string;
	image: string;
	tags: string[];
	category: string | null;
	lang: string;
	pinned: boolean;
	series: string;
	seriesOrder?: number;
	author: string;
	sourceLink: string;
	licenseName: string;
	licenseUrl: string;
	comment: boolean;
	password: string;
	passwordHint: string;
	prevTitle: string;
	prevSlug: string;
	nextTitle: string;
	nextSlug: string;
};

type DynamicData = {
	memoryEnabled?: boolean;
	memoryTitle?: string;
	memoryCoverStyle?: string;
	memoryTrack?: string;
	memoryMode?: string;
	memoryTracks?: string[];
	memoryOrder?: string;
	memoryPhotos?: string[];

	published: Date;
	pinned: boolean;
	location: string;
};

type SpecData = {
	title?: string;
	description?: string;
	heroTitle?: string;
	heroSubtitle?: string;
	quote?: string;
	closingTitle?: string;
	closingText?: string;
	roleLabel?: string;
	interestsIntro?: string;
	stackNote?: string;
};

type PostsCollection = CollectionConfig<z.ZodType<PostData>>;
type SpecCollection = CollectionConfig<z.ZodType<SpecData>>;
type DynamicCollection = CollectionConfig<z.ZodType<DynamicData>>;

const postsCollection: PostsCollection = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
	schema: z.object({
		title: z.string(),
		published: z.date(),
		updated: z.date().optional(),
		draft: z.boolean().optional().default(false),
		description: z.string().optional().default(""),
		aiSummary: z.string().optional().default(""),
		image: z.string().optional().default(""),
		tags: z.array(z.string()).optional().default([]),
		category: z.string().optional().nullable().default(""),
		lang: z.string().optional().default(""),
		pinned: z.boolean().optional().default(false),
		series: z.string().optional().default(""),
		seriesOrder: z.number().int().min(1).nullable().optional().transform((value) => value ?? undefined),
		author: z.string().optional().default(""),
		sourceLink: z.string().optional().default(""),
		licenseName: z.string().optional().default(""),
		licenseUrl: z.string().optional().default(""),
		comment: z.boolean().optional().default(true),
		password: z.string().optional().default(""),
		passwordHint: z.string().optional().default(""),

		/* For internal use */
		prevTitle: z.string().default(""),
		prevSlug: z.string().default(""),
		nextTitle: z.string().default(""),
		nextSlug: z.string().default(""),
	}),
});

const specCollection: SpecCollection = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/spec" }),
	schema: z.object({
		title: z.string().optional(),
		description: z.string().optional(),
		heroTitle: z.string().optional(),
		heroSubtitle: z.string().optional(),
		quote: z.string().optional(),
		closingTitle: z.string().optional(),
		closingText: z.string().optional(),
		roleLabel: z.string().optional(),
		interestsIntro: z.string().optional(),
		stackNote: z.string().optional(),
	}),
});

const dynamicCollection: DynamicCollection = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/dynamic" }),
	schema: z.object({
		published: z.date(),
		pinned: z.boolean().optional().default(false),
		location: z.string().optional().default(""),
		memoryEnabled: z.boolean().optional(),
		memoryTitle: z.string().nullish().transform(v => v ?? ""),
		memoryCoverStyle: z.string().nullish().transform(v => v ?? ""),
		memoryMode: z.string().nullish().transform(v => v ?? "single"),
		memoryTracks: z.array(z.string()).nullish().transform(v => v ?? []),
		memoryOrder: z.string().nullish().transform(v => v ?? "list"),
		memoryTrack: z.string().nullish().transform(v => v ?? ""),
		memoryPhotos: z.array(z.string()).nullish().transform(v => v ?? []),
	}),
});

export const collections: {
	dynamic: typeof dynamicCollection;
	posts: typeof postsCollection;
	spec: typeof specCollection;
} = {
	dynamic: dynamicCollection,
	posts: postsCollection,
	spec: specCollection,
};
