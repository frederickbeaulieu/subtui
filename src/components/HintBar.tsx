import { For } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { activeHints, HINTS } from "@/state/hints.ts";
import { components } from "@/state/navigation.ts";
import { current } from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const HINT_SEPARATOR = "  |  ";
const HINT_BAR_HEIGHT = 1;

// One line of the keys that work where the focus is, as in tuitui: key, then what it does.
export const HintBar = () => {
	const isBrowsing = () =>
		components.sidebar.isFocused() || components.pane.isFocused();
	const hints = () =>
		isBrowsing()
			? [
					HINTS.quit,
					// Early, so that a narrow terminal does not cut it: the command bar lists
					// every command with its key.
					HINTS.command,
					...activeHints(),
					...(current() === undefined
						? []
						: [HINTS.playPause, HINTS.skip, HINTS.volume, HINTS.nowPlaying]),
				]
			: activeHints();

	return (
		<box
			height={HINT_BAR_HEIGHT}
			flexShrink={0}
			paddingX={1}
			backgroundColor={theme.surface}
		>
			<text bg={theme.surface} wrapMode="none">
				<For each={hints()}>
					{(hint, index) => (
						<>
							<span style={{ fg: theme.border }}>
								{index() === 0 ? "" : HINT_SEPARATOR}
							</span>
							<b style={{ fg: theme.accent }}>{hint.keys}</b>
							<span style={{ fg: theme.muted }}> {translate(hint.label)}</span>
						</>
					)}
				</For>
			</text>
		</box>
	);
};
