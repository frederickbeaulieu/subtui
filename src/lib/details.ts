export const DETAIL_SEPARATOR = " · ";

// The details given, without the missing ones, on one line.
export const joinDetails = (parts: (string | number | undefined)[]) =>
	parts
		.filter((part) => part !== undefined && part !== "")
		.join(DETAIL_SEPARATOR);
