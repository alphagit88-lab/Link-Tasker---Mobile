import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import { requestUserPermission, getFcmToken, updatePushToken, registerAppWithFCM } from '../utils/fcmNotifications';
import { navigate } from '../navigation/navigationRef';

export interface Profile {
  id: number;
  profileTypeId: number;
  profileCategoryId: number;
  profileCategory: string;
  profileName: string;
  jobsPosted: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  userType: string;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
  userType: string;
}

interface AuthContextType {
  user: User | null;
  profiles: Profile[];
  activeProfile: Profile | null;
  setActiveProfile: (profile: Profile) => void;
  token: string | null;
  loading: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; message?: string; profiles?: Profile[]; user?: User }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshProfiles: () => Promise<Profile[]>;
  isAuthenticated: boolean;
  rememberedPhone: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [rememberedPhone, setRememberedPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();

    const authErrorSubscription = DeviceEventEmitter.addListener('auth_error', () => {
      logout();
    });

    return () => {
      authErrorSubscription.remove();
    };
  }, []);

  // Flush all auth data from storage whenever user session ends
  useEffect(() => {
    if (!loading && !token) {
      AsyncStorage.multiRemove(['token', 'user', 'profiles']).catch(e =>
        console.error('Error flushing auth storage:', e)
      );
    }
  }, [token, loading]);

  // Sync FCM Push Token whenever user is authenticated
  useEffect(() => {
    const syncPushToken = async () => {
      if (user?.id && token) {
        console.log('Auth: User authenticated, syncing FCM token...');
        const hasPermission = await requestUserPermission();
        if (hasPermission) {
          await registerAppWithFCM();
          const fcmToken = await getFcmToken();
          if (fcmToken) {
            await updatePushToken(fcmToken);
          }
        }
      }
    };

    syncPushToken();
  }, [user?.id, token]);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      const storedProfiles = await AsyncStorage.getItem('profiles');
      const storedPhone = await AsyncStorage.getItem('rememberedPhone');

      if (storedToken) {
        setToken(storedToken);
      }
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
      if (storedProfiles) {
        const parsed = JSON.parse(storedProfiles);
        setProfiles(parsed);
        // Default active profile to first (provider) on app load
        if (parsed.length > 0) setActiveProfile(parsed[0]);
      }
      if (storedPhone) {
        setRememberedPhone(storedPhone);
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (identifier: string, password: string, rememberMe: boolean = false) => {
    try {
      const requestData = {
        email: identifier,
        password: password,
        remember: rememberMe,
      };

      const response = await api.post<{ user: User; token?: string; profiles?: Profile[] }>(ENDPOINTS.AUTH.LOGIN, requestData);

      if (response.success && response.data) {
        const { user, token, profiles: userProfiles } = response.data;
        if (token) {
          await AsyncStorage.setItem('token', token);
          setToken(token);
        }
        await AsyncStorage.setItem('user', JSON.stringify(user));
        setUser(user);

        if (userProfiles) {
          await AsyncStorage.setItem('profiles', JSON.stringify(userProfiles));
          setProfiles(userProfiles);
          // Default active profile to first (provider) on login
          if (userProfiles.length > 0) setActiveProfile(userProfiles[0]);
        }

        if (rememberMe) {
          await AsyncStorage.setItem('rememberedPhone', identifier);
          setRememberedPhone(identifier);
        } else {
          await AsyncStorage.removeItem('rememberedPhone');
          setRememberedPhone(null);
        }

        return { success: true, profiles: userProfiles, user };
      } else {
        return { success: false, message: response.message || 'Login failed' };
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Login failed',
      };
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      const response = await api.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        return { success: false, message: response.message || 'Failed to send reset email' };
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to send reset email',
      };
    }
  };

  const refreshProfiles = async (): Promise<Profile[]> => {
    try {
      const response = await api.get<Profile[]>(ENDPOINTS.USER_PROFILE.GET_ALL);
      if (response.success && response.data) {
        const updatedProfiles = response.data;
        await AsyncStorage.setItem('profiles', JSON.stringify(updatedProfiles));
        setProfiles(updatedProfiles);
        return updatedProfiles;
      }
    } catch (error) {
      console.error('Error refreshing profiles:', error);
    }
    return profiles;
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove(['token', 'user', 'profiles']);
      setToken(null);
      setUser(null);
      setProfiles([]);
      setActiveProfile(null);
      navigate('Login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profiles,
        activeProfile,
        setActiveProfile,
        token,
        loading,
        login,
        forgotPassword,
        logout,
        refreshProfiles,
        isAuthenticated: !!token,
        rememberedPhone,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
