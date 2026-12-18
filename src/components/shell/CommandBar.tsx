import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
} from "solid-js";

import {
	ARGUMENT_JOIN,
	type Command,
	createCommands,
	parseCommand,
} from "@/components/shell/commands.ts";
import { translate } from "@/i18n/i18n.ts";
import { actionFor, INPUT_ACTION, INPUT_KEYS } from "@/lib/keys.ts";
import { scrollWindow } from "@/lib/layout.ts";
import { useQuit, useRestart } from "@/lib/quit.ts";
import { fit, fitStart } from "@/lib/text.ts";
import { consume } from "@/state/keymap.ts";
import { isErrorMessage, type Message, message } from "@/state/messages.ts";
import { MODE, mode, setMode } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

// The popup takes up to this share of the terminal's rows; past it the suggestions scroll
// with the highlight.
const SUGGESTION_SHARE = 0.6;
const POPUP_BORDER_ROWS = 2;
const MIN_SUGGESTIONS = 3;
const POPUP_MAX_WIDTH = 96;
const NAME_WIDTH = 10;
const POPUP_PADDING = 1;
// Between a command's name, its description and its keys.
const NAME_GAP = 1;
const KEYS_GAP = 2;
const PROMPT = ":";

const [text, setText] = createSignal("");
const [highlighted, setHighlighted] = createSignal(0);
// The first suggestion shown.
const [offset, setOffset] = createSignal(0);
const [error, setError] = createSignal<string>();

const isOpen = () => mode() === MODE.command;

const close = () => setMode("normal");

const resetSuggestions = () => {
	setHighlighted(0);
	setOffset(0);
	setError(undefined);
};

// The commands that start with what is typed, and the window of them the popup shows.
const createSuggestions = (commands: Command[]) => {
	const dimensions = useTerminalDimensions();
	const typed = () => parseCommand(text());
	// A suggestion with its argument, such as a theme, shows only once its command is typed:
	// the themes would bury the other commands.
	const matches = createMemo(() =>
		commands.filter((candidate) =>
			candidate.name.includes(ARGUMENT_JOIN)
				? text().includes(ARGUMENT_JOIN) &&
					candidate.name.startsWith(typed().typed)
				: candidate.name.startsWith(typed().name),
		),
	);
	const visibleCount = () =>
		Math.max(
			Math.floor(dimensions().height * SUGGESTION_SHARE) - POPUP_BORDER_ROWS,
			MIN_SUGGESTIONS,
		);
	const windowStart = (highlight: number) =>
		scrollWindow(offset(), highlight, visibleCount(), matches().length);
	const shown = createMemo(() => {
		const start = windowStart(highlighted());
		return matches().slice(start, start + visibleCount());
	});
	const isHighlighted = (row: number) =>
		row + windowStart(highlighted()) === highlighted();
	const popupWidth = () => Math.min(POPUP_MAX_WIDTH, dimensions().width);
	// Wider for a name with its argument, such as a theme's.
	const nameWidth = () =>
		Math.max(NAME_WIDTH, ...shown().map((candidate) => candidate.name.length));
	const moveHighlight = (delta: number) => {
		const target = highlighted() + delta;
		if (target < 0 || target >= matches().length) return;
		setOffset(windowStart(target));
		setHighlighted(target);
	};
	return {
		typed,
		matches,
		shown,
		isHighlighted,
		popupWidth,
		nameWidth,
		moveHighlight,
	};
};

type Suggestions = ReturnType<typeof createSuggestions>;

// Enter: the highlighted suggestion when it carries its argument, else the command named.
const runTyped = (commands: Command[], suggestions: Suggestions) => {
	const { name, argument, resolved } = suggestions.typed();
	const suggestion = suggestions.matches()[highlighted()];
	const chosen = suggestion?.name.includes(ARGUMENT_JOIN)
		? suggestion
		: (commands.find((candidate) => candidate.name === resolved) ?? suggestion);
	if (chosen === undefined) {
		setError(translate("commands.unknown", { name }));
		return;
	}
	const failure = chosen.run(argument);
	if (failure !== undefined) {
		setError(translate(failure));
		return;
	}
	// :login opens its own mode, which closing would undo.
	if (mode() === MODE.command) close();
};

