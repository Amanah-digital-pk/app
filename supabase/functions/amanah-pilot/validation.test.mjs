import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFromAuth, InputError, objectBody, oneOf, readBodyLimited, uuid } from './validation.ts';

test('body-supplied actor IDs are rejected', () => {
  assert.throws(() => objectBody({ actor_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
    ['provider_id', 'decision']), InputError);
  assert.throws(() => objectBody({ user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
    ['name', 'bio']), InputError);
});

test('actor comes only from validated Auth response', () => {
  const actor = actorFromAuth({ id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' });
  assert.equal(actor, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
  assert.throws(() => actorFromAuth({ id: 'not-an-id' }), InputError);
});

test('target IDs and decisions are bounded', () => {
  assert.throws(() => uuid('not-an-id'), InputError);
  assert.throws(() => oneOf('verified', ['approve', 'reject', 'revoke']), InputError);
});

test('body limit counts bytes, including multibyte characters', async () => {
  const withinLimit = new Request('https://example.invalid', { method: 'POST', body: 'éé' });
  assert.equal(await readBodyLimited(withinLimit, 4), 'éé');
  const overLimit = new Request('https://example.invalid', { method: 'POST', body: 'ééé' });
  await assert.rejects(readBodyLimited(overLimit, 4), InputError);
});
