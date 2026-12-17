import { useKeyboard } from "@opentui/solid";

import { translate } from "@/i18n/i18n.ts";
import { searchQuery, setSearchQuery } from "@/state/filters.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const search = components.search;

export const SearchInput = () => {
	let input: { value: string } | undefined;

	const submit = (query: string) => {
		setSearchQuery(query.trim());
		components.pane.set();
	};

	useKeyboard((key) => {
		if (!search.isFocused() || key.name !== "escape") return;
		if (input) input.value = searchQuery();
		components.pane.set();
	});

	return (
		<input
			ref={(node) => {
				input = node;
			}}
			focused={search.isFocused()}
			value={searchQuery()}
			placeholder={translate("search.placeholder")}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.surface}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			placeholderColor={theme.muted}
			onSubmit={submit}
		/>
	);
};
