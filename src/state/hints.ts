import type { TextKey } from "@/i18n/i18n.ts";
import { filterText } from "@/state/filter.ts";
import { canRemoveSelection } from "@/state/keymap.ts";
import { isSidebarFocused, MODE, mode } from "@/state/navigation.ts";
import { activeSection, SECTION } from "@/state/sections.ts";

// keys is shown as typed (k/j, esc), only the label is translated.
type Hint = { keys: string; label: TextKey };

const HINTS = {
	navigate: { keys: "k/j", label: "hints.navigate" },
	column: { keys: "h/l", label: "hints.column" },
	filter: { keys: "/", label: "hints.filter" },
	clearFilter: { keys: "esc", label: "hints.clearFilter" },
	sidebar: { keys: "ctrl+h", label: "hints.sidebar" },
	pane: { keys: "ctrl+l", label: "hints.pane" },
	apply: { keys: "enter", label: "hints.apply" },
	clear: { keys: "esc", label: "hints.clear" },
	tabs: { keys: "S-h/S-l", label: "hints.tabs" },
	quit: { keys: "q", label: "hints.quit" },
	command: { keys: ":", label: "hints.command" },
	close: { keys: "esc", label: "hints.close" },
	suggestions: { keys: "C-n/C-p", label: "hints.navigate" },
	complete: { keys: "tab", label: "hints.complete" },
	run: { keys: "enter", label: "hints.run" },
	play: { keys: "enter", label: "hints.play" },
	open: { keys: "enter", label: "hints.open" },
	enqueue: { keys: "a", label: "hints.enqueue" },
	playPause: { keys: "space", label: "hints.playPause" },
	skip: { keys: "n/p", label: "hints.skip" },
	modes: { keys: "s/r", label: "hints.modes" },
	volume: { keys: "-/+", label: "hints.volume" },
	remove: { keys: "d", label: "hints.remove" },
	nowPlaying: { keys: "o", label: "hints.nowPlaying" },
	leaveNowPlaying: { keys: "o", label: "hints.back" },
	help: { keys: "?", label: "hints.help" },
	extend: { keys: "k/j", label: "hints.extend" },
	addSelection: { keys: "a", label: "hints.addSelection" },
	cancel: { keys: "esc", label: "hints.cancel" },
} as const satisfies Record<string, Hint>;

const browsingHints = (): Hint[] => {
	if (isSidebarFocused()) {
		return [HINTS.navigate, HINTS.pane, HINTS.command, HINTS.help, HINTS.quit];
	}
	switch (activeSection()) {
		case SECTION.queue:
			return [
				HINTS.navigate,
				HINTS.play,
				HINTS.remove,
				HINTS.playPause,
				HINTS.sidebar,
				HINTS.help,
			];
		case SECTION.playing:
			return [
				HINTS.navigate,
				HINTS.play,
				HINTS.playPause,
				HINTS.skip,
				HINTS.modes,
				HINTS.volume,
				HINTS.leaveNowPlaying,
				HINTS.help,
			];
		case SECTION.home:
		case SECTION.songs:
		case SECTION.albums:
		case SECTION.artists:
		case SECTION.genres:
		case SECTION.years:
			return [
				HINTS.navigate,
				HINTS.column,
				filterText() === "" ? HINTS.filter : HINTS.clearFilter,
				HINTS.play,
				HINTS.enqueue,
				...(activeSection() === SECTION.artists ||
				activeSection() === SECTION.years
					? []
					: [HINTS.tabs]),
				HINTS.playPause,
				HINTS.skip,
				HINTS.nowPlaying,
				HINTS.command,
				HINTS.help,
			];
	}
};

// The keys that matter where the keys go now, most useful first: the line cuts the rest.
const activeHints = (): Hint[] => {
	switch (mode()) {
		case MODE.filter:
			return [HINTS.apply, HINTS.clear, HINTS.suggestions];
		case MODE.command:
			return [HINTS.suggestions, HINTS.complete, HINTS.run, HINTS.close];
		case MODE.finder:
			return [HINTS.suggestions, HINTS.open, HINTS.close];
		case MODE.visual:
			return [
				HINTS.extend,
				HINTS.addSelection,
				...(canRemoveSelection() ? [HINTS.remove] : []),
				HINTS.cancel,
			];
		case MODE.help:
			return [HINTS.close];
		case MODE.normal:
			return browsingHints();
	}
};

export { activeHints, HINTS };
