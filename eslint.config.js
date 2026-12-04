// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/*
 * The copy this app was made from had no ESLint of its own: the
 * monorepo lent it one. `npx expo lint` wrote the config above and
 * installed eslint-config-expo 58, whose React Compiler rules flag
 * twenty places in code that predates them and is pinned by the
 * architecture tests (the toll screen, the blocking hook, the review
 * screen). This app does not compile with React Compiler, so those
 * findings are kept visible as warnings rather than fixed blind in a
 * phase that only removes features. `import/namespace` is downgraded
 * for one false positive on expo-notifications' re-exported enum.
 */
module.exports = defineConfig([
  expoConfig,
  {
    // landing/ is the website, a separate npm project with its own build.
    ignores: ['dist/*', 'landing/**'],
  },
  {
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'import/namespace': 'warn',
    },
  },
]);
