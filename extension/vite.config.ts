import { defineConfig } from "vite";
export default defineConfig({
  build: {
    target: "chrome116",
    modulePreload: false,
    rollupOptions: {
      input: ["popup.html", "workspace.html", "sidepanel.html"],
    },
  },
});
