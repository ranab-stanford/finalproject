import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gcburptqupfcfmcjrucl.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjYnVycHRxdXBmY2ZtY2pydWNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMzNDM3MzQsImV4cCI6MjA3ODkxOTczNH0.hrBjZQCxvKthM30wJW150B0EscYVhK0jxaqfLV2xoic';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    storage: AsyncStorage,
    detectSessionInUrl: false,
  },
});