// A suggestion: its name, what it does, and the key that does the same.
const SuggestionRow = (props: {
	suggestions: Suggestions;
	candidate: Command;
	isHighlighted: boolean;
}) => {
	const background = () =>
		props.isHighlighted ? theme.element : theme.surface;
	const nameWidth = () => props.suggestions.nameWidth();
	const descriptionWidth = () =>
		props.suggestions.popupWidth() -
		2 * (POPUP_PADDING + 1) -
		nameWidth() -
		(props.candidate.keys === "" ? 0 : props.candidate.keys.length + KEYS_GAP) -
		NAME_GAP;
	return (
		<box
			flexDirection="row"
			justifyContent="space-between"
			backgroundColor={background()}
		>
			<text wrapMode="none" bg={background()}>
				<span
					style={{
						fg: props.isHighlighted ? theme.selectionFg : theme.fg,
						bg: background(),
					}}
				>
					{props.isHighlighted ? (
						<b>{fitStart(props.candidate.name, nameWidth())}</b>
					) : (
						fitStart(props.candidate.name, nameWidth())
					)}{" "}
				</span>
				<span style={{ fg: theme.muted, bg: background() }}>
					{fit(props.candidate.description, descriptionWidth())}
				</span>
			</text>
			<text fg={theme.highlight} bg={background()} flexShrink={0}>
				{props.candidate.keys}
			</text>
		</box>
	);
};

const SuggestionPopup = (props: { suggestions: Suggestions }) => (
	<box
		position="absolute"
		bottom={1}
		left={0}
		zIndex={1}
		width={props.suggestions.popupWidth()}
		height={props.suggestions.shown().length + POPUP_BORDER_ROWS}
		border
		borderStyle="rounded"
		borderColor={theme.border}
		backgroundColor={theme.surface}
		title={translate("commands.title")}
		titleColor={theme.muted}
		bottomTitle={`${highlighted() + 1}/${props.suggestions.matches().length}`}
		bottomTitleAlignment="right"
		paddingX={POPUP_PADDING}
		flexDirection="column"
	>
		<For each={props.suggestions.shown()}>
			{(candidate, row) => (
				<SuggestionRow
					suggestions={props.suggestions}
					candidate={candidate}
					isHighlighted={props.suggestions.isHighlighted(row())}
				/>
			)}
		</For>
	</box>
);

// The last message, an error in bold.
const MessageLine = () => (
	<Show when={message()}>
		{(shownMessage: Accessor<Message>) => (
			<text
				wrapMode="none"
				fg={isErrorMessage(shownMessage()) ? theme.error : theme.success}
			>
				{isErrorMessage(shownMessage()) ? (
					<b>{shownMessage().text}</b>
				) : (
					shownMessage().text
				)}
			</text>
		)}
	</Show>
);

// : then the command typed, then why it could not run.
const CommandLine = (props: { onSubmit: () => void }) => (
	<>
		<text fg={theme.focus} flexShrink={0}>
			<b>{PROMPT}</b>
		</text>
		<input
			focused={isOpen()}
			value={text()}
			flexGrow={1}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.bg}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			cursorColor={theme.fg}
			onInput={(value) => {
				setText(value);
				resetSuggestions();
			}}
			onSubmit={props.onSubmit}
		/>
		<Show when={error()}>
			{(shownError: Accessor<string>) => (
				<text fg={theme.error} flexShrink={0}>
					{shownError()}
				</text>
			)}
		</Show>
	</>
);

// Opened with : while browsing: the typed command on the bottom line, the suggestions in a
// box above it, each with what it does and the key that does the same. Otherwise the line
// shows the last message.
export const CommandBar = () => {
	const commands = createCommands({ quit: useQuit(), restart: useRestart() });
	const suggestions = createSuggestions(commands);

	createEffect(() => {
		if (!isOpen()) return;
		setText("");
		resetSuggestions();
	});

	useKeyboard((key) => {
		if (!isOpen()) return;
		switch (actionFor(INPUT_KEYS, key)) {
			case INPUT_ACTION.close:
				close();
				break;
			case INPUT_ACTION.next:
				suggestions.moveHighlight(1);
				break;
			case INPUT_ACTION.previous:
				suggestions.moveHighlight(-1);
				break;
			case INPUT_ACTION.complete: {
				const suggestion = suggestions.matches()[highlighted()];
				if (suggestion !== undefined) setText(`${suggestion.name} `);
				break;
			}
			default:
				return;
		}
		consume(key);
	});

	return (
		<>
			<Show when={isOpen() && suggestions.matches().length > 0}>
				<SuggestionPopup suggestions={suggestions} />
			</Show>
			<box height={1} flexShrink={0} flexDirection="row" paddingX={2}>
				<Show when={isOpen()} fallback={<MessageLine />}>
					<CommandLine onSubmit={() => runTyped(commands, suggestions)} />
				</Show>
			</box>
		</>
	);
};
