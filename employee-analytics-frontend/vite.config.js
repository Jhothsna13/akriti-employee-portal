
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const frappeProxy = {
  target: "http://analytics.local:8000",
  changeOrigin: true,
  headers: {
    Host: "analytics.local",
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": frappeProxy,
      "/login": frappeProxy,
      "/assets/frappe": frappeProxy,
    },
  },
});
