// The backend is already written. You don't edit this file during the demo —
// you make it happy by adding config in wrangler.toml. Each guard below points
// you to the next thing to add.

export interface Env {
  ASSETS: Fetcher;
  AI?: Ai; // undefined until you add the [ai] binding (STEP 2)
  AI_ENABLED?: string; // undefined until you add the [vars] flag (STEP 1)
}

const MODEL = "@cf/meta/llama-3.1-8b-instruct";

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    // The heading text shown at the top of the page.
    if (url.pathname === "/message") {
      return new Response("Ask the edge AI a question 🌍");
    }

    // The Q&A endpoint. It refuses to work until the config is complete.
    if (url.pathname === "/ai" && request.method === "POST") {
      // ── STAGE 1 ── Is the feature switched on? (a config variable)
      if (env.AI_ENABLED !== "true") {
        return Response.json(
          {
            error:
              'AI is switched off. In wrangler.toml add:\n\n[vars]\nAI_ENABLED = "true"\n\n…then restart the dev server.',
          },
          { status: 503 },
        );
      }

      // ── STAGE 2 ── Is the AI service actually bound to this Worker? (a binding)
      if (!env.AI) {
        return Response.json(
          {
            error:
              "The feature is on, but there is no AI binding. In wrangler.toml add:\n\n[ai]\nbinding = \"AI\"\n\n…then restart the dev server.",
          },
          { status: 500 },
        );
      }

      const { prompt } = (await request.json()) as { prompt: string };

      // ── STAGE 3 ── The real call. Works once you're logged in to Cloudflare.
      try {
        const result = await env.AI.run(MODEL, {
          messages: [
            { role: "system", content: "You are a helpful assistant. Keep responses concise." },
            { role: "user", content: prompt },
          ],
        });
        return Response.json(result);
      } catch {
        return Response.json(
          { error: "Couldn't reach Workers AI. Run `npx wrangler login`, then restart the dev server." },
          { status: 502 },
        );
      }
    }

    // Anything else: serve the static files in /public.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
