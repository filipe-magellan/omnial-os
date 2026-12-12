/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Shared design tokens and tr-* styles live in packages/design.
    alias: { "@trinity/design": fileURLToPath(new URL("../../packages/design", import.meta.url)) },
  },
  server: { fs: { allow: ["../.."] } },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
