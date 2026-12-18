import { deburr } from "es-toolkit";
import { type Accessor, createMemo, createSignal } from "solid-js";

// What / typed: it narrows the list that has the keys, and goes when another list takes them.
const [filterText, setFilterText] = createSignal("");

// Case and accents are ignored: "feijao" finds "Feijão".
const normalize = (text: string) => deburr(text).toLowerCase();

const clearFilter = () => setFilterText("");

// A list under the filter. The cursor stays an index into the whole list, so clearing the
// filter leaves the same item highlighted.
const createFilteredView = <T>(options: {
	all: Accessor<T[]>;
	name: (item: T) => string;
	isFiltered: Accessor<boolean>;
	cursor: Accessor<number>;
	setCursor: (index: number) => void;
}) => {
	const visible = createMemo(() => {
		const needle = normalize(filterText());
		if (!options.isFiltered() || needle === "") return options.all();
		return options
			.all()
			.filter((item) => normalize(options.name(item)).includes(needle));
	});
	// The highlighted item's row in what shows; the first when the filter hides it.
	const position = () => {
		const item = options.all()[options.cursor()];
		return Math.max(item === undefined ? 0 : visible().indexOf(item), 0);
	};
	const selected = () => visible()[position()];
	const select = (visibleIndex: number) => {
		const item = visible()[visibleIndex];
		if (item !== undefined) options.setCursor(options.all().indexOf(item));
	};
	return { visible, position, selected, select };
};

export { clearFilter, createFilteredView, filterText, setFilterText };
