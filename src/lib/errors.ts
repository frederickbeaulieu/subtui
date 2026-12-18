// What went wrong, as a sentence the screen can show: a thrown value need not be an Error.
export const errorText = (error: unknown) =>
	error instanceof Error ? error.message : String(error);
