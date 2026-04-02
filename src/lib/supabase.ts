import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

type SupabaseLike = SupabaseClient<any, 'public', any>;

function createSupabaseFallback(): SupabaseLike {
  const handler: ProxyHandler<any> = {
    get(_target, prop) {
      if (prop === 'from') {
        return () => ({
          select: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          insert: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          update: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          delete: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          upsert: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          eq: function () {
            return this;
          },
          single: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
        });
      }

      if (prop === 'auth') {
        return {
          signInWithPassword: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          signUp: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          signOut: async () => ({ error: null }),
          getSession: async () => ({ data: { session: null }, error: null }),
          getUser: async () => ({ data: { user: null }, error: null }),
          refreshSession: async () => ({ data: { session: null }, error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        };
      }

      if (prop === 'rpc') {
        return async () => ({ data: null, error: { message: 'Supabase not configured' } });
      }

      if (prop === 'storage') {
        return {
          from: () => ({
            upload: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
            createSignedUrl: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
            getPublicUrl: () => ({ data: { publicUrl: '' } }),
          }),
        };
      }

      return undefined;
    },
  };

  return new Proxy({}, handler) as SupabaseLike;
}

export const supabase: SupabaseLike = (() => {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase URL or Anon Key is missing. Running in offline/demo mode.');
    return createSupabaseFallback();
  }

  try {
    return createClient<any>(supabaseUrl, supabaseAnonKey);
  } catch (e) {
    console.warn('Failed to initialize Supabase client. Running in offline/demo mode.', e);
    return createSupabaseFallback();
  }
})();
