import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  ImageBackground,
  Platform,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../contexts/AuthContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Header from '../components/Header';

import { ENDPOINTS } from '../config/endpoints';
import { api } from '../config/api';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Category {
  id: number;
  name: string;
  img: string;
}

interface Job {
  id: number;
  title: string;
  category: string;
  date: string;
  budget: string;
  status: string;
}

interface DashboardStats {
  totalJobs: number;
  activeJobs: number;
  completedJobs: number;
  pendingJobs: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getCategoryIcon = (faClass: string): keyof typeof Ionicons.glyphMap => {
  const map: Record<string, keyof typeof Ionicons.glyphMap> = {
    'fa-car': 'car-sport-outline',
    'fa-spa': 'flower-outline',
    'fa-briefcase': 'briefcase-outline',
    'fa-hard-hat': 'construct-outline',
    'fa-shipping-fast': 'bicycle-outline',
    'fa-chalkboard-teacher': 'book-outline',
    'fa-calendar-check': 'calendar-outline',
    'fa-home': 'home-outline',
    'fa-concierge-bell': 'restaurant-outline',
    'fa-ellipsis-h': 'grid-outline',
    'fa-paw': 'paw-outline',
    'fa-balance-scale': 'scale-outline',
    'fa-user-shield': 'shield-checkmark-outline',
    'fa-laptop-code': 'laptop-outline',
    'fa-truck-moving': 'bus-outline',
  };
  return map[faClass] || 'grid-outline';
};

const normalizeStatus = (status: string): string => {
  switch (status.toLowerCase()) {
    case 'paymentpending': return 'PAYMENT PENDING';
    case 'pending': return 'PENDING';
    case 'active': return 'ACTIVE';
    case 'done':
    case 'completed': return 'DONE';
    case 'open': return 'OPEN';
    case 'assigned': return 'ASSIGNED';
    default: return status.toUpperCase();
  }
};

// ─── Sub-components ────────────────────────────────────────────────────────────
const StatCard: React.FC<{
  value: number | string;
  label: string;
  valueColor?: string;
}> = ({ value, label, valueColor = '#FFFFFF' }) => (
  <View style={styles.statCard}>
    <Text style={[styles.statValue, { color: valueColor }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const QuickActionItem: React.FC<{
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  iconColor?: string;
  onPress?: () => void;
}> = ({ icon, label, iconColor = '#9CA3AF', onPress }) => (
  <>
    <TouchableOpacity style={styles.quickActionRow} activeOpacity={0.7} onPress={onPress}>
      <Ionicons name={icon} size={15} color={iconColor} />
      <Text style={styles.quickActionText}>{label}</Text>
    </TouchableOpacity>
  </>
);

const CategoryCard: React.FC<{ item: Category; onPress?: () => void }> = ({ item, onPress }) => (
  <TouchableOpacity style={styles.categoryCard} activeOpacity={0.75} onPress={onPress}>
    <View style={styles.categoryIconBg}>
      <Ionicons name={getCategoryIcon(item.img)} size={35} color="#FFFFFF" />
    </View>
    <Text style={styles.categoryLabel}>{item.name}</Text>
  </TouchableOpacity>
);

const JobCard: React.FC<{ job: Job }> = ({ job }) => {
  const status = normalizeStatus(job.status);
  const isPaymentPending = status === 'PAYMENT PENDING';
  const isPending = status === 'PENDING';

  const badgeBg = isPaymentPending ? '#F4C430' : 'transparent';
  const badgeBorder = isPending || isPaymentPending ? '#F4C430' : '#9CA3AF';
  const badgeText = isPaymentPending ? '#000000' : isPending ? '#F4C430' : '#9CA3AF';

  return (
    <View style={styles.jobCard}>
      <View style={styles.jobIcon}>
        <Ionicons name="document-text-outline" size={18} color="#9CA3AF" />
      </View>
      <View style={styles.jobInfo}>
        <Text style={styles.jobTitle} numberOfLines={1}>{job.title}</Text>
        <Text style={styles.jobMeta}>{job.category} · {job.date}</Text>
      </View>
      <View style={styles.jobRight}>
        <Text style={styles.jobAmount}>{job.budget}</Text>
        <View style={[styles.statusBadge, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
          <Text style={[styles.statusText, { color: badgeText }]}>{status}</Text>
        </View>
      </View>
    </View>
  );
};

// ─── Main Screen ───────────────────────────────────────────────────────────────
const DashboardScreen: React.FC = () => {
  const { user, profiles, activeProfile } = useAuth();
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [dropdownLayout, setDropdownLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const searchWrapRef = useRef<View>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);

  const isWorker = activeProfile?.profileCategory?.toLowerCase() === 'tasker';

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [activeProfile])
  );

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query || selectedCategory?.name === query) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get<Category[]>(
          `${ENDPOINTS.DASHBOARD.CATEGORIES}?search=${encodeURIComponent(query)}`
        );
        if (res.success && res.data) {
          setSearchResults(res.data);
        } else {
          setSearchResults([]);
        }
      } catch (error) {
        console.error('Error searching categories:', error);
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory]);

  const handleSearchCategoryPick = (cat: Category) => {
    setSelectedCategory(cat);
    setSearchQuery(cat.name);
    setSearchResults([]);
    setSearchDropdownOpen(false);
  };

  const handlePopularCategoryPress = (cat: Category) => {
    if (isWorker) {
      navigation.navigate('BrowseJobs', { category: cat.name });
    } else {
      navigation.navigate('PostJob', { categoryId: cat.id, categoryName: cat.name });
    }
  };

  const handleJobLaunchAction = () => {
    if (selectedCategory) {
      if (isWorker) {
        navigation.navigate('BrowseJobs', { category: selectedCategory.name });
      } else {
        navigation.navigate('PostJob', {
          categoryId: selectedCategory.id,
          categoryName: selectedCategory.name,
        });
      }
      setSelectedCategory(null);
      setSearchQuery('');
      return;
    }

    if (isWorker) {
      navigation.navigate('BrowseJobs');
    } else {
      navigation.navigate('PostJob');
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (selectedCategory && text.trim() !== selectedCategory.name) {
      setSelectedCategory(null);
    }
  };

  const showSearchDropdown =
    searchQuery.trim().length > 0 &&
    selectedCategory?.name !== searchQuery.trim() &&
    searchResults.length > 0;

  useEffect(() => {
    if (!showSearchDropdown) {
      setSearchDropdownOpen(false);
      return;
    }

    searchWrapRef.current?.measureInWindow((x, y, width, height) => {
      setDropdownLayout({ x, y, width, height });
      setSearchDropdownOpen(true);
    });
  }, [showSearchDropdown, searchResults]);

  const closeSearchDropdown = () => {
    setSearchDropdownOpen(false);
  };

  const fetchDashboardData = async () => {
    try {
      const userProfileId = activeProfile?.id ?? (profiles && profiles.length > 0 ? profiles[0].id : null);

      const [catRes, statsRes, jobsRes] = await Promise.all([
        api.get<Category[]>(ENDPOINTS.DASHBOARD.POPULAR_CATEGORIES),
        userProfileId
          ? api.post<DashboardStats>(ENDPOINTS.DASHBOARD.STATS, { userProfileId })
          : Promise.resolve(null),
        userProfileId
          ? api.post<Job[]>(ENDPOINTS.DASHBOARD.RECENT_JOBS, { userProfileId })
          : Promise.resolve(null),
      ]);

      if (catRes.success && catRes.data) setCategories(catRes.data);
      if (statsRes?.success && statsRes.data) setStats(statsRes.data);
      if (jobsRes?.success && jobsRes.data) setRecentJobs(jobsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';
  const firstName = user?.name?.split(' ')[0] ?? 'User';

  return (
    <View style={styles.root}>
      {/* Header sits on solid dark bg */}
      <Header showAvatar={true} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ImageBackground is INSIDE ScrollView — scrolls with content */}
        <ImageBackground
          source={require('../assets/bg6.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          {/* Dark tint */}
          <View style={styles.bgTint} />

          {/* ── Main wrapper card ──────────────────────────────────── */}
          <View style={styles.mainCard}>

            {/* ── TOP wrapper: greeting + stats + quick actions ────── */}
            <View style={styles.topWrapper}>
              {/* Greeting row */}
              <View style={styles.greetingRow}>
                <View style={styles.greetingAvatar}>
                  <Text style={styles.greetingAvatarText}>{initials}</Text>
                </View>
                <View style={styles.greetingTexts}>
                  <Text style={styles.greetingName}>Hello, {firstName}.</Text>
                </View>
                <Text style={styles.greetingSubtitle}>What do you need done{'\n'}today?</Text>
              </View>

              {/* Stats 2×2 grid */}
              <View style={styles.statsGrid}>
                <View style={styles.statsRow}>
                  <StatCard value={stats?.totalJobs ?? 0} label="TOTAL JOBS" />
                  <StatCard value={stats?.activeJobs ?? 0} label="ACTIVE" valueColor="#F4C430" />
                </View>
                <View style={styles.statsRow}>
                  <StatCard value={stats?.completedJobs ?? 0} label="DONE" valueColor="#22C55E" />
                  <StatCard value={stats?.pendingJobs ?? 0} label="PENDING" />
                </View>
              </View>

              {/* Quick Actions */}
              <View style={styles.quickActionsSection}>
                <Text style={styles.sectionLabel}>QUICK ACTIONS</Text>
                <View>
                  {isWorker ? (
                    // Worker or New User (jobsPosted: 0) only sees View My Jobs
                    <QuickActionItem icon="folder-outline" label="View My Jobs" iconColor="#F4C430" onPress={() => navigation.navigate('MyJobs')} />
                  ) : (
                    // Provider with jobsPosted > 0 sees full set
                    <>
                      <QuickActionItem icon="add-circle-outline" label="Post a New Job" onPress={() => navigation.navigate('PostJob')} />
                      <QuickActionItem icon="briefcase-outline" label="View My Jobs" iconColor="#F4C430" onPress={() => navigation.navigate('MyJobs')} />
                      <QuickActionItem icon="people-outline" label="Browse Workers" iconColor="#38BDF8" onPress={() => navigation.navigate('BrowseWorkers')} />
                      <QuickActionItem icon="rocket-outline" label="Become a Worker" iconColor="#4ADE80" onPress={() => navigation.navigate('Signup')} />
                    </>
                  )}
                </View>
              </View>
            </View>

            {/* ── BOTTOM wrapper: launch + categories + jobs ────────── */}
            <View style={styles.bottomWrapper}>
              {/* Launch section */}
              <View style={styles.launchSection}>
                <Text style={styles.launchTitle}>Launch Your Request.</Text>
                <Text style={styles.launchSubtitle}>Search a category or pick one below to get started</Text>

                <View style={styles.searchWrap} ref={searchWrapRef} collapsable={false}>
                  <View style={[styles.searchBar, searchQuery.length > 0 && styles.searchBarActive]}>
                    <Ionicons name="search-outline" size={16} color="#6B7280" style={{ marginRight: 8 }} />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search task category..."
                      placeholderTextColor="#6B7280"
                      value={searchQuery}
                      onChangeText={handleSearchChange}
                    />
                  </View>
                </View>

                <TouchableOpacity style={styles.postJobBtn} activeOpacity={0.85} onPress={handleJobLaunchAction}>
                  <Text style={styles.postJobText}>{isWorker ? 'Start a Job →' : 'Post a Job →'}</Text>
                </TouchableOpacity>
              </View>

              {/* Categories */}
              <Text style={styles.sectionLabel}>POPULAR CATEGORIES</Text>
              <View style={styles.categoriesGrid}>
                {categories.map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    item={cat}
                    onPress={() => handlePopularCategoryPress(cat)}
                  />
                ))}
              </View>

              {/* Recent Jobs */}
              <Text style={styles.sectionLabel}>RECENT JOBS</Text>
              <View style={styles.jobsList}>
                {recentJobs.length > 0 ? (
                  recentJobs.map((job) => <JobCard key={job.id} job={job} />)
                ) : (
                  <LinearGradient
                    colors={['rgba(235, 189, 45, 0.08)', 'rgba(255, 255, 255, 0.035)']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 0.6 }}
                    style={styles.emptyJobsContainer}
                  >
                    <View style={styles.emptyJobsIconBox}>
                      <Ionicons name="scan-outline" size={22} color="#F4C430" />
                    </View>
                    <Text style={styles.emptyJobsTitle}>No recent jobs found</Text>
                    <Text style={styles.emptyJobsSubtitle}>
                      Your latest jobs will show here after you post or receive tasks.
                    </Text>
                  </LinearGradient>
                )}
              </View>
            </View>

          </View>
        </ImageBackground>
      </ScrollView>

      <Modal
        visible={searchDropdownOpen}
        transparent
        animationType="none"
        onRequestClose={closeSearchDropdown}
      >
        <TouchableWithoutFeedback onPress={closeSearchDropdown}>
          <View style={StyleSheet.absoluteFillObject} />
        </TouchableWithoutFeedback>
        <View
          style={[
            styles.searchDropdown,
            {
              top: dropdownLayout.y + dropdownLayout.height + 6,
              left: dropdownLayout.x,
              width: dropdownLayout.width,
            },
          ]}
          pointerEvents="box-none"
        >
          <ScrollView
            style={styles.searchDropdownScroll}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            {searchResults.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.searchDropdownItem}
                activeOpacity={0.7}
                onPress={() => handleSearchCategoryPick(cat)}
              >
                <Ionicons name={getCategoryIcon(cat.img)} size={18} color="#FFFFFF" />
                <Text style={styles.searchDropdownText}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  // Background image — inside ScrollView, stretches to content height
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
    padding: 16,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },

  // ── Bottom wrapper: launch + categories + jobs ──────────────────
  bottomWrapper: {
    backgroundColor: '#ffffff1a',
    padding: 16,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: 'rgba(244,196,48,0.10)',
  },

  // Greeting
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  greetingAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F4C430',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingAvatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#131313',
  },
  greetingTexts: {
    flex: 1,
  },
  greetingName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  greetingSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    lineHeight: 17,
  },

  // Stats
  statsGrid: {
    gap: 8,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(40,40,30,0.9)',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    fontWeight: '600',
    letterSpacing: 0.5,
  },

  // Quick Actions
  quickActionsSection: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 15,
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff08',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ffffff12',
    marginBottom: 5,
  },
  quickActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginHorizontal: 14,
  },

  // Section label
  sectionLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 4,
  },

  // Launch
  launchSection: {
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  launchTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F4C430',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 4,
  },
  launchSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 14,
  },
  searchWrap: {
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,40,30,0.9)',
    borderRadius: 40,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: 'rgba(80,80,60,0.6)',
  },
  searchBarActive: {
    borderColor: '#F4C430',
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  searchDropdown: {
    position: 'absolute',
    backgroundColor: '#535353',
    borderRadius: 12,
    overflow: 'hidden',
    zIndex: 9999,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  searchDropdownScroll: {
    maxHeight: 260,
  },
  searchDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  searchDropdownText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  postJobBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 40,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  postJobText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },

  // Categories — 2-column grid
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  categoryCard: {
    width: '47.5%',
    backgroundColor: 'rgba(28,28,20,0.92)',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.4)',
    gap: 10,
  },
  categoryIconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },

  // Jobs
  jobsList: {
    gap: 8,
  },
  jobCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(28,28,20,0.92)',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.4)',
    gap: 12,
  },
  jobIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(50,50,38,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  jobInfo: {
    flex: 1,
  },
  jobTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 3,
  },
  jobMeta: {
    color: '#6B7280',
    fontSize: 11,
  },
  jobRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  jobAmount: {
    color: '#F4C430',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  emptyText: {
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 16,
    fontSize: 13,
  },
  emptyJobsContainer: {
    width: '100%',
    minHeight: 132,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 22,
    paddingHorizontal: 18,
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(235, 189, 45, 0.16)',
    borderRadius: 14,
    backgroundColor: '#ffffff09',
  },
  emptyJobsIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(235, 189, 45, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(235, 189, 45, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyJobsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center',
  },
  emptyJobsSubtitle: {
    fontSize: 13,
    color: '#ffffff9e',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 270,
  },
});

export default DashboardScreen;
