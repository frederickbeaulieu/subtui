import { type Accessor, createSignal, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { SongPanel } from "@/components/browse/SongPanel.tsx";
import { Divider } from "@/components/common/Divider.tsx";
import { SongTable, TABLE_COLUMN } from "@/components/common/SongTable.tsx";
import { translate } from "@/i18n/i18n.ts";
import { joinDetails } from "@/lib/details.ts";
import { keysLabel, NORMAL_KEYS } from "@/lib/keys.ts";
import { PANEL_MIN_MAIN_WIDTH, PANEL_SPAN, PANEL_WIDTH } from "@/lib/layout.ts";
import { clampIndex } from "@/lib/lists.ts";
import { createMeasure } from "@/lib/measure.ts";
import { formatMinutes } from "@/lib/time.ts";
import { registerKeys } from "@/state/keymap.ts";
import { songsCount } from "@/state/library.ts";
import { isPaneFocused } from "@/state/navigation.ts";
import {
	index,
	isShuffled,
	jumpTo,
	queue,
	removeBetween,
} from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const HEADER_GAP = 2;
const ARTIST_WIDTH = 20;

const [queueCursor, setQueueCursor] = createSignal(0);

// The queue in play order, the song playing marked: enter plays the song under the cursor,
// d removes it.
export const QueueView = () => {
	const [size, onSizeChange] = createMeasure();

	const cursor = () => clampIndex(queueCursor(), queue().length);
	const hasPanel = () => size().width - PANEL_SPAN >= PANEL_MIN_MAIN_WIDTH;
	const totalSeconds = () =>
		queue().reduce((sum, song) => sum + (song.duration ?? 0), 0);

	registerKeys({
		isActive: isPaneFocused,
		list: {
			length: () => queue().length,
			cursor,
			setCursor: setQueueCursor,
			isSongList: () => true,
			songsBetween: (from, to) => queue().slice(from, to + 1),
			removeBetween,
		},
		activate: () => {
			if (queue().length > 0) jumpTo(cursor());
		},
		remove: () => removeBetween(cursor(), cursor()),
	});

	return (
		<box flexDirection="row" flexGrow={1} onSizeChange={onSizeChange}>
			<box flexDirection="column" flexGrow={1}>
				<box flexDirection="row" gap={HEADER_GAP} height={1}>
					<text fg={theme.fg}>
						<b>{translate("sections.queue.name")}</b>
					</text>
					<Show when={queue().length > 0}>
						<text fg={theme.muted}>
							{joinDetails([
								songsCount(queue().length),
								formatMinutes(totalSeconds()),
								isShuffled() ? translate("queue.shuffled") : undefined,
							])}
						</text>
					</Show>
				</box>
				<text> </text>
				<SongTable
					songs={queue()}
					cursor={cursor()}
					isFocused={isPaneFocused()}
					columns={[TABLE_COLUMN.artist, TABLE_COLUMN.album, TABLE_COLUMN.time]}
					artistWidth={ARTIST_WIDTH}
					hasHeader
					playingRow={index()}
					empty={translate("queue.empty", {
						key: keysLabel(NORMAL_KEYS.activate),
					})}
				/>
			</box>
			<Show when={hasPanel()}>
				<Divider />
				<box width={PANEL_WIDTH} flexShrink={0} paddingTop={1}>
					<Show when={queue()[cursor()]}>
						{(song: Accessor<Child>) => <SongPanel song={song()} />}
					</Show>
				</box>
			</Show>
		</box>
	);
};
