# Umbral brand

**The threshold and the voice.** The mark is a doorway, an arch open at the bottom, with three bars
crossing it: the voice. Crossing a threshold by speaking is the whole product in one shape. Diego
adopted it on 3 December 2026 with the name, the palette and the tone
([ADR 0053](https://github.com/diegowritescode/umbral-backend/blob/main/docs/adr/0053-the-product-is-called-umbral-and-its-infrastructure-keeps-its-names.md)).
The design system is the artifact <https://claude.ai/artifact/HD7drUSjeskG4EVS8pVtG8>; where it and
this app disagree about a colour, [docs/SISTEMA.md](../docs/SISTEMA.md) records why.

## Files

| File | What for |
|---|---|
| `umbral-logo.svg` | The logo on a light ground: the tile with the mark, and the word in ink |
| `umbral-logo-dark.svg` | The logo on a dark ground: the word in linen |
| `umbral-logo-on-ultramar.svg` | The logo on ultramarine |
| `umbral-mark.svg`, `umbral-mark-dark.svg` | The mark alone, 64 × 64, for light and dark grounds |
| `umbral-word.svg` | The word alone, for when the mark is already on screen |
| `umbral-icon.svg` | The app icon: the mark at 58 % on an ultramarine square with round corners |
| `favicon.svg` | The mark, with inks that follow the browser's theme |
| `android-foreground.svg`, `android-background.svg`, `android-monochrome.svg` | The three layers of the Android adaptive icon, 1024 × 1024; the mark at 50 % fits the safe circle |
| `android-notification.svg` | The notification icon, 96 × 96, in white |

The PNGs the app ships in [`assets/`](../assets/) draw the same mark; the icon and the adaptive foreground use the same proportions as these files.

## Colour

- On a light ground: ultramarine `#2f4bd6` for the doorway, honey `#935508` for the voice.
- On ultramarine or a dark ground: white `#ffffff` or linen `#f7f4ee`, and light `#f5bf4f` for the voice.
- The app's background is linen `#f7f4ee`. Every value in [`tokens.ts`](../src/shared/ui/tokens.ts)
  was checked for contrast; the ones that failed were changed, not waived.

## Rules

- The files do not use `currentColor`: each one carries its own inks.
- The word is drawn as curves of Nunito 800, so no font is needed.
- Smallest sizes: the logo 20 px tall, the mark 16 px.
