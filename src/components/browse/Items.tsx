import { type Accessor, Match, Show, Switch } from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import { AlbumPanel } from "@/components/browse/AlbumPanel.tsx";
import { CoverGrid } from "@/components/browse/CoverGrid.tsx";
import type { Columns } from "@/components/browse/columns.ts";
import { SongPanel } from "@/components/browse/SongPanel.tsx";
import { ResourceView } from "@/components/common/ResourceView.tsx";
import { SongTable, TABLE_COLUMN } from "@/components/common/SongTable.tsx";
import { translate } from "@/i18n/i18n.ts";
import { COLUMN_REGISTRY } from "@/state/library.ts";
import type { Section } from "@/state/sections.ts";
import { SECTION } from "@/state/sections.ts";

// What the highlighted entry holds: its albums as covers, or its songs as a table.
export const Items = (props: {
	columns: Columns;
	section: Section;
	onRowLength: (length: number) => void;
}) => {
	const describe = (album: AlbumID3) =>
		props.section === SECTION.artists
			? String(album.year ?? "")
			: (album.artist ?? translate("songs.unknownArtist"));

	return (
		<Show
			when={props.columns.isSongList()}
			fallback={
				<ResourceView
					items={props.columns.albums}
					emptyMessage={translate("app.empty")}
				>
					{() => (
						<CoverGrid
							albums={props.columns.albumView.visible()}
							cursor={props.columns.albumView.position()}
							isFocused={props.columns.isColumn(COLUMN_REGISTRY.items)}
							describe={describe}
							onRowLength={props.onRowLength}
						/>
					)}
				</ResourceView>
			}
		>
			<ResourceView
				items={props.columns.songs}
				emptyMessage={translate("app.empty")}
			>
				{() => (
					<SongTable
						songs={props.columns.songView.visible()}
						cursor={props.columns.songView.position()}
						isFocused={props.columns.isColumn(COLUMN_REGISTRY.items)}
						columns={[
							TABLE_COLUMN.artist,
							TABLE_COLUMN.album,
							TABLE_COLUMN.time,
						]}
						hasHeader
						empty={translate("search.noMatch")}
					/>
				)}
			</ResourceView>
		</Show>
	);
};

// The highlighted album with its songs, which l or enter gives the keys to.
export const Tracks = (props: { columns: Columns; album: AlbumID3 }) => (
	<AlbumPanel
		album={props.album}
		tracks={props.columns.trackView.visible()}
		cursor={props.columns.trackView.position()}
		isFocused={props.columns.isColumn(COLUMN_REGISTRY.tracks)}
	/>
);

// The panel on what is highlighted: a song, or an album.
export const Panel = (props: { columns: Columns }) => (
	<Switch>
		<Match
			when={props.columns.isSongList() && props.columns.songView.selected()}
		>
			{(song: Accessor<Child>) => <SongPanel song={song()} />}
		</Match>
		<Match when={props.columns.album()}>
			{(album: Accessor<AlbumID3>) => (
				<Tracks columns={props.columns} album={album()} />
			)}
		</Match>
	</Switch>
);
