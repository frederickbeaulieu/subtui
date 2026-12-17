import { useKeyboard } from "@opentui/solid";
import { debounce } from "es-toolkit";
import { type Accessor, onCleanup, untrack } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { BACK_KEY } from "@/lib/keys.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

// Long enough that typing a word sends one request, short enough to feel live.
const SEARCH_DELAY_MS = 250;

const search = components.search;

type Props = {
	query: Accessor<string>;
	setQuery: (query: string) => void;
};

export const SearchInput = (props: Props) => {
	const searchLater = debounce(
		(text: string) => props.setQuery(text.trim()),
		SEARCH_DELAY_MS,
	);

	const leave = () => {
		searchLater.flush();
		components.pane.set();
	};

	useKeyboard((key) => {
		if (search.isFocused() && key.name === BACK_KEY) leave();
	});

	onCleanup(() => searchLater.flush());

	// The box owns its text while it is shown: binding value to the query would overwrite
	// keystrokes typed during the delay, and the trimmed query would drop a space between words.
	return (
		<input
			focused={search.isFocused()}
			value={untrack(props.query)}
			placeholder={translate("search.placeholder")}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.surface}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			placeholderColor={theme.muted}
			onInput={searchLater}
			onSubmit={leave}
		/>
	);
};
