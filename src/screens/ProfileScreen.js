import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/SupabaseService';

const ProfileScreen = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    fullName: '',
    phone: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalInfo: '',
    bloodType: '',
    allergies: '',
    medications: '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [showMedicalModal, setShowMedicalModal] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(true);
  const [locationSharing, setLocationSharing] = useState(true);

  useEffect(() => {
    loadUserProfile();
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    } catch (error) {
      console.error('Error checking auth state:', error);
    }
  };

  const loadUserProfile = async () => {
    try {
      const savedProfile = await AsyncStorage.getItem('userProfile');
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const saveProfile = async () => {
    try {
      await AsyncStorage.setItem('userProfile', JSON.stringify(profile));
      
      // If user is authenticated, save to Supabase as well
      if (user) {
        const { error } = await supabase
          .from('user_profiles')
          .upsert({
            id: user.id,
            full_name: profile.fullName,
            phone: profile.phone,
            emergency_contact_name: profile.emergencyContactName,
            emergency_contact_phone: profile.emergencyContactPhone,
            medical_info: profile.medicalInfo,
            blood_type: profile.bloodType,
            allergies: profile.allergies,
            medications: profile.medications,
          });

        if (error) {
          console.error('Error saving to Supabase:', error);
        }
      }

      setIsEditing(false);
      Alert.alert('Success', 'Profile saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save profile');
      console.error('Error saving profile:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      Alert.alert('Signed Out', 'You have been signed out successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to sign out');
    }
  };

  const ProfileField = ({ label, field, placeholder, multiline = false, icon }) => (
    <View style={styles.fieldContainer}>
      <View style={styles.fieldHeader}>
        <Ionicons name={icon} size={20} color="#FF0000" />
        <Text style={styles.fieldLabel}>{label}</Text>
      </View>
      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={profile[field]}
        onChangeText={(text) => handleInputChange(field, text)}
        placeholder={placeholder}
        editable={isEditing}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="person-circle" size={80} color="#FF0000" />
        <Text style={styles.headerTitle}>Emergency Profile</Text>
        <Text style={styles.headerSubtitle}>
          Keep your emergency information up to date
        </Text>
      </View>

      {/* Authentication Status */}
      <View style={styles.authSection}>
        {user ? (
          <View style={styles.authCard}>
            <Ionicons name="checkmark-circle" size={24} color="green" />
            <Text style={styles.authText}>Signed in as {user.email}</Text>
            <TouchableOpacity onPress={signOut} style={styles.signOutButton}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.authCard}>
            <Ionicons name="warning" size={24} color="orange" />
            <Text style={styles.authText}>Sign in to sync your profile</Text>
          </View>
        )}
      </View>

      {/* Profile Information */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <TouchableOpacity
            onPress={() => isEditing ? saveProfile() : setIsEditing(true)}
            style={styles.editButton}
          >
            <Ionicons 
              name={isEditing ? "checkmark" : "pencil"} 
              size={20} 
              color="white" 
            />
            <Text style={styles.editButtonText}>
              {isEditing ? 'Save' : 'Edit'}
            </Text>
          </TouchableOpacity>
        </View>

        <ProfileField
          label="Full Name"
          field="fullName"
          placeholder="Enter your full name"
          icon="person"
        />

        <ProfileField
          label="Phone Number"
          field="phone"
          placeholder="+91-XXXXXXXXXX"
          icon="call"
        />
      </View>

      {/* Emergency Contact */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Contact</Text>
        
        <ProfileField
          label="Contact Name"
          field="emergencyContactName"
          placeholder="Emergency contact name"
          icon="people"
        />

        <ProfileField
          label="Contact Phone"
          field="emergencyContactPhone"
          placeholder="+91-XXXXXXXXXX"
          icon="call-outline"
        />
      </View>

      {/* Medical Information */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Medical Information</Text>
          <TouchableOpacity
            onPress={() => setShowMedicalModal(true)}
            style={styles.infoButton}
          >
            <Ionicons name="information-circle" size={20} color="#FF0000" />
          </TouchableOpacity>
        </View>

        <ProfileField
          label="Blood Type"
          field="bloodType"
          placeholder="e.g., A+, B-, O+, AB-"
          icon="water"
        />

        <ProfileField
          label="Allergies"
          field="allergies"
          placeholder="List any allergies"
          icon="warning-outline"
          multiline
        />

        <ProfileField
          label="Current Medications"
          field="medications"
          placeholder="List current medications"
          icon="medical"
          multiline
        />

        <ProfileField
          label="Medical Conditions"
          field="medicalInfo"
          placeholder="Any relevant medical conditions"
          icon="fitness"
          multiline
        />
      </View>

      {/* App Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App Settings</Text>
        
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="notifications" size={20} color="#FF0000" />
            <Text style={styles.settingText}>Emergency Notifications</Text>
          </View>
          <Switch
            value={notificationEnabled}
            onValueChange={setNotificationEnabled}
            trackColor={{ false: '#767577', true: '#FF0000' }}
            thumbColor={notificationEnabled ? '#fff' : '#f4f3f4'}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="location" size={20} color="#FF0000" />
            <Text style={styles.settingText}>Share Location in Emergencies</Text>
          </View>
          <Switch
            value={locationSharing}
            onValueChange={setLocationSharing}
            trackColor={{ false: '#767577', true: '#FF0000' }}
            thumbColor={locationSharing ? '#fff' : '#f4f3f4'}
          />
        </View>
      </View>

      {/* Emergency Tips */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Emergency Tips</Text>
        <View style={styles.tipCard}>
          <Ionicons name="bulb" size={24} color="#FFA500" />
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Keep Your Profile Updated</Text>
            <Text style={styles.tipText}>
              Accurate medical information can save precious time during emergencies
            </Text>
          </View>
        </View>
        
        <View style={styles.tipCard}>
          <Ionicons name="shield-checkmark" size={24} color="#4CAF50" />
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Emergency Contact</Text>
            <Text style={styles.tipText}>
              Choose someone who is usually available and knows your medical history
            </Text>
          </View>
        </View>
      </View>

      {/* Medical Info Modal */}
      <Modal
        visible={showMedicalModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMedicalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Medical Information</Text>
              <TouchableOpacity onPress={() => setShowMedicalModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalText}>
                <Text style={styles.bold}>Why we collect this information:</Text>
                {'\n\n'}
                • Helps first responders provide appropriate care
                {'\n'}
                • Critical for medication interactions
                {'\n'}
                • Important for blood transfusions
                {'\n'}
                • Assists in identifying allergic reactions
                {'\n\n'}
                <Text style={styles.bold}>Privacy:</Text>
                {'\n\n'}
                Your medical information is encrypted and only shared with emergency responders when you trigger an emergency alert.
              </Text>
            </ScrollView>
            
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowMedicalModal(false)}
            >
              <Text style={styles.modalButtonText}>Understood</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  authSection: {
    margin: 10,
  },
  authCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
  },
  signOutButton: {
    backgroundColor: '#FF0000',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  signOutText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    padding: 15,
    borderRadius: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF0000',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  editButtonText: {
    color: 'white',
    marginLeft: 5,
    fontSize: 14,
    fontWeight: 'bold',
  },
  infoButton: {
    padding: 5,
  },
  fieldContainer: {
    marginBottom: 15,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F9F9F9',
  },
  multilineInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 10,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#F8F8F8',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  tipContent: {
    marginLeft: 15,
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  tipText: {
    fontSize: 12,
    color: '#666',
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
    maxHeight: '80%',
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
  modalText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  bold: {
    fontWeight: 'bold',
  },
  modalButton: {
    backgroundColor: '#FF0000',
    margin: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;