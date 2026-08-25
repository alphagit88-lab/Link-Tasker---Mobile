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
  Modal,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { themeColors } from '../theme/colors';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';

const DEFAULT_OFFER_MESSAGE =
  'Hi, I am interested in this task. I have the right experience to complete it carefully and on time. Please let me know if you would like to discuss the details.';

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
  offeredAmount?: number | null;
  isInvited?: boolean;
  bidCount?: number;
  lowestBid?: number | null;
  averageBid?: number | null;
  highestBid?: number | null;
  mySimilarBidCount?: number;
  mySimilarAverageBid?: number | null;
  mySimilarHighestBid?: number | null;
  invitationId?: number | null;
}

const formatModalDate = (dateStr: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

const formatModalScheduleDate = (
  dateStr: string,
  timeOption?: string | null,
  specificTime?: string | null,
) => {
  let result = formatModalDate(dateStr);
  if (timeOption && timeOption.toLowerCase() !== 'any') {
    const timePart = specificTime ? ` (${formatTime12h(specificTime)})` : '';
    result += ` - ${timeOption}${timePart}`;
  }
  return result;
};

const formatBidStat = (value: number | null | undefined) => {
  if (value == null) return 'None';
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
};

const formatTime12h = (timeStr: string | null) => {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
};

const getJobMetaLine = (job: Job, formatDate: (dateStr: string) => string) => {
  const category = job.category.toUpperCase();
  if (job.schedulingType === 'fixed' && job.specificDate) {
    return `${category} · FIXED DATE: ${formatDate(job.specificDate)}`;
  }
  if (job.schedulingType === 'before' && job.specificDate) {
    const datePart = `BEFORE DATE: ${formatDate(job.specificDate)}`;
    if (job.timeOption && job.timeOption.toLowerCase() !== 'any') {
      const timePart = job.specificTime ? ` (${formatTime12h(job.specificTime)})` : '';
      return `${category} · ${datePart} – ${job.timeOption.toUpperCase()}${timePart}`;
    }
    return `${category} · ${datePart}`;
  }
  return `${category} · POSTED: ${formatDate(job.postedDate)}`;
};

const formatOfferedAmount = (amount: number) => {
  return Number.isInteger(amount) ? `$${amount}` : `$${Math.round(amount)}`;
};

const getSuggestedBid = (job: Job): number => {
  const budget = parseFloat(job.budget);
  if (job.bidCount && job.bidCount > 0 && job.averageBid != null) {
    return Math.round(job.averageBid);
  }
  if (job.bidCount && job.bidCount > 0 && job.lowestBid != null) {
    return Math.round(job.lowestBid);
  }
  return Math.round(budget * 0.97);
};

const getBidHintText = (job: Job): string | null => {
  if (job.bidCount && job.bidCount > 0) return null;
  if (job.mySimilarBidCount && job.mySimilarBidCount > 0) {
    const count = job.mySimilarBidCount;
    const label = count === 1 ? 'bid' : 'bids';
    return `No other bids yet. The suggestion uses your ${count} previous similar ${label} as a guide.`;
  }
  return 'No other bids yet.';
};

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
  const [offerModalVisible, setOfferModalVisible] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerMessage, setOfferMessage] = useState(DEFAULT_OFFER_MESSAGE);
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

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

      const res = await api.post<any>(ENDPOINTS.BROWSE_JOBS.BROWSE, payload);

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

  const openOfferModal = (job: Job) => {
    setSelectedJob(job);
    setOfferAmount('');
    setOfferMessage(DEFAULT_OFFER_MESSAGE);
    setOfferModalVisible(true);
  };

  const closeOfferModal = () => {
    setOfferModalVisible(false);
    setSelectedJob(null);
    setOfferAmount('');
    setOfferMessage(DEFAULT_OFFER_MESSAGE);
    setSubmittingOffer(false);
  };

  const handleUseSuggested = () => {
    if (!selectedJob) return;
    setOfferAmount(String(getSuggestedBid(selectedJob)));
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
  };

  const handleSendOffer = async () => {
    if (!selectedJob || !activeProfile?.id || !offerAmount.trim()) return;

    const amount = parseFloat(offerAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      showMessage('error', 'Please enter a valid offer amount.');
      return;
    }

    setSubmittingOffer(true);
    try {
      const res = await api.post<boolean>(ENDPOINTS.TASK.BID, {
        taskId: selectedJob.id,
        userProfileId: activeProfile.id,
        offerAmount: amount,
        message: offerMessage.trim(),
        invitationId: selectedJob.invitationId ?? null,
      });

      if (res?.success) {
        showMessage('success', res.message || 'Your offer was submitted successfully.');
        closeOfferModal();
        fetchJobs();
        return;
      }

      showMessage('error', res.message || 'Something went wrong. Please try again.');
    } catch (error) {
      console.error('Error sending offer:', error);
      showMessage('error', 'Something went wrong. Please try again.');
    } finally {
      setSubmittingOffer(false);
    }
  };

  const isOfferAmountValid = offerAmount.trim() !== '' && !Number.isNaN(parseFloat(offerAmount)) && parseFloat(offerAmount) > 0;
  const suggestedBid = selectedJob ? getSuggestedBid(selectedJob) : 0;
  const bidHintText = selectedJob ? getBidHintText(selectedJob) : null;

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
                  <Text style={styles.statNumber}>{jobs.filter((j) => j.applied).length}</Text>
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
                    const metaLine = getJobMetaLine(job, formatDate);
                    const budgetNum = parseFloat(job.budget);
                    const budgetDisplay = Number.isInteger(budgetNum)
                      ? `$${budgetNum}`
                      : `$${budgetNum.toFixed(0)}`;

                    return (
                      <View key={job.id} style={[styles.jobCard, job.applied && styles.jobCardOfferSent]}>
                        <View style={styles.jobHeader}>
                          <View style={styles.jobIconBox}>
                            <Ionicons name={IconName} size={24} color="#FFFFFF" />
                          </View>
                          <View style={styles.jobHeaderTextWrap}>
                            <View style={styles.jobTitleRow}>
                              <Text style={styles.jobCardTitle}>{job.title}</Text>
                              {job.applied && (
                                <View style={styles.offerSentBadge}>
                                  <Text style={styles.offerSentBadgeText}>✓ Offer Sent</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.jobCardMeta}>{metaLine}</Text>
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
                          {job.applied && job.offeredAmount != null ? (
                            <View style={styles.offeredPill}>
                              <Text style={styles.offeredPillText}>
                                Offered: {formatOfferedAmount(job.offeredAmount)}
                              </Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.sendOfferBtn}
                              activeOpacity={0.8}
                              onPress={() => openOfferModal(job)}
                            >
                              <Text style={styles.sendOfferText}>Send Offer →</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        </ImageBackground>
      </ScrollView>

      <Modal visible={offerModalVisible} transparent animationType="fade" onRequestClose={closeOfferModal}>
        {message && (
          <FloatingFormMessage
            type={message.type}
            message={message.text}
            onClose={() => setMessage(null)}
          />
        )}
        <KeyboardAvoidingView
          style={styles.offerModalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.offerModalCard}>
            <TouchableOpacity style={styles.offerModalClose} onPress={closeOfferModal}>
              <Text style={styles.offerModalCloseText}>×</Text>
            </TouchableOpacity>

            {selectedJob && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.offerModalHeader}>
                  <View style={styles.offerModalIconBox}>
                    <Ionicons
                      name={getCategoryIcon(selectedJob.categoryIcon || 'fa-briefcase')}
                      size={22}
                      color="#FFFFFF"
                    />
                  </View>
                  <View style={styles.offerModalHeaderText}>
                    <Text style={styles.offerModalTitle}>Send Your Offer</Text>
                    <Text style={styles.offerModalJobTitle}>{selectedJob.title}</Text>
                  </View>
                </View>

                <View style={styles.offerMetaRow}>
                  <View style={styles.offerMetaChip}>
                    <Ionicons name="cash-outline" size={14} color="#9CA3AF" />
                    <Text style={styles.offerMetaChipText}>
                      Budget: ${parseFloat(selectedJob.budget).toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.offerMetaChip}>
                    <Ionicons name="location-outline" size={14} color="#9CA3AF" />
                    <Text style={styles.offerMetaChipText}>{selectedJob.location}</Text>
                  </View>
                  {selectedJob.schedulingType === 'fixed' && selectedJob.specificDate && (
                    <View style={styles.offerMetaChip}>
                      <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
                      <Text style={styles.offerMetaChipText}>
                        Fixed Date: {formatModalScheduleDate(
                          selectedJob.specificDate,
                          selectedJob.timeOption,
                          selectedJob.specificTime,
                        )}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.offerDescription}>{selectedJob.description}</Text>

                <View style={styles.divider} />

                <View style={styles.offerStatsCard}>
                  <View style={styles.suggestedBidRow}>
                    <View>
                      <Text style={styles.suggestedBidLabel}>SUGGESTED BID</Text>
                      <Text style={styles.suggestedBidAmount}>${suggestedBid}</Text>
                    </View>
                    <TouchableOpacity style={styles.useSuggestedBtn} onPress={handleUseSuggested} activeOpacity={0.8}>
                      <Text style={styles.useSuggestedText}>Use</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.offerStatBox}>
                    <Text style={styles.offerStatLabel}>BIDS</Text>
                    <Text style={styles.offerStatValue}>{selectedJob.bidCount ?? 0}</Text>
                  </View>
                  <View style={styles.offerStatBox}>
                    <Text style={styles.offerStatLabel}>LOWEST</Text>
                    <Text style={styles.offerStatValue}>{formatBidStat(selectedJob.lowestBid)}</Text>
                  </View>
                  <View style={styles.offerStatBox}>
                    <Text style={styles.offerStatLabel}>AVERAGE</Text>
                    <Text style={styles.offerStatValue}>{formatBidStat(selectedJob.averageBid)}</Text>
                  </View>
                  <View style={styles.offerStatBox}>
                    <Text style={styles.offerStatLabel}>HIGHEST</Text>
                    <Text style={styles.offerStatValue}>{formatBidStat(selectedJob.highestBid)}</Text>
                  </View>

                  {bidHintText ? <Text style={styles.offerHintText}>{bidHintText}</Text> : null}
                </View>

                <Text style={styles.offerFieldLabel}>YOUR OFFER AMOUNT ($)</Text>
                <View style={styles.offerAmountInputWrap}>
                  <Text style={styles.offerAmountPrefix}>$</Text>
                  <TextInput
                    style={styles.offerAmountInput}
                    placeholder="e.g. 110"
                    placeholderTextColor="#6B7280"
                    keyboardType="decimal-pad"
                    value={offerAmount}
                    onChangeText={setOfferAmount}
                  />
                </View>

                <Text style={styles.offerFieldLabel}>MESSAGE TO CLIENT</Text>
                <TextInput
                  style={styles.offerMessageInput}
                  multiline
                  textAlignVertical="top"
                  value={offerMessage}
                  onChangeText={setOfferMessage}
                />

                <TouchableOpacity style={styles.offerCancelBtn} onPress={closeOfferModal} activeOpacity={0.8}>
                  <Text style={styles.offerCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.offerSubmitBtn, (!isOfferAmountValid || submittingOffer) && styles.offerSubmitBtnDisabled]}
                  onPress={handleSendOffer}
                  activeOpacity={0.8}
                  disabled={!isOfferAmountValid || submittingOffer}
                >
                  {submittingOffer ? (
                    <ActivityIndicator size="small" color="#131313" />
                  ) : (
                    <Text style={[styles.offerSubmitText, !isOfferAmountValid && styles.offerSubmitTextDisabled]}>
                      Send Offer →
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    backgroundColor: '#ffffff0a',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    borderLeftColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 20,
  },
  jobCardOfferSent: {
    borderLeftColor: '#4ade80',
    borderLeftWidth: 3,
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
  jobTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  jobCardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  offerSentBadge: {
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.55)',
    backgroundColor: 'rgba(74, 222, 128, 0.12)',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  offerSentBadgeText: {
    color: '#4ADE80',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_600SemiBold',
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
  offeredPill: {
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.55)',
    backgroundColor: 'rgba(74, 222, 128, 0.12)',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  offeredPillText: {
    color: '#4ADE80',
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

  offerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  offerModalCard: {
    backgroundColor: '#141510',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    maxHeight: '92%',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 20,
    position: 'relative',
  },
  offerModalClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2A2A20',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  offerModalCloseText: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '300',
  },
  offerModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingRight: 36,
  },
  offerModalIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  offerModalHeaderText: {
    flex: 1,
  },
  offerModalTitle: {
    fontSize: 24,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  offerModalJobTitle: {
    fontSize: 14,
    color: '#9CA3AF',
    fontFamily: 'LeagueSpartan_400Regular',
  },
  offerMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  offerMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  offerMetaChipText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  offerDescription: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 18,
  },
  offerStatsCard: {
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.35)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
    backgroundColor: 'rgba(244, 196, 48, 0.03)',
  },
  suggestedBidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  suggestedBidLabel: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  suggestedBidAmount: {
    color: '#F4C430',
    fontSize: 28,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  useSuggestedBtn: {
    borderWidth: 1,
    borderColor: '#F4C430',
    borderRadius: 100,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  useSuggestedText: {
    color: '#F4C430',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  offerStatBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  offerStatLabel: {
    color: '#6B7280',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  offerStatValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  offerHintText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 19,
    marginTop: 4,
  },
  offerFieldLabel: {
    color: '#6B7280',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  offerAmountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  offerAmountPrefix: {
    color: '#6B7280',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_500Medium',
    marginRight: 4,
  },
  offerAmountInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_400Regular',
    paddingVertical: 14,
  },
  offerMessageInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 21,
    minHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 18,
  },
  offerCancelBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  offerCancelText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  offerSubmitBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerSubmitBtnDisabled: {
    backgroundColor: 'rgba(244, 196, 48, 0.35)',
  },
  offerSubmitText: {
    color: '#131313',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  offerSubmitTextDisabled: {
    color: 'rgba(19, 19, 19, 0.45)',
  },
});

export default BrowseJobsScreen;
