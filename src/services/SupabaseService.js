import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = 'https://bemmclscajbamqonvify.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJlbW1jbHNjYWpiYW1xb252aWZ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI1MzkwNTQsImV4cCI6MjA3ODExNTA1NH0.BEpmcsgUkioKtld6MR_pE5V4GrOdRMXPoR-AGsrOkp8';

// Validate configuration
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase configuration. Please check your environment variables.');
}

// Create Supabase client with options
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Test connection function
export const testConnection = async () => {
  try {
    const { data, error } = await supabase.from('users').select('count').limit(1);
    if (error) {
      console.error('Supabase connection error:', error.message);
      return false;
    }
    console.log('Supabase connection successful!');
    return true;
  } catch (error) {
    console.error('Supabase connection failed:', error.message);
    return false;
  }
};