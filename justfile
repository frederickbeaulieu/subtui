set quiet 

_default: 
  just --list --unsorted

init:
  bun install

start:
  bun index.tsx

test:
  bun test

# One executable in dist/, as the Homebrew formula builds it.
build:
  bun run build

check:
  bunx --bun @biomejs/biome check
  bunx knip

fix:
  bunx --bun @biomejs/biome check --write
  bunx knip --fix
