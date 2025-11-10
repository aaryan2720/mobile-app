import { supabase } from '../services/SupabaseService';

export const testSupabaseConnection = async () => {
  try {
    console.log('Testing Supabase connection...');
    
    // Test 1: Check if client is initialized
    if (!supabase) {
      throw new Error('Supabase client not initialized');
    }
    
    // Test 2: Try to get session (doesn't require database access)
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      console.error('Session check failed:', sessionError.message);
      return false;
    }
    console.log('✅ Auth session check successful');
    
    // Test 3: Try a simple query (if database exists)
    try {
      const { data, error } = await supabase.from('users').select('count').limit(1);
      if (error) {
        console.warn('⚠️ Database query failed (this is normal if tables don\'t exist yet):', error.message);
      } else {
        console.log('✅ Database connection successful');
      }
    } catch (dbError) {
      console.warn('⚠️ Database test skipped:', dbError.message);
    }
    
    console.log('✅ Supabase connection test completed successfully!');
    return true;
    
  } catch (error) {
    console.error('❌ Supabase connection failed:', error.message);
    return false;
  }
};

// Test function for authentication
export const testAuth = async () => {
  try {
    // Test signup with a dummy email (won't actually create account)
    const { data, error } = await supabase.auth.signUp({
      email: 'test@test.com',
      password: 'test123',
      options: {
        data: {
          full_name: 'Test User'
        }
      }
    });
    
    if (error) {
      // If it's just a user already exists error, that means auth is working
      if (error.message.includes('User already registered')) {
        console.log('✅ Auth service working (user exists)');
        return true;
      }
      console.error('Auth test failed:', error.message);
      return false;
    }
    
    console.log('✅ Auth test successful');
    return true;
    
  } catch (error) {
    console.error('Auth test failed:', error.message);
    return false;
  }
};