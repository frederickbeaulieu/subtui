import { useKeyboard } from "@opentui/solid";
import { debounce } from "es-toolkit";
import {
	type Accessor,
	createEffect,
	createMemo,
	createResource,
	createSignal,
	For,
	Show,
} from "solid-js";

import { Preview } from "@/components/overlays/Preview.tsx";
import {
	openResult,
	type RESULT_KIND,
	type Result,
	search,
} from "@/components/overlays/search.ts";
import { translate } from "@/i18n/i18n.ts";
import { actionFor, INPUT_ACTION, INPUT_KEYS } from "@/lib/keys.ts";
import { scrollWindow } from "@/lib/layout.ts";
import { clampIndex, readyItems } from "@/lib/lists.ts";
import { fit, fitStart } from "@/lib/text.ts";
import { consume } from "@/state/keymap.ts";
import { MODE, mode, setMode } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const MAX_WIDTH = 124;
const MAX_HEIGHT = 33;
const MARGIN = 2;
const RESULTS_SHARE = 0.56;
const FIND_HEIGHT = 3;
const BORDER_ROWS = 2;
const TAG_WIDTH = 7;
const CURSOR_MARK = "›";
const NO_MARK = " ";
const PROMPT = "› ";
// The server is asked once typing pauses this long.
const SEARCH_DELAY_MS = 200;
// Before a result's name: the space, the mark and the space after it, and a gap after the tag.
const RESULT_PREFIX = 6;
const DETAIL_GAP = 2;
const NO_MATCH_INDENT = 4;

// What the finder finds, each with its tag's colour.
const RESULT_KIND_REGISTRY = {
	album: { tag: "finder.album", color: () => theme.primitive },
	artist: { tag: "finder.artist", color: () => theme.constant },
	song: { tag: "finder.song", color: () => theme.info },
} as const satisfies Record<keyof typeof RESULT_KIND, unknown>;

const [query, setQuery] = createSignal("");
const [settledQuery, setSettledQuery] = createSignal("");
const [cursor, setCursor] = createSignal(0);

const settle = debounce(setSettledQuery, SEARCH_DELAY_MS);

const close = () => setMode("normal");

// Up and down move through the results, enter opens one, esc closes.
const useFinderKeys = (found: Accessor<Result[]>, selected: Accessor<number>) =>
	useKeyboard((key) => {
		if (mode() !== MODE.finder) return;
		switch (actionFor(INPUT_KEYS, key)) {
			case INPUT_ACTION.close:
				close();
				break;
			case INPUT_ACTION.next:
				setCursor(clampIndex(selected() + 1, found().length));
				break;
			case INPUT_ACTION.previous:
				setCursor(clampIndex(selected() - 1, found().length));
				break;
			case INPUT_ACTION.confirm: {
				const result = found()[selected()];
				close();
				if (result !== undefined) openResult(result);
				break;
			}
			default:
				return;
		}
		consume(key);
	});

// A result: the cursor's mark, its kind's tag, its name and its details.
const ResultRow = (props: {
	result: Result;
	isCursor: boolean;
	nameWidth: number;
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
					fg: RESULT_KIND_REGISTRY[props.result.kind].color(),
					bg: background(),
				}}
			>
				{fitStart(
					translate(RESULT_KIND_REGISTRY[props.result.kind].tag),
					TAG_WIDTH,
				)}
			</span>
			<span
				style={{
					fg: props.isCursor ? theme.selectionFg : theme.fg,
					bg: background(),
				}}
			>
				{props.isCursor ? (
					<b>{fit(props.result.name, props.nameWidth)}</b>
				) : (
					fit(props.result.name, props.nameWidth)
				)}
			</span>
			<span style={{ fg: theme.muted, bg: background() }}>
				{" ".repeat(DETAIL_GAP)}
				{fit(
					props.result.detail,
					props.nameWidth -
						Math.min(props.result.name.length, props.nameWidth) -
						DETAIL_GAP,
				)}
			</span>
		</text>
	);
};

