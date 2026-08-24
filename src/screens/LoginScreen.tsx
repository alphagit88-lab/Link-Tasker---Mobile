import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  ImageBackground,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, Profile } from '../contexts/AuthContext';
import { themeColors } from '../theme/colors';
import { useNavigation, useRoute } from '@react-navigation/native';
import Header from '../components/Header';
import FormMessage from '../components/FormMessage';

const LoginScreen: React.FC = () => {
  const { user, login, logout, rememberedPhone, setActiveProfile } = useAuth();
  const navigation = useNavigation();
  const route = useRoute();
  const [identifier, setIdentifier] = useState(rememberedPhone || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(!!rememberedPhone);
  const [loading, setLoading] = useState(false);

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [globalError, setGlobalError] = useState('');

  // Profile Selection Modal states
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [profileList, setProfileList] = useState<Profile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);

  React.useEffect(() => {
    if (rememberedPhone) {
      setIdentifier(rememberedPhone);
      setRememberMe(true);
    }
  }, [rememberedPhone]);

  const handleLogin = async () => {
    setEmailError('');
    setPasswordError('');
    setGlobalError('');

    let hasError = false;
    if (!identifier.trim()) {
      setEmailError('Email address is required.');
      hasError = true;
    }
    if (!password.trim()) {
      setPasswordError('Password is required.');
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    const result = await login(identifier, password, rememberMe);
    setLoading(false);

    if (result.success) {
      const userProfiles = result.profiles || [];
      const loggedInUser = result.user || user;
      const isTasker = loggedInUser?.userType?.toLowerCase() === 'tasker';
      const hasMultipleProfiles = userProfiles.length > 1;

      if (isTasker && hasMultipleProfiles) {
        setProfileList(userProfiles);
        setSelectedProfileId(userProfiles[0]?.id || null);
        setProfileModalVisible(true);
      } else {
        navigation.navigate('Dashboard' as never);
      }
    } else {
      setGlobalError(result.message || 'Invalid email address or password');
    }
  };

  const handleSelectProfile = (profile: Profile) => {
    setSelectedProfileId(profile.id);
    setActiveProfile(profile);
    setProfileModalVisible(false);
    navigation.navigate('Dashboard' as never);
  };

  const handleCancelProfileSelection = async () => {
    setProfileModalVisible(false);
    await logout();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Header />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground
          source={require('../assets/bg6.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          <View style={styles.bgTint} />

          <View style={styles.card}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to your TaskerBuddy account</Text>

            {/* Username Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>USERNAME</Text>
              <View style={[styles.inputWrapper, emailError ? styles.inputErrorBorder : null]}>
                <Ionicons name="person-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your username"
                  placeholderTextColor="#666"
                  value={identifier}
                  onChangeText={(text) => {
                    setIdentifier(text);
                    setEmailError('');
                  }}
                  autoCapitalize="none"
                />
              </View>
              {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
            </View>

            {/* Password Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>PASSWORD</Text>
              <View style={[styles.inputWrapper, passwordError ? styles.inputErrorBorder : null]}>
                <Ionicons name="lock-closed-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor="#666"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setPasswordError('');
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#666" />
                </TouchableOpacity>
              </View>
              {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
            </View>

            {/* Remember Me & Forgot Password */}
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setRememberMe(!rememberMe)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Ionicons name="checkmark" size={14} color="#000" />}
                </View>
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword' as never)}>
                <Text style={styles.forgotPassword}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            {/* Sign In Button */}
            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.loginButtonText}>
                {loading ? 'Signing in...' : 'Sign in'}
              </Text>
            </TouchableOpacity>

            <View style={styles.separatorContainer}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>OR CONTINUE WITH</Text>
              <View style={styles.separatorLine} />
            </View>

            <View style={styles.socialButtonsContainer}>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-google" size={16} color="#38BDF8" style={styles.socialIcon} />
                <Text style={styles.socialButtonText}>Google</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-apple" size={16} color="#EF4444" style={styles.socialIcon} />
                <Text style={styles.socialButtonText}>Apple</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Ionicons name="logo-twitter" size={16} color="#FFF" style={styles.socialIcon} />
                <Text style={styles.socialButtonText}>Twitter</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.footerContainer}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => {
                const isFromPostJob = (route.params as any)?.fromPostJob;
                if (isFromPostJob) {
                  navigation.navigate('SignupClient' as never);
                } else {
                  navigation.navigate('Signup' as never);
                }
              }}>
                <Text style={styles.signUpText}>Sign up free</Text>
              </TouchableOpacity>
            </View>

            {/* Global Error */}
            {globalError ? <FormMessage type="error" message={globalError} /> : null}
          </View>
        </ImageBackground>
      </ScrollView>

      {/* ── Select Profile Modal ── */}
      <Modal visible={profileModalVisible} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Top avatar icon */}
            <View style={styles.modalIconCircle}>
              <Ionicons name="person" size={26} color="#9CA3AF" />
            </View>

            {/* Title & Subtitle */}
            <Text style={styles.modalTitle}>Select Profile</Text>
            <Text style={styles.modalSubtitle}>Choose the profile you want to continue with</Text>

            {/* Profiles List */}
            <ScrollView style={{ maxHeight: 240, width: '100%', marginBottom: 18 }} showsVerticalScrollIndicator={false}>
              <View style={styles.profilesList}>
                {profileList.map((p) => {
                  const isSelected = selectedProfileId === p.id;
                  const initial = p.profileName
                    ? p.profileName.charAt(0).toUpperCase()
                    : (p.profileCategory ? p.profileCategory.charAt(0).toUpperCase() : 'P');
                  const displayName = p.profileName || p.profileCategory || 'Default Profile';

                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[styles.profileCard, isSelected && styles.profileCardActive]}
                      activeOpacity={0.8}
                      onPress={() => handleSelectProfile(p)}
                    >
                      <View style={[styles.profileInitialBadge, isSelected && styles.profileInitialBadgeActive]}>
                        <Text style={[styles.profileInitialText, isSelected && styles.profileInitialTextActive]}>
                          {initial}
                        </Text>
                      </View>
                      <Text style={[styles.profileNameText, isSelected && styles.profileNameTextActive]}>
                        {displayName}
                      </Text>
                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color={isSelected ? '#F4C430' : '#4B5563'}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Cancel Button */}
            <TouchableOpacity
              style={styles.modalCancelBtn}
              activeOpacity={0.8}
              onPress={handleCancelProfileSelection}
            >
              <Text style={styles.modalCancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },
  scrollContent: {
    flexGrow: 1,
  },
  bgImage: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  bgTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,5,0.82)',
  },
  card: {
    backgroundColor: '#0a0e08fb',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 36,
    paddingHorizontal: 28,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  subtitle: {
    fontSize: 14,
    color: '#A0A0A0',
    marginBottom: 32,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A0A0A0',
    marginBottom: 8,
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 16,
  },
  inputErrorBorder: {
    borderColor: '#ff6b6b',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    height: '100%',
  },
  eyeIcon: {
    padding: 8,
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 12,
    marginTop: 6,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: '#555',
    backgroundColor: '#1A1A1A',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  rememberText: {
    color: '#A0A0A0',
    fontSize: 14,
  },
  forgotPassword: {
    color: themeColors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  loginButton: {
    backgroundColor: themeColors.primary,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: 'bold',
  },

  separatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333',
  },
  separatorText: {
    color: '#666',
    paddingHorizontal: 16,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
  },
  socialButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
    gap: 8,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  socialIcon: {
    marginRight: 6,
  },
  socialButtonText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  footerText: {
    color: '#A0A0A0',
    fontSize: 14,
  },
  signUpText: {
    color: themeColors.primary,
    fontSize: 14,
    fontWeight: '600',
  },

  // ── Profile Selection Modal Styles ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#0c1208',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  modalIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(244, 196, 48, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 20,
  },
  profilesList: {
    width: '100%',
    gap: 10,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#12180e',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  profileCardActive: {
    backgroundColor: '#181e13',
    borderColor: '#F4C430',
    borderWidth: 1.5,
  },
  profileInitialBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(244, 196, 48, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  profileInitialBadgeActive: {
    backgroundColor: '#F4C430',
    borderColor: '#F4C430',
  },
  profileInitialText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F4C430',
  },
  profileInitialTextActive: {
    color: '#131313',
  },
  profileNameText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  profileNameTextActive: {
    color: '#F4C430',
    fontWeight: '700',
  },
  modalCancelBtn: {
    width: '100%',
    height: 48,
    borderRadius: 24,
    backgroundColor: '#12180e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelBtnText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default LoginScreen;

