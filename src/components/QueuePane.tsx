import { useKeyboard } from "@opentui/solid";
import { createSignal, Show, untrack } from "solid-js";
import type { Child } from "subsonic-api";

import { CoverList } from "@/components/CoverList.tsx";
import { Panel } from "@/components/Panel.tsx";
import { translate } from "@/i18n/i18n.ts";
import { CONFIRM_KEY, REMOVE_CHARACTER } from "@/lib/keys.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components } from "@/state/navigation.ts";
import { index, jumpTo, queue, removeAt } from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const NOW_PLAYING_MARK = "♪ ";

const pane = components.pane;

// The queue in play order (shuffled when shuffle is on), the song playing marked.
export const QueuePane = () => {
	const [cursor, setCursor] = createSignal(untrack(() => Math.max(index(), 0)));

	const options = () =>
		queue().map((song, at) => ({
			name: `${at === index() ? NOW_PLAYING_MARK : ""}${song.title}`,
			description: song.artist ?? translate("songs.unknownArtist"),
			coverArt: song.coverArt,
		}));

	registerHints({
		isActive: pane.isFocused,
		hints: () => [HINTS.navigate, HINTS.play, HINTS.remove, HINTS.sidebar],
	});

	useKeyboard((key) => {
		if (!pane.isFocused() || key.ctrl || key.meta || key.option) return;
		if (key.name === CONFIRM_KEY) {
			key.preventDefault();
			jumpTo(cursor());
			return;
		}
		if (key.sequence === REMOVE_CHARACTER) {
			key.preventDefault();
			removeAt(cursor());
			setCursor((at) => Math.max(Math.min(at, queue().length - 1), 0));
		}
	});

	return (
		<Panel
			title={translate("sections.queue.name")}
			focused={pane.isFocused()}
			flexGrow={1}
		>
			<Show
				when={queue().length > 0}
				fallback={<text fg={theme.muted}>{translate("queue.empty")}</text>}
			>
				{/* A new list for each change of the queue, so it starts on the cursor. */}
				<Show when={queue()} keyed>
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
		</Panel>
	);
};
