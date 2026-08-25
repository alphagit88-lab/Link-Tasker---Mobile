import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ImageBackground,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { themeColors } from '../theme/colors';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';

// ─── Types ────────────────────────────────────────────────────────────
interface Category { id: number; name: string; img: string; }
interface Job {
  id: number;
  title: string;
  category: string;
  categoryIcon: string;
  budget: string;
  location: string;
  description: string;
  postedDate: string;
  schedulingType: string;
  specificDate: string | null;
  timeOption: string;
  specificTime: string | null;
  skills: string[];
  applied: boolean;
}

const getCategoryIcon = (img: string): keyof typeof Ionicons.glyphMap => {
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
  return map[img] || 'apps-outline';
};

const BrowseJobsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { activeProfile } = useAuth();
  const initialCategory = route.params?.category || 'All';

  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchMasterCategories();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchJobs();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedCategory]);

  const fetchMasterCategories = async () => {
    try {
      const cats = await api.get<Category[]>(ENDPOINTS.DASHBOARD.CATEGORIES);
      if (cats?.data) {
        setCategories(cats.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchJobs = async () => {
    if (!activeProfile?.id) return;
    setLoading(true);
    try {
      const payload = {
        userProfileId: activeProfile.id,
        search: searchQuery,
        category: selectedCategory === 'All' ? 'All' : selectedCategory,
        pageNumber: 1,
        pageSize: 10,
      };

      const res = await api.post<any>('/BrowseJobs/browse', payload);

      if (res?.data) {
        setJobs(res.data.items || []);
        setTotalCount(res.data.totalCount || 0);

        // Populate filter tabs based on available categories.
        // If "All" is selected, the API returns the list of all categories that have posts.
        if (selectedCategory === 'All' && res.data.categories) {
          setAvailableCategories(res.data.categories);
        } else if (availableCategories.length === 0 && res.data.categories) {
          setAvailableCategories(res.data.categories);
        }
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  };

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
            {/* Top Section */}
            <View style={styles.topWrapper}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.mainTitle}>BrowseJobs.</Text>
                <Text style={styles.subTitle}>Find tasks that match your skills</Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={[styles.statNumber, { color: 'white' }]}>{totalCount}</Text>
                  <Text style={styles.statLabel}>AVAILABLE</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>0</Text>
                  <Text style={styles.statLabel}>APPLIED</Text>
                </View>
              </View>

              <Text style={styles.categoriesLabel}>CATEGORIES</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
                <TouchableOpacity
                  style={[styles.catBtn, selectedCategory === 'All' && styles.catBtnActive]}
                  onPress={() => setSelectedCategory('All')}
                >
                  <Text style={[styles.catBtnText, selectedCategory === 'All' && styles.catBtnTextActive]}>All</Text>
                </TouchableOpacity>
                {availableCategories.map((catName, index) => {
                  const isActive = selectedCategory === catName;
                  return (
                    <TouchableOpacity
                      key={index}
                      style={[styles.catBtn, isActive && styles.catBtnActive]}
                      onPress={() => setSelectedCategory(catName)}
                    >
                      <Text style={[styles.catBtnText, isActive && styles.catBtnTextActive]}>{catName}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Bottom Section */}
            <View style={styles.bottomWrapper}>
              <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search jobs or location..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <View style={styles.bubbleWrap}>
                <View style={styles.countBubble}>
                  <Text style={styles.countBubbleText}>{totalCount} jobs found</Text>
                </View>
              </View>

              {loading ? (
                <ActivityIndicator size="large" color="#F4C430" style={{ marginTop: 40 }} />
              ) : jobs.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="search" size={42} color="#6B7280" />
                  </View>
                  <Text style={styles.emptyTitle}>No jobs found</Text>
                  <Text style={styles.emptySubtitle}>Try a different search or category</Text>
                </View>
              ) : (
                <View style={styles.jobsList}>
                  {jobs.map((job) => {
                    const IconName = getCategoryIcon(job.categoryIcon || 'fa-briefcase');
                    const dateStr = job.schedulingType === 'fixed' && job.specificDate
                      ? `FIXED DATE: ${formatDate(job.specificDate)}`
                      : `POSTED: ${formatDate(job.postedDate)}`;
                    const budgetNum = parseFloat(job.budget);
                    const budgetDisplay = Number.isInteger(budgetNum)
                      ? `$${budgetNum}`
                      : `$${budgetNum.toFixed(0)}`;

                    return (
                      <View key={job.id} style={styles.jobCard}>
                        <View style={styles.jobHeader}>
                          <View style={styles.jobIconBox}>
                            <Ionicons name={IconName} size={24} color="#FFFFFF" />
                          </View>
                          <View style={styles.jobHeaderTextWrap}>
                            <Text style={styles.jobCardTitle}>{job.title}</Text>
                            <Text style={styles.jobCardMeta}>
                              {job.category.toUpperCase()} • {dateStr}
                            </Text>
                            <View style={styles.locationRow}>
                              <Ionicons name="location" size={12} color="#9CA3AF" />
                              <Text style={styles.locationText}>{job.location}</Text>
                            </View>
                            <Text style={styles.jobDescription} numberOfLines={2}>
                              {job.description}
                            </Text>
                            {job.skills && job.skills.length > 0 && (
                              <View style={styles.skillsRow}>
                                {job.skills.map((skill, idx) => (
                                  <View key={idx} style={styles.skillTag}>
                                    <Text style={styles.skillTagText}>{skill}</Text>
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        </View>

                        <View style={styles.jobFooter}>
                          <Text style={styles.budgetAmount}>{budgetDisplay}</Text>
                          <Text style={styles.budgetDate}>{job.postedDate}</Text>
                          <TouchableOpacity style={styles.sendOfferBtn} activeOpacity={0.8}>
                            <Text style={styles.sendOfferText}>Send Offer →</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              <View style={{ height: 40 }} />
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
  },
  bgImage: {
    minHeight: '100%',
  },
  bgTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,5,0.82)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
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
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  bottomWrapper: {
    backgroundColor: '#ffffff1a',
    padding: 20,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: 'rgba(244,196,48,0.10)',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 24,
  },
  mainTitle: {
    fontSize: 26,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '800',
    color: '#FFFFFF',
    marginRight: 10,
  },
  subTitle: {
    fontSize: 13,
    color: '#9CA3AF',
    fontFamily: 'LeagueSpartan_400Regular',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#F4C430',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'LeagueSpartan_600SemiBold',
    color: '#6B7280',
    letterSpacing: 1,
  },
  categoriesLabel: {
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#6B7280',
    letterSpacing: 1,
    marginBottom: 12,
  },
  categoriesScroll: {
    flexDirection: 'row',
  },
  catBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 12,
    backgroundColor: 'transparent',
  },
  catBtnActive: {
    borderColor: '#F4C430',
  },
  catBtnText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  catBtnTextActive: {
    color: '#F4C430',
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  bubbleWrap: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  countBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
  },
  countBubbleText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  jobsList: {
    gap: 16,
  },
  jobCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 20,
  },
  jobHeader: {
    flexDirection: 'row',
  },
  jobIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    marginTop: 2,
  },
  jobHeaderTextWrap: {
    flex: 1,
  },
  jobCardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 4,
  },
  jobCardMeta: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_600SemiBold',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5
  },
  locationText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    marginLeft: 4,
  },
  jobDescription: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 20,
    marginBottom: 12,
  },
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  skillTag: {
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.3)',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  skillTagText: {
    color: '#F4C430',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  jobFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
  },
  budgetAmount: {
    color: '#F4C430',
    fontSize: 22,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 2,
  },
  budgetDate: {
    color: '#6B7280',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  sendOfferBtn: {
    backgroundColor: '#F4C430',
    paddingVertical: 14,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  sendOfferText: {
    color: '#131313',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'center',
  },
});

export default BrowseJobsScreen;
