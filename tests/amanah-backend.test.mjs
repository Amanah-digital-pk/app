import assert from 'node:assert/strict';
import { afterEach, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { transform } from 'esbuild';

let api;
const originalFetch = globalThis.fetch;

before(async () => {
  const source = await readFile(new URL('../src/amanah-backend.ts', import.meta.url), 'utf8');
  const built = await transform(source, { loader: 'ts', format: 'esm' });
  api = await import(`data:text/javascript;base64,${Buffer.from(built.code).toString('base64')}`);
});

afterEach(() => { globalThis.fetch = originalFetch; });

const config = { url: 'https://vjkqyvnyboncjvfrdmde.supabase.co', publishableKey: 'sb_publishable_test_key' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('backend is enabled only with explicit development flag and project-scoped public config', () => {
  assert.equal(api.developmentBackendEnabled({ DEV: true, MODE: 'development', VITE_AMANAH_DEV_BACKEND: 'true' }), true);
  assert.equal(api.developmentBackendEnabled({ DEV: true, MODE: 'development', VITE_AMANAH_DEV_BACKEND: 'false' }), false);
  assert.equal(api.developmentBackendEnabled({ DEV: false, MODE: 'private-preview', VITE_AMANAH_DEV_BACKEND: 'true', VITE_AMANAH_STATIC_PREVIEW: 'true' }), true);
  assert.equal(api.developmentBackendEnabled({ DEV: false, MODE: 'private-preview', VITE_AMANAH_DEV_BACKEND: 'true' }), false);
  assert.equal(api.developmentBackendEnabled({ DEV: false, MODE: 'production', VITE_AMANAH_DEV_BACKEND: 'true', VITE_AMANAH_STATIC_PREVIEW: 'true' }), false);
  assert.equal(api.developmentBackendEnabled({ DEV: true, MODE: 'private-preview', VITE_AMANAH_DEV_BACKEND: 'true', VITE_AMANAH_STATIC_PREVIEW: 'true' }), false);
  assert.equal(api.developmentBackendEnabled({ DEV: false, MODE: 'production', VITE_AMANAH_DEV_BACKEND: 'true' }), false);
  assert.throws(() => api.backendConfigFrom({ VITE_SUPABASE_URL: config.url, VITE_SUPABASE_PUBLISHABLE_KEY: 'service_role_secret' }), { category: 'credentials' });
  assert.throws(() => api.backendConfigFrom({ VITE_SUPABASE_URL: 'https://other.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: config.publishableKey }), { category: 'credentials' });
});

test('email/password sign-in uses Auth token endpoint and public apikey only', async () => {
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return json({ access_token: 'memory-token', user: { id: 'user-id', email: 'pilot@example.test' } });
  };
  const backend = new api.AmanahDevelopmentBackend(config);
  const session = await backend.signIn('pilot@example.test', 'fixture-password');
  assert.equal(captured.url, `${config.url}/auth/v1/token?grant_type=password`);
  assert.equal(captured.init.headers.get('apikey'), config.publishableKey);
  assert.equal(captured.init.headers.get('authorization'), null);
  assert.deepEqual(session, { accessToken: 'memory-token', userId: 'user-id', email: 'pilot@example.test' });
});

test('workspace identity comes from successful server-authorized reads', async () => {
  const backend = new api.AmanahDevelopmentBackend(config);
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).endsWith('/review-queue')) return json({ error: 'Operation denied' }, 409);
    return json({ application: { proposed_name: 'Fictional', proposed_bio: null, state: 'draft', submitted_at: null } });
  };
  const workspace = await backend.identifyWorkspace('session-token');
  assert.equal(workspace.kind, 'provider');
  assert.deepEqual(calls.map(url => url.split('/').at(-1)), ['review-queue', 'application']);
  assert.ok(calls.every(url => !url.includes('user_metadata')));
});

test('reviewer queue is recognized only after successful reviewer-authorized read', async () => {
  globalThis.fetch = async () => json({ applications: [] });
  const backend = new api.AmanahDevelopmentBackend(config);
  assert.deepEqual(await backend.identifyWorkspace('session-token'), { kind: 'reviewer', queue: [] });
});

test('write transport failure is reported as uncertain and is never retried', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; throw new Error('simulated network loss'); };
  const backend = new api.AmanahDevelopmentBackend(config);
  await assert.rejects(backend.saveDraft('session-token', 'Fictional', null), error => error.category === 'transport' && error.uncertain === true);
  assert.equal(calls, 1);
});

test('sign-out accepts Supabase 204 and sends the user session', async () => {
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return new Response(null, { status: 204 });
  };
  const backend = new api.AmanahDevelopmentBackend(config);
  await backend.signOut('session-token');
  assert.equal(captured.url, `${config.url}/auth/v1/logout`);
  assert.equal(captured.init.headers.get('authorization'), 'Bearer session-token');
});
