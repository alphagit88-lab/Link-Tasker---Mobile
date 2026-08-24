import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ImageBackground,
  Platform,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';

const JobCard: React.FC<{ job: any }> = ({ job }) => {
  return (
    <View style={styles.jobCard}>
      <View style={styles.jobCardMain}>
        <Text style={styles.jobTitle} numberOfLines={1}>{job.title}</Text>
        <Text style={styles.jobDate}>{job.date}</Text>
      </View>
      <View style={styles.jobStatusPill}>
        <Text style={styles.jobStatusText}>{job.status?.toUpperCase()}</Text>
      </View>
    </View>
  );
};

const ProfileScreen = () => {
  const { activeProfile } = useAuth();

  // Use the active profile ID from context
  const profileId = activeProfile?.id;

  const [profileData, setProfileData] = useState<any>(null);
  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Profile States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editState, setEditState] = useState('');
  const [editLat, setEditLat] = useState<number | string>('');
  const [editLng, setEditLng] = useState<number | string>('');
  const [saving, setSaving] = useState(false);

  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [fetchingSuggestions, setFetchingSuggestions] = useState(false);

  useEffect(() => {
    fetchProfileData();
  }, [profileId]);

  useEffect(() => {
    if (!isEditing || !editLocation || editLocation.length < 3 || !showSuggestions) {
      setLocationSuggestions([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        setFetchingSuggestions(true);
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(editLocation)}&format=json&addressdetails=1&limit=5`, {
          headers: {
            'User-Agent': 'TaskerBuddyApp/1.0'
          }
        });
        const data = await res.json();
        setLocationSuggestions(data);
      } catch (e) {
        console.error('Error fetching suggestions:', e);
      } finally {
        setFetchingSuggestions(false);
      }
    }, 600);

    return () => clearTimeout(delayDebounceFn);
  }, [editLocation, isEditing, showSuggestions]);

  const fetchProfileData = async () => {
    if (!profileId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);

      const [profileRes, jobsRes] = await Promise.all([
        api.get<any>(`${ENDPOINTS.USER_PROFILE.PROFILE}/${profileId}`),
        api.post<any[]>(ENDPOINTS.DASHBOARD.RECENT_JOBS, { userProfileId: profileId })
      ]);

      if (profileRes.success) {
        setProfileData(profileRes.data);
      }
      if (jobsRes.success) {
        setRecentJobs(jobsRes.data || []);
      }
    } catch (error) {
      console.error('Error fetching profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditPress = () => {
    setEditName(profileData?.name || '');
    setEditPhone(profileData?.phone || '');
    setEditEmail(profileData?.email || '');
    setEditLocation(profileData?.location || '');
    setEditCity(profileData?.city || '');
    setEditState(profileData?.state || '');
    setEditLat(profileData?.latitude || '');
    setEditLng(profileData?.longitude || '');
    setIsEditing(true);
    setShowSuggestions(false);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        userProfileId: profileId,
        name: editName,
        email: editEmail,
        phone: editPhone,
        location: editLocation,
        city: editCity,
        state: editState,
        latitude: editLat ? Number(editLat) : 0,
        longitude: editLng ? Number(editLng) : 0,
      };

      const response = await api.put(ENDPOINTS.USER_PROFILE.BASIC_PROFILE, payload);

      if (response.success) {
        setIsEditing(false);
        fetchProfileData(); // Refresh data
      } else {
        console.error('Failed to update profile:', response.message);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profileData) {
    return (
      <View style={styles.root}>
        <Header showAvatar={true} />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#F4C430" />
        </View>
      </View>
    );
  }

  const initials = profileData.initials || '??';
  const name = profileData.name || 'Unknown User';
  const isWorkerProfile = profileData.profileCategoryName?.toLowerCase() === 'tasker';

  return (
    <View style={styles.root}>
      <Header showAvatar={true} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground
          source={require('../assets/bg6.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          <View style={styles.bgTint} />

          <View style={styles.mainCard}>

            {/* ── TOP SECTION: Avatar, Name, Stats ─────────────── */}
            <View style={styles.topWrapper}>

              {/* Avatar & Name */}
              <View style={styles.profileHeaderRow}>
                <View style={styles.avatarBig}>
                  <Text style={styles.avatarBigText}>{initials}</Text>
                  <View style={styles.onlineIndicator} />
                </View>
                <View style={styles.nameContainer}>
                  <Text style={styles.profileNameText}>{name}</Text>
                </View>
              </View>

              {/* Tagline Pill */}
              <View style={styles.taglinePill}>
                <Text style={styles.taglineText}>{profileData.tagLine || 'Member'}</Text>
              </View>

              {isWorkerProfile && (
                <View style={styles.ratingRow}>
                  <Text style={styles.starsText}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Ionicons key={i} name={i < Math.floor(profileData.rating || 0) ? "star" : "star-outline"} size={14} color="#F4C430" />
                    ))}
                  </Text>
                  <Text style={styles.reviewsText}>
                    {profileData.rating || 0} ({profileData.reviews || 0} reviews)
                  </Text>
                </View>
              )}
              <View style={styles.topDivider} />

              {/* Stats Row */}
              <View style={styles.statsRow}>
                {isWorkerProfile ? (
                  <>
                    <View style={styles.workerStatBox}>
                      <Text style={styles.workerStatValue}>{profileData.completedJobs || profileData.totalJobs || 0}</Text>
                      <Text style={styles.workerStatLabel}>Jobs Done</Text>
                    </View>
                    <View style={styles.workerStatBox}>
                      <Text style={styles.workerStatValue}>{profileData.rating || 0}</Text>
                      <Text style={styles.workerStatLabel}>Rating</Text>
                    </View>
                    <View style={styles.workerStatBox}>
                      <Text style={styles.workerStatValue}>{profileData.memberSince || '-'}</Text>
                      <Text style={styles.workerStatLabel}>Member</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.statBox}>
                      <Text style={styles.statBoxLabel}>Total Jobs</Text>
                      <Text style={styles.statBoxValue}>{profileData.totalJobs || 0}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statBoxLabel}>Active</Text>
                      <Text style={[styles.statBoxValue, { color: '#F4C430' }]}>{profileData.activeJobs || 0}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statBoxLabel}>Completed</Text>
                      <Text style={styles.statBoxValue}>{profileData.completedJobs || 0}</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statBoxLabel}>Member Since</Text>
                      <Text style={styles.statBoxValueSmall}>{profileData.memberSince || '-'}</Text>
                    </View>
                  </>
                )}
              </View>

              {/* Edit Profile Button */}
              {!isEditing && (
                <>
                  <View style={styles.topDivider} />
                  <TouchableOpacity style={styles.editProfileBtn} activeOpacity={0.8} onPress={handleEditPress}>
                    <Ionicons name="pencil" size={14} color="#F4C430" style={{ marginRight: 6 }} />
                    <Text style={styles.editProfileText}>Edit Profile</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* ── BOTTOM SECTION ────────────────── */}
            <View style={styles.bottomWrapper}>

              {isEditing ? (
                // ── EDIT PROFILE FORM ──
                <View>
                  <Text style={styles.editTitle}>Edit Profile</Text>
                  <Text style={styles.editSubtitle}>Update your account information</Text>

                  <Text style={styles.inputLabel}>FULL NAME</Text>
                  <TextInput
                    style={styles.inputField}
                    value={editName}
                    onChangeText={setEditName}
                    placeholderTextColor="#6B7280"
                  />

                  <Text style={styles.inputLabel}>PHONE</Text>
                  <TextInput
                    style={styles.inputField}
                    value={editPhone}
                    onChangeText={setEditPhone}
                    keyboardType="phone-pad"
                    placeholderTextColor="#6B7280"
                  />

                  <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
                  <TextInput
                    style={styles.inputField}
                    value={editEmail}
                    onChangeText={setEditEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor="#6B7280"
                  />

                  <Text style={styles.inputLabel}>LOCATION</Text>
                  <View style={styles.locationInputContainer}>
                    <Ionicons name="search-outline" size={16} color="#6B7280" style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.locationInputField}
                      value={editLocation}
                      onChangeText={(text) => {
                        setEditLocation(text);
                        setShowSuggestions(true);
                      }}
                      placeholderTextColor="#6B7280"
                    />
                  </View>

                  {showSuggestions && (locationSuggestions.length > 0 || fetchingSuggestions) && (
                    <View style={styles.suggestionsContainer}>
                      {fetchingSuggestions ? (
                        <ActivityIndicator size="small" color="#9CA3AF" style={{ padding: 10 }} />
                      ) : (
                        locationSuggestions.map((item, idx) => (
                          <TouchableOpacity
                            key={item.place_id || idx}
                            style={styles.suggestionItem}
                            onPress={() => {
                              setEditLocation(item.display_name);
                              setEditCity(item.address?.city || item.address?.town || item.address?.village || '');
                              setEditState(item.address?.state || '');
                              setEditLat(item.lat);
                              setEditLng(item.lon);
                              setShowSuggestions(false);
                            }}
                          >
                            <Ionicons name="location-outline" size={14} color="#9CA3AF" style={{ marginRight: 6, marginTop: 2 }} />
                            <Text style={styles.suggestionText}>{item.display_name}</Text>
                          </TouchableOpacity>
                        ))
                      )}
                    </View>
                  )}

                  <View style={styles.editActionsRow}>
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      activeOpacity={0.8}
                      onPress={() => setIsEditing(false)}
                      disabled={saving}
                    >
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.saveBtn}
                      activeOpacity={0.8}
                      onPress={handleSave}
                      disabled={saving}
                    >
                      {saving ? (
                        <ActivityIndicator size="small" color="#000" />
                      ) : (
                        <Text style={styles.saveBtnText}>Save Changes ✓</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : isWorkerProfile ? (
                // ── WORKER PROFILE DETAILS ──
                <View>
                  <Text style={styles.sectionTitleWorker}>ABOUT</Text>
                  {!!profileData.profileDescription && (
                    <Text style={styles.workerDescText}>{profileData.profileDescription}</Text>
                  )}
                  <View style={styles.workerDivider} />

                  <Text style={styles.sectionTitleWorker}>CONTACT</Text>
                  <View style={styles.workerContactBox}>
                    <View style={styles.workerContactRow}>
                      <Ionicons name="mail-outline" size={16} color="#38BDF8" style={styles.workerContactIcon} />
                      <Text style={styles.workerContactText}>{profileData.email || '-'}</Text>
                    </View>
                  </View>
                  <View style={styles.workerContactBox}>
                    <View style={styles.workerContactRow}>
                      <Ionicons name="call-outline" size={16} color="#34D399" style={styles.workerContactIcon} />
                      <Text style={styles.workerContactText}>{profileData.phone || '-'}</Text>
                    </View>
                  </View>
                  <View style={styles.workerContactBox}>
                    <View style={styles.workerContactRow}>
                      <Ionicons name="location-outline" size={16} color="#FF6B6B" style={[styles.workerContactIcon, { marginTop: 2 }]} />
                      <Text style={styles.workerContactText}>{profileData.location || '-'}</Text>
                    </View>
                  </View>
                  <View style={styles.workerContactBox}>
                    <View style={styles.workerContactRow}>
                      <Ionicons name="map-outline" size={16} color="#4ADE80" style={styles.workerContactIcon} />
                      <Text style={styles.workerContactText}>Works within {profileData.workRadius || 20}km</Text>
                    </View>
                  </View>
                  <View style={styles.workerDivider} />

                  <Text style={styles.sectionTitleWorker}>SKILLS</Text>
                  <View style={styles.skillsContainerWorker}>
                    {profileData.skills?.map((skill: string, idx: number) => (
                      <View key={idx} style={styles.skillPillWorker}>
                        <Text style={styles.skillPillTextWorker}>{skill}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={styles.workerDivider} />

                  <Text style={styles.sectionTitleWorker}>AVAILABILITY</Text>
                  <View style={styles.availabilityContainerWorker}>
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
                      const isAvailable = profileData.availability?.includes(day);
                      return (
                        <View key={day} style={[styles.availPillWorker, isAvailable && styles.availPillActiveWorker]}>
                          <Text style={[styles.availPillTextWorker, isAvailable && styles.availPillTextActiveWorker]}>{day}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : (
                // ── ACCOUNT INFO & ACTIVITY ──
                <View>
                  <Text style={styles.sectionTitle}>ACCOUNT INFORMATION</Text>

                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#F4C430" />
                    <Text style={styles.infoText}>{profileData.name || '-'}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={16} color="#38BDF8" />
                    <Text style={styles.infoText}>{profileData.email || '-'}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={16} color="#34D399" />
                    <Text style={styles.infoText}>{profileData.phone || '-'}</Text>
                  </View>

                  <View style={styles.infoRowLocation}>
                    <Ionicons name="location-outline" size={16} color="#FF6B6B" style={{ marginTop: 2 }} />
                    <Text style={styles.infoTextLocation}>{profileData.location || '-'}</Text>
                  </View>

                  {/* Recent Activity */}
                  <Text style={[styles.sectionTitle, { marginTop: 20 }]}>RECENT ACTIVITY</Text>
                  <View style={styles.jobsList}>
                    {recentJobs.length > 0 ? (
                      recentJobs.map((job) => <JobCard key={job.id} job={job} />)
                    ) : (
                      <Text style={styles.emptyText}>No recent activity.</Text>
                    )}
                  </View>

                  {/* Quick Links */}
                  <Text style={[styles.sectionTitle, { marginTop: 20 }]}>QUICK LINKS</Text>

                  <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
                    <Ionicons name="document-text-outline" size={16} color="#9CA3AF" />
                    <Text style={styles.infoText}>Post New Job</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
                    <Ionicons name="briefcase-outline" size={16} color="#F4C430" />
                    <Text style={styles.infoText}>View All Jobs</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
                    <Ionicons name="rocket-outline" size={16} color="#4ADE80" />
                    <Text style={styles.infoText}>Join as Worker</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
                    <Ionicons name="log-out-outline" size={16} color="#F4C430" />
                    <Text style={styles.infoText}>Sign Out</Text>
                  </TouchableOpacity>
                </View>
              )}


            </View>

          </View>
        </ImageBackground>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bgImage: {
    // No flex — sizes to children naturally
  },
  bgTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,5,0.82)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
  },

  // Main wrapper card
  mainCard: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#080e06f6',
    borderWidth: 1,
    borderColor: '#ffffff1a',
  },

  // Top section
  topWrapper: {
    backgroundColor: '#ebbd2d1a',
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarBig: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F4C430',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  avatarBigText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#131313',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E', // Green dot
    borderWidth: 2,
    borderColor: '#1C1C14', // Match background color roughly
  },
  nameContainer: {
    flex: 1,
  },
  profileNameText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  taglinePill: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.3)',
    backgroundColor: 'rgba(244,196,48,0.05)',
    marginBottom: 20,
    width: '100%',
  },
  taglineText: {
    color: '#F4C430',
    fontSize: 12,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#1E1E17',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBoxLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    fontWeight: '600',
    marginBottom: 6,
  },
  statBoxValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statBoxValueSmall: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  editProfileText: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '600',
  },

  topDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 20,
  },

  // Bottom section
  bottomWrapper: {
    backgroundColor: '#ffffff1a',
    padding: 20,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  sectionTitle: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 12,
  },

  // Info rows
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,40,30,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 12,
  },
  infoText: {
    color: '#D1D5DB',
    fontSize: 14,
    fontWeight: '500',
  },
  infoRowLocation: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(40,40,30,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 12,
  },
  infoTextLocation: {
    flex: 1,
    color: '#D1D5DB',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },

  // Job Cards
  jobsList: {
    gap: 10,
  },
  jobCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(40,40,30,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  jobCardMain: {
    flex: 1,
    paddingRight: 12,
  },
  jobTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  jobDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  jobStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.4)',
    backgroundColor: 'rgba(244,196,48,0.05)',
  },
  jobStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F4C430',
  },
  emptyText: {
    color: '#6B7280',
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 16,
  },

  // Edit Profile Form Styles
  editTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
  },
  editSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  inputField: {
    backgroundColor: 'rgba(40,40,30,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  locationInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,40,30,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  locationInputField: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    paddingVertical: 12,
  },
  editActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: '#F4C430',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#131313',
    fontSize: 14,
    fontWeight: '700',
  },
  suggestionsContainer: {
    backgroundColor: '#1E1E17',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginTop: -16,
    marginBottom: 24,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  suggestionText: {
    flex: 1,
    color: '#D1D5DB',
    fontSize: 13,
    lineHeight: 18,
  },

  // Worker Profile specific styles
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  starsText: {
    marginRight: 8,
  },
  reviewsText: {
    color: '#9CA3AF',
    fontSize: 13,
  },
  workerStatBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: '#151912',
    borderRadius: 8,
    paddingVertical: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workerStatValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  workerStatLabel: {
    color: '#6B7280',
    fontSize: 11,
    fontWeight: '600',
  },
  sectionTitleWorker: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  workerDescText: {
    color: '#D1D5DB',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
  },
  workerDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginVertical: 20,
    marginHorizontal: -20,
  },
  workerContactBox: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#1E1E17',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
  },
  workerContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  workerContactIcon: {
    marginRight: 12,
  },
  workerContactText: {
    flex: 1,
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '500',
  },
  skillsContainerWorker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skillPillWorker: {
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.3)',
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skillPillTextWorker: {
    color: '#F4C430',
    fontSize: 13,
    fontWeight: '600',
  },
  availabilityContainerWorker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  availPillWorker: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: '13%',
    alignItems: 'center',
  },
  availPillActiveWorker: {
    borderColor: 'rgba(244,196,48,0.4)',
  },
  availPillTextWorker: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '600',
  },
  availPillTextActiveWorker: {
    color: '#F4C430',
  },
});

export default ProfileScreen;

