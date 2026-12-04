# Umbral · landing

The public page of Umbral, served at **https://umbral.deviego.xyz**.

Umbral is an Android app that sits in front of the apps that eat your day. To open one, you speak
English for three minutes with a voice coach; the server counts your voice and gives you fifteen
minutes of use. This folder is only the landing page: a separate npm project inside the app's
repository. The app itself is the rest of the repository.

## How the page works

- **One scroll clock.** `src/story.ts` turns the scroll position into a single number `t` from 0 to
  5 (the hero and four moments). The 3D scene, the captions and the labels are all pure functions
  of `t`, so scrolling back plays the story backwards.
- **A 3D scene made in code.** `src/scene/` draws Umbral's mark as a stone doorway with the three
  voice bars inside it, the phone on its stand, and the apps waiting past the threshold. Nothing is
  loaded from files, so there are no models or licences to track. The phone screen is a canvas
  texture (`screen.ts`) that shows the real texts of the app's shield.
- **Pinned sections.** `src/sections/` uses a small Framer Motion kit (`kit.tsx`) for the sections
  that stay on screen while their steps change.
- **Every claim has a source.** `src/copy.ts` lists where each number comes from in the app and
  API code (180 s, 40 distinct words, 3 turns, at most 30 % Spanish, 15 minutes of use, and so on).

## Run it

```bash
npm ci
npm run dev        # http://localhost:4330
npm run build      # type check and production build into dist/
```

## Checks

The scripts in `scripts/` use Playwright from another local project and the system Chrome:

- `story-shots.cjs <out> <url> [d|m]` captures the story at fixed values of `t` and every pinned
  section, on desktop (1440×900) and phone (390×844), and prints console errors.
- `csp-serve.cjs dist <port>` serves the build with the production Content Security Policy.
- `perf.cjs` measures frame times with the CPU throttled.

## Deploy

A static nginx container (`Dockerfile`, `deploy/`) behind the server's Traefik, on the `edge`
network with a Let's Encrypt certificate. The image is built on the server from `git archive` of
this folder, run from the repository root:

```bash
SHA=$(git rev-parse --short HEAD)
git archive --format=tar.gz -o /tmp/umbral-landing.tgz HEAD:landing
scp /tmp/umbral-landing.tgz aitera-vps:/tmp/
ssh aitera-vps "cd ~/apps/umbral-web && rm -rf src && mkdir src && tar -xzf /tmp/umbral-landing.tgz -C src \
  && docker build -t ghcr.io/diegowritescode/umbral-landing:$SHA src \
  && sed -i 's/^SITE_IMAGE_TAG=.*/SITE_IMAGE_TAG=$SHA/' deploy/.env && cd deploy && docker compose up -d"
```

## Licence

All rights reserved.
