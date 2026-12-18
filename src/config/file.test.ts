import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The module reads where the file lives when it loads, so the folder is set first.
const folder = await mkdtemp(join(tmpdir(), "subtui-config-"));
process.env.XDG_CONFIG_HOME = folder;
const { readConfigFile, updateConfigFile } = await import("@/config/file.ts");
const configFile = Bun.file(join(folder, "subtui", "config.toml"));

afterAll(() => rm(folder, { recursive: true, force: true }));

describe("updateConfigFile", () => {
	test("keeps the keys it is not given", async () => {
		await updateConfigFile({ server: "example.org", username: "me" });
		await updateConfigFile({ theme: "nord-light" });
		expect(await readConfigFile()).toEqual({
			server: "example.org",
			username: "me",
			theme: "nord-light",
		});
	});

	test("removes the keys given as undefined", async () => {
		await updateConfigFile({ server: undefined, username: undefined });
		expect(await readConfigFile()).toEqual({ theme: "nord-light" });
	});

	test("removes the file once nothing is left", async () => {
		await updateConfigFile({ theme: undefined });
		expect(await configFile.exists()).toBe(false);
		expect(await readConfigFile()).toEqual({});
	});
});
