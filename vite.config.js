import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: "local-api",
      async configureServer(server) {
        Object.assign(
          process.env,
          loadEnv(mode, process.cwd(), ["ALUMNX_", "GEMINI_"]),
        );
        const { default: handler } = await import("./api/chat.js");
        server.middlewares.use("/api/chat", async (req, res) => {
          res.status = (c) => {
            res.statusCode = c;
            return res;
          };
          res.json = (data) => {
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(data));
          };
          let b = "";
          for await (const chunk of req) {
            b += chunk;
            if (b.length > 25000) return res.status(413).end();
          }
          try {
            req.body = JSON.parse(b);
          } catch {}
          await handler(req, res);
        });
      },
    },
  ],
}));
