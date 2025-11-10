import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

const { width, height } = Dimensions.get('window');

const WelcomeScreen = ({ navigation }) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <StatusBar style="light" backgroundColor="#FF0000" />
      
      {/* Hero Section */}
      <View style={styles.heroSection}>
        <View style={styles.logoContainer}>
          <Ionicons name="medical" size={100} color="#FF0000" />
        </View>
        
        <Text style={styles.title}>Emergency Response</Text>
        <Text style={styles.subtitle}>Your Safety, Our Priority</Text>
      </View>

      {/* Features Section */}
      <View style={styles.featuresSection}>
        <View style={styles.featureCard}>
          <Ionicons name="location" size={40} color="#FF0000" />
          <Text style={styles.featureTitle}>Quick Location Sharing</Text>
          <Text style={styles.featureDescription}>
            Share your exact location with emergency services instantly
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Ionicons name="call" size={40} color="#FF0000" />
          <Text style={styles.featureTitle}>Emergency Contacts</Text>
          <Text style={styles.featureDescription}>
            Automatically alert your emergency contacts when needed
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Ionicons name="shield-checkmark" size={40} color="#FF0000" />
          <Text style={styles.featureTitle}>Silent Alert System</Text>
          <Text style={styles.featureDescription}>
            Trigger help discreetly when you can't make a call
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonSection}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate('Signup')}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>Get Started</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Login')}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryButtonText}>I already have an account</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.guestButton}
          onPress={() => {
            // TODO: Add guest mode functionality
            // For now, navigate to login
            navigation.navigate('Login');
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.guestButtonText}>Continue as Guest</Text>
        </TouchableOpacity>
      </View>

      {/* Emergency Notice */}
      <View style={styles.emergencyNotice}>
        <Ionicons name="warning" size={24} color="#FF6600" />
        <View style={styles.emergencyTextContainer}>
          <Text style={styles.emergencyTitle}>For Immediate Emergency</Text>
          <Text style={styles.emergencyText}>
            Call 112 (Emergency Services) or 100 (Police) directly
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  logoContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFF5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#FF0000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF0000',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  featuresSection: {
    paddingVertical: 20,
  },
  featureCard: {
    backgroundColor: '#FAFAFA',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#FF0000',
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
    marginBottom: 8,
    textAlign: 'center',
  },
  featureDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonSection: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#FF0000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 25,
    width: width * 0.8,
    marginBottom: 15,
    shadowColor: '#FF0000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 10,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FF0000',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 25,
    width: width * 0.8,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#FF0000',
    fontSize: 16,
    fontWeight: '600',
  },
  guestButton: {
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 10,
  },
  guestButtonText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  emergencyNotice: {
    flexDirection: 'row',
    backgroundColor: '#FFF8E1',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#FF6600',
  },
  emergencyTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF6600',
    marginBottom: 2,
  },
  emergencyText: {
    fontSize: 12,
    color: '#B8860B',
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default WelcomeScreen;