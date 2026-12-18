# subtui

A terminal UI for [Navidrome](https://www.navidrome.org/) / OpenSubsonic / Subsonic servers, built with [OpenTUI](https://opentui.com). Talks to the server through [subsonic-api](https://github.com/explodingcamera/subsonic-api).

## Requirements

- [Bun](https://bun.com)
- [mpv](https://mpv.io), which plays the music (`brew install mpv`)

## Setup

```bash
bun install
```

## Run

```bash
bun index.tsx
```

The music goes on after you quit while a song plays or is paused; subtui picks it up
when it starts again, and a second subtui takes it over from the first. mpv quits once
the queue ends or is cleared. `MPV_SOCKET` sets where mpv listens (default
`~/.cache/subtui/mpv.sock`).

`?` shows every key and `:` every command. `ctrl+p` searches the server for albums,
artists and songs, and `:theme` changes the colours while subtui runs.
