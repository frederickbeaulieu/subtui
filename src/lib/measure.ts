import { createSignal } from "solid-js";

import type { Size } from "@/lib/layout.ts";

// The size a box was given by the layout, for a view that draws only what fits: pass
// onSizeChange to the box.
export const createMeasure = () => {
	const [size, setSize] = createSignal<Size>({ width: 0, height: 0 });
	const onSizeChange = function (this: Size) {
		setSize({ width: this.width, height: this.height });
	};
	return [size, onSizeChange] as const;
};
