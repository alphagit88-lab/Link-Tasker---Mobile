import React, { useState, useEffect, useCallback } from 'react';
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
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';

const DEFAULT_INVITE_MESSAGE =
  'Hi, I would like to invite you to review this task. Please open the invitation to see the details.';
const INVITE_MESSAGE_MAX = 500;
const INVITE_EXPIRE_DAYS = 7;

interface Tasker {
  id: number;
  name: string;
  location: string;
  category: string;
  price: number;
  rating: number;
  reviews: number;
  available: boolean;
  categories: string[];
  profiles: { id: number; category: string }[];
}

interface ActiveTask {
  id: number;
  title: string;
  category: string;
  categoryIcon: string;
  location: string;
  minBudget: number;
  maxBudget: number | null;
  budgetText: string;
  providersCount: number;
  date: string;
}

const PAGE_SIZE = 6;

const SORT_OPTIONS = [
  { value: 'rating_desc', label: 'Highest rated' },
  { value: 'reviews_desc', label: 'Most reviewed' },
  { value: 'available_first', label: 'Available first' },
  { value: 'name_asc', label: 'Name A-Z' },
];

const RATING_OPTIONS = [
  { value: null, label: 'Any rating' },
  { value: 4, label: '4+ stars' },
  { value: 3, label: '3+ stars' },
];

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?';
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const renderStars = (rating: number) => {
  const stars = [];
  for (let i = 1; i <= 5; i += 1) {
    stars.push(
      <Ionicons
        key={i}
        name={i <= Math.round(rating) ? 'star' : 'star-outline'}
        size={14}
        color="#F4C430"
        style={{ marginRight: 2 }}
      />
    );
  }
  return stars;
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

const BrowseWorkersScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [taskers, setTaskers] = useState<Tasker[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('rating_desc');
  const [minRating, setMinRating] = useState<number | null>(null);
  const [availableOnly, setAvailableOnly] = useState(true);
  const [pageNumber, setPageNumber] = useState(1);

  const [sortModalOpen, setSortModalOpen] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);

  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [selectedTasker, setSelectedTasker] = useState<Tasker | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
  const [profilePickerOpen, setProfilePickerOpen] = useState(false);
  const [inviteTasks, setInviteTasks] = useState<ActiveTask[]>([]);
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>([]);
  const [inviteMessage, setInviteMessage] = useState(DEFAULT_INVITE_MESSAGE);
  const [inviteTasksLoading, setInviteTasksLoading] = useState(false);
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label || 'Highest rated';
  const ratingLabel = RATING_OPTIONS.find((o) => o.value === minRating)?.label || 'Any rating';

  const fetchTaskers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const trimmedSearch = searchQuery.trim();
      if (trimmedSearch) {
        params.append('search', trimmedSearch);
      }
      if (selectedCategory !== 'All') {
        params.append('category', selectedCategory);
      }
      params.append('sortBy', sortBy);
      params.append('availableOnly', String(availableOnly));
      if (minRating != null) {
        params.append('minRating', String(minRating));
      }
      params.append('pageNumber', String(pageNumber));
      params.append('pageSize', String(PAGE_SIZE));

      const res = await api.get<{
        items: Tasker[];
        totalCount: number;
        categories: string[];
      }>(`${ENDPOINTS.TASK.GET_TASKERS}?${params.toString()}`);

      if (res?.data) {
        setTaskers(res.data.items || []);
        setTotalCount(res.data.totalCount || 0);
        if (res.data.categories?.length) {
          setAvailableCategories(res.data.categories);
        }
      }
    } catch (error) {
      console.error('Error fetching taskers:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, sortBy, minRating, availableOnly, pageNumber]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTaskers();
    }, 500);
    return () => clearTimeout(timer);
  }, [fetchTaskers]);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
  };

  const closeInviteModal = () => {
    setInviteModalVisible(false);
    setSelectedTasker(null);
    setSelectedProfileId(null);
    setProfilePickerOpen(false);
    setInviteTasks([]);
    setSelectedTaskIds([]);
    setInviteMessage(DEFAULT_INVITE_MESSAGE);
    setInviteTasksLoading(false);
    setSubmittingInvite(false);
  };

  const fetchInviteTasks = async (taskerUserProfileId: number) => {
    setInviteTasksLoading(true);
    try {
      const res = await api.get<ActiveTask[]>(
        `${ENDPOINTS.INVITATION.MY_ACTIVE_TASKS}?taskerUserProfileId=${taskerUserProfileId}`
      );
      if (res.success && res.data) {
        setInviteTasks(res.data);
      } else {
        setInviteTasks([]);
      }
    } catch (error) {
      console.error('Error fetching invite tasks:', error);
      setInviteTasks([]);
    } finally {
      setInviteTasksLoading(false);
    }
  };

  const openInviteModal = async (tasker: Tasker) => {
    const profiles = tasker.profiles?.length
      ? tasker.profiles
      : [{ id: tasker.id, category: tasker.category }];
    const initialProfileId = profiles[0].id;

    setSelectedTasker(tasker);
    setSelectedProfileId(initialProfileId);
    setInviteMessage(DEFAULT_INVITE_MESSAGE);
    setSelectedTaskIds([]);
    setInviteTasks([]);
    setInviteModalVisible(true);

    await fetchInviteTasks(initialProfileId);
  };

  const handleProfileSelect = async (profileId: number) => {
    setSelectedProfileId(profileId);
    setSelectedTaskIds([]);
    setProfilePickerOpen(false);
    await fetchInviteTasks(profileId);
  };

  const toggleTaskSelection = (taskId: number) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSendInvitation = async () => {
    if (!selectedTasker || !selectedProfileId || selectedTaskIds.length === 0) return;

    setSubmittingInvite(true);
    try {
      const res = await api.post(ENDPOINTS.INVITATION.SEND_TASK_INVITATIONS, {
        taskerUserProfileId: selectedProfileId,
        taskIds: selectedTaskIds,
        message: inviteMessage.trim(),
        expireDays: INVITE_EXPIRE_DAYS,
      });

      if (res?.success) {
        closeInviteModal();
        showMessage('success', res.message || 'Invitation sent successfully.');
        return;
      }

      showMessage('error', res.message || 'Failed to send invitation.');
    } catch (error) {
      console.error('Error sending invitation:', error);
      showMessage('error', 'Something went wrong. Please try again.');
    } finally {
      setSubmittingInvite(false);
    }
  };

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setSortBy('rating_desc');
    setMinRating(null);
    setAvailableOnly(true);
    setPageNumber(1);
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    setPageNumber(1);
  };

  const canSendInvitation = selectedTaskIds.length > 0 && !!selectedProfileId && !submittingInvite;
  const showProfilePicker = (selectedTasker?.profiles?.length ?? 0) > 1;
  const selectedProfileLabel =
    selectedTasker?.profiles?.find((p) => p.id === selectedProfileId)?.category ?? '';

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    setPageNumber(1);
  };

  const handleSortSelect = (value: string) => {
    setSortBy(value);
    setPageNumber(1);
    setSortModalOpen(false);
  };

  const handleRatingSelect = (value: number | null) => {
    setMinRating(value);
    setPageNumber(1);
    setRatingModalOpen(false);
  };

  return (
    <View style={styles.root}>
      <Header showAvatar={true} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ImageBackground
          source={require('../assets/bg6.png')}
          style={styles.bgImage}
          resizeMode="cover"
        >
          <View style={styles.bgTint} />

          <View style={styles.mainCard}>
            <View style={styles.topWrapper}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.mainTitle}>{"Find \nExperts."}</Text>
                <Text style={styles.subTitle}>Browse trusted service providers near you</Text>
              </View>

              <View style={styles.statCardFull}>
                <Text style={styles.statNumber}>{totalCount}</Text>
                <Text style={styles.statLabel}>PROVIDERS AVAILABLE</Text>
              </View>

              <Text style={styles.categoriesLabel}>FILTER BY CATEGORY</Text>
              <View style={styles.filterCategoryList}>
                <TouchableOpacity
                  style={[styles.filterCategoryBtn, selectedCategory === 'All' && styles.filterCategoryBtnActive]}
                  onPress={() => handleCategorySelect('All')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterCategoryText, selectedCategory === 'All' && styles.filterCategoryTextActive]}>
                    All
                  </Text>
                </TouchableOpacity>
                {availableCategories.map((catName) => {
                  const isActive = selectedCategory === catName;
                  return (
                    <TouchableOpacity
                      key={catName}
                      style={[styles.filterCategoryBtn, isActive && styles.filterCategoryBtnActive]}
                      onPress={() => handleCategorySelect(catName)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.filterCategoryText, isActive && styles.filterCategoryTextActive]}>
                        {catName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[styles.filterCategoryBtn, styles.clearFiltersBtn]}
                onPress={handleClearFilters}
                activeOpacity={0.8}
              >
                <Text style={styles.clearFiltersText}>Clear filters</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.bottomWrapper}>
              <View style={styles.searchRow}>
                <View style={styles.searchBar}>
                  <Ionicons name="search-outline" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search workers or location..."
                    placeholderTextColor="#9CA3AF"
                    value={searchQuery}
                    onChangeText={handleSearchChange}
                  />
                </View>
                <View style={styles.shownBubble}>
                  <Text style={styles.shownBubbleText}>
                    {taskers.length} shown / {totalCount} providers
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filtersRowScroll}
                contentContainerStyle={styles.filtersRow}
              >
                <TouchableOpacity style={styles.filterPill} onPress={() => setSortModalOpen(true)} activeOpacity={0.8}>
                  <Text style={styles.filterPillLabel}>SORT</Text>
                  <Text style={styles.filterPillValue}>{sortLabel}</Text>
                  <Ionicons name="chevron-down" size={14} color="#9CA3AF" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.filterPill} onPress={() => setRatingModalOpen(true)} activeOpacity={0.8}>
                  <Text style={styles.filterPillLabel}>RATING</Text>
                  <Text style={styles.filterPillValue}>{ratingLabel}</Text>
                  <Ionicons name="chevron-down" size={14} color="#9CA3AF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.availablePill}
                  onPress={() => {
                    setAvailableOnly((prev) => !prev);
                    setPageNumber(1);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, availableOnly && styles.checkboxChecked]}>
                    {availableOnly && <Ionicons name="checkmark" size={12} color="#131313" />}
                  </View>
                  <Text style={styles.availableText}>Available only</Text>
                </TouchableOpacity>
              </ScrollView>

              {loading ? (
                <ActivityIndicator size="large" color="#F4C430" style={{ marginTop: 40 }} />
              ) : taskers.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                  <Ionicons name="search" size={42} color="#6B7280" />
                  </View>
                  <Text style={styles.emptyTitle}>No providers found</Text>
                  <Text style={styles.emptySubtitle}>Try a different search, category, or rating filter</Text>
                </View>
              ) : (
                <View style={styles.workersList}>
                  {taskers.map((tasker) => (
                    <View key={tasker.id} style={styles.workerCard}>
                      <View style={styles.workerTopRow}>
                        <View style={styles.workerAvatar}>
                          <Text style={styles.workerAvatarText}>{getInitials(tasker.name)}</Text>
                        </View>
                        {tasker.available && (
                          <View style={styles.availableBadge}>
                            <Text style={styles.availableBadgeText}>Available</Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.workerName}>{tasker.name}</Text>

                      <View style={styles.workerTagsRow}>
                        {(tasker.categories?.length ? tasker.categories : [tasker.category]).map((cat) => (
                          <View key={`${tasker.id}-${cat}`} style={styles.workerTag}>
                            <Text style={styles.workerTagText}>{cat.toUpperCase()}</Text>
                          </View>
                        ))}
                      </View>

                      <View style={styles.ratingRow}>
                        <View style={styles.starsRow}>{renderStars(tasker.rating)}</View>
                        <Text style={styles.ratingText}>
                          {tasker.rating} ({tasker.reviews})
                        </Text>
                      </View>

                      <View style={styles.locationRow}>
                        <Ionicons name="location-outline" size={14} color="#9CA3AF" />
                        <Text style={styles.locationText}>{tasker.location}</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.inviteBtn}
                        activeOpacity={0.8}
                        onPress={() => openInviteModal(tasker)}
                      >
                        <Text style={styles.inviteBtnText}>Invite</Text>
                        <Ionicons name="chevron-forward" size={12} color="#131313" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {totalPages > 1 && (
                <View style={styles.paginationRow}>
                  <TouchableOpacity
                    style={[styles.paginationBtn, styles.paginationEdge, pageNumber === 1 && styles.paginationBtnDisabled]}
                    disabled={pageNumber === 1}
                    onPress={() => setPageNumber(1)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === 1 && styles.paginationNavTextDisabled]}>{'«'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.paginationBtn, pageNumber === 1 && styles.paginationBtnDisabled]}
                    disabled={pageNumber === 1}
                    onPress={() => setPageNumber((p) => Math.max(1, p - 1))}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === 1 && styles.paginationNavTextDisabled]}>{'‹'}</Text>
                  </TouchableOpacity>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <TouchableOpacity
                      key={page}
                      style={[styles.paginationBtn, styles.paginationPageNumber, pageNumber === page && styles.paginationPageNumberActive]}
                      onPress={() => setPageNumber(page)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.paginationPageText, pageNumber === page && styles.paginationPageTextActive]}>
                        {page}
                      </Text>
                    </TouchableOpacity>
                  ))}

                  <TouchableOpacity
                    style={[styles.paginationBtn, pageNumber === totalPages && styles.paginationBtnDisabled]}
                    disabled={pageNumber === totalPages}
                    onPress={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === totalPages && styles.paginationNavTextDisabled]}>{'›'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.paginationBtn, styles.paginationEdge, pageNumber === totalPages && styles.paginationBtnDisabled]}
                    disabled={pageNumber === totalPages}
                    onPress={() => setPageNumber(totalPages)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === totalPages && styles.paginationNavTextDisabled]}>{'»'}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </ImageBackground>
      </ScrollView>

      <Modal visible={sortModalOpen} transparent animationType="fade" onRequestClose={() => setSortModalOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setSortModalOpen(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Sort by</Text>
          {SORT_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[styles.modalOption, sortBy === option.value && styles.modalOptionActive]}
              onPress={() => handleSortSelect(option.value)}
            >
              <Text style={[styles.modalOptionText, sortBy === option.value && styles.modalOptionTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <Modal visible={ratingModalOpen} transparent animationType="fade" onRequestClose={() => setRatingModalOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setRatingModalOpen(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Minimum rating</Text>
          {RATING_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.label}
              style={[styles.modalOption, minRating === option.value && styles.modalOptionActive]}
              onPress={() => handleRatingSelect(option.value)}
            >
              <Text style={[styles.modalOptionText, minRating === option.value && styles.modalOptionTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <Modal visible={inviteModalVisible} transparent animationType="fade" onRequestClose={closeInviteModal}>
        <KeyboardAvoidingView
          style={styles.inviteModalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.inviteModalCard}>
            <TouchableOpacity style={styles.inviteModalClose} onPress={closeInviteModal}>
              <Text style={styles.inviteModalCloseText}>×</Text>
            </TouchableOpacity>

            {selectedTasker && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={styles.inviteModalTitle}>Invite {selectedTasker.name}</Text>
                <Text style={styles.inviteModalSubtitle}>Select tasks to invite this worker</Text>

                {showProfilePicker && (
                  <View style={styles.specialtySection}>
                    <Text style={styles.specialtyLabel}>Tasker specialty</Text>
                    <TouchableOpacity
                      style={styles.specialtySelect}
                      onPress={() => setProfilePickerOpen(true)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.specialtySelectText}>{selectedProfileLabel}</Text>
                      <Ionicons name="chevron-down" size={18} color="#9CA3AF" />
                    </TouchableOpacity>
                  </View>
                )}

                <TextInput
                  style={styles.inviteMessageInput}
                  multiline
                  textAlignVertical="top"
                  value={inviteMessage}
                  onChangeText={(text) => setInviteMessage(text.slice(0, INVITE_MESSAGE_MAX))}
                  maxLength={INVITE_MESSAGE_MAX}
                />
                <Text style={styles.inviteCharCount}>
                  {inviteMessage.length}/{INVITE_MESSAGE_MAX}
                </Text>

                <View style={styles.inviteTasksHeader}>
                  <Text style={styles.inviteTasksTitle}>Available Tasks</Text>
                  <Text style={styles.inviteTasksCount}>{inviteTasks.length} task(s) available</Text>
                </View>

                {inviteTasksLoading ? (
                  <ActivityIndicator size="large" color="#F4C430" style={{ marginVertical: 24 }} />
                ) : inviteTasks.length === 0 ? (
                  <Text style={styles.inviteEmptyText}>No active tasks available to invite.</Text>
                ) : (
                  <View style={styles.inviteTasksList}>
                    {inviteTasks.map((task) => {
                      const isSelected = selectedTaskIds.includes(task.id);
                      return (
                        <TouchableOpacity
                          key={task.id}
                          style={[styles.inviteTaskCard, isSelected && styles.inviteTaskCardSelected]}
                          onPress={() => toggleTaskSelection(task.id)}
                          activeOpacity={0.85}
                        >
                          <View style={styles.inviteTaskIconBox}>
                            <Ionicons
                              name={getCategoryIcon(task.categoryIcon || 'fa-briefcase')}
                              size={20}
                              color="#FFFFFF"
                            />
                          </View>

                          <View style={styles.inviteTaskContent}>
                            <Text style={styles.inviteTaskTitle}>{task.title}</Text>
                            <View style={styles.inviteTaskMetaRow}>
                              <View style={styles.inviteTaskMetaPill}>
                                <Ionicons name="cash-outline" size={12} color="#9CA3AF" />
                                <Text style={styles.inviteTaskMetaText}>$ {task.budgetText}</Text>
                              </View>
                              <View style={styles.inviteTaskMetaPill}>
                                <Ionicons name="calendar-outline" size={12} color="#9CA3AF" />
                                <Text style={styles.inviteTaskMetaText}>{task.date}</Text>
                              </View>
                            </View>
                            <View style={styles.inviteTaskMetaPill}>
                              <Ionicons name="location-outline" size={12} color="#9CA3AF" />
                              <Text style={styles.inviteTaskMetaText}>{task.location}</Text>
                            </View>
                          </View>

                          <View style={[styles.inviteTaskCheck, isSelected && styles.inviteTaskCheckSelected]}>
                            {isSelected && <Ionicons name="checkmark" size={16} color="#131313" />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <View style={styles.inviteFooter}>
                  <TouchableOpacity style={styles.inviteCancelBtn} onPress={closeInviteModal} activeOpacity={0.8}>
                    <Text style={styles.inviteCancelText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.inviteSendBtn, !canSendInvitation && styles.inviteSendBtnDisabled]}
                    onPress={handleSendInvitation}
                    activeOpacity={0.8}
                    disabled={!canSendInvitation}
                  >
                    {submittingInvite ? (
                      <ActivityIndicator size="small" color="#131313" />
                    ) : (
                      <Text style={[styles.inviteSendText, !canSendInvitation && styles.inviteSendTextDisabled]}>
                        Send Invitation →
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={profilePickerOpen} transparent animationType="fade" onRequestClose={() => setProfilePickerOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setProfilePickerOpen(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Tasker specialty</Text>
          {selectedTasker?.profiles?.map((profile) => (
            <TouchableOpacity
              key={profile.id}
              style={[styles.modalOption, selectedProfileId === profile.id && styles.modalOptionActive]}
              onPress={() => handleProfileSelect(profile.id)}
            >
              <Text
                style={[
                  styles.modalOptionText,
                  selectedProfileId === profile.id && styles.modalOptionTextActive,
                ]}
              >
                {profile.category}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <FloatingFormMessage
        overlay
        type={message?.type || 'error'}
        message={message?.text || null}
        onClose={() => setMessage(null)}
      />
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
    flexWrap: 'wrap',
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
  statCardFull: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 24,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 24,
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
  filterCategoryList: {
    gap: 8,
    marginBottom: 8,
  },
  filterCategoryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  filterCategoryBtnActive: {
    borderColor: '#F4C430',
    backgroundColor: 'rgba(244, 196, 48, 0.06)',
  },
  filterCategoryText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  filterCategoryTextActive: {
    color: '#F4C430',
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  clearFiltersBtn: {
    borderColor: '#f871713d',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    marginBottom: 4,
  },
  clearFiltersText: {
    color: '#fca5a5',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  shownBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 100,
  },
  shownBubbleText: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  filtersRowScroll: {
    marginBottom: 20,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  filterPillLabel: {
    color: '#6B7280',
    fontSize: 10,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.5,
  },
  filterPillValue: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  availablePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#F4C430',
    borderColor: '#F4C430',
  },
  availableText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  workersList: {
    gap: 16,
  },
  workerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 20,
  },
  workerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workerAvatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  availableBadge: {
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.45)',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  availableBadgeText: {
    color: '#4ADE80',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  workerName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 10,
  },
  workerTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  workerTag: {
    borderWidth: 1,
    borderColor: '#f4c43040',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f4c43014',
  },
  workerTagText: {
    color: '#F4C430',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: 'row',
    marginRight: 8,
  },
  ratingText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  locationText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    marginLeft: 4,
  },
  inviteBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  inviteBtnText: {
    color: '#131313',
    fontSize: 14,
    lineHeight: 18,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
  },
  paginationBtn: {
    minWidth: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  paginationEdge: {
    minWidth: 36,
  },
  paginationBtnDisabled: {
    opacity: 0.4,
  },
  paginationNavText: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 20,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  paginationNavTextDisabled: {
    color: '#6B7280',
  },
  paginationPageNumber: {
    minWidth: 36,
  },
  paginationPageNumberActive: {
    backgroundColor: 'rgba(244, 196, 48, 0.2)',
    borderColor: '#F4C430',
  },
  paginationPageText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  paginationPageTextActive: {
    color: '#F4C430',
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
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalCard: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '30%',
    backgroundColor: '#141510',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 12,
  },
  modalOption: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  modalOptionActive: {
    backgroundColor: 'rgba(244, 196, 48, 0.1)',
  },
  modalOptionText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  modalOptionTextActive: {
    color: '#F4C430',
    fontFamily: 'LeagueSpartan_600SemiBold',
  },

  inviteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  inviteModalCard: {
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
  inviteModalClose: {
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
  inviteModalCloseText: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '300',
  },
  inviteModalTitle: {
    fontSize: 24,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
    paddingRight: 36,
  },
  inviteModalSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    fontFamily: 'LeagueSpartan_400Regular',
    marginBottom: 16,
  },
  specialtySection: {
    marginBottom: 16,
  },
  specialtyLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_600SemiBold',
    marginBottom: 8,
  },
  specialtySelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: '#F4C430',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  specialtySelectText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_500Medium',
    marginRight: 8,
  },
  inviteMessageInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 21,
    minHeight: 100,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  inviteCharCount: {
    color: '#6B7280',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'right',
    marginTop: 6,
    marginBottom: 16,
  },
  inviteTasksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 16,
    marginBottom: 12,
  },
  inviteTasksTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  inviteTasksCount: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  inviteTasksList: {
    marginBottom: 16,
    gap: 0,
  },
  inviteEmptyText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'center',
    marginVertical: 24,
  },
  inviteTaskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  inviteTaskCardSelected: {
    borderColor: '#F4C430',
    backgroundColor: 'rgba(244, 196, 48, 0.04)',
  },
  inviteTaskIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteTaskContent: {
    flex: 1,
  },
  inviteTaskTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 8,
  },
  inviteTaskMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  inviteTaskMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  inviteTaskMetaText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  inviteTaskCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteTaskCheckSelected: {
    backgroundColor: '#F4C430',
    borderColor: '#F4C430',
  },
  inviteFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  inviteCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
  },
  inviteCancelText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  inviteSendBtn: {
    flex: 1,
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteSendBtnDisabled: {
    backgroundColor: 'rgba(244, 196, 48, 0.35)',
  },
  inviteSendText: {
    color: '#131313',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  inviteSendTextDisabled: {
    color: 'rgba(19, 19, 19, 0.45)',
  },
});

export default BrowseWorkersScreen;
