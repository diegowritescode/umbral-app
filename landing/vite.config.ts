import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// Fonts are never inlined as data: URLs, so the page works under a CSP without font-src data:.
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1000,
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
  },
});
