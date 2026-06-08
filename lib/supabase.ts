import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://cygrtdfdcjrxxdqailhb.supabase.co';
const supabaseKey = 'sb_publishable_0srV3VT20CAetYTVmfzY-g__mBiNdRH';

export const supabase = createClient(supabaseUrl, supabaseKey);
