// Import Vite's configuration helper for the React development server.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Forward product requests to the existing Express server during development.
// The React code can request /products from the same address as its page.
// Vite forwards that request to http://127.0.0.1:3000/products.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/activities": "http://127.0.0.1:3000",
      "/counters": "http://127.0.0.1:3000",
      "/members": "http://127.0.0.1:3000",
      "/messages": "http://127.0.0.1:3000",
      "/trips": "http://127.0.0.1:3000",
    },
  },
});
