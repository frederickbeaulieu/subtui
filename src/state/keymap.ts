import type { KeyEvent } from "@opentui/core";
import { useKeyboard } from "@opentui/solid";
import { clamp } from "es-toolkit";
import { type Accessor, createSignal, onCleanup } from "solid-js";
import type { Child } from "subsonic-api";

import { translate } from "@/i18n/i18n.ts";
import {
	actionFor,
	COUNT_CONTINUE,
	COUNT_DIGITS,
	FAST_STEP,
	HALF_PAGE,
	JUMP_BOTTOM_KEY,
	JUMP_TOP_KEY,
	keyOf,
	NORMAL_ACTION,
	NORMAL_KEYS,
	type NormalAction,
} from "@/lib/keys.ts";
import { useQuit } from "@/lib/quit.ts";
import { clearFilter, filterText } from "@/state/filter.ts";
import { showError } from "@/state/messages.ts";
import {
	MODE,
	MODE_REGISTRY,
	mode,
	setFocus,
	setMode,
} from "@/state/navigation.ts";
import {
	changeVolume,
	current,
	cycleRepeat,
	enqueue,
	next,
	play,
	previous,
	seek,
	togglePause,
	toggleShuffle,
} from "@/state/player.ts";
import {
	goToSection,
	sectionForJump,
	toggleNowPlaying,
} from "@/state/sections.ts";

const SEEK_STEP_SECONDS = 10;
// In percent.
const VOLUME_STEP = 5;

const HELP_CLOSE_ACTIONS: readonly NormalAction[] = [
	NORMAL_ACTION.back,
	NORMAL_ACTION.help,
	NORMAL_ACTION.quit,
	NORMAL_ACTION.activate,
];

// The list the moves act on: a cursor over so many items.
type ListTarget = {
	length: Accessor<number>;
	cursor: Accessor<number>;
	setCursor: (index: number) => void;
	// A grid: j and k move a whole row, h and l one item.
	rowLength?: Accessor<number>;
	// A list of songs, which a visual selection can take: V works only while it is one.
	isSongList?: Accessor<boolean>;
	songsBetween?: (from: number, to: number) => Child[];
	// The queue, which d can empty of a selection.
	removeBetween?: (from: number, to: number) => void;
};

// What the keys do in one view: the rail, a section, Now playing or the queue. The last one
// registered that is active takes the keys, so a view inside another wins while it shows.
type KeyTarget = {
	isActive: Accessor<boolean>;
	list?: ListTarget;
	activate?: () => void;
	enqueue?: () => void;
	remove?: () => void;
	left?: () => void;
	right?: () => void;
	back?: () => void;
	switchTab?: (delta: number) => void;
	isFilterable?: boolean;
};

const [targets, setTargets] = createSignal<KeyTarget[]>([]);
// g was pressed: the next key jumps.
const [isJumpPending, setJumpPending] = createSignal(false);
const [count, setCount] = createSignal("");
const [visualAnchor, setVisualAnchor] = createSignal(0);

const registerKeys = (target: KeyTarget) => {
	setTargets((current) => [...current, target]);
	onCleanup(() =>
		setTargets((current) => current.filter((other) => other !== target)),
	);
};

const activeTarget = () => targets().findLast((target) => target.isActive());
const activeList = () => activeTarget()?.list;

// The rows a visual selection spans, first to last, while one is being made.
const visualRange = (): [number, number] | undefined => {
	const list = activeList();
	if (mode() !== MODE.visual || list === undefined) return undefined;
	return [
		Math.min(visualAnchor(), list.cursor()),
		Math.max(visualAnchor(), list.cursor()),
	];
};

// The key is this handler's: neither the focused input nor a later listener sees it.
const consume = (key: KeyEvent) => {
	key.preventDefault();
	key.stopPropagation();
};

const moveTo = (index: number) => {
	const list = activeList();
	if (list === undefined || list.length() === 0) return;
	list.setCursor(clamp(index, 0, list.length() - 1));
};

// By rows: in a grid, a row of tiles.
const moveBy = (rows: number) => {
	const list = activeList();
	if (list === undefined) return;
	moveTo(list.cursor() + rows * (list.rowLength?.() ?? 1));
};

const moveByPage = (direction: number) => {
	const list = activeList();
	if (list === undefined) return;
	moveTo(list.cursor() + direction * HALF_PAGE);
};

const moveToBottom = () => moveTo(Number.MAX_SAFE_INTEGER);

// Playback keys say so when there is nothing to act on, rather than doing nothing.
const whilePlaying = (action: () => void) => () => {
	if (current() === undefined) {
		showError(translate("commands.nothingPlaying"));
		return;
	}
	action();
};

const jump = (typed: string) => {
	if (typed === JUMP_TOP_KEY) {
		moveTo(0);
		return;
	}
	if (typed === JUMP_BOTTOM_KEY) {
		moveToBottom();
		return;
	}
	const section = sectionForJump(typed);
	if (section === undefined) return;
	goToSection(section);
	setFocus("pane");
};

const startVisual = () => {
	const list = activeList();
	if (!list?.isSongList?.() || list.length() === 0) return;
	setVisualAnchor(list.cursor());
	setMode("visual");
};

