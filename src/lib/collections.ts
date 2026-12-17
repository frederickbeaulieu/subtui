export const adjacentItem = <T>(
	items: readonly T[],
	current: T,
	delta: number,
): T | undefined => items[items.indexOf(current) + delta];