// The results, scrolled so the cursor shows, with which one it is of how many.
const ResultList = (props: {
	found: Result[];
	selected: number;
	rows: number;
	width: number;
}) => {
	const start = createMemo(
		(previous: number) =>
			scrollWindow(previous, props.selected, props.rows, props.found.length),
		0,
	);
	const shown = () => props.found.slice(start(), start() + props.rows);
	const nameWidth = () => props.width - TAG_WIDTH - RESULT_PREFIX;
	return (
		<box
			flexGrow={1}
			border
			borderStyle="rounded"
			borderColor={theme.border}
			backgroundColor={theme.bg}
			title={translate("finder.results")}
			titleColor={theme.muted}
			bottomTitle={`${props.found.length === 0 ? 0 : props.selected + 1}/${props.found.length}`}
			bottomTitleAlignment="right"
			flexDirection="column"
		>
			<Show
				when={props.found.length > 0}
				fallback={
					<text fg={theme.muted} paddingLeft={NO_MATCH_INDENT}>
						{query().trim() === "" ? "" : translate("search.noMatch")}
					</text>
				}
			>
				<For each={shown()}>
					{(result, index) => (
						<ResultRow
							result={result}
							isCursor={start() + index() === props.selected}
							nameWidth={nameWidth()}
						/>
					)}
				</For>
			</Show>
		</box>
	);
};

// What is typed: the server is asked once typing pauses.
const FindBox = () => (
	<box
		height={FIND_HEIGHT}
		border
		borderStyle="rounded"
		borderColor={theme.focus}
		backgroundColor={theme.bg}
		title={translate("finder.find")}
		titleColor={theme.focus}
		flexDirection="row"
		paddingX={1}
	>
		<text fg={theme.focus} flexShrink={0}>
			<b>{PROMPT}</b>
		</text>
		<input
			focused={mode() === MODE.finder}
			value={query()}
			flexGrow={1}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.bg}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			onInput={(value) => {
				setQuery(value);
				setCursor(0);
				settle(value);
			}}
		/>
	</box>
);

// ctrl+p: the server searched as you type, albums, artists and songs together, the
// highlighted one previewed; enter opens it.
export const Finder = (props: { width: number; height: number }) => {
	const [results] = createResource(
		() => (settledQuery().trim() === "" ? undefined : settledQuery()),
		search,
	);

	const width = () => Math.min(MAX_WIDTH, props.width - 2 * MARGIN);
	const height = () => Math.min(MAX_HEIGHT, props.height - 2 * MARGIN);
	const resultsWidth = () => Math.floor(width() * RESULTS_SHARE);
	const previewWidth = () => width() - resultsWidth();
	const found = (): Result[] =>
		settledQuery().trim() === "" ? [] : readyItems(results);
	const selected = () => clampIndex(cursor(), found().length);

	createEffect(() => {
		if (mode() !== MODE.finder) return;
		setQuery("");
		setSettledQuery("");
		setCursor(0);
	});

	useFinderKeys(found, selected);

	return (
		<box
			position="absolute"
			left={Math.floor((props.width - width()) / 2)}
			top={Math.floor((props.height - height()) / 2)}
			zIndex={2}
			width={width()}
			height={height()}
			flexDirection="row"
			backgroundColor={theme.bg}
		>
			<box flexDirection="column" width={resultsWidth()}>
				<ResultList
					found={found()}
					selected={selected()}
					rows={height() - FIND_HEIGHT - BORDER_ROWS}
					width={resultsWidth()}
				/>
				<FindBox />
			</box>
			<box
				width={previewWidth()}
				border
				borderStyle="rounded"
				borderColor={theme.border}
				backgroundColor={theme.bg}
				title={translate("finder.preview")}
				titleColor={theme.muted}
			>
				<Show when={found()[selected()]}>
					{(result: Accessor<Result>) => (
						<Preview
							result={result()}
							width={previewWidth() - BORDER_ROWS}
							height={height() - BORDER_ROWS}
						/>
					)}
				</Show>
			</box>
		</box>
	);
};