// Each takes how many times it was asked for (5j), and whether a count was typed (12G).
const createNormalActions = (
	quit: () => void,
): Record<NormalAction, (times: number, hasCount: boolean) => void> => ({
	down: (times) => moveBy(times),
	up: (times) => moveBy(-times),
	fastDown: () => moveBy(FAST_STEP),
	fastUp: () => moveBy(-FAST_STEP),
	left: () => activeTarget()?.left?.(),
	right: () => activeTarget()?.right?.(),
	sidebar: () => setFocus("sidebar"),
	pane: () => setFocus("pane"),
	previousTab: () => activeTarget()?.switchTab?.(-1),
	nextTab: () => activeTarget()?.switchTab?.(1),
	filter: () => {
		if (!activeTarget()?.isFilterable) return;
		clearFilter();
		setMode("filter");
	},
	command: () => setMode("command"),
	back: () => {
		if (filterText() === "") activeTarget()?.back?.();
		else clearFilter();
	},
	activate: () => activeTarget()?.activate?.(),
	enqueue: () => activeTarget()?.enqueue?.(),
	remove: () => activeTarget()?.remove?.(),
	nowPlaying: () => {
		toggleNowPlaying();
		setFocus("pane");
	},
	quit,
	jump: () => setJumpPending(true),
	bottom: (times, hasCount) => (hasCount ? moveTo(times - 1) : moveToBottom()),
	halfPageDown: () => moveByPage(1),
	halfPageUp: () => moveByPage(-1),
	visual: startVisual,
	help: () => setMode("help"),
	finder: () => setMode("finder"),
	togglePause: whilePlaying(togglePause),
	next: whilePlaying(next),
	previous: whilePlaying(previous),
	seekBack: whilePlaying(() => seek(-SEEK_STEP_SECONDS)),
	seekForward: whilePlaying(() => seek(SEEK_STEP_SECONDS)),
	volumeDown: () => changeVolume(-VOLUME_STEP),
	volumeUp: () => changeVolume(VOLUME_STEP),
	shuffle: toggleShuffle,
	repeat: cycleRepeat,
});

const handleNormal = (
	key: KeyEvent,
	actions: ReturnType<typeof createNormalActions>,
) => {
	const typed = keyOf(key);
	if (isJumpPending()) {
		consume(key);
		setJumpPending(false);
		jump(typed);
		return;
	}
	if (
		COUNT_DIGITS.test(typed) ||
		(typed === COUNT_CONTINUE && count() !== "")
	) {
		consume(key);
		setCount((digits) => digits + typed);
		return;
	}
	const hasCount = count() !== "";
	const times = hasCount ? Number.parseInt(count(), 10) : 1;
	setCount("");
	const action = actionFor(NORMAL_KEYS, key);
	if (action === undefined) return;
	// An input focused by the action, such as the filter's, must not receive the key too.
	consume(key);
	actions[action](times, hasCount);
};

// While selecting songs: moves extend the selection, then a, d or enter act on it.
const handleVisual = (key: KeyEvent) => {
	const list = activeList();
	const range = visualRange();
	const action = actionFor(NORMAL_KEYS, key);
	if (list === undefined || range === undefined || action === undefined) {
		return;
	}
	consume(key);
	const songs = () => list.songsBetween?.(...range) ?? [];
	switch (action) {
		case NORMAL_ACTION.down:
			moveBy(1);
			return;
		case NORMAL_ACTION.up:
			moveBy(-1);
			return;
		case NORMAL_ACTION.bottom:
			moveToBottom();
			return;
		case NORMAL_ACTION.halfPageDown:
			moveByPage(1);
			return;
		case NORMAL_ACTION.halfPageUp:
			moveByPage(-1);
			return;
		case NORMAL_ACTION.enqueue:
			enqueue(songs());
			break;
		case NORMAL_ACTION.remove:
			list.removeBetween?.(...range);
			list.setCursor(range[0]);
			break;
		case NORMAL_ACTION.activate:
			play(songs());
			break;
		case NORMAL_ACTION.back:
		case NORMAL_ACTION.visual:
			break;
		default:
			return;
	}
	setMode("normal");
};

const handleHelp = (key: KeyEvent) => {
	const action = actionFor(NORMAL_KEYS, key);
	if (action === undefined || !HELP_CLOSE_ACTIONS.includes(action)) return;
	consume(key);
	setMode("normal");
};

// One handler for every key outside the inputs: the filter, the command line, the finder, the
// login form and the theme picker handle their own while they are open.
const useKeymap = () => {
	const quit = useQuit();
	const actions = createNormalActions(quit);
	useKeyboard((key) => {
		switch (mode()) {
			case MODE.normal:
				handleNormal(key, actions);
				return;
			case MODE.visual:
				handleVisual(key);
				return;
			case MODE.help:
				handleHelp(key);
				return;
			case MODE.filter:
			case MODE.command:
			case MODE.finder:
			case MODE.login:
			case MODE.themes:
				return;
		}
	});
};

// A box drawn over the view, such as the help: the terminal draws images above text, so a
// cover under it must go while it shows.
const isOverlayOpen = () => isJumpPending() || MODE_REGISTRY[mode()].isOverlay;

// Whether d can empty the visual selection: only the queue's songs can be removed.
const canRemoveSelection = () => activeList()?.removeBetween !== undefined;

export {
	canRemoveSelection,
	consume,
	isJumpPending,
	isOverlayOpen,
	moveBy,
	registerKeys,
	SEEK_STEP_SECONDS,
	useKeymap,
	visualRange,
};
