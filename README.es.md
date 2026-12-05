<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/umbral-mark-dark.svg" />
  <img src="brand/umbral-mark.svg" width="76" alt="Umbral" />
</picture>

# Umbral

**Habla y pasa.**

Una app de Android que mantiene cerradas las apps que escogiste hasta que hables inglés tres minutos
con un coach de voz en vivo. Cada peaje pagado abre quince minutos de uso; cuando se acaban, el
bloqueo vuelve.

[![Android](https://img.shields.io/badge/android-f4d--2026--12--04-1f7a4e)](https://github.com/diegowritescode/umbral-app/releases)
[![Pruebas](https://img.shields.io/badge/pruebas-649-2f4bd6)](src/)
[![Expo](https://img.shields.io/badge/Expo_SDK-58-000020)](package.json)
[![Decisiones](https://img.shields.io/badge/decisiones-57-935508)](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions)
[![Licencia](https://img.shields.io/badge/licencia-propietaria-555)](LICENSE)

[**Sitio web**](https://umbral.deviego.xyz) ·
[Descargar el APK](https://github.com/diegowritescode/umbral-app/releases) ·
[La API](https://github.com/diegowritescode/umbral-backend) ·
[Documentación](docs/README.md) ·
[Sistema de diseño](docs/SISTEMA.md) ·
[Read in English](README.md)

<img src="docs/assets/readme/hero-es.jpg" alt="La puerta de la escena 3D de la página, con sus tres barras de luz llenas tras pagar el peaje, junto a tres pantallas reales de Umbral: el escudo sobre una app bloqueada, la llamada con el coach y su transcripción en vivo, y el peaje cumplido con el botón que abre la app" width="100%" />

</div>

---

## Qué es esto

El inglés hablado es lo que separa a Diego de un trabajo en el exterior, y la fuerza de voluntad no
sostiene una práctica diaria. Así que Umbral le quita la decisión. Él escoge las apps que se llevan
su tiempo. Cuando abre una, no abre: abre una llamada con un coach de voz, en inglés, sobre su día,
su trabajo o sus proyectos. Tres minutos de su propia voz pagan el peaje y abren quince minutos de
uso en cada app bloqueada.

Está hecha para una persona y un teléfono, y nunca es un castigo. Nada en pantalla dice «bloqueado»
ni «fallaste». Lo que cierra el paso dice siempre cómo se pasa, y siempre hay una manera de pasar.

## Cómo funciona el peaje

```mermaid
flowchart LR
    A["Abres Instagram"] --> B{"¿Está en tu<br/>lista?"}
    B -->|no| Z((Abre))
    B -->|sí| C{"¿Hay red?"}
    C -->|sí| D["Una llamada con el coach<br/>en vivo, en inglés"]
    C -->|no| Q["10 preguntas<br/>+1 por error, hasta 14"]
    D -->|"no puedo hablar ahora"| Q
    D --> V{"El servidor cuenta:<br/>180 s de tu voz,<br/>40 palabras distintas,<br/>3 turnos, ≤ 30 % de español"}
    V -->|todavía no| D
    V -->|pagado| M["15 minutos de uso<br/>en cada app bloqueada"]
    Q --> M
    M --> Z
    B -.->|emergencia| E["5 minutos<br/>dos al día, registrados"]
    E -.-> Z
```

El teléfono muestra un contador, pero el contador no decide nada: los minutos se conceden con el
veredicto del servidor, que escucha los eventos de la propia llamada
([cómo decide la API](https://github.com/diegowritescode/umbral-backend/blob/main/README.es.md#qué-decide-el-veredicto)).
El tiempo solo corre mientras una app bloqueada está abierta, así que cerrar Instagram a los tres
minutos deja los otros doce.

## Qué te da

| Dónde | Qué hace |
|---|---|
| **El peaje** | Tapa una app bloqueada. Con red, una llamada con el coach; sin red, o si no puedes hablar ahora, diez preguntas. Salir sin pagar vuelve a bloquear y cuelga |
| **Inicio** | Una sola pregunta: ¿hablé hoy? Peajes pagados, segundos hablados, la racha, y las dos puertas: hablar con el coach o practicar con preguntas |
| **Hablar con el coach** | Llamadas de práctica que no son peaje, con la transcripción en vivo mientras hablas |
| **Mi ficha** | Tu escalón del 1 al 5, qué falta para moverte, qué estás practicando, tus metas y tu «sobre mí», y un escalón fijo si lo quieres |
| **Hoy más suave** | Un escalón menos y sin insistir en tus errores de siempre hasta la medianoche, para un día malo. El listón del peaje no cambia |
| **Repaso** | El cuaderno: lo que dijiste, cómo se decía, y cuándo vuelve |
| **Entrenar** | Ejercicios de inglés para trabajo técnico, en cinco áreas: gramática en contexto, vocabulario técnico, función comunicativa, calcos y falsos amigos, entrevista |
| **Informe** | El informe semanal: la API calcula cada número, el modelo escribe las palabras |
| **Emergencias** | Dos al día, de cinco minutos, siempre registradas, nunca cuentan como peaje pagado |

## Pantallas

<table>
  <tr>
    <td valign="top"><img src="docs/assets/readme/peaje-llamada.jpg" width="205" alt="El peaje como llamada: la pregunta del coach, la transcripción en vivo y la cuenta de segundos del servidor" /><br/><sub><b>El peaje es una llamada.</b> La barra es la cuenta que lleva el servidor de tu voz, no un reloj.</sub></td>
    <td valign="top"><img src="docs/assets/readme/peaje-cumplido.jpg" width="205" alt="«Peaje cumplido» y el botón que abre la app" /><br/><sub><b>Pagado.</b> Los minutos se conceden en cuanto el servidor aprueba.</sub></td>
    <td valign="top"><img src="docs/assets/readme/peaje-preguntas.jpg" width="205" alt="La puerta de preguntas: diez preguntas en vez de hablar" /><br/><sub><b>No puedo hablar ahora.</b> Diez preguntas, una más por error.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/inicio.jpg" width="205" alt="Inicio: peajes pagados hoy, segundos hablados y la racha" /><br/><sub><b>Inicio.</b> Si hablé hoy, en una tarjeta.</sub></td>
    <td valign="top"><img src="docs/assets/readme/ficha.jpg" width="205" alt="Mi ficha: el escalón y qué falta para subir" /><br/><sub><b>Mi ficha.</b> El nivel al que habla el coach, y por qué.</sub></td>
    <td valign="top"><img src="docs/assets/readme/repaso.jpg" width="205" alt="Repaso: el cuaderno de errores hablados" /><br/><sub><b>Repaso.</b> Lo que dijiste, y cómo se decía.</sub></td>
  </tr>
</table>

## En números

Medido en `main` en `9241ff3`, el 4 de diciembre de 2026.

- **649 pruebas que pasan y 5 omitidas**, en 68 archivos, con Vitest. Incluyen pruebas de
  arquitectura: un solo lugar concede minutos, lo que abres nunca sale del teléfono, no se pide
  administrador del dispositivo.
- **22 pantallas** y 17.897 líneas de TypeScript en `src/`, sin contar las pruebas.
- **12 features**, separadas por capa en `api`, `model`, `hooks` y `components`.
- **57 registros de decisión** en [la API](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions),
  compartidos por los dos repositorios.
- **11 APK** publicados, de `f0-2026-12-03` a `f4d-2026-12-04`.
- **0 claves** en la app: el SDP de la llamada va a la API, que habla con el proveedor.

## Tecnología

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

## Correrla

La llamada necesita `react-native-webrtc`, un módulo nativo, así que la app corre en un build de
desarrollo, no en Expo Go.

```sh
npm ci
npx expo start            # Metro en el puerto 8082, para el build de desarrollo
```

La compuerta, que corre en la máquina de desarrollo antes de cada merge (GitHub Actions está apagado
para esta cuenta):

```sh
npx vitest run            # 649 pruebas, incluidas las de arquitectura
npx tsc --noEmit          # tipos
npx expo lint             # lint
```

Los builds se hacen con EAS desde `eas.json`; todos los perfiles apuntan a
`https://languagelock-backend.deviego.xyz`. Nunca correr `npx expo prebuild` aquí: `android/` se
genera desde `app.json`, y una copia vieja local lo pisaría en silencio. Los APK se publican como
`Umbral-<fase>-<fecha>.apk` en la [página de releases](https://github.com/diegowritescode/umbral-app/releases).
El identificador del paquete sigue siendo `xyz.deviego.languagelock`, para que un APK nuevo actualice
la app instalada en vez de agregar una segunda ([ADR 0053](https://github.com/diegowritescode/umbral-backend/blob/main/docs/adr/0053-the-product-is-called-umbral-and-its-infrastructure-keeps-its-names.md)).

## Cómo está organizada

```
src/
  app/                un archivo por pantalla (expo-router), 22 en total
  features/
    voz/              la llamada: WebRTC, la cuenta del servidor, la transcripción en vivo
    offline/          la pantalla del peaje, el bloque de preguntas, las emergencias
    bloqueo/          el escudo nativo, los permisos, los saldos de desbloqueo
    ficha/            la ficha del aprendiz y «hoy más suave»
    repaso/           el cuaderno de errores
    informe/          el informe semanal
    ...               panel, sesion, tutoria, feedback, examen, recordatorio
  core/http/          el cliente de la API, reintentos, renovación de sesión
  shared/ui/          tokens de diseño, átomos, moléculas
  shared/arquitectura/ pruebas que sostienen la estructura
brand/                el logotipo, el símbolo y las capas del ícono, en SVG
landing/              el sitio web, umbral.deviego.xyz: un proyecto npm aparte (Vite, React, three.js)
```

El código, los nombres de archivo y los commits están en español, como el texto de la app. La
documentación es bilingüe.

## Documentación

El repositorio de la API es privado: sus enlaces de abajo solo abren para sus colaboradores.

| Quiero | Leer |
|---|---|
| Entender cómo funciona Umbral, de punta a punta | [Arquitectura](https://github.com/diegowritescode/umbral-backend/blob/main/docs/architecture.md), en la API (inglés) |
| Saber qué va dónde en esta app, y por qué | [ARQUITECTURA.md](ARQUITECTURA.md) |
| Comparar una pantalla con el sistema de diseño | [docs/SISTEMA.md](docs/SISTEMA.md) (inglés) |
| Saber por qué algo es como es | [Registros de decisión](https://github.com/diegowritescode/umbral-backend/blob/main/docs/README.md#decisions) |
| Saber qué se pidió, fase por fase | [El brief](https://github.com/diegowritescode/umbral-backend/blob/main/docs/BRIEF.md) |
| Trabajar en este código con un agente | [AGENTS.md](AGENTS.md) |

[`docs/`](docs/README.md) es el índice.

## Marca

El nombre es la palabra para el escalón de una puerta: **el umbral es lo que cruzas para entrar.**
Aquí se cruza hablando. También es el umbral entre dos idiomas.

El símbolo es esa puerta, un arco abierto por abajo, con tres barras que la cruzan: la voz. Sus
colores son ultramar `#2f4bd6` sobre un fondo de lino cálido `#f7f4ee`, con miel para la voz. Los
archivos están en [`brand/`](brand/README.md); los valores que usa la app están en
[`src/shared/ui/tokens.ts`](src/shared/ui/tokens.ts), cada uno medido por contraste.

<details>
<summary><b>Estado, pieza por pieza</b></summary>

Las fechas son las del merge del pull request, en UTC, y el APK que lo llevó.

| Pieza | Estado |
|---|---|
| F0 · Copia limpia de la app de AICFES, sin módulos sociales ni de examen | merge 2026-12-03 (#1); APK `f0-2026-12-03` |
| F1 · El peaje es una llamada en vivo por WebRTC | merge 2026-12-03 (#2); APK `f1-dev-2026-12-03`, `f1-2026-12-03` |
| F1 · Salir del peaje vuelve a bloquear y cuelga; los errores de la llamada se leen dentro de la tarjeta | merge 2026-12-03 (#3, #4); APK `f1b-2026-12-03` |
| F3 · La app habla de habilidades de inglés y niveles CEFR; diez preguntas cuando no puedes hablar | merge 2026-12-03 (#5, #6); APK `f3-2026-12-03` |
| F3 · La puerta de preguntas trae un bloque con red; la llamada sigue hasta que el servidor diga que está pagada | merge 2026-12-04 (#7, #8); APK `f3b`, `f3c` |
| F3 · El cuaderno de errores hablados en Repaso; Inicio cuenta los peajes pagados hoy | merge 2026-12-04 (#9, #10) |
| El nombre Umbral, su ícono, su paleta y su tono | merge 2026-12-04 (#11); APK `f3d-2026-12-04`, el primero llamado `Umbral-…apk` |
| F4.2 · Mi ficha, metas, escalón fijo, «hoy más suave» | merge 2026-12-04 (#12); APK `f4b-2026-12-04` (pre-release) |
| F4.3 · Entrenar abre en el nivel de tu escalón; Mi ficha cuenta tus respuestas de ese nivel | merge 2026-12-04 (#13); APK `f4c-2026-12-04` (pre-release) |
| F4.4 · «Mi semana» cuenta tus llamadas: minutos, peajes, cambios de escalón, errores; sin el ritmo del examen | merge 2026-12-04 (#15); APK `f4d-2026-12-04` (pre-release) |
| F2 · Bloqueo con accesibilidad | sin empezar |
| Google Play | no está previsto: la app es personal y se instala desde la página de releases |

</details>

## Licencia

**Todos los derechos reservados.** Ver [LICENSE](LICENSE). El repositorio es público para que se
pueda leer y revisar, y para que cualquiera instale el APK desde sus releases. Eso no da permiso
de reutilizar el código.
