import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Set VITE_DEBUG_BUILD=1 (or `mode=debug`) to ship a non-minified build that
  // preserves full React error messages (e.g. invariant #185) and warnings.
  const debugBuild =
    process.env.VITE_DEBUG_BUILD === "1" || mode === "debug";

  return {
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    define: debugBuild
      ? { "process.env.NODE_ENV": JSON.stringify("development") }
      : undefined,
    build: {
      minify: debugBuild ? false : "esbuild",
      sourcemap: debugBuild ? true : false,
    },
  };
});
