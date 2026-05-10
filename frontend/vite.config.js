import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Force Vite to respect exact file casing on Windows
    preserveSymlinks: true,
  },
  server: {
    port: 3000,
    // Serve /public folder — this is where deployments/localhost.json lives
    // Copy blockchain/deployments/localhost.json → frontend/public/deployments/localhost.json
    // after running deploy.js
  },
  build: {
    outDir: "dist",
  },
});