# AI proxy (optional)

The AI assistant in the app can use either a personal Anthropic API key saved on one phone, or this proxy. Use the proxy for the public demo and for shared phones, so no key ever sits in the browser.

## Deploy (about 5 minutes, free Cloudflare account)

```bash
cd proxy
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY   # paste the key when asked
npx wrangler deploy                          # prints https://liwa-basket-ai.<you>.workers.dev
```

Then open the app → **Data → AI assistant**, paste the workers.dev URL into **team proxy URL**, and press **Save**. To turn it on for every visitor (for example the judges), put the same URL in `DEFAULT_PROXY` at the top of `app/ai.js` and push.

## Limits it enforces

- Only requests from `ALLOWED_ORIGINS` (set in `wrangler.toml`).
- The proxy rebuilds every request: fixed model, fixed output limit, structured output only, no tools, at most 12,000 characters of text.
- The origin check stops other websites from using it, not scripts. Set a monthly spend limit on the key in the Claude Console.
