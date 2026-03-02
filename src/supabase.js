import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || 'https://vgblnqyzxkniarcerljd.supabase.co';
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnYmxucXl6eGtuaWFyY2VybGpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE4MTQ5NzUsImV4cCI6MjA4NzM5MDk3NX0.mDI_QmQ8OH7LQ3Qb6Of9ORAMijoWKRx8QWm0Zv21_4g';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
