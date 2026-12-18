# subtui

A terminal UI for [Navidrome](https://www.navidrome.org/) / OpenSubsonic / Subsonic servers, built with [OpenTUI](https://opentui.com). Talks to the server through [subsonic-api](https://github.com/explodingcamera/subsonic-api).

## Install

```bash
brew install frederickbeaulieu/tap/subtui
```

This installs [mpv](https://mpv.io) too, which plays the music.

## Log in

subtui opens on a login form the first time: the server's address, your user and your
password. It checks them with the server, keeps the address and the user in
`~/.config/subtui/config.toml` (under `$XDG_CONFIG_HOME` when set) and the password in
the system keychain, never in a file. `:login` logs in to another server, and `:logout`
forgets the password and returns to the form. To try subtui, log in to Navidrome's demo:
server `demo.navidrome.org`, user `demo`, password `demo`.

`SUBSONIC_URL`, `SUBSONIC_USERNAME` and `SUBSONIC_PASSWORD` win over what `:login` saved,
for a script or a secrets manager. On Linux the keychain is the Secret Service (GNOME
Keyring, KWallet); without one, `:login` cannot save the password and these variables
take its place.

## Run

```bash
subtui
```

The music goes on after you quit while a song plays or is paused; subtui picks it up
when it starts again, and a second subtui takes it over from the first. mpv quits once
the queue ends or is cleared. `MPV_SOCKET` sets where mpv listens (default
`~/.cache/subtui/mpv.sock`).

`?` shows every key and `:` every command. `ctrl+p` searches the server for albums,
artists and songs, and `:theme` lists the themes and applies each one as the cursor
reaches it: enter keeps it, in `config.toml` for the next start too, and esc goes back.
`THEME` and `THEME_VARIANT` win over the kept theme.

## Develop

Needs [Bun](https://bun.com) and mpv (`brew install mpv`).

```bash
bun install
bun index.tsx
just build   # one executable in dist/, as the Homebrew formula builds it
```

## Release

Push a tag that matches `version` in `package.json`, such as `v0.2.0`. The release
workflow checks and builds it, publishes the GitHub release, and asks
[the tap](https://github.com/frederickbeaulieu/homebrew-tap) to update its formula, which
needs a `TAP_TOKEN` secret with write access to the tap.
