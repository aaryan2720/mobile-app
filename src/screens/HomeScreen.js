import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  ScrollView,
  Modal,
  ActivityIndicator,
  Linking,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { DeviceMotion } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/SupabaseService';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('checking');
  const [emergencyCountdown, setEmergencyCountdown] = useState(null);
  const [countdownInterval, setCountdownInterval] = useState(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [isShakeDetectionActive, setIsShakeDetectionActive] = useState(true);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [nearbyServices, setNearbyServices] = useState({
    police: null,
    hospital: null,
    fireStation: null,
  });

  useEffect(() => {
    requestLocationPermission();
    loadEmergencyContacts();
    setupShakeDetection();
    
    return () => {
      if (countdownInterval) {
        clearInterval(countdownInterval);
      }
      DeviceMotion.removeAllListeners();
    };
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
        setLocationStatus('granted');
        findNearbyServices(currentLocation);
      } else {
        setLocationStatus('denied');
        Alert.alert(
          'Location Permission Required',
          'Emergency services need your location to provide help. Please enable location access in settings.',
          [
            { text: 'Settings', onPress: () => Linking.openSettings() },
            { text: 'Later', style: 'cancel' }
          ]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setLocationStatus('error');
    }
  };

  const setupShakeDetection = async () => {
    try {
      const settings = await AsyncStorage.getItem('appSettings');
      const parsedSettings = settings ? JSON.parse(settings) : {};
      
      if (parsedSettings.enableShakeDetection !== false) {
        DeviceMotion.setUpdateInterval(100);
        
        const subscription = DeviceMotion.addListener(({ acceleration }) => {
          if (acceleration) {
            const { x, y, z } = acceleration;
            const force = Math.sqrt(x * x + y * y + z * z);
            
            const sensitivity = parsedSettings.shakeSensitivity || 0.7;
            const threshold = 2.5 * sensitivity;
            
            if (force > threshold) {
              handleShakeDetected();
            }
          }
        });
        
        return () => subscription && subscription.remove();
      }
    } catch (error) {
      console.error('Error setting up shake detection:', error);
    }
  };

  const handleShakeDetected = async () => {
    if (isEmergencyActive || !isShakeDetectionActive) return;
    
    const newShakeCount = shakeCount + 1;
    setShakeCount(newShakeCount);
    
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const settings = await AsyncStorage.getItem('appSettings');
    const parsedSettings = settings ? JSON.parse(settings) : {};
    const requiredShakes = parsedSettings.shakerequiredCount || 5;
    
    if (newShakeCount >= requiredShakes) {
      triggerEmergency('shake');
    } else {
      setTimeout(() => setShakeCount(0), 3000); // Reset after 3 seconds
    }
  };

  const triggerEmergency = async (type = 'manual') => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      
      const settings = await AsyncStorage.getItem('appSettings');
      const parsedSettings = settings ? JSON.parse(settings) : {};
      const timeout = parsedSettings.emergencyTimeout || 10;
      
      setEmergencyCountdown(timeout);
      setIsEmergencyActive(true);
      
      const interval = setInterval(() => {
        setEmergencyCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            confirmEmergency(type);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      setCountdownInterval(interval);
    } catch (error) {
      console.error('Error triggering emergency:', error);
      Alert.alert('Error', 'Failed to trigger emergency alert');
    }
  };

  const cancelEmergency = () => {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      setCountdownInterval(null);
    }
    setEmergencyCountdown(null);
    setIsEmergencyActive(false);
    setShakeCount(0);
    
    Alert.alert('Emergency Cancelled', 'Emergency alert has been cancelled');
  };

  const confirmEmergency = async (type) => {
    try {
      const currentLocation = location || await getCurrentLocation();
      
      const emergencyData = {
        latitude: currentLocation?.coords?.latitude,
        longitude: currentLocation?.coords?.longitude,
        emergency_type: type === 'shake' ? 'Silent Alert' : 'Manual Alert',
        status: 'active',
        description: `Emergency triggered via ${type}`,
        created_at: new Date().toISOString(),
      };

      // Save to Supabase if authenticated
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        emergencyData.user_id = user.id;
        const { error } = await supabase.from('emergencies').insert(emergencyData);
        if (error) console.error('Supabase error:', error);
      }

      // Save locally
      const emergencyWithId = { ...emergencyData, id: Date.now().toString() };
      const existingHistory = await AsyncStorage.getItem('emergencyHistory');
      const history = existingHistory ? JSON.parse(existingHistory) : [];
      await AsyncStorage.setItem('emergencyHistory', JSON.stringify([emergencyWithId, ...history]));

      setIsEmergencyActive(false);
      setEmergencyCountdown(null);
      
      // Auto-call emergency if enabled
      const settings = await AsyncStorage.getItem('appSettings');
      const parsedSettings = settings ? JSON.parse(settings) : {};
      
      if (parsedSettings.autoCallEmergency) {
        Linking.openURL('tel:112');
      }

      // Navigate to emergency detail
      navigation.navigate('EmergencyDetail', { emergency: emergencyWithId });
      
    } catch (error) {
      console.error('Error confirming emergency:', error);
      Alert.alert('Error', 'Failed to send emergency alert');
    }
  };

  const getCurrentLocation = async () => {
    try {
      return await Location.getCurrentPositionAsync({});
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  const findNearbyServices = async (currentLocation) => {
    if (!currentLocation) return;
    
    try {
      // This is a placeholder - you would integrate with actual emergency services API
      setNearbyServices({
        police: { name: 'Delhi Police Station', distance: '0.8 km', phone: '100' },
        hospital: { name: 'AIIMS Hospital', distance: '1.2 km', phone: '102' },
        fireStation: { name: 'Fire Station 1', distance: '0.5 km', phone: '101' },
      });
    } catch (error) {
      console.error('Error finding nearby services:', error);
    }
  };

  const loadEmergencyContacts = async () => {
    try {
      const profile = await AsyncStorage.getItem('userProfile');
      if (profile) {
        const parsedProfile = JSON.parse(profile);
        if (parsedProfile.emergencyContactPhone) {
          setEmergencyContacts([{
            name: parsedProfile.emergencyContactName || 'Emergency Contact',
            phone: parsedProfile.emergencyContactPhone,
          }]);
        }
      }
    } catch (error) {
      console.error('Error loading emergency contacts:', error);
    }
  };

  const callEmergencyService = (number) => {
    Alert.alert(
      'Call Emergency Service',
      `Do you want to call ${number}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call', onPress: () => Linking.openURL(`tel:${number}`) }
      ]
    );
  };

  const QuickActionButton = ({ icon, title, color, onPress, disabled }) => (
    <TouchableOpacity
      style={[styles.quickActionButton, { backgroundColor: color }, disabled && styles.disabledButton]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Ionicons name={icon} size={30} color="white" />
      <Text style={styles.quickActionText}>{title}</Text>
    </TouchableOpacity>
  );

  const ServiceCard = ({ icon, title, subtitle, phone, color }) => (
    <TouchableOpacity 
      style={styles.serviceCard}
      onPress={() => callEmergencyService(phone)}
    >
      <View style={[styles.serviceIcon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={24} color="white" />
      </View>
      <View style={styles.serviceInfo}>
        <Text style={styles.serviceTitle}>{title}</Text>
        <Text style={styles.serviceSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="call" size={20} color={color} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Status Bar */}
        <View style={styles.statusBar}>
          <View style={styles.locationStatus}>
            <Ionicons 
              name={locationStatus === 'granted' ? 'location' : 'location-outline'} 
              size={16} 
              color={locationStatus === 'granted' ? '#4CAF50' : '#FF9800'} 
            />
            <Text style={styles.statusText}>
              {locationStatus === 'granted' ? 'Location Active' : 
               locationStatus === 'denied' ? 'Location Denied' : 
               'Getting Location...'}
            </Text>
          </View>
          
          <View style={styles.shakeStatus}>
            <Ionicons 
              name={isShakeDetectionActive ? 'phone-portrait' : 'phone-portrait-outline'} 
              size={16} 
              color={isShakeDetectionActive ? '#4CAF50' : '#CCC'} 
            />
            <Text style={styles.statusText}>
              {isShakeDetectionActive ? 'Shake Active' : 'Shake Disabled'}
            </Text>
            {shakeCount > 0 && (
              <View style={styles.shakeCounter}>
                <Text style={styles.shakeCountText}>{shakeCount}/5</Text>
              </View>
            )}
          </View>
        </View>

        {/* Main Emergency Button */}
        <View style={styles.emergencySection}>
          <TouchableOpacity
            style={[styles.emergencyButton, isEmergencyActive && styles.emergencyButtonActive]}
            onPress={() => triggerEmergency('manual')}
            disabled={isEmergencyActive}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={isEmergencyActive ? ['#FF6B6B', '#FF0000'] : ['#FF0000', '#CC0000']}
              style={styles.emergencyButtonGradient}
            >
              <Ionicons name="warning" size={60} color="white" />
              <Text style={styles.emergencyButtonText}>
                {isEmergencyActive ? 'EMERGENCY ACTIVE' : 'EMERGENCY'}
              </Text>
              <Text style={styles.emergencyButtonSubtext}>
                {isEmergencyActive ? 'Sending Alert...' : 'Tap for Help'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          
          <Text style={styles.emergencyTip}>
            Shake your phone 5 times quickly for silent emergency alert
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <QuickActionButton
              icon="call"
              title="Call 112"
              color="#FF0000"
              onPress={() => callEmergencyService('112')}
            />
            <QuickActionButton
              icon="medical"
              title="Medical"
              color="#4CAF50"
              onPress={() => callEmergencyService('102')}
            />
            <QuickActionButton
              icon="shield"
              title="Police"
              color="#2196F3"
              onPress={() => callEmergencyService('100')}
            />
            <QuickActionButton
              icon="flame"
              title="Fire"
              color="#FF9800"
              onPress={() => callEmergencyService('101')}
            />
          </View>
        </View>

        {/* Nearby Services */}
        <View style={styles.servicesSection}>
          <Text style={styles.sectionTitle}>Nearby Emergency Services</Text>
          
          <ServiceCard
            icon="shield"
            title={nearbyServices.police?.name || 'Police Station'}
            subtitle={nearbyServices.police?.distance || 'Locating...'}
            phone="100"
            color="#2196F3"
          />
          
          <ServiceCard
            icon="medical"
            title={nearbyServices.hospital?.name || 'Hospital'}
            subtitle={nearbyServices.hospital?.distance || 'Locating...'}
            phone="102"
            color="#4CAF50"
          />
          
          <ServiceCard
            icon="flame"
            title={nearbyServices.fireStation?.name || 'Fire Station'}
            subtitle={nearbyServices.fireStation?.distance || 'Locating...'}
            phone="101"
            color="#FF9800"
          />
        </View>

        {/* Emergency Contacts */}
        {emergencyContacts.length > 0 && (
          <View style={styles.contactsSection}>
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
            {emergencyContacts.map((contact, index) => (
              <TouchableOpacity 
                key={index} 
                style={styles.contactCard}
                onPress={() => callEmergencyService(contact.phone)}
              >
                <Ionicons name="person-circle" size={40} color="#FF0000" />
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactPhone}>{contact.phone}</Text>
                </View>
                <Ionicons name="call" size={20} color="#FF0000" />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Emergency Countdown Modal */}
      <Modal visible={isEmergencyActive} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.countdownModal}>
            <Ionicons name="warning" size={80} color="#FF0000" />
            <Text style={styles.countdownTitle}>Emergency Alert</Text>
            <Text style={styles.countdownSubtitle}>
              Sending emergency alert in:
            </Text>
            <Text style={styles.countdownNumber}>{emergencyCountdown}</Text>
            
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={cancelEmergency}
            >
              <Text style={styles.cancelButtonText}>Cancel Emergency</Text>
            </TouchableOpacity>
            
            <Text style={styles.countdownNote}>
              Emergency services will be notified automatically
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  locationStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shakeStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  statusText: {
    marginLeft: 5,
    fontSize: 12,
    color: '#666',
  },
  shakeCounter: {
    marginLeft: 5,
    backgroundColor: '#FF0000',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  shakeCountText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emergencySection: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: 'white',
    margin: 15,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emergencyButton: {
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: width * 0.3,
    overflow: 'hidden',
    marginBottom: 15,
  },
  emergencyButtonActive: {
    transform: [{ scale: 1.05 }],
  },
  emergencyButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
  },
  emergencyButtonSubtext: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: 5,
  },
  emergencyTip: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    fontStyle: 'italic',
  },
  quickActionsSection: {
    margin: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    width: (width - 60) / 2,
    aspectRatio: 2,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  disabledButton: {
    backgroundColor: '#CCC',
  },
  quickActionText: {
    color: 'white',
    fontWeight: 'bold',
    marginTop: 5,
  },
  servicesSection: {
    margin: 15,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  serviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  serviceSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  contactsSection: {
    margin: 15,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  contactInfo: {
    flex: 1,
    marginLeft: 15,
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  contactPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdownModal: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    margin: 30,
    minWidth: width * 0.8,
  },
  countdownTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF0000',
    marginTop: 15,
    marginBottom: 10,
  },
  countdownSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  countdownNumber: {
    fontSize: 60,
    fontWeight: 'bold',
    color: '#FF0000',
    marginBottom: 30,
  },
  cancelButton: {
    backgroundColor: '#FF0000',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 15,
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  countdownNote: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});

export default HomeScreen;