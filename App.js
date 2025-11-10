import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, ActivityIndicator, Alert, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-gesture-handler';
import { supabase } from './src/services/SupabaseService';
import { testSupabaseConnection } from './src/utils/testSupabase';
import AppNavigator from './src/navigation/AppNavigator';
import AuthNavigator from './src/navigation/AuthNavigator';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Test Supabase connection first
      const connectionResult = await testSupabaseConnection();
      if (!connectionResult) {
        setConnectionError(true);
        setIsLoading(false);
        return;
      }

      // Check authentication state
      await checkAuthState();
      
      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (event, session) => {
          console.log('Auth state changed:', event, session?.user?.email);
          setIsAuthenticated(!!session);
          setIsLoading(false);
        }
      );

      return () => subscription?.unsubscribe();
    } catch (error) {
      console.error('App initialization failed:', error);
      setConnectionError(true);
      setIsLoading(false);
    }
  };

  const checkAuthState = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Auth check error:', error);
        setConnectionError(true);
        return;
      }
      
      console.log('Initial auth state:', !!session, session?.user?.email);
      setIsAuthenticated(!!session);
    } catch (error) {
      console.error('Error checking auth state:', error);
      setConnectionError(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (connectionError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Connection Error</Text>
        <Text style={styles.errorText}>
          Unable to connect to the server. Please check your internet connection and try again.
        </Text>
        <Text style={styles.errorSubText}>
          You can still use basic features by continuing as a guest.
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF0000" />
        <Text style={styles.loadingText}>Loading Emergency Response...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      {isAuthenticated ? <AppNavigator /> : <AuthNavigator />}
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF0000',
    marginBottom: 20,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 15,
  },
  errorSubText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});


