import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  ImageBackground,
  Image,
  PanResponder,
  KeyboardAvoidingView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';
import * as ImagePicker from 'expo-image-picker';

// ─── Types ────────────────────────────────────────────────────────────
interface Category { id: number; name: string; img: string; }
interface JobType { id: number; jobTypeName: string; img: string; }
interface ExperienceLevel { id: number; name: string; }

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_FULL: Record<string, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
  Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
};
const EQUIPMENT_OPTIONS = [
  'I have a vehicle', 'I have a motorcycle', 'I have power tools',
  'I have hand tools', 'I have a ladder', 'I have safety equipment',
];

const TopStepBar: React.FC<{ step: number, isSignupFlow: boolean }> = ({ step, isSignupFlow }) => {
  const topLabels = isSignupFlow
    ? ['Personal Info', 'Expertise', 'Verification', 'Service', 'Financial', 'Account Security', 'Pledge']
    : ['Personal Info', 'Expertise', 'Verification', 'Service', 'Financial', 'Pledge'];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topLabelRow}>
      {topLabels.map((label, i) => {
        const idx = i + 1;
        const done = idx < step;
        const active = idx === step;
        return (
          <View key={idx} style={[styles.topLabelPill, active && styles.topLabelPillActive, done && styles.topLabelPillDone]}>
            <View style={[styles.pillCircle, active && styles.pillCircleActive, done && styles.pillCircleDone]}>
              {done ? (
                <Ionicons name="checkmark" size={10} color="#F4C430" />
              ) : (
                <Text style={[styles.pillNum, active && styles.pillNumActive]}>{idx}</Text>
              )}
            </View>
            <Text style={[styles.topLabelText, active && styles.topLabelTextActive]}>{label}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
};

const BottomProgressBar: React.FC<{ step: number, totalSteps: number }> = ({ step, totalSteps }) => {
  return (
    <View>
      <View style={styles.progressTrackWrap}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(step / totalSteps) * 100}%` }]} />
        </View>
      </View>

      <View style={styles.dotRow}>
        {Array.from({ length: totalSteps }).map((_, i) => {
          const idx = i + 1;
          const done = idx < step;
          const active = idx === step;
          return (
            <View key={idx} style={styles.dotContainer}>
              <View style={[styles.dot, active && styles.dotActive, done && styles.dotDone]}>
                {done ? <Ionicons name="checkmark" size={10} color="#F4C430" /> : (
                  <Text style={[styles.dotNum, active && styles.dotNumActive]}>{idx}</Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};


// ─── Main Screen ──────────────────────────────────────────────────────
const SignupScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, activeProfile, setActiveProfile, updateProfiles } = useAuth();

  // Determine existing worker profile id (to pre-fill)
  const workerProfileId = activeProfile?.id || null;
  const isSignupFlow = !user;
  const totalSteps = isSignupFlow ? 7 : 6;

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [floatingMsg, setFloatingMsg] = useState<{ message: string, type: 'error' | 'success' } | null>(null);

  const showMessage = (message: string, type: 'error' | 'success' = 'error') => {
    setFloatingMsg({ message, type });
  };

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [newProfileId, setNewProfileId] = useState<number | null>(null);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileData, setNewProfileData] = useState<any>(null);

  // Form data lookup
  const [categories, setCategories] = useState<Category[]>([]);
  const [experienceLevels, setExperienceLevels] = useState<ExperienceLevel[]>([]);
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);

  // Step 1 – Personal Info
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [latitude, setLatitude] = useState(0);
  const [longitude, setLongitude] = useState(0);
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [fetchingSuggestions, setFetchingSuggestions] = useState(false);

  // Step 2 – Expertise
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedJobTypeIds, setSelectedJobTypeIds] = useState<number[]>([]);
  const [experienceLevelId, setExperienceLevelId] = useState<number | null>(null);
  const [expDropdownOpen, setExpDropdownOpen] = useState(false);
  const [certificateUrls, setCertificateUrls] = useState<string[]>([]);

  // Step 3 – Verification
  const [consentChecked, setConsentChecked] = useState(false);
  const [idUrls, setIdUrls] = useState<string[]>([]);
  const [profilePhotoUrls, setProfilePhotoUrls] = useState<string[]>([]);

  // Raw file URIs for uploading as FormData
  const [idUris, setIdUris] = useState<string[]>([]);
  const [profilePhotoUris, setProfilePhotoUris] = useState<string[]>([]);
  const [certificateUris, setCertificateUris] = useState<string[]>([]);

  const pickImage = async (type: 'id' | 'photo' | 'certificate') => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64 && result.assets[0].uri) {
      const asset = result.assets[0];
      
      // Validation for profile photo
      if (type === 'photo') {
        const isJpgOrPng = 
          asset.mimeType === 'image/jpeg' || 
          asset.mimeType === 'image/png' || 
          asset.uri.toLowerCase().endsWith('.jpg') || 
          asset.uri.toLowerCase().endsWith('.jpeg') || 
          asset.uri.toLowerCase().endsWith('.png');
          
        if (!isJpgOrPng) {
          showMessage('Profile photo must be JPG or PNG format.', 'error');
          return;
        }
        
        if (asset.width < 400 || asset.height < 400) {
          showMessage('Profile photo must be at least 400x400 pixels.', 'error');
          return;
        }
      }

      const dataUri = `data:image/jpeg;base64,${asset.base64}`;
      const fileUri = asset.uri;
      
      if (type === 'id') {
        setIdUrls(prev => [...prev, dataUri]);
        setIdUris(prev => [...prev, fileUri]);
      } else if (type === 'photo') {
        setProfilePhotoUrls([dataUri]);
        setProfilePhotoUris([fileUri]);
      } else {
        setCertificateUrls(prev => [...prev, dataUri]);
        setCertificateUris(prev => [...prev, fileUri]);
      }
    }
  };

  // Step 4 – Service Parameters
  const [workRadius, setWorkRadius] = useState(20);
  const sliderTrackWidth = useRef(0);
  const sliderX = useRef(0);
  const sliderRef = useRef<View>(null);
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_, gs) => {
        const offset = gs.x0 - sliderX.current;
        const ratio = Math.min(1, Math.max(0, offset / (sliderTrackWidth.current || 1)));
        setWorkRadius(Math.round(ratio * 100));
      },
      onPanResponderMove: (_, gs) => {
        if (sliderTrackWidth.current === 0) return;
        const offset = gs.moveX - sliderX.current;
        const ratio = Math.min(1, Math.max(0, offset / sliderTrackWidth.current));
        setWorkRadius(Math.round(ratio * 100));
      },
    })
  ).current;
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);

  // Step 5 – Financial
  const [payoutMethod, setPayoutMethod] = useState<'bank' | 'wallet'>('bank');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [walletType, setWalletType] = useState('');
  const [walletDropdownOpen, setWalletDropdownOpen] = useState(false);
  const [walletNumber, setWalletNumber] = useState('');
  const [taxName, setTaxName] = useState('');
  const [taxId, setTaxId] = useState('');

  // Step 6 – Account Security
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Step 7 – Pledge
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeCode, setAgreeCode] = useState(false);
  const [agreeAccuracy, setAgreeAccuracy] = useState(false);

  // Location debounce
  useEffect(() => {
    if (!location || location.length < 3 || !showSuggestions) {
      setLocationSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        setFetchingSuggestions(true);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&addressdetails=1&limit=5`,
          { headers: { 'User-Agent': 'TaskerBuddyApp/1.0' } }
        );
        setLocationSuggestions(await res.json());
      } catch (e) {
        console.error(e);
      } finally {
        setFetchingSuggestions(false);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [location, showSuggestions]);

  // Fetch job types when category changes
  useEffect(() => {
    if (!selectedCategoryId) return;
    api.get<JobType[]>(`${ENDPOINTS.TASK.BY_CATEGORY}/${selectedCategoryId}`)
      .then(r => { if (r.success && r.data) setJobTypes(r.data); })
      .catch(() => { });
  }, [selectedCategoryId]);

  // Initial data load
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [catRes, expRes] = await Promise.all([
          api.get<Category[]>(ENDPOINTS.DASHBOARD.CATEGORIES),
          api.get<ExperienceLevel[]>(ENDPOINTS.TASK.EXPERIENCE_LEVELS),
        ]);
        if (catRes.success && catRes.data) setCategories(catRes.data);
        if (expRes.success && expRes.data) setExperienceLevels(expRes.data);

        // Default to user data if available
        if (user) {
          setEmail(user.email || '');
          const parts = user.name?.split(' ') || [];
          setFirstName(parts[0] || '');
          setMiddleName(parts.slice(1).join(' ') || '');
        }

        // Pre-fill from existing profile if available
        if (workerProfileId) {
          const profileRes = await api.get<any>(`${ENDPOINTS.USER_PROFILE.PROFILE}/${workerProfileId}`);
          if (profileRes.success && profileRes.data) {
            const d = profileRes.data;
            if (d.firstName) setFirstName(d.firstName);
            if (d.lastName) setMiddleName(d.lastName);
            if (d.businessName) setBusinessName(d.businessName);
            if (d.businessPhoneNumber) setPhone(d.businessPhoneNumber);
            if (d.email) setEmail(d.email);
            if (d.location) setLocation(d.location);
            if (d.city) setCity(d.city);
            if (d.state) setState(d.state);
            if (d.latitude) setLatitude(d.latitude);
            if (d.longitude) setLongitude(d.longitude);
            if (d.yearsOfExperience) setExperienceLevelId(d.yearsOfExperience <= 1 ? 1 : d.yearsOfExperience <= 2 ? 2 : d.yearsOfExperience <= 5 ? 3 : d.yearsOfExperience <= 10 ? 4 : 5);
            if (d.certificateUrls) setCertificateUrls(d.certificateUrls);
            if (d.idUrls) setIdUrls(d.idUrls);
            if (d.profilePhotoUrls) setProfilePhotoUrls(d.profilePhotoUrls);
            if (d.workRadius) setWorkRadius(d.workRadius);
            if (d.availability) {
              setSelectedDays(
                d.availability.map((abbr: string) => {
                  const found = DAYS.find(day => DAY_FULL[day]?.startsWith(abbr) || abbr.startsWith(day));
                  return found || abbr;
                }).filter((d: string) => DAYS.includes(d))
              );
            }
            if (d.equipment) setSelectedEquipment(d.equipment);
            if (d.bankName) setBankName(d.bankName);
            if (d.accountNumber) setAccountNumber(d.accountNumber);
            if (d.walletType) setWalletType(d.walletType);
            if (d.walletNumber) setWalletNumber(d.walletNumber);
            if (d.taxName) setTaxName(d.taxName);
            if (d.taxId) setTaxId(d.taxId);
          }
        }
      } catch (e) {
        console.error('Load error:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleJobType = (id: number) => {
    setSelectedJobTypeIds(prev =>
      prev.includes(id) ? prev.filter(j => j !== id) : [...prev, id]
    );
  };
  const toggleDay = (day: string) => {
    setSelectedDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
  };
  const toggleEquipment = (eq: string) => {
    setSelectedEquipment(prev => prev.includes(eq) ? prev.filter(e => e !== eq) : [...prev, eq]);
  };

  const handleNext = () => {
    if (step === 1) {
      if (!firstName.trim()) {
        showMessage('Please enter your first name.', 'error');
        return;
      }
      if (!middleName.trim()) {
        showMessage('Please enter your last name.', 'error');
        return;
      }
      if (!businessName.trim()) {
        showMessage('Please enter your business name.', 'error');
        return;
      }
      if (!phone.trim()) {
        showMessage('Please enter your contact number.', 'error');
        return;
      }
      if (!email.trim()) {
        showMessage('Please enter your email address.', 'error');
        return;
      }
      if (!location.trim() || !latitude || !longitude) {
        showMessage('Please select a valid address from the suggestions.', 'error');
        return;
      }
    }
    if (step === 3 && !consentChecked) {
      showMessage('Please agree to the background safety screening to continue.', 'error');
      return;
    }
    if (step === 2) {
      if (!selectedCategoryId) {
        showMessage('Please select a primary category.', 'error');
        return;
      }
      if (selectedJobTypeIds.length === 0) {
        showMessage('Please select at least one secondary category.', 'error');
        return;
      }
      if (!experienceLevelId) {
        showMessage('Please select your years of experience.', 'error');
        return;
      }
    }
    if (step === 4) {
      if (selectedDays.length === 0) {
        showMessage('Please select at least one availability day.', 'error');
        return;
      }
    }
    if (step === 5) {
      if (payoutMethod === 'bank') {
        if (!bankName.trim()) {
          showMessage('Please enter your bank name.', 'error');
          return;
        }
        if (!accountNumber.trim()) {
          showMessage('Please enter your account number.', 'error');
          return;
        }
      }
      if (payoutMethod === 'wallet') {
        if (!walletType) {
          showMessage('Please select a wallet type.', 'error');
          return;
        }
        if (!walletNumber.trim()) {
          showMessage('Please enter your wallet ID or number.', 'error');
          return;
        }
      }
      if (!taxName.trim()) {
        showMessage('Please enter your legal name for tax information.', 'error');
        return;
      }
      if (!taxId.trim()) {
        showMessage('Please enter your Tax ID / SSN.', 'error');
        return;
      }
    }
    if (step === 6 && isSignupFlow) {
      if (!password || !confirmPassword) {
        showMessage('Please enter a password and confirm it.', 'error');
        return;
      }
      if (password !== confirmPassword) {
        showMessage('Passwords do not match.', 'error');
        return;
      }
    }
    if (step < totalSteps) setStep(s => s + 1);
  };
  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
    else navigation.goBack();
  };

  const handleSubmit = async () => {
    if (!agreeTerms || !agreeCode || !agreeAccuracy) {
      showMessage('Please agree to all terms to continue.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let payload: any = {
        email,
        phoneNo: phone,
        businessName,
        location,
        city,
        state,
        latitude,
        longitude,
        taskCategoryId: selectedCategoryId,
        jobTypeIds: selectedJobTypeIds,
        workRadius,
        experienceLevelId,
        days: selectedDays.map(d => DAY_FULL[d]),
        equipment: selectedEquipment,
        payoutMethod,
        bankName: payoutMethod === 'bank' ? bankName : (isSignupFlow ? '' : null),
        accountNumber: payoutMethod === 'bank' ? accountNumber : (isSignupFlow ? '' : null),
        walletType: payoutMethod === 'wallet' ? walletType : (isSignupFlow ? '' : null),
        walletNumber: payoutMethod === 'wallet' ? walletNumber : (isSignupFlow ? '' : null),
        taxName: taxName || (isSignupFlow ? '' : null),
        taxId: taxId || (isSignupFlow ? '' : null),
      };

      if (isSignupFlow) {
        payload = {
          firstName: firstName.trim(),
          lastName: middleName.trim(),
          ...payload,
          password,
          userTypeId: 3,
          countryIdx: 1,
          primaryCategoryId: selectedCategoryId,
          IdUrls: idUrls,
          CertificateUrls: certificateUrls,
          ProfilePhotoUrls: profilePhotoUrls,
        };
      } else {
        payload = {
          ...payload,
          baseProfileId: workerProfileId,
        };
      }

      const endpoint = isSignupFlow ? ENDPOINTS.USER_PROFILE.CREATE : ENDPOINTS.USER_PROFILE.CREATE_TASKER_PROFILE;
      const res = await api.post(endpoint, payload);
      if (res.success) {
        if (isSignupFlow) {
          const msg = (res.data as any)?.message || `Your account has been created successfully.`;
          showMessage(msg, 'success');
          setTimeout(() => navigation.navigate('Login' as never), 2500);
        } else {
          // Handle tasker profile creation
          const profileId = (res.data as any)?.allProfiles?.taskers?.[0]?.id || (res.data as any)?.profileId;
          const allProfiles = (res.data as any)?.allProfiles;

          if (allProfiles) {
            // Update auth context with new profiles list (providers first)
            const combined = [...(allProfiles.providers || []), ...(allProfiles.taskers || [])];
            await updateProfiles(combined);

            // Find the newly created profile
            const createdProfile = combined.find((p: any) => p.id === profileId);
            if (createdProfile) {
              setNewProfileId(profileId);
              setNewProfileName(createdProfile.profileName);
              setNewProfileData(createdProfile);
            }
          }

          // Upload docs in background
          if (profileId) {
            const uploadedDocs: any[] = [];
            const uploadFile = async (uri: string, type: string) => {
              const formData = new FormData();
              formData.append('file', {
                uri,
                name: `file-${Date.now()}.png`,
                type: 'image/png'
              } as any);

              try {
                const uploadRes = await api.post<any>(`/UserProfile/upload?profileId=${profileId}&type=${type}`, formData);
                if (uploadRes.success && uploadRes.data?.url) {
                  uploadedDocs.push({ documentType: type, fileUrl: uploadRes.data.url });
                }
              } catch (err) {
                console.error(`Upload error for ${type}:`, err);
              }
            };

            // Upload id docs
            for (const uri of idUris) { await uploadFile(uri, 'id'); }
            // Upload certs
            for (const uri of certificateUris) { await uploadFile(uri, 'cert'); }
            // Upload profile photo
            for (const uri of profilePhotoUris) { await uploadFile(uri, 'photo'); }

            // Save documents
            if (uploadedDocs.length > 0) {
              await api.post('/UserProfile/save-documents', {
                userProfileId: profileId,
                documents: uploadedDocs
              });
            }
          }

          setSubmitting(false);
          setShowSuccessModal(true);
        }
      } else {
        const errMsg = res.message || `Failed to create ${isSignupFlow ? 'account' : 'worker profile'}. Please try again.`;
        showMessage(errMsg, 'error');
      }
    } catch {
      showMessage('Failed to create. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.root}>
        <Header showAvatar={!isSignupFlow} />
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color="#F4C430" />
        </View>
      </View>
    );
  }

  const selectedCategoryName = categories.find(c => c.id === selectedCategoryId)?.name || '';
  const selectedExpName = experienceLevels.find(e => e.id === experienceLevelId)?.name || '';

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header showAvatar={!isSignupFlow} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ImageBackground
          source={require('../assets/bg6.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          <View style={styles.bgTint} />

          <View style={styles.mainCard}>
            {/* ── Top card ─────────────────────────────── */}
            <View style={styles.topWrapper}>
              <View style={styles.vanguardPill}>
                <Text style={styles.vanguardText}>VANGUARD PROGRAM</Text>
              </View>
              <Text style={styles.pageTitle}>{isSignupFlow ? "Join our\nTeam." : "Create New\nProfile."}</Text>
              <Text style={styles.pageSubtitle}>{isSignupFlow ? "Become a trusted service provider in your community." : "Create a new profile using your existing details."}</Text>
              <TopStepBar step={step} isSignupFlow={isSignupFlow} />
            </View>

            {/* ── Form card ─────────────────────────────── */}
            <View style={styles.bottomWrapper}>
              <BottomProgressBar step={step} totalSteps={totalSteps} />

              {/* ── STEP 1: Personal Info ─── */}
              {step === 1 && (
                <>
                  <Text style={styles.stepTitle}>Personal Information</Text>
                  <Text style={styles.stepSubtitle}>Tell us about yourself and your business</Text>

                  <Text style={styles.fieldLabel}>FIRST NAME</Text>
                  <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholderTextColor="#6B7280" />

                  <Text style={styles.fieldLabel}>LAST NAME</Text>
                  <TextInput style={styles.input} value={middleName} onChangeText={setMiddleName} placeholderTextColor="#6B7280" />

                  <Text style={styles.fieldLabel}>BUSINESS NAME</Text>
                  <TextInput style={styles.input} value={businessName} onChangeText={setBusinessName} placeholderTextColor="#6B7280" />

                  <Text style={styles.fieldLabel}>CONTACT NUMBER</Text>
                  <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor="#6B7280" />

                  <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
                  <View style={styles.inputIconRow}>
                    <Ionicons name="mail-outline" size={16} color="#6B7280" style={{ marginRight: 8 }} />
                    <TextInput style={styles.inputFlex} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor="#6B7280" />
                  </View>

                  <Text style={styles.fieldLabel}>STREET ADDRESS</Text>
                  <View style={styles.inputIconRow}>
                    <Ionicons name="search-outline" size={16} color="#6B7280" style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.inputFlex}
                      value={location}
                      onChangeText={t => { setLocation(t); setShowSuggestions(true); }}
                      placeholderTextColor="#6B7280"
                      placeholder="Search address..."
                    />
                  </View>
                  {showSuggestions && (locationSuggestions.length > 0 || fetchingSuggestions) && (
                    <View style={styles.suggestions}>
                      {fetchingSuggestions ? (
                        <ActivityIndicator size="small" color="#9CA3AF" style={{ padding: 10 }} />
                      ) : (
                        locationSuggestions.map((item, idx) => (
                          <TouchableOpacity key={item.place_id || idx} style={styles.suggestionItem} onPress={() => {
                            setLocation(item.display_name);
                            setCity(item.address?.city || item.address?.town || '');
                            setState(item.address?.state || '');
                            setLatitude(parseFloat(item.lat));
                            setLongitude(parseFloat(item.lon));
                            setShowSuggestions(false);
                          }}>
                            <Ionicons name="location-outline" size={16} color="#9CA3AF" style={{ marginRight: 8 }} />
                            <Text style={styles.suggestionText}>{item.display_name}</Text>
                          </TouchableOpacity>
                        ))
                      )}
                    </View>
                  )}
                </>
              )}

              {/* ── STEP 2: Expertise ─── */}
              {step === 2 && (
                <>
                  <Text style={styles.stepTitle}>Expertise & Credentials</Text>
                  <Text style={styles.stepSubtitle}>Show us what you're great at</Text>

                  <Text style={styles.fieldLabel}>PRIMARY CATEGORY</Text>
                  <View style={styles.chipWrap}>
                    {categories.map(cat => (
                      <TouchableOpacity
                        key={cat.id}
                        style={[styles.chip, selectedCategoryId === cat.id && styles.chipActive]}
                        onPress={() => { setSelectedCategoryId(cat.id); setSelectedJobTypeIds([]); }}
                      >
                        <Text style={[styles.chipText, selectedCategoryId === cat.id && styles.chipTextActive]}>{cat.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>SECONDARY CATEGORIES <Text style={styles.fieldLabelNote}>(select all that apply)</Text></Text>
                  {jobTypes.length === 0 ? (
                    <Text style={styles.emptyNote}>
                      {selectedCategoryId ? 'Loading job types...' : 'No job types available'}
                    </Text>
                  ) : (
                    <View style={styles.chipWrap}>
                      {jobTypes.map(jt => (
                        <TouchableOpacity
                          key={jt.id}
                          style={[styles.chip, selectedJobTypeIds.includes(jt.id) && styles.chipActive]}
                          onPress={() => toggleJobType(jt.id)}
                        >
                          <Text style={[styles.chipText, selectedJobTypeIds.includes(jt.id) && styles.chipTextActive]}>{jt.jobTypeName}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>YEARS OF EXPERIENCE</Text>
                  <TouchableOpacity
                    style={styles.dropdownHeader}
                    onPress={() => setExpDropdownOpen(!expDropdownOpen)}
                  >
                    <Text style={styles.dropdownHeaderText}>
                      {experienceLevels.find(e => e.id === experienceLevelId)?.name || 'Select experience'}
                    </Text>
                    <Ionicons name={expDropdownOpen ? "chevron-up" : "chevron-down"} size={20} color="#9CA3AF" />
                  </TouchableOpacity>

                  {expDropdownOpen && (
                    <View style={styles.dropdownWrap}>
                      {experienceLevels.map(exp => (
                        <TouchableOpacity
                          key={exp.id}
                          style={[styles.dropdownOption, experienceLevelId === exp.id && styles.dropdownOptionActive]}
                          onPress={() => {
                            setExperienceLevelId(exp.id);
                            setExpDropdownOpen(false);
                          }}
                        >
                          <Text style={[styles.dropdownOptionText, experienceLevelId === exp.id && styles.dropdownOptionTextActive]}>{exp.name}</Text>
                          {experienceLevelId === exp.id && <Ionicons name="checkmark" size={14} color="#F4C430" />}
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>CERTIFICATIONS / LICENSES <Text style={styles.fieldLabelNote}>(optional)</Text></Text>
                  <TouchableOpacity style={styles.uploadBox} onPress={() => pickImage('certificate')} activeOpacity={0.8}>
                    <Ionicons name="document-outline" size={28} color="#6B7280" />
                    <Text style={styles.uploadText}>Upload certificates or licenses</Text>
                    <Text style={styles.uploadHint}>JPG, PNG up to 10MB</Text>
                  </TouchableOpacity>

                  {certificateUrls.length > 0 && (
                    <View style={styles.certificateList}>
                      {certificateUrls.map((url, idx) => {
                        const fileName = url.split('/').pop() || `certificate-${idx + 1}`;
                        return (
                          <View key={idx} style={styles.certificateItem}>
                            <Ionicons name="attach-outline" size={16} color="#9CA3AF" style={{ marginRight: 6 }} />
                            <Text style={styles.certificateText} numberOfLines={1}>{fileName}</Text>
                            <TouchableOpacity onPress={() => setCertificateUrls(prev => prev.filter((_, i) => i !== idx))}>
                              <Ionicons name="close-outline" size={18} color="#EF4444" />
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </>
              )}

              {/* ── STEP 3: Verification ─── */}
              {step === 3 && (
                <>
                  <Text style={styles.stepTitle}>Verification & Security</Text>
                  <Text style={styles.stepSubtitle}>This step is mandatory to ensure community safety</Text>

                  <Text style={styles.fieldLabel}>GOVERNMENT ID OR PASSPORT</Text>
                  <TouchableOpacity style={styles.uploadBox} onPress={() => pickImage('id')} activeOpacity={0.8}>
                    <Ionicons name="card-outline" size={28} color="#6B7280" />
                    <Text style={styles.uploadText}>Upload your government-issued ID</Text>
                    <Text style={styles.uploadHint}>JPG or PNG — clearly visible</Text>
                  </TouchableOpacity>

                  {idUrls.length > 0 && (
                    <View style={styles.idGrid}>
                      {idUrls.map((url, idx) => {
                        const fileName = url.split('/').pop() || `id-${idx + 1}`;
                        const shortName = fileName.length > 20 ? fileName.slice(0, 20) + '...' : fileName;
                        return (
                          <View key={idx} style={styles.idThumbWrap}>
                            <Image
                              source={{ uri: url }}
                              style={styles.idThumbImage}
                              resizeMode="cover"
                            />
                            <TouchableOpacity style={styles.idThumbClose} onPress={() => setIdUrls(prev => prev.filter((_, i) => i !== idx))}>
                              <Ionicons name="close" size={12} color="#EF4444" />
                            </TouchableOpacity>
                            <Text style={styles.idThumbName} numberOfLines={1}>{shortName}</Text>
                          </View>
                        );
                      })}
                    </View>
                  )}

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>PROFILE PHOTO</Text>
                  <TouchableOpacity style={styles.uploadBox} onPress={() => pickImage('photo')} activeOpacity={0.8}>
                    <Ionicons name="person-circle-outline" size={28} color="#6B7280" />
                    <Text style={styles.uploadText}>Upload a clear professional headshot</Text>
                    <Text style={styles.uploadHint}>JPG or PNG, at least 400×400px</Text>
                  </TouchableOpacity>

                  {profilePhotoUrls.length > 0 && (
                    <View style={styles.profilePhotoWrap}>
                      {profilePhotoUrls.map((url, idx) => {
                        const fileName = url.split('/').pop() || `photo-${idx + 1}`;
                        const shortName = fileName.length > 24 ? fileName.slice(0, 24) + '...' : fileName;
                        return (
                          <View key={idx} style={styles.profilePhotoCard}>
                            <TouchableOpacity style={styles.profilePhotoClose} onPress={() => setProfilePhotoUrls(prev => prev.filter((_, i) => i !== idx))}>
                              <Ionicons name="close" size={12} color="#EF4444" />
                            </TouchableOpacity>
                            <Image
                              source={{ uri: url }}
                              style={styles.profilePhotoCircle}
                              resizeMode="cover"
                            />
                            <Text style={styles.profilePhotoName} numberOfLines={1}>{shortName}</Text>
                          </View>
                        );
                      })}
                    </View>
                  )}

                  <View style={styles.consentContainer}>
                    <TouchableOpacity style={styles.checkRow} onPress={() => setConsentChecked(v => !v)}>
                      <View style={[styles.checkbox, consentChecked && styles.checkboxChecked]}>
                        {consentChecked && <Ionicons name="checkmark" size={13} color="#131313" />}
                      </View>
                      <Text style={styles.checkLabel}>I consent to a standard background safety screening as part of the Vanguard verification process.</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {/* ── STEP 4: Service Parameters ─── */}
              {step === 4 && (
                <>
                  <Text style={styles.stepTitle}>Service Parameters</Text>
                  <Text style={styles.stepSubtitle}>Define how and where you work</Text>

                  <Text style={styles.fieldLabel}>WORK RADIUS (KM)</Text>
                  <View style={styles.sliderRow}>
                    <View
                      ref={sliderRef}
                      style={{ flex: 1, height: 40, justifyContent: 'center' }}
                      onLayout={() => {
                        sliderRef.current?.measure((_fx, _fy, w, _h, px) => {
                          sliderTrackWidth.current = w;
                          sliderX.current = px;
                        });
                      }}
                      {...panResponder.panHandlers}
                    >
                      {/* Track */}
                      <View style={{ height: 4, backgroundColor: '#2A2A20', borderRadius: 2 }}>
                        <View style={{ height: 4, backgroundColor: '#F4C430', borderRadius: 2, width: `${workRadius}%` }} />
                      </View>
                      {/* Thumb */}
                      <View style={{
                        position: 'absolute',
                        left: `${workRadius}%`,
                        marginLeft: -12,
                        width: 24, height: 24, borderRadius: 12,
                        backgroundColor: '#F4C430',
                        shadowColor: '#F4C430',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.6,
                        shadowRadius: 6,
                        elevation: 4,
                      }} />
                    </View>
                    <Text style={styles.sliderValue}>{workRadius} km</Text>
                  </View>

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>AVAILABILITY — DAYS</Text>
                  <View style={styles.daysRow}>
                    {DAYS.map(day => (
                      <TouchableOpacity
                        key={day}
                        style={[styles.dayChip, selectedDays.includes(day) && styles.dayChipActive]}
                        onPress={() => toggleDay(day)}
                      >
                        <Text style={[styles.dayChipText, selectedDays.includes(day) && styles.dayChipTextActive]}>{day}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>EQUIPMENT I OWN</Text>
                  <View style={styles.equipmentList}>
                    {EQUIPMENT_OPTIONS.map(eq => (
                      <TouchableOpacity key={eq} style={styles.equipmentRow} onPress={() => toggleEquipment(eq)}>
                        <View style={[styles.checkbox, selectedEquipment.includes(eq) && styles.checkboxChecked]}>
                          {selectedEquipment.includes(eq) && <Ionicons name="checkmark" size={13} color="#131313" />}
                        </View>
                        <Text style={styles.equipmentText}>{eq}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              {/* ── STEP 5: Financial ─── */}
              {step === 5 && (
                <>
                  <Text style={styles.stepTitle}>Financial Integration</Text>
                  <Text style={styles.stepSubtitle}>Set up how you receive payments</Text>

                  <Text style={styles.fieldLabel}>PAYOUT METHOD</Text>
                  <View style={styles.payoutMethodRow}>
                    <TouchableOpacity
                      style={[styles.payoutCard, payoutMethod === 'bank' && styles.payoutCardActive]}
                      onPress={() => setPayoutMethod('bank')}
                    >
                      <Ionicons name="business-outline" size={24} color={payoutMethod === 'bank' ? '#F4C430' : '#6B7280'} />
                      <Text style={[styles.payoutCardText, payoutMethod === 'bank' && styles.payoutCardTextActive]}>Bank Account</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.payoutCard, payoutMethod === 'wallet' && styles.payoutCardActive]}
                      onPress={() => setPayoutMethod('wallet')}
                    >
                      <Ionicons name="wallet-outline" size={24} color={payoutMethod === 'wallet' ? '#F4C430' : '#6B7280'} />
                      <Text style={[styles.payoutCardText, payoutMethod === 'wallet' && styles.payoutCardTextActive]}>Digital Wallet</Text>
                    </TouchableOpacity>
                  </View>

                  {payoutMethod === 'bank' && (
                    <>
                      <Text style={styles.fieldLabel}>BANK NAME</Text>
                      <TextInput style={styles.input} value={bankName} onChangeText={setBankName} placeholderTextColor="#6B7280" />
                      <Text style={styles.fieldLabel}>ACCOUNT NUMBER</Text>
                      <TextInput style={styles.input} value={accountNumber} onChangeText={setAccountNumber} keyboardType="numeric" placeholderTextColor="#6B7280" />
                    </>
                  )}
                  {payoutMethod === 'wallet' && (
                    <>
                      <Text style={styles.fieldLabel}>WALLET TYPE</Text>
                      <TouchableOpacity
                        style={styles.dropdownHeader}
                        onPress={() => setWalletDropdownOpen(!walletDropdownOpen)}
                      >
                        <Text style={styles.dropdownHeaderText}>
                          {walletType || 'Select wallet'}
                        </Text>
                        <Ionicons name={walletDropdownOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#9CA3AF" />
                      </TouchableOpacity>
                      {walletDropdownOpen && (
                        <View style={styles.dropdownWrap}>
                          {['PayPal', 'Venmo', 'Cash App', 'Zelle'].map(option => (
                            <TouchableOpacity
                              key={option}
                              style={[styles.dropdownOption, walletType === option && styles.dropdownOptionActive]}
                              onPress={() => { setWalletType(option); setWalletDropdownOpen(false); }}
                            >
                              <Text style={[styles.dropdownOptionText, walletType === option && styles.dropdownOptionTextActive]}>{option}</Text>
                              {walletType === option && <Ionicons name="checkmark" size={14} color="#F4C430" />}
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}

                      <Text style={styles.fieldLabel}>WALLET ID / NUMBER</Text>
                      <TextInput style={styles.input} value={walletNumber} onChangeText={setWalletNumber} placeholderTextColor="#6B7280" placeholder="Enter your wallet ID or number" />
                    </>
                  )}

                  <Text style={[styles.fieldLabel, { marginTop: 16 }]}>TAX INFORMATION</Text>
                  <Text style={styles.fieldLabel}>LEGAL NAME</Text>
                  <TextInput style={styles.input} value={taxName} onChangeText={setTaxName} placeholderTextColor="#6B7280" />
                  <Text style={styles.fieldLabel}>TAX ID / SSN</Text>
                  <TextInput style={styles.input} value={taxId} onChangeText={setTaxId} placeholderTextColor="#6B7280" />
                </>
              )}

              {/* ── STEP 6: Account Security (Signup Only) ─── */}
              {step === 6 && isSignupFlow && (
                <>
                  <Text style={styles.stepTitle}>Account Security</Text>
                  <Text style={styles.stepSubtitle}>Create your login credentials</Text>

                  <Text style={styles.fieldLabel}>PASSWORD</Text>
                  <View style={styles.passwordWrap}>
                    <Ionicons name="lock-closed-outline" size={20} color="#F4C430" style={styles.inputIcon} />
                    <TextInput
                      style={styles.inputWithIcon}
                      placeholder="Create password"
                      placeholderTextColor="#6B7280"
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                      <Ionicons name={showPassword ? 'eye-outline' : 'eye-off-outline'} size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.fieldLabel}>CONFIRM PASSWORD</Text>
                  <View style={styles.passwordWrap}>
                    <Ionicons name="lock-closed-outline" size={20} color="#F4C430" style={styles.inputIcon} />
                    <TextInput
                      style={styles.inputWithIcon}
                      placeholder="Confirm password"
                      placeholderTextColor="#6B7280"
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                    <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                      <Ionicons name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'} size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {/* ── STEP 7 (or 6): Pledge ─── */}
              {step === totalSteps && (
                <>
                  <Text style={[styles.stepTitle, { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 22, textAlign: 'center' }]}>The Vanguard Pledge</Text>
                  <Text style={[styles.stepSubtitle, { textAlign: 'center' }]}>Review your details and commit to the code</Text>

                  <View style={styles.summaryCard}>
                    {[
                      { label: 'LOCATION', value: `${city}, ${state}` },
                      { label: 'NAME', value: `${firstName} ${middleName}`.trim() },
                      { label: 'BUSINESS', value: businessName },
                      { label: 'EMAIL', value: email },
                      { label: 'PRIMARY SKILL', value: selectedCategoryName },
                      { label: 'EXPERIENCE', value: selectedExpName },
                      { label: 'WORK RADIUS', value: `${workRadius} km` },
                      { label: 'PAYOUT', value: payoutMethod === 'bank' ? bankName : walletType },
                    ].map((row, i) => (
                      <View key={i} style={[styles.summaryRow, i === 0 && { borderTopWidth: 0 }]}>
                        <Text style={styles.summaryLabel}>{row.label}</Text>
                        <Text style={styles.summaryValue}>{row.value || '—'}</Text>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity style={styles.checkRow} onPress={() => setAgreeTerms(v => !v)}>
                    <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                      {agreeTerms && <Ionicons name="checkmark" size={13} color="#131313" />}
                    </View>
                    <Text style={styles.checkLabel}>I agree to the <Text style={styles.checkLabelLink}>Terms of Service</Text> and <Text style={styles.checkLabelLink}>Privacy Policy</Text></Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.checkRow} onPress={() => setAgreeCode(v => !v)}>
                    <View style={[styles.checkbox, agreeCode && styles.checkboxChecked]}>
                      {agreeCode && <Ionicons name="checkmark" size={13} color="#131313" />}
                    </View>
                    <Text style={styles.checkLabel}>I commit to the Vanguard Code of Conduct and platform standards</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.checkRow} onPress={() => setAgreeAccuracy(v => !v)}>
                    <View style={[styles.checkbox, agreeAccuracy && styles.checkboxChecked]}>
                      {agreeAccuracy && <Ionicons name="checkmark" size={13} color="#131313" />}
                    </View>
                    <Text style={styles.checkLabel}>I confirm all information provided is accurate and truthful</Text>
                  </TouchableOpacity>
                </>
              )}

              {/* ── Nav Buttons ─────────────────── */}
              <View style={styles.navRow}>
                <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.8}>
                  <Text style={styles.backBtnText}>← Back</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.nextBtn} onPress={step === totalSteps ? handleSubmit : handleNext} disabled={submitting}>
                  {submitting ? <ActivityIndicator color="#131313" size="small" /> : (
                    <Text style={styles.nextBtnText}>{step === totalSteps ? (isSignupFlow ? '\u2192 Submit Application' : '+ Create Profile') : 'Next \u2192'}</Text>
                  )}
                </TouchableOpacity>
              </View>

            </View>
          </View>
        </ImageBackground>
      </ScrollView>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Switch Profile?</Text>
            <Text style={styles.modalSubtitle}>Worker profile created successfully</Text>
            <Text style={styles.modalMessage}>Do you want to switch to <Text style={{ color: '#F4C430' }}>{newProfileName}</Text> profile now?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBtnStay}
                onPress={() => {
                  setShowSuccessModal(false);
                  navigation.navigate('Dashboard' as never);
                }}
              >
                <Text style={styles.modalBtnStayText}>Stay</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnSwitch}
                onPress={() => {
                  if (newProfileData) {
                    setActiveProfile(newProfileData);
                  }
                  setShowSuccessModal(false);
                  navigation.navigate('Dashboard' as never);
                }}
              >
                <Text style={styles.modalBtnSwitchText}>Switch</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <FloatingFormMessage
        message={floatingMsg?.message || null}
        type={floatingMsg?.type || 'error'}
        onClose={() => setFloatingMsg(null)}
      />
    </KeyboardAvoidingView>
  );
};

// ─── Styles ──────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#131310' },
  centerLoader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  bgImage: { flexGrow: 1, paddingBottom: 24 },
  bgTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,5,0.82)',
  },

  // Wrappers
  mainCard: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#080e06f6',
    borderWidth: 1,
    borderColor: '#ffffff1a',
  },
  topWrapper: {
    backgroundColor: '#ebbd2d1a',
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  bottomWrapper: {
    backgroundColor: '#ffffff1a',
    padding: 20,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },

  // Headers
  vanguardPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(244,196,48,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 14,
  },
  vanguardText: { color: '#F4C430', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
  },
  pageSubtitle: { color: '#9CA3AF', fontSize: 13, marginBottom: 16 },

  // Step bar
  topLabelRow: { marginTop: 12 },
  topLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'transparent',
    borderRadius: 20,
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 4,
    marginRight: 8,
  },
  topLabelPillActive: {
    borderColor: 'rgba(244,196,48,0.3)',
    backgroundColor: 'rgba(244,196,48,0.12)',
  },
  topLabelPillDone: {
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'transparent',
  },
  pillCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  pillCircleActive: { backgroundColor: '#F4C430' },
  pillCircleDone: { backgroundColor: 'rgba(244,196,48,0.12)', borderWidth: 1, borderColor: '#F4C430' },
  pillNum: { color: '#9CA3AF', fontSize: 11, fontWeight: '700' },
  pillNumActive: { color: '#131313' },
  topLabelText: { color: '#9CA3AF', fontSize: 12, fontWeight: '600' },
  topLabelTextActive: { color: '#F4C430' },

  progressTrackWrap: { marginHorizontal: 4, marginBottom: 16 },
  progressTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2 },
  progressFill: { height: 3, backgroundColor: '#F4C430', borderRadius: 2 },

  dotRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 8 },
  dotContainer: { alignItems: 'center' },
  dot: {
    width: 24, height: 24, borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  dotActive: {
    backgroundColor: '#F4C430',
    shadowColor: '#F4C430',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 4,
  },
  dotDone: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.12)' },
  dotNum: { color: '#9CA3AF', fontSize: 11, fontWeight: '700' },
  dotNumActive: { color: '#131313' },

  stepTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginBottom: 4 },
  stepSubtitle: { color: '#9CA3AF', fontSize: 13, marginBottom: 20 },

  fieldLabel: { color: '#9CA3AF', fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  fieldLabelNote: { color: '#6B7280', fontWeight: '500', letterSpacing: 0 },

  input: {
    backgroundColor: '#28281e',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  inputIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#28281e',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#28281e',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    marginBottom: 14,
  },
  inputWithIcon: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  inputIcon: {
    paddingHorizontal: 12,
  },
  eyeIcon: {
    paddingHorizontal: 12,
  },
  inputFlex: { flex: 1, color: '#FFFFFF', fontSize: 14, paddingVertical: 12 },

  suggestions: {
    backgroundColor: '#28281e',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    marginTop: -10,
    marginBottom: 14,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  suggestionText: { flex: 1, color: '#D1D5DB', fontSize: 13 },

  // Chips
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  chipActive: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.1)' },
  chipText: { color: '#D1D5DB', fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: '#F4C430', fontWeight: '700' },

  // Dropdown (experience levels)
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1E17',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
  },
  dropdownHeaderText: {
    color: '#D1D5DB',
    fontSize: 14,
  },
  dropdownWrap: {
    backgroundColor: '#1E1E17',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  dropdownOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  dropdownOptionActive: { backgroundColor: 'rgba(244,196,48,0.05)' },
  dropdownOptionText: { color: '#D1D5DB', fontSize: 13, fontWeight: '500' },
  dropdownOptionTextActive: { color: '#F4C430', fontWeight: '700' },

  // Certificates
  certificateList: {
    marginTop: 12,
    gap: 8,
  },
  certificateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  certificateText: {
    flex: 1,
    color: '#F4C430',
    fontSize: 13,
    fontWeight: '500',
    marginRight: 8,
  },

  // ID thumbnail grid
  idGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.18)',
    borderRadius: 12,
    backgroundColor: '#f4c43009',
    padding: 12,
  },
  idThumbWrap: {
    width: 130,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.2)',
    backgroundColor: '#1A1A12',
    overflow: 'hidden',
    position: 'relative',
  },
  idThumbImage: {
    width: '100%',
    height: 90,
  },
  idThumbClose: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 10,
    padding: 3,
  },
  idThumbName: {
    color: '#9CA3AF',
    fontSize: 11,
    paddingHorizontal: 6,
    paddingVertical: 5,
  },

  // Profile photo card
  profilePhotoWrap: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.18)',
    borderRadius: 12,
    backgroundColor: '#f4c43009',
    padding: 16,
  },
  profilePhotoCard: {
    alignItems: 'center',
    position: 'relative',
    width: '100%',
  },
  profilePhotoClose: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 10,
    padding: 3,
    zIndex: 1,
  },
  profilePhotoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 10,
  },
  profilePhotoName: {
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'center',
  },

  emptyNote: { color: '#6B7280', fontSize: 13, fontStyle: 'italic', marginVertical: 8 },

  uploadBox: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 24,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    marginBottom: 14,
  },
  uploadText: { color: '#9CA3AF', fontSize: 14, marginTop: 8 },
  uploadHint: { color: '#6B7280', fontSize: 12, marginTop: 4 },

  checkRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16, gap: 12 },
  checkbox: {
    width: 22, height: 22, borderRadius: 4,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'transparent',
    justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  checkboxChecked: { backgroundColor: '#F4C430', borderColor: '#F4C430' },
  checkLabel: { flex: 1, color: '#D1D5DB', fontSize: 13, lineHeight: 19 },
  checkLabelLink: { color: '#F4C430', fontWeight: '600' },

  // Step 4 – slider + days + equipment
  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sliderValue: { color: '#F4C430', fontSize: 14, fontWeight: '700', minWidth: 44, textAlign: 'right' },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayChip: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  dayChipActive: {
    borderColor: '#F4C430',
    backgroundColor: 'rgba(244,196,48,0.12)',
  },
  dayChipText: { color: '#9CA3AF', fontSize: 13, fontWeight: '600' },
  dayChipTextActive: { color: '#F4C430', fontWeight: '700' },
  equipmentList: { gap: 8 },
  equipmentRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#1E1E17', borderRadius: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 14, paddingHorizontal: 14,
  },
  equipmentText: { color: '#D1D5DB', fontSize: 14 },

  // Step 5 – payout
  payoutMethodRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  payoutCard: {
    flex: 1, backgroundColor: '#1E1E17',
    borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    padding: 16, alignItems: 'center', gap: 8,
  },
  payoutCardActive: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.07)' },
  payoutCardText: { color: '#9CA3AF', fontSize: 13, fontWeight: '600' },
  payoutCardTextActive: { color: '#F4C430' },

  // Consent container
  consentContainer: {
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.18)',
    borderRadius: 12,
    backgroundColor: '#f4c43009',
    marginTop: 12,
    padding: 12,
  },

  // Step 6 – summary
  summaryCard: {
    backgroundColor: '#1E1E17',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
    marginBottom: 20,
  },
  summaryRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  summaryLabel: { color: '#6B7280', fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 3 },
  summaryValue: { color: '#FFFFFF', fontSize: 14, fontWeight: '500' },

  // Nav
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
    gap: 12,
    backgroundColor: '#0a0a0a',
    borderRadius: 40,
    padding: 12,
  },
  backBtn: {
    flex: 1, paddingVertical: 14, paddingHorizontal: 5, borderRadius: 40,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: '#1C1C14', alignItems: 'center',
    justifyContent: 'center'
  },
  backBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  nextBtn: {
    flex: 1, paddingVertical: 14, paddingHorizontal: 5, borderRadius: 40,
    backgroundColor: '#F4C430', alignItems: 'center', justifyContent: 'center',
  },
  nextBtnText: { color: '#131313', fontSize: 15, fontWeight: '700', textAlign: 'center', flexShrink: 1 },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#0F120F',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  modalSubtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    marginBottom: 20,
  },
  modalMessage: {
    color: '#E5E7EB',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  modalActions: {
    width: '100%',
    gap: 12,
  },
  modalBtnStay: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
  },
  modalBtnStayText: {
    color: '#9CA3AF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalBtnSwitch: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 40,
    backgroundColor: '#F4C430',
    alignItems: 'center',
  },
  modalBtnSwitchText: {
    color: '#131313',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default SignupScreen;
