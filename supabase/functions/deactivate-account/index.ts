// Supabase Edge Function: delete the currently authenticated Nbchat account.
// Deploy with `supabase functions deploy deactivate-account` and set SUPABASE_SERVICE_ROLE_KEY.
// The anon key is supplied by the platform; never expose the service-role key to the browser.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return Response.json({ error: 'Sign in required' }, { status: 401, headers: corsHeaders });

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return Response.json({ error: 'Server is not configured' }, { status: 500, headers: corsHeaders });

  const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await callerClient.auth.getUser();
  if (authError || !user) return Response.json({ error: 'Invalid or expired session' }, { status: 401, headers: corsHeaders });

  let confirmation: unknown;
  try { confirmation = (await req.json()).confirmation; } catch { return Response.json({ error: 'Confirmation text required' }, { status: 400, headers: corsHeaders }); }
  if (confirmation !== 'DELETE MY ACCOUNT') return Response.json({ error: 'Type DELETE MY ACCOUNT to confirm' }, { status: 400, headers: corsHeaders });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return Response.json({ error: 'Account deletion failed' }, { status: 500, headers: corsHeaders });
  return Response.json({ deleted: true }, { headers: corsHeaders });
});
