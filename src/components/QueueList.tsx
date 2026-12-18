import { useKeyboard } from "@opentui/solid";
import { clamp } from "es-toolkit";
import {
	createEffect,
	createMemo,
	createSignal,
	on,
	Show,
	untrack,
} from "solid-js";
import type { Child } from "subsonic-api";

import { CoverList } from "@/components/CoverList.tsx";
import { type MessageKey, translate } from "@/i18n/i18n.ts";
import { CONFIRM_KEY, REMOVE_CHARACTER } from "@/lib/keys.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components } from "@/state/navigation.ts";
import { index, jumpTo, queue, removeAt } from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const NOW_PLAYING_MARK = "♪ ";

type Props = {
	// The position in the queue of the first song listed.
	start: number;
	// Read once.
	initialCursor: number;
	// Shown when no song is listed.
	empty: MessageKey;
};

const pane = components.pane;

// The queue in play order from a position on, the song playing marked: enter plays the song
// under the cursor, d removes it.
export const QueueList = (props: Props) => {
	const [cursor, setCursor] = createSignal(untrack(() => props.initialCursor));

	const songs = createMemo(() => queue().slice(props.start));
	const options = () =>
		songs().map((song, at) => ({
			name: `${props.start + at === index() ? NOW_PLAYING_MARK : ""}${song.title}`,
			description: song.artist ?? translate("songs.unknownArtist"),
			coverArt: song.coverArt,
		}));

	// A list that starts elsewhere, after the song changed, starts on its first row.
	createEffect(
		on(
			() => props.start,
			() => setCursor(0),
			{ defer: true },
		),
	);

	registerHints({
		isActive: pane.isFocused,
		hints: () => [HINTS.navigate, HINTS.play, HINTS.remove, HINTS.sidebar],
	});

	useKeyboard((key) => {
		if (!pane.isFocused() || key.ctrl || key.meta || key.option) return;
		if (songs().length === 0) return;
		if (key.name === CONFIRM_KEY) {
			key.preventDefault();
			jumpTo(props.start + cursor());
			return;
		}
		if (key.sequence === REMOVE_CHARACTER) {
			key.preventDefault();
			removeAt(props.start + cursor());
			setCursor((at) => clamp(at, 0, Math.max(songs().length - 1, 0)));
		}
	});

	return (
		<Show
			when={songs().length > 0}
			fallback={<text fg={theme.muted}>{translate(props.empty)}</text>}
		>
			{/* A new list for each change of the songs, so it starts on the cursor. */}
			<Show when={songs()} keyed>
				{(_songs: Child[]) => (
					<CoverList
						focused={pane.isFocused()}
						options={options()}
						selectedIndex={untrack(cursor)}
						onChange={setCursor}
					/>
				)}
			</Show>
		</Show>
	);
};
