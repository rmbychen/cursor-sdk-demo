# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

Nuxt 3 + TypeScript + Less responsive demo app. Single-page frontend, no backend services, no database, no Docker.

### Prerequisites

- Node.js >= 22 (managed via nvm; `nvm use 22`)
- npm as package manager (lockfile: `package-lock.json`)

### Key commands

All commands are defined in `package.json`:

| Task | Command |
|------|---------|
| Install deps | `npm install` |
| Dev server | `npm run dev` (serves on `http://localhost:3000`) |
| Production build | `npm run build` |
| Type check | `npx nuxi typecheck` |

### Notes

- No ESLint or dedicated lint script is configured. Use `npx nuxi typecheck` for static analysis.
- No test framework is configured. There are no automated tests.
- The `postinstall` script runs `nuxt prepare` automatically after `npm install`, generating types in `.nuxt/`.
- The `scripts/cursor-sdk-hello.ts` script requires a `CURSOR_API_KEY` in `.env` and is unrelated to the main web app.
- nvm is installed at `$HOME/.nvm`; source it before running node/npm commands in non-login shells: `export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"`.
