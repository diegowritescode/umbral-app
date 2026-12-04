# Umbral

Antes LanguageLock Coach. Desde el 3 dic 2026 se llama Umbral: el nombre,
el ícono, la paleta y el tono vienen de su sistema de diseño
(<https://claude.ai/artifact/HD7drUSjeskG4EVS8pVtG8>). El identificador
del paquete sigue siendo `xyz.deviego.languagelock`.

App de Android para una sola persona: bloquea las apps que escojas
hasta que hables inglés tres minutos. Expo 58, React Native y
expo-router; el bloqueo nativo va por `expo-screen-time`.

Nace como copia de la app móvil de AICFES. En esta fase (F0) se le
quitaron los módulos sociales y de examen —duelos, amigos, perfil
público, avatar, moderación, simulacro y contrarreloj— y se le cambió
la identidad. Lo que queda es el esqueleto que ya funcionaba: sesión,
peaje, bloqueo, entrenar, repaso, informe y recordatorio.

## Verificar

```sh
npx vitest run       # pruebas, incluidas las de arquitectura
npx tsc --noEmit     # tipos
npx expo lint        # lint
```

## Construir

Los builds se hacen con EAS (`npx eas-cli build --platform android`).
Nunca `npx expo prebuild` en local: `android/` e `ios/` se generan en
la nube desde `app.json`, y una copia vieja aquí pisaría esa
configuración en silencio.
