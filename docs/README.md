# Umbral documentation (Android app)

This repository is the phone half of Umbral. How the whole thing works, why each decision was
taken, and the plan by phases live with the API, in
[umbral-backend/docs](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md):
one index, one set of decision records, for both repositories.

> **Status on 4 December 2026.** `main` at `b530639`, with F4 piece 3 merged. The newest APK is
> `f4b-2026-12-04` (pre-release, before piece 3); the latest full release is `f3d-2026-12-04`.
> 637 tests passing and 5 skipped.

## Where to start

| I want to | Read |
|---|---|
| Understand how Umbral works, end to end | [architecture.md](https://github.com/diegowritescode/umbral-backend/blob/main/docs/architecture.md), in the API |
| Know what goes where in this app, and why | [ARQUITECTURA.md](../ARQUITECTURA.md) (Spanish) |
| Match a screen to the design system | [SISTEMA.md](SISTEMA.md) |
| Find the logo, the mark or the icon layers | [brand/](../brand/README.md) |
| Know why something is the way it is | [Decision records](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions), in the API |
| Know what was asked for, phase by phase | [BRIEF.md](https://github.com/diegowritescode/umbral-backend/blob/main/docs/BRIEF.md) (Spanish), in the API |
| Work on this code with an agent | [AGENTS.md](../AGENTS.md) |
| Build or install the app | [../README.md](../README.md#running-it) |

## Every page

| Page | What it answers | State |
|---|---|---|
| [../ARQUITECTURA.md](../ARQUITECTURA.md) | the layers (`app`, `features`, `shared`, `core`), the three rules, the tests that hold them | inherited from AICFES, still holds; its opening numbers are AICFES's |
| [SISTEMA.md](SISTEMA.md) | the design system: where things live, the screen skeletons, where the tokens differ from the artifact | current; colours, name and voice are Umbral's since 3 Dec 2026 |
| [../brand/README.md](../brand/README.md) | the logo files and their rules | current |
| [../AGENTS.md](../AGENTS.md) | instructions for coding agents: read the Expo 58 docs, never trust memory | current |
| [historico/aicfes/](historico/aicfes/README.md) | AICFES's Play Console answers and its redesign plan | not current, by design |

## Assets for this README

Screenshots for the top-level README go in `docs/assets/readme/`, as JPG, taken from
the phone at its native resolution. The README already has the places for them, commented out
until the files exist.
