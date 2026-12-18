import { debounce } from "es-toolkit";
import { createSignal } from "solid-js";

const MESSAGE_KIND_REGISTRY = {
	info: { isError: false },
	error: { isError: true },
} as const;

const MESSAGE_DURATION_MS = 5000;

type MessageKind = keyof typeof MESSAGE_KIND_REGISTRY;

// Already translated: a message often carries a count or a name.
type Message = { text: string; kind: MessageKind };

const [message, setMessage] = createSignal<Message>();

const hideMessage = debounce(() => setMessage(undefined), MESSAGE_DURATION_MS);

// One line at the bottom, such as a skipped song or songs added to the queue; it goes after
// a few seconds, or when the next one comes.
const showMessage = (text: string, kind: MessageKind = "info") => {
	setMessage({ text, kind });
	hideMessage();
};

const showError = (text: string) => showMessage(text, "error");

const isErrorMessage = (shown: Message) =>
	MESSAGE_KIND_REGISTRY[shown.kind].isError;

export type { Message };
export { isErrorMessage, message, showError, showMessage };
