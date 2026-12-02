// Import Vite's configuration helper for the React development server.
import { defineConfig } from "vite";

// Forward product requests to the existing Express server during development.
// The React code can request /products from the same address as its page.
// Vite forwards that request to http://127.0.0.1:3000/products.
export default defineConfig({
  server: {
    proxy: {
      "/products": "http://127.0.0.1:3000",
      "/reviews": "http://127.0.0.1:3000",
    },
  },
});
