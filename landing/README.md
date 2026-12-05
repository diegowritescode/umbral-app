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

## Two languages

`index.html` is the Spanish page and `en/index.html` the English one (`/en/`). Both load the same
bundle; `src/copy.ts` picks `copy.es.ts` or `copy.en.ts` from the page's `<html lang>`, so each
file carries its own title, description and preview image for crawlers. Every word on the page,
including the phone's screen in the 3D scene, lives in those two files.

## Checks

The scripts in `scripts/` use Playwright from another local project and the system Chrome:

- `layout-check.cjs <url> [out]` measures the layout at 13 screen sizes (phones, a phone held
  sideways, tablets, desktops) in both languages: nothing may collide (the bar, the titles, the
  drawings, the steps, the captions, the labels), leave the screen or scroll sideways. It prints
  the smallest scale the drawings needed and exits with 1 on any collision.
- `story-shots.cjs <out> <url> [d|m]` captures the story at fixed values of `t` and every pinned
  section, on desktop (1440×900) and phone (390×844), and prints console errors.
- `csp-serve.cjs dist <port>` serves the build with the production Content Security Policy.
- `perf.cjs` measures frame times with the CPU throttled.
- `preview-images.cjs <url>` makes the link previews (`public/og.jpg`, `public/og-en.jpg`) from a
  clean frame of the 3D scene, and the repository's social preview
  (`../docs/assets/social-preview.png`, uploaded by hand in GitHub's settings).
- `readme-hero.cjs <dev url>` makes the README's top image (`../docs/assets/readme/hero.jpg`, and
  `hero-es.jpg` for the Spanish README): the doorway with its bars lit, next to three real app
  screens. It needs the dev server, because it imports the page's modules to draw the lit bars
  from a wide camera.

## Small screens

A pinned scene stacks its title, its drawing and its steps in a column, and the drawing is scaled
to the room left between them (`Fit` in `src/sections/kit.tsx`). Every part of a drawing that
changes during the scene has a fixed slot, so its height, and therefore its scale, never changes
while scrolling. A phone held sideways has too little height for that, so the scenes lie flat
there, as with reduced motion.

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
