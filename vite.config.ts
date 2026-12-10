import fs from "fs"
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, type UserConfig } from "vite"

const buildTimeDefines = {
  SENTRY_DSN: JSON.stringify(process.env.SENTRY_DSN ?? ""),
}

export default defineConfig(({ mode }) => {
  if (mode === "main") {
    return defineMainConfig()
  }
  if (mode === "renderer") {
    return defineRendererConfig()
  }
  throw new Error(`Unsupported Vite config mode: ${mode}`)
})

function readUpdateServerUrl(): string {
  const conf = JSON.parse(fs.readFileSync(path.resolve(__dirname, "mobrowser.conf.json"), "utf8"))
  return typeof conf.app?.updateServerUrl === "string" ? conf.app.updateServerUrl : ""
}

function defineMainConfig(): UserConfig {
  return {
    root: path.resolve(__dirname, "./src/main"),
    define: {
      ...buildTimeDefines,
      // The runtime API does not expose the update server, so bake it in from mobrowser.conf.json.
      __UPDATE_SERVER_URL__: JSON.stringify(readUpdateServerUrl()),
    },
    build: {
      target: "esnext",
      outDir: path.resolve(__dirname, "./out/main"),
      emptyOutDir: true,
      sourcemap: true,
      lib: {
        entry: path.resolve(__dirname, "./src/main/index.ts"),
        formats: ["es"],
        fileName: () => "index.js",
      },
    },
    resolve: {
      conditions: ["node"],
      alias: {
        "@": path.resolve(__dirname, "./src/main"),
      },
    },
    server: {
      forwardConsole: {
        unhandledErrors: true,
        logLevels: ['warn', 'error', 'log'],
      },
    },
  }
}


function defineRendererConfig(): UserConfig {
  return {
    root: path.resolve(__dirname, "./src/renderer"),
    define: buildTimeDefines,
    plugins: [react()],
    build: {
      outDir: path.resolve(__dirname, "./out/renderer"),
      emptyOutDir: true,
      sourcemap: true,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src/renderer"),
      },
    },
    server: {
      forwardConsole: {
        unhandledErrors: true,
        logLevels: ['warn', 'error', 'log'],
      },
    },
  }
}
