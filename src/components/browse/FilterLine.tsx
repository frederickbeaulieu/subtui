import { useKeyboard } from "@opentui/solid";
import { untrack } from "solid-js";

import { actionFor, INPUT_ACTION, INPUT_KEYS } from "@/lib/keys.ts";
import { clearFilter, filterText, setFilterText } from "@/state/filter.ts";
import { consume, moveBy } from "@/state/keymap.ts";
import { MODE, mode, setMode } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const FILTER_PROMPT = "/";

// / then what was typed, above the list it narrows: enter keeps it, esc clears it.
export const FilterLine = () => {
	const isTyping = () => mode() === MODE.filter;

	useKeyboard((key) => {
		if (!isTyping()) return;
		switch (actionFor(INPUT_KEYS, key)) {
			case INPUT_ACTION.close:
				clearFilter();
				setMode("normal");
				break;
			case INPUT_ACTION.next:
				moveBy(1);
				break;
			case INPUT_ACTION.previous:
				moveBy(-1);
				break;
			default:
				return;
		}
		consume(key);
	});

	return (
		<box flexDirection="row" height={1} gap={1} flexGrow={1}>
			<text fg={theme.info} flexShrink={0}>
				<b>{FILTER_PROMPT}</b>
			</text>
			<input
				focused={isTyping()}
				value={untrack(filterText)}
				flexGrow={1}
				backgroundColor={theme.bg}
				focusedBackgroundColor={theme.bg}
				textColor={theme.fg}
				focusedTextColor={theme.fg}
				onInput={setFilterText}
				onSubmit={() => setMode("normal")}
			/>
		</box>
	);
};
