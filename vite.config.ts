import pkg from "./package.json" with { type: "json" };
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  define: { __VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), tailwindcss()],
  base: process.env.VITE_BASE || "/boardly/",
});
