import { type Accessor, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { Cover } from "@/components/common/Cover.tsx";
import { translate } from "@/i18n/i18n.ts";
import { formatAudio, joinDetails } from "@/lib/details.ts";
import { CELL_ASPECT, fitCoverRows } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { formatPlayTime } from "@/lib/time.ts";
import { showArtwork } from "@/state/settings.ts";
import { COVER_KIND } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

// The cover takes what the details leave: the heading, the four lines and the rows between.
const DETAILS_ROWS = 8;
const MAX_COVER_ROWS = 15;

// The highlighted song: its cover and details.
export const SongPanel = (props: { song: Child }) => {
	const [size, onSizeChange] = createMeasure();
	const coverRows = () =>
		fitCoverRows(size().width, size().height - DETAILS_ROWS, MAX_COVER_ROWS);

	return (
		<box flexDirection="column" flexGrow={1} onSizeChange={onSizeChange}>
			<text fg={theme.muted}>
				<b>{translate("panel.song").toUpperCase()}</b>
			</text>
			<text> </text>
			<Show when={showArtwork() && props.song.coverArt}>
				{(id: Accessor<string>) => (
					<box flexDirection="column" flexShrink={0}>
						<Cover
							id={id()}
							kind={COVER_KIND.preview}
							placeholder={COVER_KIND.tile}
							width={coverRows() * CELL_ASPECT}
							height={coverRows()}
						/>
						<text> </text>
					</box>
				)}
			</Show>
			<text wrapMode="none" fg={theme.fg}>
				<b>{props.song.title}</b>
			</text>
			<text wrapMode="none" fg={theme.highlight}>
				{props.song.artist ?? translate("songs.unknownArtist")}
			</text>
			<text wrapMode="none" fg={theme.muted}>
				{joinDetails([props.song.album, props.song.year])}
			</text>
			<text wrapMode="none" fg={theme.muted}>
				{joinDetails([
					props.song.genre,
					formatAudio(props.song),
					formatPlayTime(props.song.duration ?? 0),
				])}
			</text>
		</box>
	);
};
