import { rm } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

// What subtui keeps between runs: the server and user :login saved, and the theme :theme
// kept. The password is not here but in the keychain.
const CONFIG_FILE = join(
	process.env.XDG_CONFIG_HOME || join(homedir(), ".config"),
	"subtui",
	"config.toml",
);

export type ConfigFile = Partial<Record<string, unknown>>;

export const readConfigFile = async (): Promise<ConfigFile> => {
	const file = Bun.file(CONFIG_FILE);
	return (await file.exists()) ? Bun.TOML.parse(await file.text()) : {};
};

// Sets each key given and removes those given as undefined, keeping every other key: :login
// and :theme each write their own. The file is written anew, so a comment in it is lost, and
// it goes once nothing is left.
export const updateConfigFile = async (
	changes: Record<string, string | undefined>,
) => {
	const kept = Object.fromEntries(
		Object.entries({ ...(await readConfigFile()), ...changes }).filter(
			([, value]) => value !== undefined,
		),
	);
	if (Object.keys(kept).length === 0) await rm(CONFIG_FILE, { force: true });
	else await Bun.write(CONFIG_FILE, Bun.TOML.stringify(kept));
};
