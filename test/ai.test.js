const test = require('node:test');
const assert = require('node:assert');
const AI = require('../app/ai.js');

const schema = { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false };

test('direct request: key goes only in the Anthropic headers, answer is schema-constrained', () => {
  const r = AI.buildRequest({ system: 'sys', user: 'hi', schema }, { key: 'sk-test', proxy: '' });
  assert.strictEqual(r.url, 'https://api.anthropic.com/v1/messages');
  assert.strictEqual(r.headers['x-api-key'], 'sk-test');
  assert.strictEqual(r.headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.strictEqual(r.body.model, 'claude-opus-5-5');
  assert.deepStrictEqual(r.body.output_config.format, { type: 'json_schema', schema });
  assert.strictEqual(r.body.messages[0].content, 'hi');
});

test('proxy request carries no key', () => {
  const r = AI.buildRequest({ system: 's', user: 'u', schema }, { key: '', proxy: 'https://p.example/ai' });
  assert.strictEqual(r.url, 'https://p.example/ai');
  assert.ok(!('x-api-key' in r.headers));
});

test('responses become data or a plain-language error', () => {
  const ok = { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"ok":true}' }] };
  assert.deepStrictEqual(AI.readResponse(200, ok), { data: { ok: true } });
  assert.match(AI.readResponse(401, {}).error, /key was not accepted/);
  assert.match(AI.readResponse(429, {}).error, /busy/);
  assert.match(AI.readResponse(200, { stop_reason: 'refusal', content: [] }).error, /declined/);
  assert.match(AI.readResponse(200, { stop_reason: 'max_tokens', content: [] }).error, /cut off/);
  assert.match(AI.readResponse(500, { error: { message: 'boom' } }).error, /500: boom/);
});

test('ask: not set up, network failure, success', async () => {
  assert.match((await AI.ask({ schema }, { key: '', proxy: '' })).error, /not set up/);
  assert.match((await AI.ask({ schema }, { key: 'k' }, () => Promise.reject(new Error('x')))).error, /Could not reach/);
  let sent;
  const fake = (url, init) => { sent = JSON.parse(init.body); return Promise.resolve({ status: 200, json: () => Promise.resolve({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"ok":true}' }] }) }); };
  assert.deepStrictEqual(await AI.ask({ system: 's', user: 'u', schema }, { key: 'k' }, fake), { data: { ok: true } });
  assert.strictEqual(sent.system, 's');
});

test('settings round-trip through storage', () => {
  const m = new Map(); const st = { getItem: k => m.get(k) || null, setItem: (k, v) => m.set(k, v) };
  // nothing saved on this device: the team proxy is the default, so the assistant is on
  assert.match(AI.getSettings(st).proxy, /^https:\/\/[a-z-]+-ai\.chimesufu\.workers\.dev$/);
  assert.strictEqual(AI.getSettings(st).key, '');
  assert.strictEqual(AI.ready(AI.getSettings(st)), true);
  AI.setSettings(st, { key: ' sk-x ', proxy: '' });
  assert.deepStrictEqual(AI.getSettings(st), { key: 'sk-x', proxy: '' });
  assert.strictEqual(AI.ready(AI.getSettings(st)), true);
});
