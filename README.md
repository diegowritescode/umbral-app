<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/umbral-mark-dark.svg" />
  <img src="brand/umbral-mark.svg" width="76" alt="Umbral" />
</picture>

# Umbral

**Speak, and you're through.**

An Android app that keeps the apps you chose closed until you speak English for three minutes with
a live voice coach. Each paid toll opens fifteen minutes of use; when they run out, the lock comes back.

[![Android](https://img.shields.io/badge/android-f4d--2026--12--04-1f7a4e)](https://github.com/diegowritescode/umbral-app/releases)
[![Tests](https://img.shields.io/badge/tests-713-2f4bd6)](src/)
[![Expo](https://img.shields.io/badge/Expo_SDK-58-000020)](package.json)
[![Decision records](https://img.shields.io/badge/decision%20records-57-935508)](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions)
[![License](https://img.shields.io/badge/license-proprietary-555)](LICENSE)

[**Website**](https://umbral.deviego.xyz) ·
[Download the APK](https://github.com/diegowritescode/umbral-app/releases) ·
[The API](https://github.com/diegowritescode/umbral-backend) ·
[Docs](docs/README.md) ·
[Design system](docs/SISTEMA.md) ·
[Leer en español](README.es.md)

<img src="docs/assets/readme/hero.jpg" alt="The doorway from the website's 3D scene, its three bars of light full after a paid toll, next to three real Umbral screens: the shield over a blocked app, the call with the coach and its live transcript, and the paid toll with the button that opens the app" width="100%" />

</div>

---

## What this is

Spoken English is what stands between Diego and a job abroad, and willpower does not keep a daily
practice going. So Umbral takes the decision away. He picks the apps that take his time. When he
opens one, it does not open: a call with a voice coach does, in English, about his day, his work or
his projects. Three minutes of his own voice pay the toll and open fifteen minutes of use in each
blocked app.

It is built for one person and one phone, and it is never a punishment. Nothing on screen says
"blocked" or "you failed". What closes the way always says how to get through, and there is always a
way through.

## How the toll works

```mermaid
flowchart LR
    A["You open Instagram"] --> B{"On your<br/>blocked list?"}
    B -->|no| Z((It opens))
    B -->|yes| C{"Network?"}
    C -->|yes| D["A call with the coach<br/>live, in English"]
    C -->|no| Q["10 questions<br/>+1 per mistake, up to 14"]
    D -->|"can't talk now"| Q
    D --> V{"The server counts:<br/>180 s of your voice,<br/>40 distinct words,<br/>3 turns, ≤ 30 % Spanish"}
    V -->|not yet| D
    V -->|paid| M["15 minutes of use<br/>in each blocked app"]
    Q --> M
    M --> Z
    B -.->|emergency| E["5 minutes<br/>twice a day, recorded"]
    E -.-> Z
```

The phone shows a counter, but the counter decides nothing: the minutes are granted on the
server's verdict, which listens to the call's own events
([how the API decides](https://github.com/diegowritescode/umbral-backend#what-decides-the-verdict)).
The time only runs while a blocked app is open, so closing Instagram after three minutes keeps the
other twelve.

## What you get

| Where | What it does |
|---|---|
| **The toll** | Covers a blocked app. With a network, a call with the coach; without one, or if you cannot talk now, ten questions. Leaving without paying locks again and hangs up |
| **Inicio** | One question: did I speak today? Tolls paid, seconds spoken, the streak, and the two doors: talk with the coach or practise with questions |
| **Hablar con el coach** | Practice calls that are not a toll, with the live transcript as you speak |
| **Mi ficha** | Your rung from 1 to 5, what it takes to move, what you are practising, your goals and «about me», and a pinned rung if you want one |
| **Hoy más suave** | One rung down and no focus on your usual mistakes until midnight, for a bad day. The toll's bar does not change |
| **Repaso** | The notebook: what you said, how to say it, and when it comes back |
| **Entrenar** | English exercises for technical work, in five areas: grammar in context, technical vocabulary, communicative function, calques and false friends, interviews |
| **Informe** | The weekly report: the API computes every number, the model writes the words |
| **Emergencias** | Two a day, five minutes each, always recorded, never counted as a pass |

## Screens

<table>
  <tr>
    <td valign="top"><img src="docs/assets/readme/peaje-llamada.jpg" width="205" alt="The toll as a call: the coach's question, the live transcript and the server's count of seconds" /><br/><sub><b>The toll is a call.</b> The bar is the server's count of your voice, not a clock.</sub></td>
    <td valign="top"><img src="docs/assets/readme/peaje-cumplido.jpg" width="205" alt="«Peaje cumplido» and the button that opens the app" /><br/><sub><b>Paid.</b> The minutes are granted the moment the server approves.</sub></td>
    <td valign="top"><img src="docs/assets/readme/peaje-preguntas.jpg" width="205" alt="The question door: ten questions instead of talking" /><br/><sub><b>Can't talk now.</b> Ten questions, one more per mistake.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/inicio.jpg" width="205" alt="Inicio: tolls paid today, seconds spoken and the streak" /><br/><sub><b>Inicio.</b> Did I speak today, in one card.</sub></td>
    <td valign="top"><img src="docs/assets/readme/ficha.jpg" width="205" alt="Mi ficha: the rung and what it takes to move up" /><br/><sub><b>Mi ficha.</b> The level the coach talks at, and why.</sub></td>
    <td valign="top"><img src="docs/assets/readme/repaso.jpg" width="205" alt="Repaso: the notebook of spoken mistakes" /><br/><sub><b>Repaso.</b> What you said, and how to say it.</sub></td>
  </tr>
</table>

## In numbers

Measured on `main` at `e66b3af`, 4 December 2026.

- **713 tests passing and 5 skipped**, in 76 files, with Vitest. They include architecture tests:
  one place grants minutes, what you open never leaves the phone, no device admin is requested.
- **22 screens** and 19,634 lines of TypeScript in `src/`, outside the tests.
- **13 features**, split by layer into `api`, `model`, `hooks` and `components`.
- **62 decision records** in [the API](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions),
  shared by both repositories.
- **12 APKs** published, from `f0-2026-12-03` to `f2-2026-12-04`.
- **0 keys** in the app: the call's SDP goes to the API, which talks to the provider.

## Tech

![Expo](https://img.shields.io/badge/Expo_58-000020?style=flat-square&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native_0.88-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Expo Router](https://img.shields.io/badge/Expo_Router-000020?style=flat-square&logo=expo&logoColor=white)
![NativeWind](https://img.shields.io/badge/NativeWind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![React Query](https://img.shields.io/badge/React_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)
![WebRTC](https://img.shields.io/badge/react--native--webrtc-333333?style=flat-square&logo=webrtc&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![EAS](https://img.shields.io/badge/EAS_Build-000020?style=flat-square&logo=expo&logoColor=white)

## Running it

The call needs `react-native-webrtc`, a native module, so the app runs in a development build, not
in Expo Go.

```sh
npm ci
npx expo start            # Metro on port 8082, for the development build
```

The gate, run on the developer's machine before every merge (GitHub Actions is switched off for
this account):

```sh
npx vitest run            # 713 tests, including the architecture tests
npx tsc --noEmit          # types
npx expo lint             # lint
```

Builds are made with EAS from `eas.json`; every profile points at
`https://languagelock-backend.deviego.xyz`. Never run `npx expo prebuild` here: `android/` is
generated from `app.json`, and a stale local copy would silently override it. APKs are published as
`Umbral-<phase>-<date>.apk` on the [releases page](https://github.com/diegowritescode/umbral-app/releases).
The package id stays `xyz.deviego.languagelock`, so a new APK updates the installed app instead of
adding a second one ([ADR 0053](https://github.com/diegowritescode/umbral-backend/blob/main/docs/adr/0053-the-product-is-called-umbral-and-its-infrastructure-keeps-its-names.md)).

## How it is laid out

```
src/
  app/                one file per screen (expo-router), 22 of them
  features/
    voz/              the call: WebRTC, the server's count, the live transcript
    offline/          the toll screen, the question block, emergencies
    bloqueo/          the native shield, permissions, unlock budgets
    ficha/            the learner file and «hoy más suave»
    repaso/           the notebook of mistakes
    informe/          the weekly report
    ...               panel, sesion, tutoria, feedback, examen, recordatorio
  core/http/          the API client, retries, session renewal
  shared/ui/          design tokens, atoms, molecules
  shared/arquitectura/ tests that hold the structure in place
brand/                the logo, the mark and the icon layers, as SVG
landing/              the website, umbral.deviego.xyz: its own npm project (Vite, React, three.js)
```

Code, file names and commits are in Spanish, like the app's text. Docs are bilingual.

## Documentation

The API's repository is private: the links to it below open only for its collaborators.

| I want to | Read |
|---|---|
| Understand how Umbral works, end to end | [Architecture](https://github.com/diegowritescode/umbral-backend/blob/main/docs/architecture.md), in the API |
| Know what goes where in this app, and why | [ARQUITECTURA.md](ARQUITECTURA.md) (Spanish) |
| Match a screen to the design system | [docs/SISTEMA.md](docs/SISTEMA.md) |
| Know why something is the way it is | [Decision records](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions) |
| Know what was asked for, phase by phase | [The brief](https://github.com/diegowritescode/umbral-backend/blob/main/docs/BRIEF.md) (Spanish) |
| Work on this code with an agent | [AGENTS.md](AGENTS.md) |

[`docs/`](docs/README.md) is the index.

## Brand

The name is the word for the step of a doorway: **the threshold is what you cross to enter.** Here
you cross it by speaking. It is also the threshold between two languages.

The mark is that doorway, an arch open at the bottom, with three bars crossing it: the voice. Its
colours are ultramarine `#2f4bd6` on a warm linen ground `#f7f4ee`, with honey for the voice. The
files are in [`brand/`](brand/README.md); the values the app uses are in
[`src/shared/ui/tokens.ts`](src/shared/ui/tokens.ts), each one checked for contrast.

<details>
<summary><b>Status, piece by piece</b></summary>

Dates are when the pull request was merged, in UTC, and the APK that carried it.

| Piece | State |
|---|---|
| F0 · Clean copy of the AICFES app, social and exam modules removed | merged 2026-12-03 (#1); APK `f0-2026-12-03` |
| F1 · The toll is a live call over WebRTC | merged 2026-12-03 (#2); APKs `f1-dev-2026-12-03`, `f1-2026-12-03` |
| F1 · Leaving the toll relocks and hangs up; call errors shown inside the card | merged 2026-12-03 (#3, #4); APK `f1b-2026-12-03` |
| F3 · The app speaks of English skills and CEFR levels; ten questions when you cannot talk | merged 2026-12-03 (#5, #6); APK `f3-2026-12-03` |
| F3 · The question door brings a block with a network; the call goes on until the server says it is paid | merged 2026-12-04 (#7, #8); APKs `f3b`, `f3c` |
| F3 · The notebook of spoken mistakes in Repaso; Inicio counts the tolls paid today | merged 2026-12-04 (#9, #10) |
| The name Umbral, its icon, palette and voice | merged 2026-12-04 (#11); APK `f3d-2026-12-04`, the first named `Umbral-…apk` |
| F4.2 · Mi ficha, goals, a pinned rung, «hoy más suave» | merged 2026-12-04 (#12); APK `f4b-2026-12-04` (pre-release) |
| F4.3 · Entrenar opens at your rung's level; Mi ficha counts your answers at that level | merged 2026-12-04 (#13); APK `f4c-2026-12-04` (pre-release) |
| F4.4 · «Mi semana» shows your calls: minutes, tolls, rung changes, mistakes; no exam pace | merged 2026-12-04 (#15); APK `f4d-2026-12-04` (pre-release) |
| F2 · Accessibility-level blocking | not started |
| Google Play | not planned: the app is personal and installs from the release page |

</details>

## License

**All rights reserved.** See [LICENSE](LICENSE). The repository is public so it can be read and
reviewed, and so anyone can install the APK from its releases. That does not license reusing the code.
