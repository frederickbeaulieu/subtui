import { useKeyboard } from "@opentui/solid";
import { createEffect, createMemo, createSignal, For } from "solid-js";

import { STRIP_HEIGHT } from "@/components/shell/PlayerStrip.tsx";
import { translate } from "@/i18n/i18n.ts";
import { actionFor, INPUT_ACTION, INPUT_KEYS } from "@/lib/keys.ts";
import { scrollWindow } from "@/lib/layout.ts";
import { clampIndex } from "@/lib/lists.ts";
import { fit } from "@/lib/text.ts";
import { consume } from "@/state/keymap.ts";
import { MODE, mode, setMode } from "@/state/navigation.ts";
import {
	currentChoice,
	keepTheme,
	switchTheme,
	THEME_CHOICES,
	theme,
} from "@/themes/themes.ts";

const MAX_WIDTH = 40;
const MARGIN = 2;
const BORDER_ROWS = 2;
const BORDER_COLUMNS = 2;
// The typed line and the blank row under it.
const INPUT_ROWS = 2;
const CURSOR_MARK = "›";
const NO_MARK = " ";
const PROMPT = "› ";
// Before a choice's name: the space, the mark and the space after it.
const ROW_PREFIX = 3;
// The strip, the hint line and the command line stay in view below it: they show the
// theme too.
const BOTTOM_ROWS = STRIP_HEIGHT + 2;

const close = () => setMode(MODE.normal);

const ChoiceRow = (props: {
	choice: string;
	isCursor: boolean;
	width: number;
}) => {
	const background = () => (props.isCursor ? theme.selectionBg : theme.bg);
	return (
		<text wrapMode="none" bg={background()}>
			<span style={{ fg: theme.selectionFg, bg: background() }}>
				{" "}
				{props.isCursor ? CURSOR_MARK : NO_MARK}{" "}
			</span>
			<span
				style={{
					fg: props.isCursor ? theme.fg : theme.muted,
					bg: background(),
				}}
			>
				{fit(props.choice, props.width - ROW_PREFIX)}
			</span>
		</text>
	);
};

// :theme alone: every theme in both variants, applied as the cursor reaches it so the whole
// screen previews it. Typing narrows the list, enter keeps the theme for the next start too,
// esc puts back the one that was there.
export const ThemePicker = (props: { width: number; height: number }) => {
	const original = currentChoice();
	const [query, setQuery] = createSignal("");
	const [cursor, setCursor] = createSignal(THEME_CHOICES.indexOf(original));

	const matches = () => {
		const typed = query().trim().toLowerCase();
		return THEME_CHOICES.filter((choice) => choice.includes(typed));
	};
	const selected = () => clampIndex(cursor(), matches().length);

	const width = () => Math.min(MAX_WIDTH, props.width - 2 * MARGIN);
	const height = () =>
		Math.min(
			props.height - MARGIN - BOTTOM_ROWS,
			THEME_CHOICES.length + BORDER_ROWS + INPUT_ROWS,
		);
	const rows = () => height() - BORDER_ROWS - INPUT_ROWS;
	const start = createMemo(
		(previous: number) =>
			scrollWindow(previous, selected(), rows(), matches().length),
		0,
	);
	const shown = () => matches().slice(start(), start() + rows());

	createEffect(() => {
		const choice = matches()[selected()];
		if (choice !== undefined) switchTheme(choice);
	});

	useKeyboard((key) => {
		if (mode() !== MODE.themes) return;
		switch (actionFor(INPUT_KEYS, key)) {
			case INPUT_ACTION.close:
				switchTheme(original);
				close();
				break;
			case INPUT_ACTION.confirm:
				keepTheme(currentChoice());
				close();
				break;
			case INPUT_ACTION.next:
				setCursor(clampIndex(selected() + 1, matches().length));
				break;
			case INPUT_ACTION.previous:
				setCursor(clampIndex(selected() - 1, matches().length));
				break;
			default:
				return;
		}
		consume(key);
	});

	return (
		<box
			position="absolute"
			left={props.width - width() - MARGIN}
			top={MARGIN}
			zIndex={2}
			width={width()}
			height={height()}
			border
			borderStyle="rounded"
			borderColor={theme.focus}
			backgroundColor={theme.bg}
			title={translate("themes.title")}
			titleColor={theme.focus}
			bottomTitle={`${matches().length === 0 ? 0 : selected() + 1}/${matches().length}`}
			bottomTitleAlignment="right"
			flexDirection="column"
		>
			<box flexDirection="row" height={1} paddingX={1}>
				<text fg={theme.focus} flexShrink={0}>
					<b>{PROMPT}</b>
				</text>
				<input
					focused={mode() === MODE.themes}
					value={query()}
					flexGrow={1}
					backgroundColor={theme.bg}
					focusedBackgroundColor={theme.bg}
					textColor={theme.fg}
					focusedTextColor={theme.fg}
					onInput={(value) => {
						setQuery(value);
						setCursor(0);
					}}
				/>
			</box>
			<text bg={theme.bg}> </text>
			<For each={shown()}>
				{(choice, index) => (
					<ChoiceRow
						choice={choice}
						isCursor={start() + index() === selected()}
						width={width() - BORDER_COLUMNS}
					/>
				)}
			</For>
		</box>
	);
};
