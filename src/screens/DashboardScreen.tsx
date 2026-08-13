import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';

const themeColors = {
  primary: '#F4C430',
  dark: '#0E0E0E',
};

const DashboardScreen = () => {
  const { user, logout } = useAuth();
  const navigation = useNavigation<any>();

  const handleLogout = async () => {
    await logout();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#131313" />
      {/* --- HEADER --- */}
      <View style={styles.header}>
        <Text style={styles.headerLogo}>LinkTasker</Text>
        <TouchableOpacity style={styles.headerRight} activeOpacity={0.7}>
          <Ionicons name="menu" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.profileCard}>
          <Ionicons name="person-circle-outline" size={80} color={themeColors.primary} />
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'No email provided'}</Text>
          {user?.userType && (
            <Text style={styles.userType}>{user.userType}</Text>
          )}

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#000" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },
  header: {
    backgroundColor: '#131313',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(57,57,57,0.4)',
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLogo: {
    fontWeight: '800',
    fontSize: 20,
    color: themeColors.primary,
    letterSpacing: 0.5,
  },
  headerRight: {
    padding: 4,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  profileCard: {
    backgroundColor: '#1A1A1A',
    width: '100%',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(78,70,52,0.3)',
  },
  userName: {
    fontWeight: '800',
    fontSize: 24,
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#979897',
    marginBottom: 8,
  },
  userType: {
    fontSize: 12,
    color: themeColors.primary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 32,
    backgroundColor: 'rgba(244,196,48,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: themeColors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 50,
    gap: 8,
  },
  logoutText: {
    fontWeight: '700',
    fontSize: 16,
    color: '#000000',
  },
});

export default DashboardScreen;
