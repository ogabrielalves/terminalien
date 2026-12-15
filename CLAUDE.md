# Terminalien

Desktop SSH client: tabbed terminal, SFTP file browser (tree and dual pane), saved servers and terminal highlight rules. Inspired by MobaXterm.

Design source of truth: https://claude.ai/code/artifact/611ebf0c-bb61-4ec4-9170-00d6bf3c5970
Follow it faithfully: colors, spacing, radii, type sizes, copy and interaction states. Do not invent visual variations.

## Stack

- Shell: Tauri 2
- Backend: Rust, `tokio`, `russh` (SSH), `russh-sftp` (SFTP), `serde`
- Frontend: React + TypeScript (strict) + Vite
- Terminal: `@xterm/xterm` + `@xterm/addon-fit`
- State: `zustand`
- Styling: CSS Modules + design tokens in `src/styles/tokens.css`
- Fonts: Inter (UI) and JetBrains Mono (terminal, paths, hosts), bundled through `@fontsource`
- Tests: Vitest + Testing Library (frontend), `cargo test` (backend)

## Commands

- `npm run tauri dev` runs the app in development
- `npm test` runs frontend unit tests
- `npm run typecheck` runs the TypeScript check
- `cargo test --manifest-path src-tauri/Cargo.toml` runs backend unit tests

## Rules

### Language
- Everything in code is in English: identifiers, files, folders, types, commit messages.
- The only exception is user-facing UI copy, which stays in pt-BR exactly as the design shows.

### Comments
- Never write comments in code. Names must carry the meaning.

### Simplicity
- Avoid overengineering. Build what the current screen needs, nothing speculative.
- No abstraction, config option or layer without a second real use.
- Prefer a few direct lines over a clever generic helper.

### Functions and methods
- Single responsibility, but do not shatter logic into many tiny functions. Related steps of one job may live together.
- Small, pure functions go in `src/domain` (frontend) or plain modules (backend), so they are easy to test.

### Tests
- Every unit of logic has unit tests: domain functions, stores, hooks, components, Rust modules.
- A change is not done until its tests exist and pass.
- Network-bound code stays thin, and its decision logic is extracted into testable functions.

### Frontend structure: Atomic Design
- `src/components/atoms`, `molecules`, `organisms`, `templates`, `pages`.
- Create a component only for something reused (or clearly about to be reused). A one-off piece of markup stays inside its parent.
- Atoms hold no domain knowledge. Molecules combine atoms. Organisms hold domain behavior and talk to stores. Templates lay out regions. Pages wire everything together.
- Each component lives in its own folder: `Name/Name.tsx`, `Name/Name.module.css`, `Name/Name.test.tsx`.
- Calls to the Rust backend go only through `src/api`.

### Backend structure
- One module per concern (`servers`, `ssh`, `sftp`, `local_fs`, `probe`, `commands`).
- Tauri commands in `commands.rs` stay thin and delegate to modules.
- Errors use one `AppError` type that serializes to a string for the frontend.

### Security
- Verify host keys (trust on first use, reject changes).
- Never log or persist secrets in plain text. Secrets go to the OS keyring.
