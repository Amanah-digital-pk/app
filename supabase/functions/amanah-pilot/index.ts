import postgres from 'npm:postgres@3.4.3';
import { actorFromAuth, InputError, objectBody, oneOf, readBodyLimited, textField, uuid } from './validation.ts';

const databaseUrl = Deno.env.get('AMANAH_DB_URL');
const databaseCaPem = Deno.env.get('AMANAH_DB_CA_PEM');
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const projectRef = Deno.env.get('AMANAH_PROJECT_REF');
const allowedOrigin = Deno.env.get('AMANAH_ALLOWED_ORIGIN');
const publishableKeys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
const publishableKey = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ??
  (publishableKeys ? JSON.parse(publishableKeys).default : undefined) ??
  Deno.env.get('SUPABASE_ANON_KEY');

if (!databaseUrl || !databaseCaPem || !supabaseUrl || !publishableKey || !projectRef) {
  throw new Error('Amanah Edge configuration is incomplete');
}
const databaseAddress = new URL(databaseUrl);
if (decodeURIComponent(databaseAddress.username) !== `amanah_edge.${projectRef}` ||
    databaseAddress.port !== '6543' ||
    !databaseAddress.hostname.endsWith('.pooler.supabase.com')) {
  throw new Error('Amanah Edge requires the dedicated shared-pooler role');
}

// Only the dedicated role may use this URL. Do not use SUPABASE_DB_URL (postgres)
// or a service-role key for application writes.
const sql = postgres(databaseUrl, {
  max: 1,
  max_pipeline: 0,
  prepare: false,
  ssl: {
    ca: databaseCaPem,
    rejectUnauthorized: true,
    servername: databaseAddress.hostname,
  },
});

function response(data: unknown, status = 200, origin?: string): Response {
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  if (origin && allowedOrigin && origin === allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
  }
  return new Response(JSON.stringify(data), { status, headers });
}

async function authenticatedActor(request: Request): Promise<string> {
  const match = /^Bearer ([A-Za-z0-9._-]+)$/.exec(request.headers.get('authorization') ?? '');
  if (!match) throw new InputError('Authentication required');
  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: publishableKey, Authorization: `Bearer ${match[1]}` },
  });
  if (authResponse.status === 401 || authResponse.status === 403) {
    throw new InputError('Authentication required');
  }
  if (!authResponse.ok) throw new Error('Auth service unavailable');
  return actorFromAuth(await authResponse.json());
}

async function bodyFor(request: Request, allowed: readonly string[]): Promise<Record<string, unknown>> {
  let raw: string;
  try {
    raw = await readBodyLimited(request, 8192);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Invalid request body');
  }
  if (!raw) return objectBody({}, allowed);
  try {
    return objectBody(JSON.parse(raw), allowed);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Invalid JSON');
  }
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin') ?? undefined;
  if (request.method === 'OPTIONS') {
    if (!origin || !allowedOrigin || origin !== allowedOrigin) return response({ error: 'Forbidden' }, 403);
    return new Response(null, { status: 204, headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
      'Vary': 'Origin',
    } });
  }
  if (origin && origin !== allowedOrigin) return response({ error: 'Forbidden' }, 403);

  const pathname = new URL(request.url).pathname;
  const prefix = '/amanah-pilot';
  const at = pathname.indexOf(prefix);
  const path = at < 0 ? '' : pathname.slice(at + prefix.length);
  try {
    const actor = await authenticatedActor(request);
    if (path === '/application' && request.method === 'GET') {
      const rows = await sql`select * from private.get_own_application(${actor}::uuid)`;
      return response({ application: rows[0] ?? null }, 200, origin);
    }
    if (path === '/application' && request.method === 'PUT') {
      const body = await bodyFor(request, ['name', 'bio']);
      const name = textField(body.name, 120);
      const bio = textField(body.bio, 2000, true);
      await sql`select private.save_application_draft(${actor}::uuid, ${name}, ${bio})`;
      return response({ ok: true }, 200, origin);
    }
    if (path === '/application/submit' && request.method === 'POST') {
      await bodyFor(request, []);
      await sql`select private.submit_application(${actor}::uuid)`;
      return response({ ok: true }, 200, origin);
    }
    if (path === '/review-queue' && request.method === 'GET') {
      const rows = await sql`select * from private.review_queue(${actor}::uuid)`;
      return response({ applications: rows }, 200, origin);
    }
    if (path === '/review' && request.method === 'POST') {
      const body = await bodyFor(request, ['provider_id', 'decision']);
      const provider = uuid(body.provider_id);
      const decision = oneOf(body.decision, ['approve', 'reject', 'revoke'] as const);
      await sql`select private.decide_application(${actor}::uuid, ${provider}::uuid, ${decision})`;
      return response({ ok: true }, 200, origin);
    }
    if (path === '/publish' && request.method === 'POST') {
      const body = await bodyFor(request, ['provider_id']);
      const provider = uuid(body.provider_id);
      await sql`select private.publish_profile(${actor}::uuid, ${provider}::uuid)`;
      return response({ ok: true }, 200, origin);
    }
    if (path === '/roles' && request.method === 'POST') {
      const body = await bodyFor(request, ['subject_id', 'role', 'enabled']);
      const subject = uuid(body.subject_id);
      const role = oneOf(body.role, ['customer', 'provider'] as const);
      if (typeof body.enabled !== 'boolean') throw new InputError('Invalid role operation');
      await sql`select private.set_account_role(${actor}::uuid, ${subject}::uuid, ${role}, ${body.enabled})`;
      return response({ ok: true }, 200, origin);
    }
    return response({ error: 'Not found' }, 404, origin);
  } catch (error) {
    if (error instanceof InputError) {
      return response({ error: error.message }, error.message === 'Authentication required' ? 401 : 400, origin);
    }
    // Neither SQL text, credentials, nor Auth responses enter client errors/logs.
    if (error instanceof Error && error.message === 'Auth service unavailable') {
      return response({ error: 'Service unavailable' }, 503, origin);
    }
    if (error !== null && typeof error === 'object' && 'code' in error && error.code === 'P0001') {
      return response({ error: 'Operation denied' }, 409, origin);
    }
    return response({ error: 'Service unavailable' }, 503, origin);
  }
});
