import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";
import { readFileSync, writeFileSync } from "node:fs";

// Ownership note: the SDK emits JavaScript in a .ts file. Restore only helper
// annotations erased by its bundler so Cloud can check the generated module.
// The SDK still owns generation; no auth, query or handler behavior changes.
function checkedMcpPlugin() {
  const plugin = mcpPlugin();
  let generatedFile = path.resolve("supabase/functions/mcp/index.ts");
  const restoreTypes = () => {
    const original = readFileSync(generatedFile, "utf8");
    const typed = original
      .replace('import { auth, defineMcp }', 'import { auth, defineMcp, type ToolContext, type ToolHandlerResult }')
      .replace('function runtimeEnv(name) {', 'function runtimeEnv(name: string): string | undefined {')
      .replace('const runtime = globalThis;', 'const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };')
      .replace('function configuredEnv(names) {', 'function configuredEnv(names: readonly string[]): string | undefined {')
      .replace('function supabaseForUser(ctx) {', 'function supabaseForUser(ctx: ToolContext) {')
      .replace('function notAuthenticated() {', 'function notAuthenticated(): ToolHandlerResult {')
      .replace('function toolError(message) {', 'function toolError(message: string): ToolHandlerResult {')
      .replace('function jsonResult(payload) {', 'function jsonResult(payload: Record<string, unknown>): ToolHandlerResult {')
      .replace('var currency = (value) =>', 'var currency = (value: unknown) =>');
    if (typed !== original) writeFileSync(generatedFile, typed);
  };
  const resolved = plugin.configResolved;
  const start = plugin.buildStart;
  return {
    ...plugin,
    async configResolved(config: import("vite").ResolvedConfig) {
      generatedFile = path.resolve(config.root, "supabase/functions/mcp/index.ts");
      if (typeof resolved === "function") await resolved.call(this, config);
      restoreTypes();
    },
    async buildStart(options: import("rollup").NormalizedInputOptions) {
      if (typeof start === "function") await start.call(this, options);
      restoreTypes();
    },
    configureServer(server: import("vite").ViteDevServer) {
      if (typeof plugin.configureServer === "function") plugin.configureServer.call(this, server);
      const onGenerated = (file: string) => { if (path.resolve(file) === generatedFile) restoreTypes(); };
      server.watcher.on("change", onGenerated);
      server.watcher.once("close", () => server.watcher.off("change", onGenerated));
    },
  } satisfies import("vite").Plugin;
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png", "robots.txt"],
      manifest: {
        name: "Dabu",
        short_name: "Dabu",
        description: "Community finance for stokvels, burial societies and funeral collections",
        theme_color: "#0F172A",
        background_color: "#0F172A",
        display: "standalone",
        orientation: "portrait",
        start_url: "/app",
        icons: [
          { src: "/favicon.png", sizes: "64x64", type: "image/png" },
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },

      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/, /^\/\.lovable\/oauth/],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // 4 MB
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            // Never cache Storage objects (payment proofs can be multiple MB
            // each and used to fill up device storage / trigger low-memory
            // warnings). Always go straight to the network.
            urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/.*/i,
            handler: "NetworkOnly",
          },
          {
            // Small JSON API responses only.
            urlPattern: /^https:\/\/.*\.supabase\.co\/(rest|auth)\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-cache",
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60, // 1 hour
                purgeOnQuotaError: true,
              },
            },
          },
        ],
      },
    }),
    checkedMcpPlugin(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
