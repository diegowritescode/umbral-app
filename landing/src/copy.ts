// Every word on the page, in two languages, and where each figure comes from. Diego's rules:
// plain words, no invented figures (examples say so), the honest state of the product.
//
// Sources (umbral-backend = languagelock-backend, umbral-app = this repository):
// - 180 s of voice, 40 distinct words, 3 turns, at most 30 % Spanish: umbral-backend .env.example
//   (VOZ_SEGUNDOS_OBJETIVO, VOZ_MIN_PALABRAS_DISTINTAS, VOZ_MIN_TURNOS, VOZ_MAX_PORCENTAJE_ESPANOL)
//   and src/voz/model/metricas.ts (the verdict).
// - 15 minutes of use per blocked app: MINUTOS_LIBERADOS in src/voz/voz.service.ts and
//   MINUTOS_DESBLOQUEO in umbral-app src/features/offline/model/peaje.ts.
// - 10 questions, one more per mistake, at most 14; 4 s on the explanation: umbral-app
//   src/features/offline/model/costoDelError.ts (BASE, RECARGO_POR_FALLO, TECHO, SEGUNDOS_DE_LECTURA).
// - Two emergencies a day, five minutes each: umbral-app src/features/offline/model/emergencia.ts.
// - The shield's words: umbral-app src/features/bloqueo/model/escudo.ts.
// - The rubric: five criteria, quotes checked against the transcript, two evaluators, the lower
//   level shown: umbral-backend docs/adr/0062. The eval: docs/evals/rubrica-habla-2026-12-04.md
//   (26 hand-written cases; 100 % within one level; 42 % exact; bias +0.35).
// - The notebook comes back at 1, 3, 7, 14 and 30 days: INTERVALOS_DIAS in src/cuaderno/model/errores.ts.
// - App usage never leaves the phone: umbral-app src/features/bloqueo/model/el-uso-no-viaja.test.ts.
// - Accounts: registration is closed to an allow-list (umbral-backend ADR 0044).
// - The example mistakes are real lines from Diego's notebook (Repaso, 4 Dec 2026).
//
// The language comes from the page: index.html is Spanish, en/index.html is English. Both load
// the same bundle, so a crawler reading either file finds its own title and preview.
import { en } from "./copy.en";
import { es } from "./copy.es";

export const REPO_URL = "https://github.com/diegowritescode/umbral-app";
export const RELEASES_URL = `${REPO_URL}/releases/latest`;

export type Moment = { n: string; kicker: string; title: string; text: string; fine?: string };
export type StepCopy = { title: string; tag: string; body: string };
export type Copy = {
  lang: "es" | "en";
  other: { href: string; short: string; label: string; lang: "es" | "en" };
  nav: { home: string; sections: string; links: { href: string; label: string }[]; call: string; download: string; downloadShort: string };
  hero: { eyebrow: string; title: [string, string]; body: string; primary: string; secondary: string; chips: string[]; cue: string };
  story: string;
  moments: Moment[];
  labels: { notes: [string, string][]; countOf: string; countSub: string; checks: string[]; example: string; freeSub: string };
  screen: {
    clock: string;
    day: string;
    apps: [string, string, string];
    shieldTitle: string;
    shieldSub: string;
    shieldCta: string;
    shieldMore: string;
    conversation: string;
    ofSpeaking: string;
    left: (s: number) => string;
    paidLine: string;
    listening: string;
    hangUp: string;
    answer: string;
    finish: string;
    use: (mmss: string) => string;
    coach: string;
    you: string;
  };
  call: { coach: string; you: string; coach2: string; you2: string };
  veredicto: { label: string; eyebrow: string; title: string; lede: string; steps: StepCopy[]; meters: [string, string, string, string]; zone: string; note: string };
  preguntas: {
    label: string;
    eyebrow: string;
    title: string;
    lede: string;
    steps: StepCopy[];
    area: string;
    n: string;
    context: string;
    hint: string;
    whyTitle: string;
    why: string;
    hold: (s: number) => string;
    ready: string;
    counter: (n: number, total: number) => string;
    doneSub: string;
  };
  nivel: {
    label: string;
    eyebrow: string;
    title: string;
    lede: string;
    steps: StepCopy[];
    transcript: string;
    coach: string;
    you: string;
    rows: [string, string, string, string, string];
    levelLabel: string;
    levelName: string;
    quoteFor: string;
    fake: string;
    fakeNote: string;
    agree: string;
    evals: [string, string][];
  };
  cuaderno: { label: string; eyebrow: string; title: string; lede: string; said: string; entries: { said: string; right: string; why: string; tag: string }[]; returns: string; day: string; days: string; note: string };
  reglas: { label: string; eyebrow: string; title: string; rules: { t: string; d: string }[] };
  estado: { label: string; eyebrow: string; title: string; lede: string; items: { kind: "ok" | "no"; t: string }[] };
  cierre: { label: string; eyebrow: string; title: string; text: string; download: string; back: string; fine: string };
  foot: { place: string; code: string; disclaimer: string };
};

const lang = typeof document !== "undefined" && document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "es";
export const T: Copy = lang === "en" ? en : es;
