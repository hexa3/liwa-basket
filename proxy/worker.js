/* Optional AI proxy (Cloudflare Worker). Lets the public app use the AI assistant
   without putting an API key on anyone's phone: the key lives here as a secret.
   It only forwards requests shaped like the app's, from the allowed origins. */
const API = 'https://api.anthropic.com/v1/messages';
const MAX_INPUT = 12000; // characters of user text per request

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || 'https://hexa3.github.io').split(',').map(s => s.trim());
    const ok = allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST' || !ok) return new Response('Forbidden', { status: 403, headers: cors });

    let b;
    try { b = await request.json(); } catch { return new Response('Bad JSON', { status: 400, headers: cors }); }
    const msg = Array.isArray(b.messages) && b.messages[0];
    const fmt = b.output_config && b.output_config.format;
    if (!msg || typeof msg.content !== 'string' || msg.content.length > MAX_INPUT || typeof b.system !== 'string' || b.system.length > MAX_INPUT || !fmt || fmt.type !== 'json_schema') {
      return new Response('Request not allowed', { status: 400, headers: cors });
    }
    // rebuild the request so callers cannot pick a model, raise limits or add tools
    const body = {
      model: 'claude-opus-5-5',
      max_tokens: 8000,
      system: b.system,
      output_config: { effort: 'low', format: fmt },
      messages: [{ role: 'user', content: msg.content }],
      fallbacks: 'default'
    };
    const r = await fetch(API, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01'
      },
      body: JSON.stringify(body)
    });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
  }
};
