import { createResource, createSignal, type JSX } from "solid-js";
import type { Child, Genre } from "subsonic-api";

import {
	BrowsePane,
	createBrowseState,
	LoadedAlbums,
} from "@/components/BrowsePane.tsx";
import { ResourceView } from "@/components/ResourceView.tsx";
import { SongList } from "@/components/SongList.tsx";
import { TabBar } from "@/components/TabBar.tsx";
import { type MessageKey, translate, translateCount } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { api, getAlbumList, MAX_LIST_SIZE } from "@/subsonic/api.ts";

const COUNT_SEPARATOR = " · ";

const pane = components.pane;

const loadGenres = async () =>
	((await api.getGenres()).genres.genre ?? []).toSorted((first, second) =>
		first.value.localeCompare(second.value),
	);

const loadGenreSongs = async (genre: Genre) =>
	(await api.getSongsByGenre({ genre: genre.value, count: MAX_LIST_SIZE }))
		.songsByGenre.song ?? [];

const LoadedSongs = (props: { load: () => Promise<Child[]> }) => {
	const [songs] = createResource(() => props.load());

	return (
		<ResourceView items={songs} emptyMessage={translate("app.empty")}>
			{(items) => <SongList songs={items()} focused={pane.isFocused()} />}
		</ResourceView>
	);
};

const GENRE_TABS_REGISTRY = {
	albums: {
		name: "tabs.genre.albums.name",
		render: (genre) => (
			<LoadedAlbums
				load={() =>
					getAlbumList({
						type: "byGenre",
						genre: genre.value,
						size: MAX_LIST_SIZE,
					})
				}
			/>
		),
	},
	songs: {
		name: "tabs.genre.songs.name",
		render: (genre) => <LoadedSongs load={() => loadGenreSongs(genre)} />,
	},
} satisfies Record<
	string,
	{ name: MessageKey; render: (genre: Genre) => JSX.Element }
>;

type GenreTab = keyof typeof GENRE_TABS_REGISTRY;

const GENRE_TABS = Object.keys(GENRE_TABS_REGISTRY) as GenreTab[];

const state = createBrowseState<Genre>();
const [genreTab, setGenreTab] = createSignal<GenreTab>("albums");

const GenreDetail = (props: { genre: Genre }) => (
	<box flexDirection="column" flexGrow={1}>
		<TabBar
			tabs={GENRE_TABS}
			selected={genreTab}
			getName={(key) => translate(GENRE_TABS_REGISTRY[key].name)}
			onSelect={setGenreTab}
			focused={pane.isFocused}
		/>
		{GENRE_TABS_REGISTRY[genreTab()].render(props.genre)}
	</box>
);

export const GenrePane = () => (
	<BrowsePane
		title={translate("sections.genres.name")}
		state={state}
		loadEntries={loadGenres}
		describe={(genre) => ({
			name: genre.value,
			description: [
				translateCount(
					{ one: "counts.albums.one", other: "counts.albums.other" },
					genre.albumCount,
				),
				translateCount(
					{ one: "counts.songs.one", other: "counts.songs.other" },
					genre.songCount,
				),
			].join(COUNT_SEPARATOR),
		})}
		renderOpened={(genre) => <GenreDetail genre={genre} />}
	/>
);
