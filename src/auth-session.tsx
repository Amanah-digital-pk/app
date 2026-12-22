import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { BackendError, backendConfigFrom, developmentBackendEnabled, type BackendEnvironment } from './amanah-backend';

export const PREVIEW_AUTH_STORAGE_KEY = 'amanah-private-preview-auth-v1';
export const LOCAL_AUTH_STORAGE_KEY = 'amanah-local-development-auth-v1';

type AuthContextValue = {
  enabled: boolean;
  configured: boolean;
  ready: boolean;
  session: Session | null;
  revision: number;
  signIn(email: string, password: string): Promise<Session | null>;
  signOut(): Promise<void>;
  invalidateIfCurrent(userId: string, accessToken: string): Promise<boolean>;
  isCurrentSession(revision: number, userId: string): boolean;
  isCurrentToken(userId: string, accessToken: string): boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const clients = new Map<string, SupabaseClient>();

function clientFor(url: string, key: string, mode: string): SupabaseClient {
  const storageKey = storageKeyForMode(mode);
  const clientKey = `${url}:${storageKey}:${key}`;
  const existing = clients.get(clientKey);
  if (existing) return existing;
  const client = createClient(url, key, {
    auth: {
      storage: window.sessionStorage,
      storageKey,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  clients.set(clientKey, client);
  return client;
}

function storageKeyForMode(mode: string): string {
  return mode === 'private-preview' ? PREVIEW_AUTH_STORAGE_KEY : LOCAL_AUTH_STORAGE_KEY;
}

export function AmanahAuthProvider({ env, children }: { env: BackendEnvironment; children: React.ReactNode }) {
  const enabled = developmentBackendEnabled(env);
  const setup = useMemo<{ client: SupabaseClient | null; configured: boolean }>(() => {
    if (!enabled) return { client: null, configured: true };
    try {
      const config = backendConfigFrom(env);
      return { client: clientFor(config.url, config.publishableKey, env.MODE ?? ''), configured: true };
    } catch {
      return { client: null, configured: false };
    }
  }, [enabled, env.MODE, env.VITE_AMANAH_DEV_BACKEND, env.VITE_AMANAH_STATIC_PREVIEW, env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY]);

  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!enabled);
  const [revision, setRevision] = useState(0);
  const sessionRef = useRef<Session | null>(null);
  const revisionRef = useRef(0);
  const eventRevisionRef = useRef(0);
  const operationRef = useRef(0);
  const operationQueueRef = useRef<Promise<void>>(Promise.resolve());

  const publishSession = useCallback((next: Session | null) => {
    const previousId = sessionRef.current?.user.id ?? null;
    const nextId = next?.user.id ?? null;
    sessionRef.current = next;
    if (previousId !== nextId) {
      revisionRef.current += 1;
      setRevision(revisionRef.current);
    }
    setSession(next);
    setReady(true);
  }, []);

  useEffect(() => {
    const client = setup.client;
    if (!enabled || !client) {
      setSession(null);
      sessionRef.current = null;
      setReady(true);
      return;
    }

    let active = true;
    setReady(false);
    const startingEventRevision = eventRevisionRef.current;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      eventRevisionRef.current += 1;
      publishSession(next);
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (!active || eventRevisionRef.current !== startingEventRevision) return;
      if (error) publishSession(null);
      else publishSession(data.session);
    }).catch(() => {
      if (active && eventRevisionRef.current === startingEventRevision) publishSession(null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [enabled, setup.client, publishSession]);

  const enqueueOperation = useCallback(<T,>(operation: () => Promise<T>): Promise<T> => {
    const result = operationQueueRef.current.then(operation, operation);
    operationQueueRef.current = result.then(() => undefined, () => undefined);
    return result;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = setup.client;
    if (!client) throw new BackendError('credentials');
    const operation = ++operationRef.current;
    return enqueueOperation(async () => {
      if (operation !== operationRef.current) return null;
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (operation !== operationRef.current) {
        await client.auth.signOut({ scope: 'local' });
        return null;
      }
      if (error || !data.session) throw new BackendError('auth', error?.status ?? 400);
      publishSession(data.session);
      return data.session;
    });
  }, [enqueueOperation, publishSession, setup.client]);

  const signOut = useCallback(async () => {
    const client = setup.client;
    ++operationRef.current;
    publishSession(null);
    if (!client) return;
    await enqueueOperation(async () => {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) {
        try { window.sessionStorage.removeItem(storageKeyForMode(env.MODE ?? '')); } catch { /* memory state is already cleared */ }
      }
    });
  }, [enqueueOperation, publishSession, setup.client]);

  const invalidateIfCurrent = useCallback(async (userId: string, accessToken: string) => {
    const client = setup.client;
    const current = sessionRef.current;
    if (!client || current?.user.id !== userId || current.access_token !== accessToken) return false;
    ++operationRef.current;
    publishSession(null);
    await enqueueOperation(async () => {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) {
        try { window.sessionStorage.removeItem(storageKeyForMode(env.MODE ?? '')); } catch { /* memory state is already cleared */ }
      }
    });
    return true;
  }, [enqueueOperation, publishSession, setup.client]);

  const isCurrentSession = useCallback((expectedRevision: number, userId: string) => {
    return revisionRef.current === expectedRevision && sessionRef.current?.user.id === userId;
  }, []);
  const isCurrentToken = useCallback((userId: string, accessToken: string) => {
    return sessionRef.current?.user.id === userId && sessionRef.current.access_token === accessToken;
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    enabled, configured: setup.configured, ready, session, revision, signIn, signOut,
    invalidateIfCurrent, isCurrentSession, isCurrentToken,
  }), [enabled, setup.configured, ready, session, revision, signIn, signOut, invalidateIfCurrent, isCurrentSession, isCurrentToken]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAmanahAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AmanahAuthProvider is missing');
  return value;
}
