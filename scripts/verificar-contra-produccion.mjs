/**
 * Do the schemas match what production sends?
 *
 * Unit tests stub fetch, so they prove the client handles a shape —
 * not that the shape is right. Only the server settles that, and
 * getting it wrong is how `expiresIn: z.number()` nearly shipped
 * against a field that holds "7d".
 *
 * Runs the panel and the bank inventory, and with
 * VERIFICAR_ENTRENAMIENTO=1 the training path too.
 */
import { z } from 'zod';

const API = 'https://languagelock-backend.deviego.xyz';

const area = z.enum(['MAT', 'LC', 'CN', 'SOC', 'ING']);
const letra = z.enum(['A', 'B', 'C', 'D']);
const itemGenerado = z.object({
  id: z.string(),
  area,
  dificultad: z.enum(['facil', 'media', 'alta']),
  plantilla: z.string(),
  contexto: z.string(),
  pregunta: z.string(),
  opciones: z.record(z.string(), z.string()),
  respuesta_correcta: letra,
  justificacion: z.string(),
  tags: z.array(z.string()),
  distractores: z.record(z.string(), z.string()).nullable().optional(),
  explicaciones: z.record(z.string(), z.string()).nullable().optional(),
  figura: z.unknown().nullable().optional(),
});

const sesionIniciada = z.object({ sessionId: z.string(), startedAt: z.string() });
const sesionCompletada = z.object({
  sessionId: z.string(),
  xpAwarded: z.number().optional(),
  xpDelta: z.number().optional(),
});
const respuestasGuardadas = z.object({
  inserted: z.number(),
  xpAdjusted: z.number().optional(),
});
const estadoTutoria = z.object({
  id: z.string(),
  mensajes: z.array(
    z.object({
      autor: z.enum(['estudiante', 'tutor']),
      contenido: z.string(),
      createdAt: z.string(),
    }),
  ),
  turnosUsados: z.number(),
  turnosRestantes: z.number(),
  esperaDefensa: z.boolean(),
});

const inventarioBanco = z.object({
  porArea: z.array(
    z.object({ area: z.string(), verificados: z.number(), paraExamenCompleto: z.number() }),
  ),
  total: z.number(),
  simulacroMaximo: z.number(),
});

const panel = z.object({
  streak: z.object({
    currentDays: z.number(),
    longestDays: z.number(),
    nextMilestoneDays: z.number(),
    lastStudyDate: z.string(),
  }),
  level: z.object({
    level: z.number(),
    totalXp: z.number(),
    currentXp: z.number(),
    nextLevelXp: z.number(),
  }),
  timeStudied: z.object({ weekMinutes: z.number(), lastSessionAt: z.string() }),
  missions: z.object({
    total: z.number(),
    completed: z.number(),
    items: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        status: z.string(),
        progress: z.number(),
        target: z.number(),
        xpReward: z.number(),
      }),
    ),
  }),
  areaProgress: z.array(z.object({ area, accuracy: z.number(), questions: z.number() })),
  suggestedChallenge: z
    .object({ title: z.string(), description: z.string(), xpReward: z.number() })
    .nullable()
    .optional(),
});

const errorDelDia = z
  .object({
    itemId: z.string(),
    area,
    pregunta: z.string(),
    contexto: z.string().nullable().optional(),
    motivo: z.string(),
    resueltoHoy: z.boolean(),
  })
  .nullable();

let fallos = 0;

function comprobar(nombre, esquema, valor) {
  const r = esquema.safeParse(valor);
  if (r.success) {
    console.log(`  ✓ ${nombre}`);
  } else {
    fallos += 1;
    console.log(`  ✗ ${nombre}`);
    for (const i of r.error.issues) {
      console.log(`      ${i.path.join('.')}: ${i.message}`);
    }
  }
  return r.success ? r.data : null;
}

async function llamar(ruta, token, opciones = {}) {
  const r = await fetch(`${API}${ruta}`, {
    method: opciones.metodo ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  const cuerpo = await r.json().catch(() => null);
  /* `data: null` is a real answer — "no question for you today" — so
     `??` would swallow it and hand back the envelope instead. Checking
     for the key is what tells an absent field from a null one. */
  if (cuerpo && 'data' in cuerpo) return cuerpo.data;
  if (cuerpo && 'items' in cuerpo) return cuerpo.items;
  return cuerpo;
}

const email = `verif-fase1-${Date.now()}@languagelock.dev`;
const password = `Verif${Math.random().toString(36).slice(2, 10)}Aa1!`;

console.log('\n— sesión —');
const auth = await llamar('/api/auth/register', null, {
  metodo: 'POST',
  cuerpo: { email, password },
});
const token = auth?.token;
console.log(token ? '  ✓ registro' : '  ✗ registro');

console.log('\n— inventario del banco —');
comprobar('inventarioBanco', inventarioBanco, await llamar('/api/items/bank/stats', token));

console.log('\n— panel —');
comprobar('panel', panel, await llamar('/api/dashboard', token));
comprobar('errorDelDia', errorDelDia, await llamar('/api/error-del-dia', token));

/* The training path: generating an item, recording a session, saving
   answers, and opening a tutoring thread. Costs a generation, so it
   runs only with VERIFICAR_ENTRENAMIENTO=1. */
if (process.env.VERIFICAR_ENTRENAMIENTO === '1') {
  console.log('\n— entrenamiento —');

  const generados = await llamar('/api/items/generate', token, {
    metodo: 'POST',
    cuerpo: { area: 'MAT', dificultad: 'media', n: 1 },
  });
  const item = comprobar('itemGenerado', z.array(itemGenerado), generados)?.[0];

  const sesion = comprobar(
    'sesionIniciada',
    sesionIniciada,
    await llamar('/api/study-sessions/start', token, {
      metodo: 'POST',
      cuerpo: { mode: 'generacion_libre', area: 'MAT', startedAt: new Date().toISOString() },
    }),
  );

  if (sesion && item) {
    comprobar(
      'respuestasGuardadas',
      respuestasGuardadas,
      await llamar('/api/answers', token, {
        metodo: 'POST',
        cuerpo: [
          {
            sessionId: sesion.sessionId,
            questionIndex: 0,
            area: 'MAT',
            dificultad: 'media',
            selectedAnswer: 'A',
            isCorrect: false,
            itemId: item.id,
            tiempoMs: 4200,
          },
        ],
      }),
    );

    comprobar(
      'sesionCompletada',
      sesionCompletada,
      await llamar(`/api/study-sessions/${sesion.sessionId}/complete`, token, {
        metodo: 'POST',
        cuerpo: {
          endedAt: new Date().toISOString(),
          durationSeconds: 42,
          totalQuestions: 1,
          correctQuestions: 0,
          areaBreakdown: { MAT: { correct: 0, total: 1 } },
        },
      }),
    );

    const hilo = comprobar(
      'estadoTutoria',
      estadoTutoria,
      await llamar(`/api/tutoria/${item.id}/abrir`, token, {
        metodo: 'POST',
        cuerpo: { opcionElegida: 'A' },
      }),
    );

    if (hilo) {
      const texto = JSON.stringify(hilo);
      const guarda = !texto.includes(`"${item.respuesta_correcta}" es la correcta`);
      console.log(
        guarda
          ? '  ✓ la apertura de la tutoría no entrega la letra'
          : '  ✗ la tutoría reveló la respuesta',
      );
      if (!guarda) fallos += 1;
    }
  }
}

console.log(fallos === 0 ? '\nTodos los esquemas coinciden.' : `\n${fallos} esquema(s) no coinciden.`);
process.exit(fallos === 0 ? 0 : 1);
