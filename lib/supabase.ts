import { createClient } from '@supabase/supabase-js';

// @ts-ignore
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://cygrtdfdcjrxxdqailhb.supabase.co';
// @ts-ignore
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN5Z3J0ZGZkY2pyeHhkcWFpbGhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MDQyOTUwODksImV4cCI6MjAyMDI1NTA4OX0.abcdefghijklmnopqrstuvwxyz1234567890-_aBcDe';

// We use a dummy anon key format if missing so createClient does not immediately crash the entire app.
// Real auth/db requests will fail with 401 Unauthorized, but the app UI will load and can show error boundaries.
export const supabase = createClient(supabaseUrl, supabaseKey);
