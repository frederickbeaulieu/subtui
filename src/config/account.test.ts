import { describe, expect, test } from "bun:test";

import { resolveAccount } from "@/config/account.ts";

const SAVED = { server: "saved.example", username: "saved-user" };
const keychain = (password?: string) => async () => password;

describe("resolveAccount", () => {
	test("reads what :login saved, with the keychain's password", async () => {
		expect(await resolveAccount({}, SAVED, keychain("secret"))).toEqual({
			...SAVED,
			password: "secret",
		});
	});

	test("lets each environment variable win over what was saved", async () => {
		const environment = {
			SUBSONIC_URL: "env.example",
			SUBSONIC_PASSWORD: "env-secret",
		};
		expect(
			await resolveAccount(environment, SAVED, keychain("secret")),
		).toEqual({
			server: "env.example",
			username: "saved-user",
			password: "env-secret",
		});
	});

	test("asks the keychain for the user and server it will log in to", async () => {
		const asked: string[] = [];
		await resolveAccount(
			{ SUBSONIC_URL: "env.example" },
			SAVED,
			async (server, username) => {
				asked.push(`${username}@${server}`);
				return "secret";
			},
		);
		expect(asked).toEqual(["saved-user@env.example"]);
	});

	test("is undefined while any of the three is missing", async () => {
		expect(await resolveAccount({}, {}, keychain("secret"))).toBeUndefined();
		expect(await resolveAccount({}, SAVED, keychain())).toBeUndefined();
		expect(
			await resolveAccount(
				{ SUBSONIC_URL: "" },
				{ username: "u" },
				keychain("p"),
			),
		).toBeUndefined();
	});
});
