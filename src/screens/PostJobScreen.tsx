import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';

// ─── Types ────────────────────────────────────────────────────────────
interface Category { id: number; name: string; img: string; }
interface JobType { id: number; jobTypeName: string; img: string; }
interface JobSection { id: number; jobSectionName: string; }
interface TaskType { id: number; name: string; icon: string; }
interface PricingOption { id: number; rateType: string; }

const TopStepBar: React.FC<{ step: number }> = ({ step }) => {
  const topLabels = ['Job Type', 'Basic', 'Location', 'Details', 'Skills & Questions', 'Budget', 'Summary'];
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


const PostJobScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user, activeProfile } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Form State
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [categoryName, setCategoryName] = useState('');

  const [jobTypeId, setJobTypeId] = useState<number | null>(null);
  const [jobTypeName, setJobTypeName] = useState('');
  const [title, setTitle] = useState('');
  const [scheduleType, setScheduleType] = useState(''); // 'fixed', 'before', 'flexible'
  const [specificDate, setSpecificDate] = useState(''); // YYYY-MM-DD
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateObj, setDateObj] = useState(new Date());
  const [needTime, setNeedTime] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState(''); // Morning, Midday, Afternoon, Evening
  const [specificTime, setSpecificTime] = useState(''); // HH:MM:SS

  const [taskTypeId, setTaskTypeId] = useState<number | null>(null);
  const [taskTypeName, setTaskTypeName] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [locationNotes, setLocationNotes] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const [fetchingAddressSuggestions, setFetchingAddressSuggestions] = useState(false);

  const [details, setDetails] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);

  const [skillIds, setSkillIds] = useState<number[]>([]);
  const [skillNames, setSkillNames] = useState<string[]>([]);
  const [skillsDropdownOpen, setSkillsDropdownOpen] = useState(false);
  const [dropdownLayout, setDropdownLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const skillsTriggerRef = useRef<View>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');

  const [taskPriceOptionId, setTaskPriceOptionId] = useState<number | null>(null);
  const [priceOptionName, setPriceOptionName] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [negotiable, setNegotiable] = useState(false);

  // Data State
  const [categories, setCategories] = useState<Category[]>([]);
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskType[]>([]);
  const [jobSections, setJobSections] = useState<JobSection[]>([]); // Skills
  const [pricingOptions, setPricingOptions] = useState<PricingOption[]>([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Address suggestions debounce
  useEffect(() => {
    if (!address || address.length < 3 || !showAddressSuggestions) {
      setLocationSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        setFetchingAddressSuggestions(true);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&addressdetails=1&limit=5`,
          { headers: { 'User-Agent': 'TaskerBuddyApp/1.0' } }
        );
        setLocationSuggestions(await res.json());
      } catch (e) {
        console.error(e);
      } finally {
        setFetchingAddressSuggestions(false);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [address, showAddressSuggestions]);

  const fetchInitialData = async () => {
    try {
      const cats = await api.get<Category[]>(ENDPOINTS.DASHBOARD.CATEGORIES);
      if (cats?.data) {
        setCategories(cats.data);
        if (route.params?.categoryId && route.params?.categoryName) {
          setCategoryId(route.params.categoryId);
          setCategoryName(route.params.categoryName);
          fetchJobTypes(route.params.categoryId);
        }
      }

      const tasks = await api.get<TaskType[]>(ENDPOINTS.TASK.TASK_TYPES);
      if (tasks?.data) setTaskTypes(tasks.data);

      const pricing = await api.get<PricingOption[]>(ENDPOINTS.TASK.PRICING_OPTIONS);
      if (pricing?.data) setPricingOptions(pricing.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchJobTypes = async (catId: number) => {
    try {
      const res = await api.get<JobType[]>(`${ENDPOINTS.TASK.BY_CATEGORY}/${catId}`);
      if (res?.data) setJobTypes(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchJobSections = async (jobTId: number) => {
    try {
      const res = await api.get<JobSection[]>(`${ENDPOINTS.TASK.BY_JOBTYPE}/${jobTId}`);
      if (res?.data) setJobSections(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
  };

  const nextStep = () => {
    if (step === 1 && !categoryId) { showMessage('error', 'Select a category'); return; }
    if (step === 2 && (!jobTypeId || !title)) { showMessage('error', 'Select a job type and enter a title'); return; }
    if (step === 3 && !taskTypeId) { showMessage('error', 'Select a task location type'); return; }
    if (step === 4 && !details) { showMessage('error', 'Enter job details'); return; }
    if (step === 6 && !taskPriceOptionId) { showMessage('error', 'Select a budget type'); return; }
    setStep((prev) => Math.min(prev + 1, 7));
  };
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));

  const handlePickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const addQuestion = () => {
    if (currentQuestion.trim()) {
      setQuestions([...questions, currentQuestion.trim()]);
      setCurrentQuestion('');
    }
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const toggleSkill = (skillId: number, skillName: string) => {
    if (skillIds.includes(skillId)) {
      setSkillIds(skillIds.filter(id => id !== skillId));
      setSkillNames(skillNames.filter(n => n !== skillName));
    } else {
      setSkillIds([...skillIds, skillId]);
      setSkillNames([...skillNames, skillName]);
    }
  };

  const submitJob = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      if (jobTypeId) formData.append('JobTypeId', jobTypeId.toString());
      formData.append('Title', title);
      formData.append('Details', details);
      formData.append('TaskDateOption', scheduleType); // e.g., 'flexible', 'before', 'fixed'
      if (specificDate) formData.append('SpecificDate', specificDate);
      formData.append('NeedTime', needTime.toString());
      if (needTime && timeOfDay) {
        formData.append('TimeOfDay', timeOfDay);
        // Map time of day to a mock specific time or allow user to set it
        if (timeOfDay === 'Morning') formData.append('SpecificTime', '09:00:00');
        else if (timeOfDay === 'Midday') formData.append('SpecificTime', '12:00:00');
        else if (timeOfDay === 'Afternoon') formData.append('SpecificTime', '15:00:00');
        else if (timeOfDay === 'Evening') formData.append('SpecificTime', '19:00:00');
      }

      if (address) formData.append('Address', address);
      if (postalCode) formData.append('PostalCode', postalCode);
      // Dummy coords/city to match screenshot curl request (since we don't have map picker yet)
      formData.append('Longitude', '79.861243');
      formData.append('Latitude', '6.9270786');
      formData.append('City', 'Colombo');
      formData.append('State', 'Western Province');
      formData.append('Country', 'Sri Lanka');

      if (taskTypeId) formData.append('TaskTypeId', taskTypeId.toString());
      if (taskPriceOptionId) formData.append('TaskPriceOptionId', taskPriceOptionId.toString());
      if (minBudget) formData.append('MinBudget', minBudget);
      if (maxBudget) formData.append('MaxBudget', maxBudget);

      if (activeProfile?.id) formData.append('CreateUserProfileId', activeProfile.id.toString());

      skillIds.forEach(id => formData.append('SkillIds', id.toString()));
      questions.forEach(q => formData.append('Questions', q));

      if (imageUri) {
        const filename = imageUri.split('/').pop() || 'image.png';
        const type = 'image/' + (filename.split('.').pop() || 'png');
        formData.append('Images', {
          uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
          name: filename,
          type
        } as any);
      }

      const res = await api.post<{ id: number; message: string }>(ENDPOINTS.TASK.CREATE, formData);

      if (res.success) {
        showMessage('success', 'Task created successfully');
        setTimeout(() => navigation.navigate('Dashboard'), 1500);
      } else {
        showMessage('error', res.message || 'Failed to create task');
      }
    } catch (error: any) {
      showMessage('error', error.message || 'Error occurred');
    } finally {
      setLoading(false);
    }
  };


  // Render Steps
  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>What type of job is it?</Text>
      <Text style={styles.stepSubtitle}>Select a category that best describes your job</Text>
      <View style={styles.grid}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.gridItem, categoryId === cat.id && styles.gridItemActive]}
            onPress={() => {
              setCategoryId(cat.id);
              setCategoryName(cat.name);
              fetchJobTypes(cat.id);
            }}
          >
            <View style={styles.gridItemContent}>
              {/* Using standard icon for now, ideally map fa icons to ionicons */}
              <Ionicons name="briefcase-outline" size={20} color={categoryId === cat.id ? "#F4C430" : "#FFF"} style={{ marginRight: 8 }} />
              <Text style={[styles.gridItemText, categoryId === cat.id && styles.gridItemTextActive]}>{cat.name}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Basic details</Text>
      <Text style={styles.stepSubtitle}>Tell us more about the job</Text>

      <Text style={styles.label}>JOB TYPE</Text>
      <View style={styles.tagsContainer}>
        {jobTypes.map(jt => (
          <TouchableOpacity
            key={jt.id}
            style={[styles.tag, jobTypeId === jt.id && styles.tagActive]}
            onPress={() => {
              setJobTypeId(jt.id);
              setJobTypeName(jt.jobTypeName);
              fetchJobSections(jt.id);
            }}
          >
            <Text style={[styles.tagText, jobTypeId === jt.id && styles.tagTextActive]}>{jt.jobTypeName}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[styles.label, { marginTop: 20 }]}>JOB TITLE</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Fix leaking kitchen tap"
        placeholderTextColor="#666"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={[styles.label, { marginTop: 20 }]}>WHEN DO YOU NEED THIS DONE?</Text>
      <TouchableOpacity
        style={[styles.boxInput, scheduleType === 'fixed' && styles.boxInputActive]}
        onPress={() => setScheduleType('fixed')}
      >
        <Ionicons name="calendar-outline" size={16} color={scheduleType === 'fixed' ? '#F4C430' : '#ccc'} style={{ marginRight: 8 }} />
        <Text style={[styles.boxInputText, scheduleType === 'fixed' && styles.boxInputTextActive]}>Fixed Date</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.boxInput, scheduleType === 'before' && styles.boxInputActive]}
        onPress={() => setScheduleType('before')}
      >
        <Ionicons name="time-outline" size={16} color={scheduleType === 'before' ? '#F4C430' : '#ccc'} style={{ marginRight: 8 }} />
        <Text style={[styles.boxInputText, scheduleType === 'before' && styles.boxInputTextActive]}>Before Date</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.boxInput, scheduleType === 'flexible' && styles.boxInputActive]}
        onPress={() => setScheduleType('flexible')}
      >
        <Ionicons name="sync-outline" size={16} color={scheduleType === 'flexible' ? '#F4C430' : '#ccc'} style={{ marginRight: 8 }} />
        <Text style={[styles.boxInputText, scheduleType === 'flexible' && styles.boxInputTextActive]}>I'm Flexible</Text>
      </TouchableOpacity>

      {(scheduleType === 'fixed' || scheduleType === 'before') && (
        <>
          <TouchableOpacity style={styles.inputWrapper} onPress={() => setShowDatePicker(true)}>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#666"
              value={specificDate}
              editable={false}
              pointerEvents="none"
            />
            <Ionicons name="calendar-outline" size={20} color="#666" style={styles.inputIconRight} />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={dateObj}
              mode="date"
              display="default"
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setDateObj(selectedDate);
                  setSpecificDate(selectedDate.toISOString().split('T')[0]);
                }
              }}
            />
          )}
        </>
      )}

      <TouchableOpacity style={styles.checkboxRow} onPress={() => setNeedTime(!needTime)}>
        <View style={[styles.checkbox, needTime && styles.checkboxChecked]}>
          {needTime && <Ionicons name="checkmark" size={14} color="#000" />}
        </View>
        <Text style={styles.checkboxLabel}>I need a certain time of day</Text>
      </TouchableOpacity>

      {needTime && (
        <View style={styles.grid}>
          {[
            { id: 'Morning', label: 'Morning', sub: 'Before 10am', icon: 'partly-sunny-outline' },
            { id: 'Midday', label: 'Midday', sub: '10am - 2pm', icon: 'sunny-outline' },
            { id: 'Afternoon', label: 'Afternoon', sub: '2pm - 6pm', icon: 'partly-sunny-outline' },
            { id: 'Evening', label: 'Evening', sub: 'After 6pm', icon: 'moon-outline' }
          ].map(t => (
            <TouchableOpacity
              key={t.id}
              style={[styles.gridItem, { width: '48%', minHeight: 96, flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }, timeOfDay === t.id && styles.gridItemActive]}
              onPress={() => setTimeOfDay(t.id)}
            >
              <Ionicons name={t.icon as any} size={24} color={timeOfDay === t.id ? "#F4C430" : "#FFF"} style={{ marginBottom: 4 }} />
              <Text style={[styles.gridItemText, { fontSize: 13, textAlign: 'center' }, timeOfDay === t.id && styles.gridItemTextActive]}>{t.label}</Text>
              <Text style={[{ fontSize: 11, color: '#9CA3AF', textAlign: 'center', marginTop: 2 }, timeOfDay === t.id && { color: '#F4C430' }]}>{t.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Where is the job?</Text>
      <Text style={styles.stepSubtitle}>Provide the location details</Text>

      <Text style={styles.label}>TASK TYPE</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 }}>
        {taskTypes.map(tt => (
          <TouchableOpacity
            key={tt.id}
            style={[styles.pillBtn, taskTypeId === tt.id && styles.pillBtnActive]}
            onPress={() => { setTaskTypeId(tt.id); setTaskTypeName(tt.name); }}
          >
            <Ionicons name={tt.icon.replace('fa-', '') === 'people-arrows' ? 'people' : tt.icon.replace('fa-', '') === 'laptop' ? 'laptop-outline' : 'location-outline'} size={14} color={taskTypeId === tt.id ? "#F4C430" : "#9CA3AF"} style={{ marginRight: 6 }} />
            <Text style={[styles.pillBtnText, taskTypeId === tt.id && styles.pillBtnTextActive]}>{tt.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {(taskTypeName === 'On-site' || taskTypeName === 'Hybrid') && (
        <>
          <Text style={styles.label}>JOB LOCATION DETAILS</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="search-outline" size={20} color="#666" style={styles.inputIconLeft} />
            <TextInput
              style={[styles.input, { paddingLeft: 40 }]}
              placeholder="Enter Your full address..."
              placeholderTextColor="#666"
              value={address}
              onChangeText={t => { setAddress(t); setShowAddressSuggestions(true); }}
            />
          </View>
          {showAddressSuggestions && (locationSuggestions.length > 0 || fetchingAddressSuggestions) && (
            <View style={styles.addressSuggestions}>
              {fetchingAddressSuggestions ? (
                <ActivityIndicator size="small" color="#9CA3AF" style={{ padding: 10 }} />
              ) : (
                locationSuggestions.map((item, idx) => (
                  <TouchableOpacity
                    key={item.place_id || idx}
                    style={styles.addressSuggestionItem}
                    onPress={() => {
                      setAddress(item.display_name);
                      setShowAddressSuggestions(false);
                    }}
                  >
                    <Ionicons name="location-outline" size={16} color="#9CA3AF" style={{ marginRight: 8 }} />
                    <Text style={styles.addressSuggestionText}>{item.display_name}</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}

          <Text style={[styles.label, { marginTop: 20 }]}>PICKUP POSTAL CODE</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 10001"
            placeholderTextColor="#666"
            value={postalCode}
            onChangeText={setPostalCode}
          />

          <Text style={[styles.label, { marginTop: 20 }]}>NOTES</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Any additional location notes..."
            placeholderTextColor="#666"
            multiline
            numberOfLines={4}
            value={locationNotes}
            onChangeText={setLocationNotes}
          />
        </>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Describe the Job</Text>
      <Text style={styles.stepSubtitle}>The more detail, the better offers you'll receive</Text>

      <Text style={styles.label}>WHAT ARE THE DETAILS?</Text>
      <TextInput
        style={[styles.input, styles.textArea, { height: 120 }]}
        placeholder="Describe what needs to be done, any special requirements..."
        placeholderTextColor="#666"
        multiline
        value={details}
        onChangeText={setDetails}
      />

      <Text style={[styles.label, { marginTop: 20 }]}>ADD IMAGES (OPTIONAL)</Text>
      <TouchableOpacity style={styles.uploadBox} onPress={handlePickImage}>
        <Ionicons name="cloud-upload-outline" size={32} color="#9CA3AF" style={{ marginBottom: 10 }} />
        <Text style={styles.uploadBoxText}>Click to upload photos</Text>
        <Text style={styles.uploadBoxSub}>PNG, JPG up to 10MB</Text>
      </TouchableOpacity>
      {imageUri && (
        <View style={styles.imagePreviewRow}>
          <Ionicons name="document-attach-outline" size={16} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={{ color: '#FFF', flex: 1 }} numberOfLines={1}>{imageUri.split('/').pop()}</Text>
          <TouchableOpacity onPress={() => setImageUri(null)}>
            <Ionicons name="close-circle" size={20} color="#FF6B6B" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderStep5 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Skills & Questions</Text>
      <Text style={styles.stepSubtitle}>Set requirements and screen your Taskers</Text>

      <Text style={styles.label}>REQUIRED SKILLS</Text>

      <View
        ref={skillsTriggerRef}
        style={styles.skillsSelectWrap}
        onLayout={() => {
          if (skillsTriggerRef.current) {
            skillsTriggerRef.current.measureInWindow((x, y, width, height) => {
              setDropdownLayout({ x, y, width, height });
            });
          }
        }}
      >
        <TouchableOpacity
          style={styles.dropdownHeader}
          onPress={() => {
            if (skillsTriggerRef.current) {
              skillsTriggerRef.current.measureInWindow((x, y, width, height) => {
                setDropdownLayout({ x, y, width, height });
                setSkillsDropdownOpen(true);
              });
            } else {
              setSkillsDropdownOpen(true);
            }
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.dropdownHeaderText, skillIds.length > 0 && { color: '#FFF' }]}>
            {skillIds.length > 0 ? `${skillIds.length} skill${skillIds.length > 1 ? 's' : ''} selected` : 'Select required skills...'}
          </Text>
          <Ionicons name={skillsDropdownOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={skillsDropdownOpen}
        transparent
        animationType="none"
        onRequestClose={() => setSkillsDropdownOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setSkillsDropdownOpen(false)}>
          <View style={StyleSheet.absoluteFillObject} />
        </TouchableWithoutFeedback>
        <View
          style={[
            styles.skillsAbsoluteDropdown,
            {
              top: dropdownLayout.y + dropdownLayout.height,
              left: dropdownLayout.x,
              width: dropdownLayout.width,
            },
          ]}
          pointerEvents="box-none"
        >
          <ScrollView
            style={{ maxHeight: 240 }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
          >
            {jobSections.map(s => {
              const isSelected = skillIds.includes(s.id);
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.dropdownOption, isSelected && styles.dropdownOptionActive]}
                  onPress={() => toggleSkill(s.id, s.jobSectionName)}
                >
                  <Text style={[styles.dropdownOptionText, isSelected && styles.dropdownOptionTextActive]}>
                    {s.jobSectionName}
                  </Text>
                  {isSelected && <Ionicons name="checkmark" size={16} color="#F4C430" />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>

      {skillIds.length > 0 && (
        <View style={styles.selectedSkillsBox}>
          <View style={styles.tagsContainer}>
            {skillNames.map((name, i) => (
              <View key={i} style={styles.selectedSkillTag}>
                <Text style={styles.selectedSkillTagText}>{name}</Text>
                <TouchableOpacity onPress={() => {
                  const id = skillIds[i];
                  toggleSkill(id, name);
                }}>
                  <Ionicons name="close-circle" size={16} color="#1E1E17" style={{ marginLeft: 6 }} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}


      <Text style={[styles.label, { marginTop: 20 }]}>ADD SCREENING QUESTIONS</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.input}
          placeholder="Type your question..."
          placeholderTextColor="#666"
          value={currentQuestion}
          onChangeText={setCurrentQuestion}
        />
        <TouchableOpacity style={styles.addBtnCircle} onPress={addQuestion}>
          <Ionicons name="add" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {questions.map((q, i) => (
        <View key={i} style={styles.questionItem}>
          <Text style={styles.questionItemQ}>Q{i + 1}.</Text>
          <Text style={styles.questionItemText}>{q}</Text>
          <TouchableOpacity onPress={() => removeQuestion(i)}>
            <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );

  const renderStep6 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>What's your budget?</Text>
      <Text style={styles.stepSubtitle}>Set a fair price to attract the right Taskers</Text>

      <Text style={styles.label}>BUDGET TYPE</Text>
      <View style={styles.grid}>
        {pricingOptions.map(po => (
          <TouchableOpacity
            key={po.id}
            style={[styles.gridItem, { width: '48%', height: 100, flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }, taskPriceOptionId === po.id && styles.gridItemActive]}
            onPress={() => { setTaskPriceOptionId(po.id); setPriceOptionName(po.rateType); }}
          >
            <Ionicons name={po.rateType.includes('Range') ? 'stats-chart' : 'logo-usd'} size={32} color={taskPriceOptionId === po.id ? "#F4C430" : "#9CA3AF"} style={{ marginBottom: 8 }} />
            <Text style={[styles.gridItemText, { textAlign: 'center' }, taskPriceOptionId === po.id && styles.gridItemTextActive]}>{po.rateType}</Text>
            <Text style={[{ fontSize: 11, color: '#9CA3AF', textAlign: 'center' }, taskPriceOptionId === po.id && { color: '#F4C430' }]}>
              {po.rateType.includes('Range') ? 'Set min and max' : 'Set a specific amount'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {taskPriceOptionId && (
        <>
          <Text style={[styles.label, { marginTop: 20 }]}>{priceOptionName.includes('Range') ? 'BUDGET RANGE ($)' : 'AMOUNT ($)'}</Text>
          {priceOptionName.includes('Range') ? (
            <View>
              <TextInput style={styles.input} placeholder="Min" placeholderTextColor="#666" keyboardType="numeric" value={minBudget} onChangeText={setMinBudget} />
              <Text style={{ color: '#FFF', textAlign: 'center', marginVertical: 10 }}>to</Text>
              <TextInput style={styles.input} placeholder="Max" placeholderTextColor="#666" keyboardType="numeric" value={maxBudget} onChangeText={setMaxBudget} />
            </View>
          ) : (
            <TextInput style={styles.input} placeholder="e.g. 150" placeholderTextColor="#666" keyboardType="numeric" value={minBudget} onChangeText={setMinBudget} />
          )}

          {!priceOptionName.includes('Range') && (
            <TouchableOpacity style={[styles.checkboxRow, { marginTop: 20 }]} onPress={() => setNegotiable(!negotiable)}>
              <View style={[styles.checkbox, negotiable && styles.checkboxChecked]}>
                {negotiable && <Ionicons name="checkmark" size={14} color="#000" />}
              </View>
              <Text style={styles.checkboxLabel}>Negotiable</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );

  const renderStep7 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Job Summary</Text>
      <Text style={styles.stepSubtitle}>Review your job before posting</Text>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>CATEGORY</Text>
          <Text style={styles.summaryValue}>{categoryName}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>JOB TYPE</Text>
          <Text style={styles.summaryValue}>{jobTypeName}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>JOB TITLE</Text>
          <Text style={styles.summaryValue}>{title}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>SCHEDULE</Text>
          <Text style={styles.summaryValue}>
            {scheduleType.charAt(0).toUpperCase() + scheduleType.slice(1)} {specificDate ? `: ${specificDate}` : ''}
            {needTime && timeOfDay ? ` (${timeOfDay})` : ''}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>LOCATION</Text>
          <Text style={styles.summaryValue}>
            {address ? `${address}, ${postalCode}` : 'N/A'} {taskTypeName ? `(${taskTypeName})` : ''}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>DETAILS</Text>
          <Text style={styles.summaryValue}>{details}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>SKILLS</Text>
          <Text style={styles.summaryValue}>{skillNames.join(', ')}</Text>
        </View>
        <View style={[styles.summaryRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
          <Text style={styles.summaryLabel}>BUDGET</Text>
          <Text style={styles.summaryValue}>
            ${minBudget} {maxBudget ? ` - $${maxBudget}` : ''} {negotiable ? '(Negotiable)' : ''}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Header showAvatar={true} />
      {message && (
        <FloatingFormMessage
          type={message.type}
          message={message.text}
          onClose={() => setMessage(null)}
        />
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <ImageBackground source={require('../assets/bg6.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.bgTint} />

          <View style={styles.mainCard}>
            {/* Top section: title + pill step bar */}
            <View style={styles.topWrapper}>
              <Text style={styles.pageTitle}>Post Your Job.</Text>
              <TopStepBar step={step} />
            </View>

            {/* Bottom section: number dots + step content + buttons */}
            <View style={styles.bottomWrapper}>
              <BottomProgressBar step={step} totalSteps={7} />
              {step === 1 && renderStep1()}
              {step === 2 && renderStep2()}
              {step === 3 && renderStep3()}
              {step === 4 && renderStep4()}
              {step === 5 && renderStep5()}
              {step === 6 && renderStep6()}
              {step === 7 && renderStep7()}

              {/* Navigation Buttons */}
              <View style={styles.navRow}>
                {step > 1 && (
                  <TouchableOpacity style={styles.backBtn} onPress={prevStep} disabled={loading}>
                    <Text style={styles.backBtnText}>← Back</Text>
                  </TouchableOpacity>
                )}

                {step < 7 ? (
                  <TouchableOpacity style={styles.nextBtn} onPress={nextStep} disabled={loading}>
                    <Text style={styles.nextBtnText}>Next →</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.postJobBtn} onPress={submitJob} disabled={loading}>
                    {loading ? <ActivityIndicator color="#131313" /> : (
                      <>
                        <Ionicons name="paper-plane" size={16} color="#131313" style={{ marginRight: 6 }} />
                        <Text style={styles.nextBtnText}>Post Job</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </ImageBackground>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default PostJobScreen;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#131310' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  bgImage: { flexGrow: 1, paddingBottom: 24 },
  bgTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,5,0.82)',
  },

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

  pageTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
  },
  pageSubtitle: { color: '#9CA3AF', fontSize: 13, marginBottom: 16 },

  // Progress
  topLabelRow: { marginTop: 8, marginBottom: 8 },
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

  progressTrackWrap: { marginHorizontal: 4, marginBottom: 4 },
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

  stepContainer: { marginTop: 10 },
  stepTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginBottom: 4 },
  stepSubtitle: { color: '#9CA3AF', fontSize: 13, marginBottom: 20 },

  label: { color: '#9CA3AF', fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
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
  inputWrapper: { position: 'relative' },
  inputIconRight: { position: 'absolute', right: 14, top: 14 },
  inputIconLeft: { position: 'absolute', left: 14, top: 14, zIndex: 1 },
  textArea: { height: 100, textAlignVertical: 'top' },

  addressSuggestions: {
    backgroundColor: '#1E1E17',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginTop: -10,
    marginBottom: 14,
    overflow: 'hidden',
  },
  addressSuggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  addressSuggestionText: { flex: 1, color: '#D1D5DB', fontSize: 13 },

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
    marginBottom: 12,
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
    marginBottom: 12,
  },

  skillsSelectWrap: {
    marginBottom: 4,
  },
  skillsAbsoluteDropdown: {
    position: 'absolute',
    backgroundColor: '#1E1E17',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    zIndex: 9999,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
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

  boxInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#28281e', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: 14, marginBottom: 12 },
  boxInputActive: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.05)' },
  boxInputText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  boxInputTextActive: { color: '#F4C430' },

  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  checkboxChecked: { backgroundColor: '#F4C430', borderColor: '#F4C430' },
  checkboxLabel: { color: '#D1D5DB', fontSize: 14 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '48%', backgroundColor: '#1E1E17', borderRadius: 10, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  gridItemActive: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.05)' },
  gridItemContent: { flexDirection: 'row', alignItems: 'center' },
  gridItemText: { color: '#FFF', fontSize: 13, fontWeight: '500', flexShrink: 1 },
  gridItemTextActive: { color: '#F4C430' },

  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  tag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E17', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16, marginRight: 10, marginBottom: 10 },
  tagActive: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.1)' },
  tagText: { color: '#D1D5DB', fontSize: 13, fontWeight: '500' },
  tagTextActive: { color: '#F4C430' },

  pillBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E17', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 20, marginRight: 10, marginBottom: 10 },
  pillBtnActive: { borderColor: '#F4C430', backgroundColor: 'rgba(244,196,48,0.05)' },
  pillBtnText: { color: '#FFF', fontSize: 14 },
  pillBtnTextActive: { color: '#F4C430' },

  uploadBox: { borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(244,196,48,0.4)', borderRadius: 10, padding: 30, alignItems: 'center', backgroundColor: 'rgba(244,196,48,0.02)' },
  uploadBoxText: { color: '#FFF', fontSize: 14, fontWeight: 'bold', marginBottom: 4 },
  uploadBoxSub: { color: '#9CA3AF', fontSize: 12 },
  imagePreviewRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E17', padding: 12, borderRadius: 8, marginTop: 10 },

  selectedSkillsBox: { backgroundColor: '#1E1E17', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  selectedSkillTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(244,196,48,0.1)', borderWidth: 1, borderColor: '#F4C430', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8, marginBottom: 8 },
  selectedSkillTagText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },

  addBtnCircle: { position: 'absolute', right: 8, top: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: '#F4C430', justifyContent: 'center', alignItems: 'center' },
  questionItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E17', padding: 14, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  questionItemQ: { color: '#F4C430', fontWeight: 'bold', marginRight: 10 },
  questionItemText: { color: '#FFF', flex: 1, fontSize: 14 },

  summaryCard: {
    backgroundColor: '#1E1E17',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
    marginBottom: 20,
    paddingBottom: 12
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
  },
  backBtn: {
    flex: 1, paddingVertical: 14, paddingHorizontal: 5, borderRadius: 40,
    borderWidth: 1, borderColor: '#3a3a3a',
    backgroundColor: '#2a2a2a', alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  nextBtn: {
    flex: 1, paddingVertical: 14, paddingHorizontal: 5, borderRadius: 40,
    backgroundColor: '#F4C430', alignItems: 'center', justifyContent: 'center',
  },
  postJobBtn: {
    flex: 1, paddingVertical: 14, paddingHorizontal: 5, borderRadius: 40,
    backgroundColor: '#F4C430', alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#F4C430',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 20,
    elevation: 14,
  },
  nextBtnText: { color: '#131313', fontSize: 15, fontWeight: '700', textAlign: 'center' },
});
