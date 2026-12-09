// Import Vite's configuration helper for the React development server.
import { defineConfig } from "vite";

// Forward Trip Troop API requests to the Express backend.
// Nested routes for activities, members, and messages
// are also forwarded through the /trips proxy.
export default defineConfig({
  server: {
    proxy: {
      "/trips": "http://127.0.0.1:3000",
      "/activities": "http://127.0.0.1:3000",
    },
  },
});