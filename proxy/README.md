# AI proxy

The live app's AI assistant goes through this proxy, a Cloudflare Worker deployed at **https://liwa-basket-ai.chimesufu.workers.dev**. It keeps the API key on the server, so no key ever sits in a browser. A phone can instead use its own Anthropic API key (Claude), set in **Data → AI assistant**.

The app sends the same request it would send to the Anthropic Messages API. The worker checks it, rebuilds it as a **Groq** chat completion (an open model hosted by Groq) with a strict JSON schema, and turns the answer back into the shape the app reads, so `app/ai.js` is the same either way.

## Deploy (free Cloudflare account)

```bash
cd proxy
npx wrangler login
npx wrangler secret put GROQ_API_KEY       # paste the Groq key when asked
npx wrangler deploy                        # prints https://liwa-basket-ai.<your-subdomain>.workers.dev
```

The live app has the URL above in `DEFAULT_PROXY` at the top of `app/ai.js`, so the assistant is on for every visitor. To point a copy at your own proxy, change that line, or paste the URL into **Data → AI assistant → team proxy URL** on one phone.

The model is set in the worker (`GROQ_MODEL` in `wrangler.toml` overrides it).

## Limits it enforces

- Only requests from `ALLOWED_ORIGINS` (set in `wrangler.toml`: the GitHub Pages site and the Netlify copy).
- The proxy rebuilds every request: fixed model, fixed output limit, structured output only, no tools, at most 12,000 characters of text.
- The origin check stops other websites from using it, not scripts. Set a spending limit on the key in the Groq console.
