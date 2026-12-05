// BLACK VAULT on Supabase: the only thing allowed to read or write the game tables.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleOnline, type OnlineDb } from '../../../apps/server/src/online.ts';

declare const Deno: any;

const sql = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const check = <T extends { error: unknown }>(result: T): T => {
  if (result.error) throw result.error;
  return result;
};

const db: OnlineDb = {
  async load(code) {
    const { data } = check(await sql.from('bv_rooms').select('state,version').eq('code', code).maybeSingle());
    return data as { state: unknown; version: number } | null;
  },
  async insert(code, state) {
    const { error } = await sql.from('bv_rooms').insert({ code, state });
    if (error && error.code !== '23505') throw error;
    return !error;
  },
  async update(code, state, version) {
    const { data } = check(
      await sql
        .from('bv_rooms')
        .update({ state, version: version + 1, updated_at: new Date().toISOString() })
        .eq('code', code)
        .eq('version', version)
        .select('code'),
    );
    return !!data?.length;
  },
  async touch(code, teamId, at) {
    check(await sql.from('bv_seen').upsert({ code, team_id: teamId, at }));
  },
  async seen(code) {
    const { data } = check(await sql.from('bv_seen').select('team_id,at').eq('code', code));
    return Object.fromEntries((data ?? []).map((r: any) => [r.team_id, Number(r.at)]));
  },
  async sweep() {
    check(await sql.from('bv_rooms').delete().lt('updated_at', new Date(Date.now() - 86_400_000).toISOString()));
  },
};

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const body = await req.json().catch(() => null);
  const reply = body ? await handleOnline(db, body) : { ack: { ok: false, error: 'bad_request' } };
  return new Response(JSON.stringify(reply), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
