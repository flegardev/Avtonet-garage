import { defineConfig } from "vite";
export default defineConfig({
  build: {
    target: "chrome116",
    rollupOptions: { input: ["popup.html", "sidepanel.html"] },
  },
});
