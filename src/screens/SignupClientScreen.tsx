import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ImageBackground,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import { themeColors } from '../theme/colors';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';

interface UserType {
  id: number;
  userTypeName: string;
}

const SignupClientScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [selectedUserTypeId, setSelectedUserTypeId] = useState<number>(4); // Default to Client / TaskProvider (id: 4)

  // UI / visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [floatingMsg, setFloatingMsg] = useState<{ message: string; type: 'error' | 'success' } | null>(null);

  // Field validation errors
  const [fullNameError, setFullNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [termsError, setTermsError] = useState('');

  useEffect(() => {
    // Fetch available user types to bind Client (TaskProvider) id dynamically
    const fetchUserTypes = async () => {
      try {
        const res = await api.get<UserType[]>(ENDPOINTS.USER.USER_TYPES);
        if (res.success && res.data) {
          const providerType = res.data.find(
            (t) => t.userTypeName.toLowerCase() === 'taskprovider' || t.userTypeName.toLowerCase() === 'client'
          );
          if (providerType) {
            setSelectedUserTypeId(providerType.id);
          }
        }
      } catch (err) {
        console.error('Error fetching user types:', err);
      }
    };
    fetchUserTypes();
  }, []);

  const showMessage = (message: string, type: 'error' | 'success' = 'error') => {
    setFloatingMsg({ message, type });
  };

  const handleRegister = async () => {
    setFullNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setTermsError('');

    let hasError = false;

    if (!fullName.trim()) {
      setFullNameError('Full name is required.');
      hasError = true;
    }

    if (!email.trim()) {
      setEmailError('Email address is required.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      hasError = true;
    }

    if (!password.trim()) {
      setPasswordError('Password is required.');
      hasError = true;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      hasError = true;
    }

    if (!confirmPassword.trim()) {
      setConfirmPasswordError('Please confirm your password.');
      hasError = true;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match.');
      hasError = true;
    }

    if (!agreeTerms) {
      setTermsError('You must agree to the Terms of Service and Privacy Policy.');
      hasError = true;
    }

    if (hasError) return;

    const parts = fullName.trim().split(' ');
    const firstName = parts[0] || '';
    const lastName = parts.slice(1).join(' ') || firstName;

    const payload = {
      firstName,
      lastName,
      email: email.trim(),
      password,
      phoneNo: '',
      userTypeId: selectedUserTypeId || 4,
    };

    try {
      setSubmitting(true);
      const res = await api.post(ENDPOINTS.AUTH.REGISTER, payload);

      if (res.success) {
        const msg = (res.data as any)?.message || res.message || 'User registered successfully';
        showMessage(msg, 'success');
        setTimeout(() => navigation.navigate('Login' as never), 2500);
      } else {
        const errMsg = res.message || 'Registration failed. Please try again.';
        showMessage(errMsg, 'error');
        setSubmitting(false);
      }
    } catch {
      showMessage('Failed to register. Please try again.', 'error');
      setSubmitting(false);
    }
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
            {/* Top Pill */}
            <View style={styles.topPill}>
              <Text style={styles.topPillText}>✦ Free to join</Text>
            </View>

            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>Join thousands getting things done</Text>

            {/* Full Name Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>FULL NAME</Text>
              <View style={[styles.inputWrapper, fullNameError ? styles.inputErrorBorder : null]}>
                <Ionicons name="person-outline" size={18} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#666"
                  value={fullName}
                  onChangeText={(text) => {
                    setFullName(text);
                    setFullNameError('');
                  }}
                  autoCapitalize="words"
                />
              </View>
              {fullNameError ? <Text style={styles.errorText}>{fullNameError}</Text> : null}
            </View>

            {/* Email Address Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>EMAIL ADDRESS</Text>
              <View style={[styles.inputWrapper, emailError ? styles.inputErrorBorder : null]}>
                <Ionicons name="mail-outline" size={18} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="you@email.com"
                  placeholderTextColor="#666"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    setEmailError('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
            </View>

            {/* Password Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>PASSWORD</Text>
              <View style={[styles.inputWrapper, passwordError ? styles.inputErrorBorder : null]}>
                <Ionicons name="lock-closed-outline" size={18} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Create a password"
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
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#666" />
                </TouchableOpacity>
              </View>
              {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
            </View>

            {/* Confirm Password Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>CONFIRM PASSWORD</Text>
              <View style={[styles.inputWrapper, confirmPasswordError ? styles.inputErrorBorder : null]}>
                <Ionicons name="lock-closed-outline" size={18} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Repeat your password"
                  placeholderTextColor="#666"
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    setConfirmPasswordError('');
                  }}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                  <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#666" />
                </TouchableOpacity>
              </View>
              {confirmPasswordError ? <Text style={styles.errorText}>{confirmPasswordError}</Text> : null}
            </View>

            {/* I AM A selector (Worker disabled, Client selected) */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>I AM A</Text>
              <View style={styles.userTypeRow}>
                {/* Worker (Disabled) */}
                <TouchableOpacity
                  style={[styles.userTypeBtn, styles.userTypeBtnDisabled]}
                  disabled={true}
                  activeOpacity={1}
                >
                  <Text style={styles.userTypeBtnTextDisabled}>Worker</Text>
                </TouchableOpacity>

                {/* Client (Active) */}
                <TouchableOpacity
                  style={[styles.userTypeBtn, styles.userTypeBtnActive]}
                  activeOpacity={0.9}
                >
                  <Text style={styles.userTypeBtnTextActive}>Client</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Terms of Service Checkbox */}
            <TouchableOpacity
              style={styles.checkboxRow}
              activeOpacity={0.8}
              onPress={() => {
                setAgreeTerms(!agreeTerms);
                setTermsError('');
              }}
            >
              <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                {agreeTerms && <Ionicons name="checkmark" size={13} color="#000" />}
              </View>
              <Text style={styles.termsText}>
                I agree to the <Text style={styles.termsHighlight}>Terms of Service</Text> and{' '}
                <Text style={styles.termsHighlight}>Privacy Policy</Text>
              </Text>
            </TouchableOpacity>
            {termsError ? <Text style={[styles.errorText, { marginBottom: 12 }]}>{termsError}</Text> : null}

            {/* Create Account Button */}
            <TouchableOpacity
              style={[styles.createAccountBtn, submitting && styles.createAccountBtnDisabled]}
              onPress={handleRegister}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#000000" size="small" />
              ) : (
                <Text style={styles.createAccountBtnText}>Create Account →</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.separatorContainer}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>or sign up with</Text>
              <View style={styles.separatorLine} />
            </View>

            {/* Social Buttons */}
            <View style={styles.socialButtonsContainer}>
              <TouchableOpacity style={styles.socialButton} activeOpacity={0.75}>
                <Ionicons name="globe-outline" size={15} color="#38BDF8" style={styles.socialIcon} />
                <Text style={styles.socialButtonText}>Google</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton} activeOpacity={0.75}>
                <Ionicons name="logo-apple" size={15} color="#EF4444" style={styles.socialIcon} />
                <Text style={styles.socialButtonText}>Apple</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton} activeOpacity={0.75}>
                <Ionicons name="logo-twitter" size={15} color="#FFF" style={styles.socialIcon} />
                <Text style={styles.socialButtonText}>Twitter</Text>
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footerContainer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login' as never)}>
                <Text style={styles.signInText}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ImageBackground>
      </ScrollView>

      {/* Floating Alert Message */}
      <FloatingFormMessage
        message={floatingMsg?.message || null}
        type={floatingMsg?.type || 'error'}
        onClose={() => setFloatingMsg(null)}
      />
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
    paddingBottom: 32,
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
    paddingHorizontal: 24,
  },
  topPill: {
    alignSelf: 'center',
    backgroundColor: 'rgba(244, 196, 48, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.35)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginBottom: 16,
  },
  topPillText: {
    color: '#F4C430',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  subtitle: {
    fontSize: 13,
    color: '#A0A0A0',
    marginBottom: 26,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A0A0A0',
    marginBottom: 7,
    letterSpacing: 0.8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151b13',
    borderWidth: 1,
    borderColor: '#262f22',
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 14,
  },
  inputErrorBorder: {
    borderColor: '#ef4444',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    height: '100%',
  },
  eyeIcon: {
    padding: 6,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },

  // User type selector row
  userTypeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  userTypeBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userTypeBtnDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    opacity: 0.5,
  },
  userTypeBtnTextDisabled: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '600',
  },
  userTypeBtnActive: {
    backgroundColor: '#F4C430',
  },
  userTypeBtnTextActive: {
    color: '#131313',
    fontSize: 14,
    fontWeight: '700',
  },

  // Checkbox row
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: '#666',
    backgroundColor: '#151b13',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  termsText: {
    color: '#A0A0A0',
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  termsHighlight: {
    color: themeColors.primary,
    fontWeight: '600',
  },

  // Create Account Button
  createAccountBtn: {
    backgroundColor: themeColors.primary,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  createAccountBtnDisabled: {
    opacity: 0.7,
  },
  createAccountBtnText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '700',
  },

  // Divider
  separatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#262f22',
  },
  separatorText: {
    color: '#666',
    paddingHorizontal: 12,
    fontSize: 11,
    fontWeight: '500',
  },

  // Social Buttons
  socialButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 8,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: '#262f22',
    borderRadius: 12,
    backgroundColor: '#151b13',
  },
  socialIcon: {
    marginRight: 6,
  },
  socialButtonText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },

  // Footer
  footerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#A0A0A0',
    fontSize: 13,
  },
  signInText: {
    color: themeColors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});

export default SignupClientScreen;
