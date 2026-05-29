// The backend is already written. You don't edit this file during the demo —
// you make it happy by adding config in wrangler.toml. Each guard below points
// you to the next thing to add.

export interface Env {
  ASSETS: Fetcher;
  AI?: Ai; // undefined until you add the [ai] binding (STEP 2)
  AI_ENABLED?: string; // undefined until you add the [vars] flag (STEP 1)
  ACCESS_PASSWORD?: string; // undefined until you add a secret (STEP 4, optional)
}

// Typing MODEL as `keyof AiModels | (string & {})` makes your editor autocomplete
// every Workers AI model, while still allowing newer ones the types haven't caught
// up with. Try other options here — e.g. "@cf/meta/llama-3.3-70b-instruct-fp8-fast".
const MODEL: keyof AiModels | (string & {}) = "@cf/meta/llama-3.1-8b-instruct";

const SYSTEM_PROMPT =
  "You are a helpful assistant running on Cloudflare's edge network. " +
  "This app is a demo project built for the BearingPoint coding club session, " +
  "created to show off some of Cloudflare's features — Workers, static assets, " +
  "Workers AI, config variables, and secrets. Keep your answers concise and " +
  "friendly, and after answering, invite the user to ask any other questions.";

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    // The heading text shown at the top of the page.
    if (url.pathname === "/message") {
      return new Response("Ask the edge AI a question 🌍");
    }

    // Tells the page whether to show the password box (true once a secret is set).
    if (url.pathname === "/config") {
      return Response.json({ requiresPassword: Boolean(env.ACCESS_PASSWORD) });
    }

    // Where on Cloudflare's network did this request land? Cloudflare fills in
    // request.cf — `colo` is the data centre that served you (e.g. "LHR").
    if (url.pathname === "/where") {
      const cf = request.cf;
      return Response.json({
        colo: cf?.colo ?? null,
        city: cf?.city ?? null,
        country: cf?.country ?? null,
      });
    }

    // The Q&A endpoint. It refuses to work until the config is complete.
    if (url.pathname === "/ai" && request.method === "POST") {
      const { prompt, password } = (await request.json()) as {
        prompt?: string;
        password?: string;
      };

      // ── PASSWORD GATE (optional capstone) ── active only once an
      // ACCESS_PASSWORD secret exists. No secret = the app is open to everyone.
      if (env.ACCESS_PASSWORD && password !== env.ACCESS_PASSWORD) {
        return Response.json(
          { error: "This app is password-protected. Enter the correct password to continue." },
          { status: 401 },
        );
      }

      // ── STAGE 1 ── Is the feature switched on? (a config variable)
      if (env.AI_ENABLED !== "true") {
        return Response.json(
          { error: "AI features are switched off for this Worker. (See Step 1 of the follow-along guide.)" },
          { status: 503 },
        );
      }

      // ── STAGE 2 ── Is the AI service actually bound to this Worker? (a binding)
      if (!env.AI) {
        return Response.json(
          { error: "AI is switched on, but this Worker isn't connected to the AI service yet. (See Step 2 of the follow-along guide.)" },
          { status: 500 },
        );
      }

      // ── STAGE 3 ── The real call. Works once you're logged in to Cloudflare.
      try {
        const result = await env.AI.run(MODEL, {
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: prompt ?? "" },
          ],
        });
        return Response.json(result);
      } catch {
        return Response.json(
          { error: "Couldn't reach Workers AI. Make sure you ran `wrangler login` (see Prerequisites)." },
          { status: 502 },
        );
      }
    }

    // Anything else: serve the static files in /public.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
