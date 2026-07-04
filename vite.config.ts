import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

import { geminiProxy } from "./vite-plugins/gemini-proxy";

// Vite is our dev server + production bundler.
export default defineConfig(({ mode }) => {
  // Load ALL env vars (empty prefix ""), including server-only ones like
  // GEMINI_API_KEY. Vite only exposes VITE_-prefixed vars to the browser, so
  // GEMINI_API_KEY stays server-side even though we read it here.
  const env = loadEnv(mode, process.cwd(), "");

  return {
    // geminiProxy adds the dev-only POST /api/generate endpoint.
    plugins: [react(), geminiProxy(env)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      // Guarantee a single copy of React across the app and all component
      // libraries (Radix, etc.). Prevents the "Invalid hook call" error that
      // duplicate React copies cause.
      dedupe: ["react", "react-dom"],
    },
    server: {
      port: 5173,
    },
  };
});
