export interface BackendEnvironment {
  DEV?: boolean;
  MODE?: string;
  VITE_AMANAH_DEV_BACKEND?: string;
  VITE_AMANAH_STATIC_PREVIEW?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

export interface BackendConfig {
  url: string;
  publishableKey: string;
}

export interface AuthSession {
  accessToken: string;
  userId: string;
  email: string;
}

export interface ProviderApplication {
  proposed_name: string;
  proposed_bio: string | null;
  state: 'draft' | 'pending' | 'approved' | 'rejected';
  submitted_at: string | null;
  reviewed_at?: string | null;
}

export interface ReviewItem {
  provider_id: string;
  proposed_name: string;
  proposed_bio: string | null;
  state: 'pending' | 'approved';
  submitted_at: string;
}

export interface PublicProfile {
  provider_id: string;
  display_name: string;
  bio: string | null;
  publication_status: string;
  verification_status: string;
}

export type TrustedWorkspace =
  | { kind: 'reviewer'; queue: ReviewItem[] }
  | { kind: 'provider'; application: ProviderApplication | null }
  // There is no customer-role read endpoint yet. This is a safe discovery view,
  // not a claim that the authenticated account has a customer role.
  | { kind: 'discovery' };

export class BackendError extends Error {
  constructor(
    readonly category: 'credentials' | 'auth' | 'denied' | 'http' | 'transport' | 'response',
    readonly status?: number,
    readonly uncertain = false,
  ) {
    super(category);
    this.name = 'BackendError';
  }
}

export function developmentBackendEnabled(env: BackendEnvironment): boolean {
  const localDevelopment = env.DEV === true && env.MODE === 'development';
  const staticPreview = env.DEV === false && env.MODE === 'private-preview' &&
    env.VITE_AMANAH_STATIC_PREVIEW === 'true';
  return env.VITE_AMANAH_DEV_BACKEND === 'true' && (localDevelopment || staticPreview);
}

export function backendConfigFrom(env: BackendEnvironment): BackendConfig {
  const url = env.VITE_SUPABASE_URL?.trim();
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) throw new BackendError('credentials');
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new BackendError('credentials');
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'vjkqyvnyboncjvfrdmde.supabase.co' ||
      !publishableKey.startsWith('sb_publishable_')) {
    throw new BackendError('credentials');
  }
  return { url: parsed.origin, publishableKey };
}

async function jsonRequest<T>(url: string, init: RequestInit, isWrite = false): Promise<{ status: number; body: T }> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, cache: 'no-store' });
  } catch {
    throw new BackendError('transport', undefined, isWrite);
  }
  let body: unknown = null;
  if (response.status !== 204) {
    try {
      body = await response.json();
    } catch {
      if (response.ok) throw new BackendError('response', response.status, isWrite);
    }
  }
  if (!response.ok) {
    if (response.status === 401) throw new BackendError('auth', 401, isWrite);
    if (response.status === 409) throw new BackendError('denied', 409, false);
    throw new BackendError('http', response.status, isWrite && response.status >= 500);
  }
  return { status: response.status, body: body as T };
}

export class AmanahDevelopmentBackend {
  constructor(private readonly config: BackendConfig) {}

  private get baseHeaders(): Headers {
    return new Headers({ apikey: this.config.publishableKey, Accept: 'application/json' });
  }

  private async auth<T>(path: string, method: string, body?: unknown, token?: string): Promise<T> {
    const headers = this.baseHeaders;
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    else if (path !== '/token?grant_type=password') headers.set('Authorization', `Bearer ${this.config.publishableKey}`);
    const { body: result } = await jsonRequest<T>(`${this.config.url}/auth/v1${path}`, {
      method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return result;
  }

  async signIn(email: string, password: string): Promise<AuthSession> {
    let result: { access_token?: unknown; user?: { id?: unknown; email?: unknown } };
    try {
      result = await this.auth('/token?grant_type=password', 'POST', { email, password });
    } catch (error) {
      if (error instanceof BackendError && error.status === 400) throw new BackendError('auth', 400);
      throw error;
    }
    const userId = result?.user?.id;
    const accessToken = result?.access_token;
    const userEmail = result?.user?.email;
    if (typeof userId !== 'string' || typeof accessToken !== 'string' || typeof userEmail !== 'string') {
      throw new BackendError('response');
    }
    return { userId, accessToken, email: userEmail };
  }

  async signOut(token: string): Promise<void> {
    await this.auth('/logout', 'POST', undefined, token);
  }

  private async edge<T>(token: string, route: string, method = 'GET', body?: unknown, write = false): Promise<T> {
    const headers = this.baseHeaders;
    headers.set('Authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    const { body: result } = await jsonRequest<T>(`${this.config.url}/functions/v1/amanah-pilot${route}`, {
      method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }, write);
    return result;
  }

  async getProviderApplication(token: string): Promise<ProviderApplication | null> {
    const result = await this.edge<{ application: ProviderApplication | null }>(token, '/application');
    return result.application ?? null;
  }

  async saveDraft(token: string, name: string, bio: string | null): Promise<ProviderApplication | null> {
    await this.edge(token, '/application', 'PUT', { name, bio }, true);
    try { return await this.getProviderApplication(token); }
    catch (error) { throw this.markWriteUncertain(error); }
  }

  async submitApplication(token: string): Promise<ProviderApplication | null> {
    await this.edge(token, '/application/submit', 'POST', {}, true);
    try { return await this.getProviderApplication(token); }
    catch (error) { throw this.markWriteUncertain(error); }
  }

  async getReviewQueue(token: string): Promise<ReviewItem[]> {
    const result = await this.edge<{ applications: ReviewItem[] }>(token, '/review-queue');
    if (!Array.isArray(result.applications)) throw new BackendError('response');
    return result.applications;
  }

  async decide(token: string, providerId: string, decision: 'approve' | 'reject' | 'revoke'): Promise<void> {
    await this.edge(token, '/review', 'POST', { provider_id: providerId, decision }, true);
  }

  async publish(token: string, providerId: string): Promise<void> {
    await this.edge(token, '/publish', 'POST', { provider_id: providerId }, true);
  }

  async getPublicProfile(token: string, providerId: string): Promise<PublicProfile | null> {
    const query = new URLSearchParams({
      provider_id: `eq.${providerId}`,
      select: 'provider_id,display_name,bio,publication_status,verification_status',
    });
    const headers = this.baseHeaders;
    headers.set('Authorization', `Bearer ${token}`);
    const { body } = await jsonRequest<PublicProfile[]>(`${this.config.url}/rest/v1/professional_profiles?${query}`, {
      method: 'GET', headers,
    });
    if (!Array.isArray(body)) throw new BackendError('response');
    return body[0] ?? null;
  }

  private markWriteUncertain(error: unknown): BackendError {
    if (error instanceof BackendError) return new BackendError(error.category, error.status, true);
    return new BackendError('response', undefined, true);
  }

  async identifyWorkspace(token: string): Promise<TrustedWorkspace> {
    try {
      return { kind: 'reviewer', queue: await this.getReviewQueue(token) };
    } catch (error) {
      if (!(error instanceof BackendError) || error.category !== 'denied') throw error;
    }
    try {
      return { kind: 'provider', application: await this.getProviderApplication(token) };
    } catch (error) {
      if (!(error instanceof BackendError) || error.category !== 'denied') throw error;
    }
    return { kind: 'discovery' };
  }
}
