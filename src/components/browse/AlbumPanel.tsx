import { Show } from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import { SongTable, TABLE_COLUMN } from "@/components/common/SongTable.tsx";
import { translate } from "@/i18n/i18n.ts";
import { joinDetails } from "@/lib/details.ts";
import { keysLabel, NORMAL_KEYS } from "@/lib/keys.ts";
import { formatMinutes } from "@/lib/time.ts";
import { songsCount } from "@/state/library.ts";
import { theme } from "@/themes/themes.ts";

const STARRED_MARK = "♥";

// The highlighted album: its details, then its songs, which l or enter gives the keys to.
export const AlbumPanel = (props: {
	album: AlbumID3;
	tracks: Child[];
	cursor: number;
	isFocused: boolean;
}) => (
	<box flexDirection="column" flexGrow={1}>
		<box flexDirection="row" justifyContent="space-between" flexShrink={0}>
			<text fg={props.isFocused ? theme.focus : theme.muted}>
				<b>{translate("panel.album").toUpperCase()}</b>
			</text>
			<Show when={!props.isFocused}>
				<text fg={theme.border}>
					{translate("panel.enterOpens", {
						key: keysLabel(NORMAL_KEYS.activate),
					})}
				</text>
			</Show>
		</box>
		<text> </text>
		<text wrapMode="none" fg={theme.fg} flexShrink={0}>
			<b>{props.album.name}</b>
		</text>
		<text wrapMode="none" fg={theme.highlight} flexShrink={0}>
			{props.album.artist ?? translate("songs.unknownArtist")}
		</text>
		<text wrapMode="none" fg={theme.muted} flexShrink={0}>
			{joinDetails([props.album.year, props.album.genre])}
		</text>
		<text wrapMode="none" fg={theme.muted} flexShrink={0}>
			{joinDetails([
				songsCount(props.album.songCount),
				formatMinutes(props.album.duration),
				props.album.starred === undefined ? undefined : STARRED_MARK,
			])}
		</text>
		<text> </text>
		<SongTable
			songs={props.tracks}
			cursor={props.cursor}
			isFocused={props.isFocused}
			columns={[TABLE_COLUMN.time]}
			empty={translate("app.loading")}
		/>
	</box>
);
