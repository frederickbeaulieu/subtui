import { rm } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

// The server, user and password subtui logs in with.
export type Account = { server: string; username: string; password: string };

// What :login saved: the password is not here but in the keychain.
type Saved = Partial<Record<keyof Account, unknown>>;

type Environment = Partial<Record<string, string>>;

type ReadPassword = (
	server: string,
	username: string,
) => Promise<string | null | undefined>;

// Each variable wins over what :login saved, for a script or a secrets manager that sets them.
const ENVIRONMENT = {
	server: "SUBSONIC_URL",
	username: "SUBSONIC_USERNAME",
	password: "SUBSONIC_PASSWORD",
} as const satisfies Record<keyof Account, string>;

const CONFIG_FILE = join(
	process.env.XDG_CONFIG_HOME || join(homedir(), ".config"),
	"subtui",
	"config.toml",
);
// SUBTUI_KEYCHAIN_SERVICE keeps a test's password apart from the real one.
const KEYCHAIN_SERVICE = process.env.SUBTUI_KEYCHAIN_SERVICE || "subtui";

const textOf = (value: unknown) =>
	typeof value === "string" && value !== "" ? value : undefined;

// One keychain entry per user and server, so logging in elsewhere keeps no stale password.
const keychainEntry = (account: Pick<Account, "server" | "username">) => ({
	service: KEYCHAIN_SERVICE,
	name: `${account.username}@${account.server}`,
});

// The environment first, then what :login saved; undefined until all three are known.
export const resolveAccount = async (
	environment: Environment,
	saved: Saved,
	readPassword: ReadPassword,
): Promise<Account | undefined> => {
	const server =
		textOf(environment[ENVIRONMENT.server]) ?? textOf(saved.server);
	const username =
		textOf(environment[ENVIRONMENT.username]) ?? textOf(saved.username);
	if (server === undefined || username === undefined) return undefined;
	const password =
		textOf(environment[ENVIRONMENT.password]) ??
		textOf(await readPassword(server, username));
	return password === undefined ? undefined : { server, username, password };
};

const readSaved = async (): Promise<Saved> => {
	const file = Bun.file(CONFIG_FILE);
	return (await file.exists()) ? Bun.TOML.parse(await file.text()) : {};
};

// A keychain that cannot be read, such as Linux without a secret service, leaves the login
// screen to ask; saving there says why it failed.
const readPassword: ReadPassword = (server, username) =>
	Bun.secrets.get(keychainEntry({ server, username })).catch(() => undefined);

export const loadAccount = async () =>
	resolveAccount(process.env, await readSaved(), readPassword);

// :login and :logout would change nothing the environment sets.
export const isSetByEnvironment = () =>
	Object.values(ENVIRONMENT).some((name) => textOf(process.env[name]));

export const saveAccount = async (
	account: Account,
	previous: Account | undefined,
) => {
	await Bun.secrets.set({ ...keychainEntry(account), value: account.password });
	await Bun.write(
		CONFIG_FILE,
		Bun.TOML.stringify({ server: account.server, username: account.username }),
	);
	const replaced = previous && keychainEntry(previous);
	if (replaced && replaced.name !== keychainEntry(account).name) {
		await Bun.secrets.delete(replaced);
	}
};

export const forgetAccount = async (account: Account) => {
	await Bun.secrets.delete(keychainEntry(account));
	await rm(CONFIG_FILE, { force: true });
};
