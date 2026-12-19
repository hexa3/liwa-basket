/* AI helper: one structured answer per request, in the Anthropic Messages API shape.
   The live app uses the team proxy (proxy/worker.js), which forwards to Groq with the key
   kept on the server; a phone can instead use its own Anthropic key (Claude).
   Two ways to connect, both set in the Data screen and kept only on this device:
   - your own API key, sent only to api.anthropic.com, or
   - a proxy URL (see proxy/worker.js) that holds the key on a server, for public demos.
   Every answer is constrained to a JSON schema, and the apps only ever use it to
   pre-fill a form or draft a message that a person checks before saving or sending.
   Plain fetch, no SDK: the apps have no build step and must keep working offline. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AI = api;
})(this, function () {
  'use strict';
  var MODEL = 'claude-opus-5-5';
  var API_URL = 'https://api.anthropic.com/v1/messages';
  var STORE = 'ai.v1';
  // The team proxy (proxy/worker.js on Cloudflare, Groq behind it): on for every visitor.
  var DEFAULT_PROXY = 'https://liwa-basket-ai.chimesufu.workers.dev';

  function getSettings(storage) {
    try { var s = JSON.parse(storage.getItem(STORE)); if (s && (s.key || s.proxy)) return { key: s.key || '', proxy: s.proxy || '' }; } catch (e) {}
    return { key: '', proxy: DEFAULT_PROXY };
  }
  function setSettings(storage, s) {
    storage.setItem(STORE, JSON.stringify({ key: String(s.key || '').trim(), proxy: String(s.proxy || '').trim() }));
  }
  function ready(s) { return !!(s && (s.key || s.proxy)); }

  /** The HTTP request for one structured answer. Pure, so it can be tested. */
  function buildRequest(opts, s) {
    var body = {
      model: MODEL,
      max_tokens: opts.maxTokens || 8000,
      system: opts.system,
      output_config: { effort: opts.effort || 'low', format: { type: 'json_schema', schema: opts.schema } },
      messages: [{ role: 'user', content: opts.user }]
    };
    if (s.proxy) {
      // the proxy adds the key, version and beta headers itself
      return { url: s.proxy, headers: { 'content-type': 'application/json' }, body: body };
    }
    body.fallbacks = 'default'; // if this model declines, the API retries on a fallback model
    return {
      url: API_URL,
      headers: {
        'content-type': 'application/json',
        'x-api-key': s.key,
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: body
    };
  }

  /** Turn an HTTP status and parsed body into { data } or { error } in plain words. */
  function readResponse(status, json) {
    if (status === 401 || status === 403) return { error: 'The AI key was not accepted. Check it in Data → AI assistant.' };
    if (status === 429 || status === 529) return { error: 'The AI is busy right now. Try again in a minute.' };
    if (status < 200 || status >= 300) {
      var m = json && json.error && json.error.message;
      return { error: 'The AI request failed (' + status + (m ? ': ' + m : '') + ').' };
    }
    if (!json || !json.content) return { error: 'The AI sent back an empty answer.' };
    if (json.stop_reason === 'refusal') return { error: 'The assistant declined this one. Fill the form by hand.' };
    if (json.stop_reason === 'max_tokens') return { error: 'The answer was cut off. Try a shorter message.' };
    var text = json.content.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
    try { return { data: JSON.parse(text) }; } catch (e) { return { error: 'The AI answer could not be read.' }; }
  }

  /** Ask for a structured answer. Resolves to { data } or { error }, never throws. */
  function ask(opts, s, fetchFn) {
    var f = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    if (!ready(s)) return Promise.resolve({ error: 'AI is not set up on this device. Add a key in Data → AI assistant.' });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve({ error: 'No connection. The AI needs internet; everything else works offline.' });
    var req = buildRequest(opts, s);
    return f(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { return readResponse(r.status, j); }); })
      .catch(function () { return { error: 'Could not reach the AI. Check the connection and try again.' }; });
  }

  return { MODEL: MODEL, getSettings: getSettings, setSettings: setSettings, ready: ready, buildRequest: buildRequest, readResponse: readResponse, ask: ask };
});
