import { useKeyboard, usePaste } from "@opentui/solid";
import { createSignal, For } from "solid-js";
import { createStore } from "solid-js/store";

import { type Account, saveAccount } from "@/config/account.ts";
import { type TextKey, translate } from "@/i18n/i18n.ts";
import { errorText } from "@/lib/errors.ts";
import { actionFor, INPUT_ACTION, INPUT_KEYS } from "@/lib/keys.ts";
import { wrapIndex } from "@/lib/lists.ts";
import { useRestart } from "@/lib/quit.ts";
import { consume } from "@/state/keymap.ts";
import { MODE, mode } from "@/state/navigation.ts";
import { clearQueue } from "@/state/player.ts";
import { ACCOUNT, checkAccount } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

// The form's fields, in the order tab goes through them. A secret one shows a mark per
// character, never the text.
const FIELD_REGISTRY = {
	server: { label: "login.server", isSecret: false },
	username: { label: "login.username", isSecret: false },
	password: { label: "login.password", isSecret: true },
} as const satisfies Record<
	keyof Account,
	{ label: TextKey; isSecret: boolean }
>;

const FIELDS = Object.keys(FIELD_REGISTRY) as (keyof Account)[];

const MAX_WIDTH = 64;
const MARGIN = 2;
const PADDING = 2;
const BORDER_COLUMNS = 2;
// Wide enough for the longest label, "Mot de passe", and a gap.
const LABEL_WIDTH = 14;
// The border, a blank row above and below, the fields, a blank row and two rows of status.
const HEIGHT = 2 + 2 + FIELDS.length + 1 + 2;
const SECRET_MARK = "•";
const CURSOR = "▏";
// Below the space are control characters, which a key press such as ctrl+a sends.
const FIRST_PRINTABLE = " ";
const LINE_BREAKS = /[\r\n]/g;

const isPrintable = (text: string) =>
	[...text].length === 1 && text >= FIRST_PRINTABLE;

const FieldRow = (props: {
	name: keyof Account;
	value: string;
	isFocused: boolean;
	width: number;
}) => {
	const shown = () =>
		FIELD_REGISTRY[props.name].isSecret
			? SECRET_MARK.repeat(props.value.length)
			: props.value;
	// The end of a long value shows: that is where the typing goes.
	const visible = () =>
		shown().slice(-Math.max(props.width - LABEL_WIDTH - CURSOR.length, 0));
	return (
		<text wrapMode="none" bg={theme.surface}>
			<span
				style={{
					fg: props.isFocused ? theme.focus : theme.muted,
					bg: theme.surface,
				}}
			>
				{translate(FIELD_REGISTRY[props.name].label).padEnd(LABEL_WIDTH)}
			</span>
			<span style={{ fg: theme.fg, bg: theme.surface }}>{visible()}</span>
			<span style={{ fg: theme.focus, bg: theme.surface }}>
				{props.isFocused ? CURSOR : ""}
			</span>
		</text>
	);
};

// :login, and the first screen until an account is saved: the server is asked before
// anything is saved, the password goes to the keychain, then subtui starts again on it.
export const Login = (props: {
	width: number;
	height: number;
	onClose: () => void;
}) => {
	const restart = useRestart();
	const [fields, setFields] = createStore<Account>({
		server: ACCOUNT?.server ?? "",
		username: ACCOUNT?.username ?? "",
		password: "",
	});
	const [focused, setFocused] = createSignal(0);
	const [isChecking, setChecking] = createSignal(false);
	const [error, setError] = createSignal<string>();

	const width = () => Math.min(MAX_WIDTH, props.width - 2 * MARGIN);
	const fieldWidth = () => width() - BORDER_COLUMNS - 2 * PADDING;
	const focusedName = () => FIELDS[focused()] ?? FIELDS[0];

	const edit = (change: (value: string) => string) => {
		const name = focusedName();
		if (name !== undefined) setFields(name, change);
	};

	const moveBy = (step: number) =>
		setFocused(wrapIndex(focused() + step, FIELDS.length));

	const fail = (text: string) => {
		setChecking(false);
		setError(text);
	};

	const submit = async () => {
		const account = {
			server: fields.server.trim(),
			username: fields.username.trim(),
			password: fields.password,
		};
		if (FIELDS.some((name) => account[name] === "")) {
			setError(translate("login.missing"));
			return;
		}
		setChecking(true);
		const refusal = await checkAccount(account);
		if (refusal !== undefined) {
			fail(translate("login.failed", { reason: refusal }));
			return;
		}
		try {
			await saveAccount(account, ACCOUNT);
		} catch (failure) {
			fail(translate("login.keychain", { reason: errorText(failure) }));
			return;
		}
		// The queue's stream addresses hold the old account's credentials.
		const isSameAccount =
			account.server === ACCOUNT?.server &&
			account.username === ACCOUNT?.username;
		if (ACCOUNT !== undefined && !isSameAccount) clearQueue();
		restart();
	};

	useKeyboard((key) => {
		if (mode() !== MODE.login || isChecking()) return;
		switch (actionFor(INPUT_KEYS, key)) {
			case INPUT_ACTION.close:
				props.onClose();
				break;
			case INPUT_ACTION.next:
			case INPUT_ACTION.complete:
				moveBy(1);
				break;
			case INPUT_ACTION.previous:
				moveBy(-1);
				break;
			case INPUT_ACTION.confirm:
				void submit();
				break;
			case INPUT_ACTION.erase:
				edit((value) => value.slice(0, -1));
				break;
			default:
				if (key.ctrl || key.meta || !isPrintable(key.sequence)) return;
				edit((value) => value + key.sequence);
		}
		consume(key);
	});

	usePaste((event) => {
		if (mode() !== MODE.login || isChecking()) return;
		const text = new TextDecoder().decode(event.bytes).replace(LINE_BREAKS, "");
		edit((value) => value + text);
		event.preventDefault();
	});

	const status = () => {
		if (isChecking()) return translate("login.checking");
		return error() ?? translate("login.demo");
	};

	return (
		<box
			position="absolute"
			left={Math.floor((props.width - width()) / 2)}
			top={Math.max(Math.floor((props.height - HEIGHT) / 2), 0)}
			zIndex={2}
			width={width()}
			height={HEIGHT}
			border
			borderStyle="rounded"
			borderColor={theme.focus}
			backgroundColor={theme.surface}
			title={translate("login.title")}
			titleColor={theme.focus}
			flexDirection="column"
			paddingX={PADDING}
			paddingY={1}
		>
			<For each={FIELDS}>
				{(name, index) => (
					<FieldRow
						name={name}
						value={fields[name]}
						isFocused={focused() === index()}
						width={fieldWidth()}
					/>
				)}
			</For>
			<text bg={theme.surface}> </text>
			<text
				wrapMode="word"
				fg={error() !== undefined && !isChecking() ? theme.error : theme.muted}
				bg={theme.surface}
			>
				{status()}
			</text>
		</box>
	);
};
