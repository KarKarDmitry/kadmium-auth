import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  server: {
    port: 4000,
    host: "0.0.0.0",
    allowedHosts: ["auth.mettem.local"],
  },
  preview: {
    port: 4000,
    host: "0.0.0.0",
  },
});
