/* AI proxy (Cloudflare Worker). Lets the public app use the AI assistant without putting an
   API key on anyone's phone: the key lives here as a secret (GROQ_API_KEY).
   The app sends the same request shape it would send to the Anthropic Messages API. This worker
   checks it, rebuilds it as a Groq chat completion (an open model hosted by Groq) with a strict JSON schema, and turns the
   answer back into the shape the app reads, so app/ai.js needs no changes.
   It only forwards requests shaped like the app's, from the allowed origins. */
const API = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_INPUT = 12000; // characters of user text per request

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'content-type': 'application/json' } });
}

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
    if (!msg || typeof msg.content !== 'string' || msg.content.length > MAX_INPUT || typeof b.system !== 'string' || b.system.length > MAX_INPUT || !fmt || fmt.type !== 'json_schema' || !fmt.schema) {
      return new Response('Request not allowed', { status: 400, headers: cors });
    }
    if (!env.GROQ_API_KEY) return json({ error: { message: 'The team proxy has no AI key set.' } }, 503, cors);

    // rebuild the request so callers cannot pick a model, raise limits or add tools
    const body = {
      model: env.GROQ_MODEL || 'openai/gpt-oss-120b',
      max_completion_tokens: 4000,
      temperature: 0.2,
      messages: [{ role: 'system', content: b.system }, { role: 'user', content: msg.content }],
      response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: fmt.schema } }
    };
    let r, j;
    try {
      r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.GROQ_API_KEY }, body: JSON.stringify(body) });
      j = await r.json().catch(() => null);
    } catch {
      return json({ error: { message: 'The proxy could not reach the AI service.' } }, 502, cors);
    }
    if (!r.ok) {
      const m = j && (j.error && (j.error.message || j.error) || j.message) || r.statusText;
      // a bad key on the server is the team's problem, not the visitor's: report it as a server error
      return json({ error: { message: String(m).slice(0, 300) } }, r.status === 401 || r.status === 403 ? 502 : r.status, cors);
    }
    const choice = j && j.choices && j.choices[0];
    const m = choice && choice.message || {};
    const stop = m.refusal ? 'refusal' : choice && choice.finish_reason === 'length' ? 'max_tokens' : 'end_turn';
    return json({ content: [{ type: 'text', text: m.content || '' }], stop_reason: stop, model: j.model, provider: 'groq' }, 200, cors);
  }
};
