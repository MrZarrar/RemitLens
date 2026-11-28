import type { SupabaseClient } from "@supabase/supabase-js";

export async function getSession(client: SupabaseClient) {
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

async function authenticate(client: SupabaseClient) {
  if (await getSession(client)) return;
  const { error } = await client.auth.signInAnonymously();
  if (error) throw error;
}

// A passbook action and a review submission may need to create the same session.
const pendingSessions = new WeakMap<SupabaseClient, Promise<void>>();

export function ensureSession(client: SupabaseClient) {
  const pending = pendingSessions.get(client);
  if (pending) return pending;
  const session = authenticate(client).finally(() => pendingSessions.delete(client));
  pendingSessions.set(client, session);
  return session;
}
