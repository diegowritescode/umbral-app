// Every word on the page, and where each figure comes from. Diego's rules: Colombian Spanish in
// plain words, no invented figures (examples say "ejemplo"), the honest state of the product.
//
// Sources (umbral-backend = languagelock-backend, umbral-app = languagelock-app):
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
// - The example mistakes are real lines from Diego's notebook (Repaso, 4 Dec 2026).

export const SITE_URL = "https://umbral.deviego.xyz";
export const AUTHOR_URL = "https://deviego.xyz";

export const HERO = {
  eyebrow: "Inglés hablado · para Android",
  title: ["Tres minutos de inglés", "*y entras.*"],
  body:
    "Umbral se pone en la puerta de las apps que te quitan el día. Cuando abres una, no se abre: empieza una llamada con un coach de voz, en inglés. Hablas tres minutos y tienes quince de uso.",
  primary: "Ver cómo funciona",
  secondary: "Las reglas del peaje",
  chips: ["180 s de tu voz", "15 minutos de uso", "Tú escoges qué apps"],
};

export const MOMENTS = [
  {
    n: "01",
    kicker: "El problema",
    title: "Entender inglés *no es hablarlo.*",
    text:
      "Quien hizo Umbral lee y escribe inglés todos los días en su trabajo. Hablarlo en una entrevista es otra cosa, y es lo que lo separa de un trabajo afuera. Practicar a diario no se sostiene con fuerza de voluntad: el celular siempre tiene algo más fácil.",
  },
  {
    n: "02",
    kicker: "El umbral",
    title: "Abres LinkedIn. *Te recibe una puerta.*",
    text:
      "Tú escoges qué apps llevan peaje. Cuando abres una, Umbral se pone encima: «Esta app está en pausa. Tres minutos de inglés y entras.» Nada dice «bloqueado». Siempre dice cómo se pasa.",
  },
  {
    n: "03",
    kicker: "La voz",
    title: "Hablas tres minutos. *El servidor cuenta.*",
    text:
      "Un coach te pregunta por tu día, tu trabajo o tus proyectos, y ves la conversación escrita mientras hablas. Cada minuto de tu voz llena una barra. El contador del teléfono no decide nada: decide el servidor.",
    fine: "Para pagar: 180 s de tu voz, 40 palabras distintas, 3 turnos y no más de 30 % de español.",
  },
  {
    n: "04",
    kicker: "Y cruzas",
    title: "Quince minutos. *De uso, no de reloj.*",
    text:
      "Con las tres barras llenas, el paso se abre. El tiempo solo corre mientras una app con peaje está abierta: si sales a los tres minutos, te quedan doce para después.",
  },
];

export const NAV = [
  { href: "#momento-1", label: "La historia" },
  { href: "#veredicto", label: "El peaje" },
  { href: "#nivel", label: "Tu nivel" },
  { href: "#cuaderno", label: "Cuaderno" },
  { href: "#estado", label: "Estado" },
];

// Example lines for the call on the phone and the transcript labels. They are examples.
export const CALL = {
  coach: "What are you working on right now?",
  you: "I'm building a landing page for my app. The hard part is the 3D scene.",
  coach2: "Nice. What part of the scene is the hardest?",
};

export const NOTEBOOK = [
  { said: "doesn't have experience", right: "don't have experience", why: "«Students» es plural: el verbo va en plural.", tag: "Concordancia" },
  { said: "the people non-technical", right: "non-technical people", why: "En inglés el adjetivo va antes del sustantivo.", tag: "Orden de las palabras" },
  { said: "is able to the people to understand", right: "is to help people understand", why: "Es un calco del español; en inglés se dice «help people understand».", tag: "Calco del español" },
];

export const DISCLAIMER =
  "Umbral es un proyecto personal. El nivel que muestra es una estimación de dos modelos de IA, no un examen oficial.";
