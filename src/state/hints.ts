import type { TextKey } from "@/i18n/i18n.ts";
import { INPUT_KEYS, keysLabel, NORMAL_KEYS } from "@/lib/keys.ts";
import { filterText } from "@/state/filter.ts";
import { canRemoveSelection } from "@/state/keymap.ts";
import { isSidebarFocused, MODE, mode } from "@/state/navigation.ts";
import { activeSection, SECTION } from "@/state/sections.ts";
import { ACCOUNT } from "@/subsonic/api.ts";

// The keys come from their bindings; only the label is translated.
type Hint = { keys: string; label: TextKey };

const HINTS = {
	navigate: {
		keys: keysLabel(NORMAL_KEYS.up, NORMAL_KEYS.down),
		label: "hints.navigate",
	},
	column: {
		keys: keysLabel(NORMAL_KEYS.left, NORMAL_KEYS.right),
		label: "hints.column",
	},
	filter: { keys: keysLabel(NORMAL_KEYS.filter), label: "hints.filter" },
	clearFilter: {
		keys: keysLabel(NORMAL_KEYS.back),
		label: "hints.clearFilter",
	},
	sidebar: { keys: keysLabel(NORMAL_KEYS.sidebar), label: "hints.sidebar" },
	pane: { keys: keysLabel(NORMAL_KEYS.pane), label: "hints.pane" },
	apply: { keys: keysLabel(INPUT_KEYS.confirm), label: "hints.apply" },
	clear: { keys: keysLabel(INPUT_KEYS.close), label: "hints.clear" },
	tabs: {
		keys: keysLabel(NORMAL_KEYS.previousTab, NORMAL_KEYS.nextTab),
		label: "hints.tabs",
	},
	quit: { keys: keysLabel(NORMAL_KEYS.quit), label: "hints.quit" },
	command: { keys: keysLabel(NORMAL_KEYS.command), label: "hints.command" },
	close: { keys: keysLabel(INPUT_KEYS.close), label: "hints.close" },
	suggestions: {
		keys: keysLabel(INPUT_KEYS.next, INPUT_KEYS.previous),
		label: "hints.navigate",
	},
	complete: { keys: keysLabel(INPUT_KEYS.complete), label: "hints.complete" },
	run: { keys: keysLabel(INPUT_KEYS.confirm), label: "hints.run" },
	play: { keys: keysLabel(NORMAL_KEYS.activate), label: "hints.play" },
	open: { keys: keysLabel(INPUT_KEYS.confirm), label: "hints.open" },
	enqueue: { keys: keysLabel(NORMAL_KEYS.enqueue), label: "hints.enqueue" },
	playPause: {
		keys: keysLabel(NORMAL_KEYS.togglePause),
		label: "hints.playPause",
	},
	skip: {
		keys: keysLabel(NORMAL_KEYS.next, NORMAL_KEYS.previous),
		label: "hints.skip",
	},
	modes: {
		keys: keysLabel(NORMAL_KEYS.shuffle, NORMAL_KEYS.repeat),
		label: "hints.modes",
	},
	volume: {
		keys: keysLabel(NORMAL_KEYS.volumeDown, NORMAL_KEYS.volumeUp),
		label: "hints.volume",
	},
	remove: { keys: keysLabel(NORMAL_KEYS.remove), label: "hints.remove" },
	nowPlaying: {
		keys: keysLabel(NORMAL_KEYS.nowPlaying),
		label: "hints.nowPlaying",
	},
	leaveNowPlaying: {
		keys: keysLabel(NORMAL_KEYS.nowPlaying),
		label: "hints.back",
	},
	help: { keys: keysLabel(NORMAL_KEYS.help), label: "hints.help" },
	extend: {
		keys: keysLabel(NORMAL_KEYS.up, NORMAL_KEYS.down),
		label: "hints.extend",
	},
	addSelection: {
		keys: keysLabel(NORMAL_KEYS.enqueue),
		label: "hints.addSelection",
	},
	cancel: { keys: keysLabel(NORMAL_KEYS.back), label: "hints.cancel" },
	nextField: {
		keys: keysLabel(INPUT_KEYS.complete),
		label: "hints.nextField",
	},
	logIn: { keys: keysLabel(INPUT_KEYS.confirm), label: "hints.logIn" },
	// On the login screen, closing the form is all subtui shows: it quits.
	quitLogin: { keys: keysLabel(INPUT_KEYS.close), label: "hints.quit" },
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
		case MODE.themes:
			return [HINTS.suggestions, HINTS.apply, HINTS.cancel];
		case MODE.login:
			return [
				HINTS.nextField,
				HINTS.logIn,
				ACCOUNT === undefined ? HINTS.quitLogin : HINTS.close,
			];
		case MODE.normal:
			return browsingHints();
	}
};

export { activeHints, HINTS };
