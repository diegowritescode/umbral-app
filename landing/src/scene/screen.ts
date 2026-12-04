// The phone's screen, drawn on a canvas and used as a texture. It only redraws when what it shows
// changes. The shield's words and the call screen copy the app (escudo.ts, PeajePorVoz); the
// conversation is an example. Every box is measured from its own text, so nothing overlaps.
import { CanvasTexture, SRGBColorSpace } from "three";
import { CALL } from "../copy";
import { APPS, C } from "./palette";
import type { Screen } from "./timeline";

export const SW = 540;
export const SH = 1140;

const display = (w: number, s: number) => `${w} ${s}px "Nunito Variable", "Nunito", "Avenir Next", system-ui, sans-serif`;
const body = (w: number, s: number) => `${w} ${s}px "Inter Variable", "Inter", "Helvetica Neue", Arial, sans-serif`;
const mono = (w: number, s: number) => `${w} ${s}px "JetBrains Mono Variable", ui-monospace, Menlo, monospace`;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function makeScreen() {
  const canvas = document.createElement("canvas");
  canvas.width = SW;
  canvas.height = SH;
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  let lastKey = "";

  function statusBar(color: string) {
    ctx.fillStyle = color;
    ctx.font = body(600, 24);
    ctx.textAlign = "left";
    ctx.fillText("7:42", 40, 56);
    ctx.fillRect(SW - 128, 40, 7, 16);
    ctx.fillRect(SW - 117, 34, 7, 22);
    ctx.fillRect(SW - 106, 28, 7, 28);
    rr(ctx, SW - 86, 31, 44, 23, 6);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillRect(SW - 82, 35, 28, 15);
  }

  function tile(x: number, y: number, s: number, color: string) {
    rr(ctx, x, y, s, s, s * 0.26);
    ctx.fillStyle = color;
    ctx.fill();
    // A soft highlight, so a plain colour reads as an icon.
    const g = ctx.createLinearGradient(x, y, x, y + s);
    g.addColorStop(0, "rgba(255,255,255,0.28)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fill();
  }

  function home(s: Extract<Screen, { kind: "home" }>) {
    const g = ctx.createLinearGradient(0, 0, 0, SH);
    g.addColorStop(0, "#d9dff7");
    g.addColorStop(1, "#f3ead9");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SW, SH);
    statusBar(C.ink);
    ctx.textAlign = "center";
    ctx.fillStyle = C.ink;
    ctx.font = display(800, 120);
    ctx.fillText("7:42", SW / 2, 250);
    ctx.font = body(500, 26);
    ctx.fillStyle = C.muted;
    ctx.fillText("jueves, por la noche", SW / 2, 296);
    // Four columns of apps; LinkedIn is the one with the badge and the tap.
    const size = 96;
    const gap = (SW - 4 * size) / 5;
    const names = [APPS[0], APPS[1], APPS[2], APPS[3], { name: "Correo", color: "#8a8fa3" }, { name: "Mapas", color: "#5aa36a" }, { name: "Notas", color: "#e2b44a" }, APPS[4]];
    names.forEach((app, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = gap + col * (size + gap);
      const y = 520 + row * 170;
      const pressed = i === 0 ? s.tap : 0;
      ctx.save();
      const k = 1 - 0.1 * Math.sin(pressed * Math.PI);
      ctx.translate(x + size / 2, y + size / 2);
      ctx.scale(k, k);
      ctx.translate(-(x + size / 2), -(y + size / 2));
      tile(x, y, size, app.color);
      ctx.restore();
      ctx.fillStyle = C.ink;
      ctx.font = body(500, 21);
      ctx.textAlign = "center";
      ctx.fillText(app.name, x + size / 2, y + size + 32);
      if (i === 0 && s.badge > 0) {
        ctx.beginPath();
        ctx.arc(x + size - 4, y + 4, 22, 0, Math.PI * 2);
        ctx.fillStyle = "#d63b3b";
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = body(700, 22);
        ctx.fillText(String(s.badge), x + size - 4, y + 12);
      }
    });
    if (s.tap > 0 && s.tap < 1) {
      // The finger's touch on LinkedIn.
      ctx.beginPath();
      ctx.arc(gap + size / 2, 520 + size / 2, 30 + 70 * s.tap, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(47,75,214,${(0.35 * (1 - s.tap)).toFixed(3)})`;
      ctx.fill();
    }
    rr(ctx, SW / 2 - 70, SH - 34, 140, 8, 4);
    ctx.fillStyle = "rgba(28,26,31,0.35)";
    ctx.fill();
  }

  function shield(s: Extract<Screen, { kind: "shield" }>) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SW, SH);
    statusBar(C.ink);
    const size = 150;
    tile(SW / 2 - size / 2, 360, size, APPS[0].color);
    ctx.textAlign = "center";
    ctx.fillStyle = C.ink;
    ctx.font = display(800, 44);
    ctx.fillText("Esta app está en pausa", SW / 2, 600);
    ctx.font = body(400, 27);
    ctx.fillStyle = C.muted;
    ctx.fillText("Tres minutos de inglés y entras.", SW / 2, 650);
    const press = Math.sin(s.press * Math.PI);
    rr(ctx, 30, 720, SW - 60, 96, 48);
    ctx.fillStyle = press > 0.05 ? C.acentoDark : C.acento;
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = body(650, 30);
    ctx.fillText("Hablar en inglés", SW / 2, 779);
    ctx.fillStyle = C.acento;
    ctx.font = body(550, 27);
    ctx.fillText("Ver opciones", SW / 2, 885);
    rr(ctx, SW / 2 - 70, SH - 34, 140, 8, 4);
    ctx.fillStyle = "rgba(28,26,31,0.35)";
    ctx.fill();
  }

  function bubble(y: number, who: string, text: string, strong: boolean, maxLines = 4) {
    ctx.textAlign = "left";
    ctx.font = mono(600, 17);
    ctx.fillStyle = C.muted;
    ctx.fillText(who, 52, y);
    ctx.font = strong ? body(650, 25) : body(400, 24);
    ctx.fillStyle = strong ? C.ink : C.muted;
    const lines = wrap(ctx, text, SW - 104).slice(0, maxLines);
    lines.forEach((l, i) => ctx.fillText(l, 52, y + 36 + i * 33));
    return y + 36 + lines.length * 33 + 18;
  }

  function callFrame(seconds: number, done: boolean) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SW, SH);
    statusBar(C.ink);
    ctx.textAlign = "left";
    ctx.font = mono(600, 18);
    ctx.fillStyle = C.muted;
    ctx.fillText("CONVERSACIÓN", 30, 120);
    ctx.font = display(900, 86);
    ctx.fillStyle = C.ink;
    const n = String(seconds);
    ctx.fillText(n, 30, 214);
    const nw = ctx.measureText(n).width;
    ctx.font = body(700, 20);
    ctx.fillText("DE 180 S HABLANDO", 30 + nw + 14, 206);
    rr(ctx, 30, 240, SW - 60, 12, 6);
    ctx.fillStyle = "#e6e0d4";
    ctx.fill();
    rr(ctx, 30, 240, Math.max(12, (SW - 60) * Math.min(1, seconds / 180)), 12, 6);
    ctx.fillStyle = C.acento;
    ctx.fill();
    ctx.font = body(500, 21);
    ctx.fillStyle = C.muted;
    ctx.fillText(done ? "Peaje cumplido. Sigue hablando si quieres, o termina." : `Te faltan ${180 - seconds} s hablando`, 30, 290);
    // The conversation card.
    rr(ctx, 30, 320, SW - 60, 560, 30);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }

  function call(s: Extract<Screen, { kind: "call" }>) {
    callFrame(s.seconds, false);
    let y = 372;
    y = bubble(y, "COACH", CALL.coach, true, 2);
    if (s.lines >= 1) y = bubble(y, "TÚ", CALL.you, false, 4);
    if (s.lines >= 2) bubble(y, "COACH", CALL.coach2, true, 3);
    if (s.lines < 1) {
      ctx.textAlign = "center";
      ctx.font = body(500, 22);
      ctx.fillStyle = C.muted;
      ctx.fillText("Te escucho…", SW / 2, 720);
    }
    rr(ctx, 30, 912, SW - 60, 90, 45);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#cfc7b8";
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = body(650, 27);
    ctx.fillStyle = C.acentoDark;
    ctx.fillText("Colgar", SW / 2, 967);
    ctx.font = body(600, 24);
    ctx.fillStyle = C.muted;
    ctx.fillText("Responder preguntas", SW / 2, 1062);
  }

  function paid(s: Extract<Screen, { kind: "paid" }>) {
    callFrame(180, true);
    let y = 372;
    y = bubble(y, "COACH", CALL.coach2, true, 2);
    bubble(y, "TÚ", "The camera has to cross the doorway without hitting the bars.", false, 4);
    const press = Math.sin(s.press * Math.PI);
    rr(ctx, 30, 912, SW - 60, 90, 45);
    ctx.fillStyle = press > 0.05 ? "#17603d" : C.ganado;
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = body(650, 27);
    ctx.fillStyle = "#fff";
    ctx.fillText("Terminar y abrir la app", SW / 2, 967);
  }

  function open(s: Extract<Screen, { kind: "open" }>) {
    ctx.fillStyle = "#eef1f6";
    ctx.fillRect(0, 0, SW, SH);
    statusBar(C.ink);
    // A feed, drawn as placeholders: it is any app, not a real one.
    ctx.fillStyle = APPS[0].color;
    ctx.fillRect(0, 80, SW, 90);
    for (let i = 0; i < 3; i++) {
      const y = 200 + i * 290;
      rr(ctx, 24, y, SW - 48, 266, 22);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(70, y + 50, 26, 0, Math.PI * 2);
      ctx.fillStyle = "#d4d9e4";
      ctx.fill();
      ctx.fillStyle = "#dfe3ec";
      rr(ctx, 110, y + 32, 220, 16, 8);
      ctx.fill();
      rr(ctx, 110, y + 58, 140, 14, 7);
      ctx.fill();
      rr(ctx, 46, y + 100, SW - 92, 140, 14);
      ctx.fillStyle = "#e9ecf3";
      ctx.fill();
    }
    // The time left, as the app shows it: use, not clock.
    const label = `${mmss(s.seconds)} de uso`;
    ctx.font = body(700, 26);
    const w = ctx.measureText(label).width + 56;
    rr(ctx, SW / 2 - w / 2, 108, w, 52, 26);
    ctx.fillStyle = "rgba(28,26,31,0.86)";
    ctx.fill();
    ctx.fillStyle = C.luz;
    ctx.beginPath();
    ctx.arc(SW / 2 - w / 2 + 26, 134, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText(label, SW / 2 + 10, 143);
  }

  function draw(s: Screen) {
    const key = JSON.stringify(s);
    if (key === lastKey) return;
    lastKey = key;
    ctx.save();
    if (s.kind === "home") home(s);
    else if (s.kind === "shield") shield(s);
    else if (s.kind === "call") call(s);
    else if (s.kind === "paid") paid(s);
    else open(s);
    ctx.restore();
    texture.needsUpdate = true;
  }

  return { texture, draw };
}
