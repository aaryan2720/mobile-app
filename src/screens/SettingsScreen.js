import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  Slider,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

const SettingsScreen = () => {
  const [settings, setSettings] = useState({
    shakeSensitivity: 0.7, // 0.1 to 1.0
    enableShakeDetection: true,
    enableLocationSharing: true,
    enableNotifications: true,
    autoCallEmergency: false,
    shakerequiredCount: 5,
    emergencyTimeout: 10, // seconds
    soundAlerts: true,
    vibrationAlerts: true,
    shareLocationWithContacts: true,
    enableVoiceRecording: false,
  });
  
  const [permissionsStatus, setPermissionsStatus] = useState({
    location: 'unknown',
    notifications: 'unknown',
    motion: 'unknown',
  });
  
  const [showSensitivityModal, setShowSensitivityModal] = useState(false);
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);

  useEffect(() => {
    loadSettings();
    checkPermissions();
  }, []);

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('appSettings');
      if (savedSettings) {
        setSettings({ ...settings, ...JSON.parse(savedSettings) });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async (newSettings = settings) => {
    try {
      await AsyncStorage.setItem('appSettings', JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const checkPermissions = async () => {
    try {
      // Check location permission
      const locationStatus = await Location.getForegroundPermissionsAsync();
      
      // Check notification permission
      const notificationStatus = await Notifications.getPermissionsAsync();
      
      setPermissionsStatus({
        location: locationStatus.status,
        notifications: notificationStatus.status,
        motion: 'granted', // Motion sensor doesn't need explicit permission
      });
    } catch (error) {
      console.error('Error checking permissions:', error);
    }
  };

  const requestPermission = async (type) => {
    try {
      let result;
      switch (type) {
        case 'location':
          result = await Location.requestForegroundPermissionsAsync();
          setPermissionsStatus(prev => ({ ...prev, location: result.status }));
          break;
        case 'notifications':
          result = await Notifications.requestPermissionsAsync();
          setPermissionsStatus(prev => ({ ...prev, notifications: result.status }));
          break;
        default:
          return;
      }
      
      if (result.status === 'granted') {
        Alert.alert('Success', `${type} permission granted`);
      } else {
        Alert.alert('Permission Denied', `${type} permission is required for emergency features`);
      }
    } catch (error) {
      Alert.alert('Error', `Failed to request ${type} permission`);
    }
  };

  const updateSetting = (key, value) => {
    const newSettings = { ...settings, [key]: value };
    saveSettings(newSettings);
  };

  const resetToDefaults = () => {
    Alert.alert(
      'Reset Settings',
      'Are you sure you want to reset all settings to defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            const defaultSettings = {
              shakeSensitivity: 0.7,
              enableShakeDetection: true,
              enableLocationSharing: true,
              enableNotifications: true,
              autoCallEmergency: false,
              shakerequiredCount: 5,
              emergencyTimeout: 10,
              soundAlerts: true,
              vibrationAlerts: true,
              shareLocationWithContacts: true,
              enableVoiceRecording: false,
            };
            saveSettings(defaultSettings);
            Alert.alert('Reset Complete', 'All settings have been reset to defaults');
          },
        },
      ]
    );
  };

  const SettingRow = ({ icon, title, subtitle, value, onPress, type = 'switch', children }) => (
    <TouchableOpacity style={styles.settingRow} onPress={onPress} disabled={type === 'switch'}>
      <View style={styles.settingLeft}>
        <Ionicons name={icon} size={24} color="#FF0000" />
        <View style={styles.settingTextContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingRight}>
        {type === 'switch' ? (
          <Switch
            value={value}
            onValueChange={onPress}
            trackColor={{ false: '#767577', true: '#FF0000' }}
            thumbColor={value ? '#fff' : '#f4f3f4'}
          />
        ) : type === 'value' ? (
          <Text style={styles.settingValue}>{value}</Text>
        ) : (
          children
        )}
        {type !== 'switch' && <Ionicons name="chevron-forward" size={20} color="#CCC" />}
      </View>
    </TouchableOpacity>
  );

  const PermissionRow = ({ icon, title, status, onRequest }) => (
    <View style={styles.permissionRow}>
      <View style={styles.settingLeft}>
        <Ionicons name={icon} size={24} color="#FF0000" />
        <Text style={styles.settingTitle}>{title}</Text>
      </View>
      <View style={styles.permissionRight}>
        <View style={[styles.statusBadge, status === 'granted' ? styles.granted : styles.denied]}>
          <Text style={[styles.statusText, status === 'granted' ? styles.grantedText : styles.deniedText]}>
            {status === 'granted' ? 'Granted' : 'Not Granted'}
          </Text>
        </View>
        {status !== 'granted' && (
          <TouchableOpacity style={styles.requestButton} onPress={onRequest}>
            <Text style={styles.requestButtonText}>Grant</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="settings" size={60} color="#FF0000" />
        <Text style={styles.headerTitle}>Emergency Settings</Text>
        <Text style={styles.headerSubtitle}>
          Configure your emergency response preferences
        </Text>
      </View>

      {/* Permissions Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Permissions</Text>
        <Text style={styles.sectionSubtitle}>
          These permissions are required for emergency features to work properly
        </Text>
        
        <PermissionRow
          icon="location"
          title="Location Access"
          status={permissionsStatus.location}
          onRequest={() => requestPermission('location')}
        />
        
        <PermissionRow
          icon="notifications"
          title="Notifications"
          status={permissionsStatus.notifications}
          onRequest={() => requestPermission('notifications')}
        />
        
        <PermissionRow
          icon="phone-portrait"
          title="Motion Sensors"
          status={permissionsStatus.motion}
        />
      </View>

      {/* Emergency Detection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Detection</Text>
        
        <SettingRow
          icon="phone-portrait"
          title="Shake Detection"
          subtitle="Detect emergency through device shaking"
          value={settings.enableShakeDetection}
          onPress={(value) => updateSetting('enableShakeDetection', value)}
        />
        
        <SettingRow
          icon="speedometer"
          title="Shake Sensitivity"
          subtitle={`Current: ${Math.round(settings.shakeSensitivity * 100)}%`}
          value={`${Math.round(settings.shakeSensitivity * 100)}%`}
          type="value"
          onPress={() => setShowSensitivityModal(true)}
        />
        
        <SettingRow
          icon="repeat"
          title="Required Shakes"
          subtitle="Number of shakes needed to trigger emergency"
          value={`${settings.shakerequiredCount} shakes`}
          type="value"
          onPress={() => {
            Alert.alert(
              'Required Shakes',
              'How many shakes should trigger an emergency?',
              [
                { text: '3', onPress: () => updateSetting('shakerequiredCount', 3) },
                { text: '5', onPress: () => updateSetting('shakerequiredCount', 5) },
                { text: '7', onPress: () => updateSetting('shakerequiredCount', 7) },
                { text: 'Cancel', style: 'cancel' },
              ]
            );
          }}
        />
        
        <SettingRow
          icon="timer"
          title="Emergency Timeout"
          subtitle="Time to cancel false alarms"
          value={`${settings.emergencyTimeout} seconds`}
          type="value"
          onPress={() => setShowTimeoutModal(true)}
        />
      </View>

      {/* Location & Privacy */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location & Privacy</Text>
        
        <SettingRow
          icon="location"
          title="Share Location"
          subtitle="Share your location with emergency services"
          value={settings.enableLocationSharing}
          onPress={(value) => updateSetting('enableLocationSharing', value)}
        />
        
        <SettingRow
          icon="people"
          title="Share with Emergency Contacts"
          subtitle="Also share location with your emergency contacts"
          value={settings.shareLocationWithContacts}
          onPress={(value) => updateSetting('shareLocationWithContacts', value)}
        />
      </View>

      {/* Emergency Response */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Response</Text>
        
        <SettingRow
          icon="call"
          title="Auto-Call Emergency Services"
          subtitle="Automatically call 112 after emergency is triggered"
          value={settings.autoCallEmergency}
          onPress={(value) => updateSetting('autoCallEmergency', value)}
        />
        
        <SettingRow
          icon="mic"
          title="Voice Recording"
          subtitle="Record audio during emergency for evidence"
          value={settings.enableVoiceRecording}
          onPress={(value) => updateSetting('enableVoiceRecording', value)}
        />
      </View>

      {/* Notifications & Alerts */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications & Alerts</Text>
        
        <SettingRow
          icon="notifications"
          title="Push Notifications"
          subtitle="Receive emergency updates and alerts"
          value={settings.enableNotifications}
          onPress={(value) => updateSetting('enableNotifications', value)}
        />
        
        <SettingRow
          icon="volume-high"
          title="Sound Alerts"
          subtitle="Play sound when emergency is triggered"
          value={settings.soundAlerts}
          onPress={(value) => updateSetting('soundAlerts', value)}
        />
        
        <SettingRow
          icon="phone-portrait"
          title="Vibration Alerts"
          subtitle="Vibrate when emergency is triggered"
          value={settings.vibrationAlerts}
          onPress={(value) => updateSetting('vibrationAlerts', value)}
        />
      </View>

      {/* Danger Zone */}
      <View style={[styles.section, styles.dangerSection]}>
        <Text style={[styles.sectionTitle, styles.dangerTitle]}>Danger Zone</Text>
        
        <TouchableOpacity style={styles.dangerButton} onPress={resetToDefaults}>
          <Ionicons name="refresh" size={20} color="#FF0000" />
          <Text style={styles.dangerButtonText}>Reset All Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Sensitivity Modal */}
      <Modal
        visible={showSensitivityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSensitivityModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Shake Sensitivity</Text>
              <TouchableOpacity onPress={() => setShowSensitivityModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.modalDescription}>
                Adjust how sensitive the shake detection should be. Higher values require stronger shakes.
              </Text>
              
              <View style={styles.sliderContainer}>
                <Text style={styles.sliderLabel}>
                  Sensitivity: {Math.round(settings.shakeSensitivity * 100)}%
                </Text>
                <Slider
                  style={styles.slider}
                  minimumValue={0.1}
                  maximumValue={1.0}
                  value={settings.shakeSensitivity}
                  onValueChange={(value) => 
                    setSettings(prev => ({ ...prev, shakeSensitivity: value }))
                  }
                  minimumTrackTintColor="#FF0000"
                  maximumTrackTintColor="#DDD"
                  thumbStyle={{ backgroundColor: '#FF0000' }}
                />
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderEndLabel}>Less Sensitive</Text>
                  <Text style={styles.sliderEndLabel}>More Sensitive</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => {
                  saveSettings();
                  setShowSensitivityModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Timeout Modal */}
      <Modal
        visible={showTimeoutModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimeoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Emergency Timeout</Text>
              <TouchableOpacity onPress={() => setShowTimeoutModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.modalDescription}>
                How long should you have to cancel a false emergency alert?
              </Text>
              
              <View style={styles.timeoutOptions}>
                {[5, 10, 15, 20, 30].map(seconds => (
                  <TouchableOpacity
                    key={seconds}
                    style={[
                      styles.timeoutOption,
                      settings.emergencyTimeout === seconds && styles.selectedTimeout
                    ]}
                    onPress={() => {
                      updateSetting('emergencyTimeout', seconds);
                      setShowTimeoutModal(false);
                    }}
                  >
                    <Text style={[
                      styles.timeoutOptionText,
                      settings.emergencyTimeout === seconds && styles.selectedTimeoutText
                    ]}>
                      {seconds} seconds
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Emergency Response System v1.0.0
        </Text>
        <Text style={styles.footerSubtext}>
          Designed to save lives in critical situations
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    alignItems: 'center',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF0000',
    marginTop: 10,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    padding: 15,
    paddingBottom: 5,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#666',
    paddingHorizontal: 15,
    paddingBottom: 10,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingTextContainer: {
    marginLeft: 15,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingValue: {
    fontSize: 14,
    color: '#666',
    marginRight: 5,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  permissionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 10,
  },
  granted: {
    backgroundColor: '#E8F5E8',
  },
  denied: {
    backgroundColor: '#FFE8E8',
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  grantedText: {
    color: '#4CAF50',
  },
  deniedText: {
    color: '#F44336',
  },
  requestButton: {
    backgroundColor: '#FF0000',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 5,
  },
  requestButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  dangerSection: {
    borderWidth: 1,
    borderColor: '#FFE8E8',
  },
  dangerTitle: {
    color: '#FF0000',
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#FF0000',
    borderRadius: 8,
    backgroundColor: '#FFF5F5',
  },
  dangerButtonText: {
    color: '#FF0000',
    fontWeight: 'bold',
    marginLeft: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 15,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    padding: 20,
  },
  modalDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  sliderContainer: {
    marginVertical: 10,
  },
  sliderLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  sliderEndLabel: {
    fontSize: 12,
    color: '#666',
  },
  modalActions: {
    padding: 20,
    paddingTop: 0,
  },
  modalButton: {
    backgroundColor: '#FF0000',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  timeoutOptions: {
    marginTop: 10,
  },
  timeoutOption: {
    padding: 15,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  selectedTimeout: {
    borderColor: '#FF0000',
    backgroundColor: '#FFF5F5',
  },
  timeoutOptionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedTimeoutText: {
    color: '#FF0000',
    fontWeight: 'bold',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
  },
  footerSubtext: {
    fontSize: 10,
    color: '#CCC',
    marginTop: 2,
  },
});

export default SettingsScreen;