import { serve } from "bun";
import path from "path";

const IS_PROD = process.env.NODE_ENV === "production";
const API_TOKEN = process.env.AGENDOR_API_TOKEN || "c2f42118-85e5-43a8-b7db-a80f329e5363";

// In production, we serve from 'dist', in development from 'src'
const publicDir = IS_PROD ? path.resolve("dist") : path.resolve("src");

const server = serve({
  async fetch(req) {
    const url = new URL(req.url);

    // 1. Handle API requests
    if (url.pathname.startsWith("/api/")) {
      // 1.1 Custom Login route
      if (url.pathname === "/api/login" && req.method === "POST") {
        try {
          const body = await req.json();
          const { username, password } = body;

          const expectedUser = process.env.BUN_PUBLIC_LOGIN_USER || "admin";
          const expectedPass = process.env.BUN_PUBLIC_LOGIN_PASSWORD || "admin123";

          if (username === expectedUser && password === expectedPass) {
            return new Response(JSON.stringify({ success: true, token: "authenticated" }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          } else {
            return new Response(JSON.stringify({ success: false, error: "Usuário ou senha inválidos" }), {
              status: 401,
              headers: { "Content-Type": "application/json" },
            });
          }
        } catch (e) {
          return new Response(JSON.stringify({ error: "Corpo da requisição inválido" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }
      }

      // 1.2 Agendor API Proxy
      const targetPath = url.pathname.replace("/api", "");
      const targetUrl = `https://api.agendor.com.br/v3${targetPath}${url.search}`;
      
      try {
        const response = await fetch(targetUrl, {
          method: req.method,
          headers: {
            Authorization: `Token ${API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: req.body,
        });

        const json = await response.json();
        return new Response(JSON.stringify(json), {
          status: response.status,
          headers: { "Content-Type": "application/json" },
        });
      } catch (error) {
        console.error("API proxy error:", error);
        return new Response(JSON.stringify({ error: "API proxy failed" }), { 
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // 2. Try to serve static files from publicDir
    const filePath = path.join(publicDir, url.pathname);
    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file);
    }

    // 3. Fallback to index.html for SPA routing
    const indexFile = Bun.file(path.join(publicDir, "index.html"));
    if (await indexFile.exists()) {
      return new Response(indexFile);
    }

    return new Response("Not Found", { status: 404 });
  },

  development: !IS_PROD && {
    hmr: true,
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url} (Mode: ${IS_PROD ? "production" : "development"})`);
