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
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons, FontAwesome6 } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import { useAuth } from '../contexts/AuthContext';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

interface ProfileData {
  name: string;
  profileName: string;
  initials?: string;
  totalJobs: number;
  activeJobs: number;
  completedJobs: number;
}

interface AssignedProvider {
  id: number;
  userName: string;
  offerAmount: number;
  experience: string;
  rating: number;
}

interface MyJob {
  id: number;
  title: string;
  category: string;
  categoryIcon: string;
  taskTypeName: string;
  location: string;
  budget: string;
  status: string;
  date: string;
  paid: boolean;
  providersCount: number;
  createdByName: string;
  isRated: boolean;
  rating: number | null;
  review: string | null;
  assignedProvider: AssignedProvider | null;
}

interface JobBid {
  id: number;
  taskId: number;
  offerAmount: number;
  hourlyRate: number | null;
  approxHours: number | null;
  whyBest: string;
  bidStatus: string;
  userProfileId: number;
  userName: string;
  userImage: string | null;
  isAssigned: boolean;
  experience: string;
  rating: number;
  totalReviews: number;
}

interface StatusCounts {
  all: number;
  pending: number;
  assigned: number;
  paymentpending: number;
  completed: number;
  closed: number;
  cancelled?: number;
}

interface DeleteJobResponse {
  success: boolean;
  requireConfirmation: boolean;
  message: string;
}

const PAGE_SIZE = 4;

const STATUS_FILTERS = [
  { label: 'All Jobs', value: null as string | null, color: '#FFFFFF' },
  { label: 'Pending', value: 'pending', color: '#f4c430' },
  { label: 'Assigned', value: 'assigned', color: '#38bdf8' },
  { label: 'Completed', value: 'completed', color: '#4ade80' },
  { label: 'Payment Pending', value: 'paymentpending', color: '#fb923c' },
  { label: 'Closed', value: 'closed', color: '#94a3b8' },
];

const STAT_BOXES = [
  { label: 'TOTAL', countKey: 'all' as const, status: null as string | null, color: '#FFFFFF' },
  { label: 'PENDING', countKey: 'pending' as const, status: 'pending', color: '#f4c430' },
  { label: 'ASSIGNED', countKey: 'assigned' as const, status: 'assigned', color: '#38bdf8' },
  { label: 'COMPLETED', countKey: 'completed' as const, status: 'completed', color: '#4ade80' },
  { label: 'PAYMENT PENDING', countKey: 'paymentpending' as const, status: 'paymentpending', color: '#fb923c' },
  { label: 'CLOSED', countKey: 'closed' as const, status: 'closed', color: '#94a3b8' },
];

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

const normalizeStatus = (status: string) => status.toLowerCase().replace(/\s/g, '');

const getStatusColor = (status: string) => {
  const normalized = normalizeStatus(status);
  return STATUS_FILTERS.find((f) => f.value === normalized)?.color || '#94a3b8';
};

const getStatusLabel = (status: string) => {
  const normalized = normalizeStatus(status);
  switch (normalized) {
    case 'pending':
      return 'WAITING FOR BIDS';
    case 'assigned':
      return 'ASSIGNED';
    case 'completed':
      return 'COMPLETED';
    case 'paymentpending':
      return 'PAYMENT PENDING';
    case 'closed':
      return 'CLOSED';
    default:
      return status.toUpperCase();
  }
};

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const base64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (a << 16) | (b << 8) | c;
    result += base64Chars[(triplet >> 18) & 0x3f];
    result += base64Chars[(triplet >> 12) & 0x3f];
    result += i + 1 < bytes.length ? base64Chars[(triplet >> 6) & 0x3f] : '=';
    result += i + 2 < bytes.length ? base64Chars[triplet & 0x3f] : '=';
  }
  return result;
};

const StarRating: React.FC<{ rating: number; totalReviews: number }> = ({ rating, totalReviews }) => {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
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
  return (
    <View style={styles.starRow}>
      {stars}
      <Text style={styles.starCountText}>
        {rating} ({totalReviews})
      </Text>
    </View>
  );
};

const MyJobsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { activeProfile, user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [jobs, setJobs] = useState<MyJob[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [statusCounts, setStatusCounts] = useState<StatusCounts>({
    all: 0,
    pending: 0,
    assigned: 0,
    paymentpending: 0,
    completed: 0,
    closed: 0,
  });

  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pageNumber, setPageNumber] = useState(1);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [pendingBidsModalVisible, setPendingBidsModalVisible] = useState(false);
  const [pendingBidsMessage, setPendingBidsMessage] = useState('');
  const [jobToDelete, setJobToDelete] = useState<MyJob | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedJob, setSelectedJob] = useState<MyJob | null>(null);
  const [bids, setBids] = useState<JobBid[]>([]);
  const [bidsLoading, setBidsLoading] = useState(false);
  const [bidActionLoading, setBidActionLoading] = useState<number | null>(null);
  const [receiptDownloading, setReceiptDownloading] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const isTasker = activeProfile?.profileCategory?.toLowerCase() === 'tasker';
  const roleParam = isTasker ? 'tasker' : (activeProfile?.profileCategory?.toLowerCase() || 'task provider');
  const displayInitials = profile?.initials || getInitials(user?.name || '?');
  const displayName = profile?.name || user?.name || '';

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastType(type);
    setToastMessage(message);
  };

  const fetchProfile = useCallback(async () => {
    if (!activeProfile?.id) return;
    try {
      const res = await api.get<ProfileData>(`${ENDPOINTS.USER_PROFILE.PROFILE}/${activeProfile.id}`);
      if (res.success && res.data) {
        setProfile(res.data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  }, [activeProfile?.id]);

  const fetchJobs = useCallback(async () => {
    if (!activeProfile?.id) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('role', roleParam);
      params.append('profileId', String(activeProfile.id));
      if (selectedStatus) {
        params.append('status', selectedStatus);
      }
      const trimmedSearch = searchQuery.trim();
      if (trimmedSearch) {
        params.append('search', trimmedSearch);
      }
      params.append('pageNumber', String(pageNumber));
      params.append('pageSize', String(PAGE_SIZE));

      const res = await api.get<{
        items: MyJob[];
        totalCount: number;
        statusCounts: StatusCounts;
      }>(`${ENDPOINTS.BROWSE_JOBS.MY_JOBS}?${params.toString()}`);

      if (res?.data) {
        setJobs(res.data.items || []);
        setTotalCount(res.data.totalCount || 0);
        if (res.data.statusCounts) {
          setStatusCounts(res.data.statusCounts);
        }
      }
    } catch (error) {
      console.error('Error fetching my jobs:', error);
    } finally {
      setLoading(false);
    }
  }, [activeProfile?.id, roleParam, selectedStatus, searchQuery, pageNumber]);

  const fetchBids = useCallback(async (taskId: number) => {
    setBidsLoading(true);
    try {
      const res = await api.get<JobBid[]>(`${ENDPOINTS.TASK.BIDS}/${taskId}`);
      if (res.success && res.data) {
        const sorted = [...res.data].sort((a, b) => a.offerAmount - b.offerAmount);
        setBids(sorted);
      } else {
        setBids([]);
      }
    } catch (error) {
      console.error('Error fetching bids:', error);
      setBids([]);
    } finally {
      setBidsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 500);
    return () => clearTimeout(timer);
  }, [fetchJobs]);

  const handleStatusSelect = (status: string | null) => {
    setSelectedStatus(status);
    setPageNumber(1);
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    setPageNumber(1);
  };

  const openDeleteModal = (job: MyJob) => {
    setJobToDelete(job);
    setPendingBidsMessage('');
    setPendingBidsModalVisible(false);
    setDeleteModalVisible(true);
  };

  const closeDeleteModals = () => {
    setDeleteModalVisible(false);
    setPendingBidsModalVisible(false);
    setPendingBidsMessage('');
    setJobToDelete(null);
  };

  const handleDeleteJob = async () => {
    if (!jobToDelete || !activeProfile?.id) return;
    setDeleting(true);
    try {
      const res = await api.delete<DeleteJobResponse>(
        `${ENDPOINTS.TASK.DELETE_JOB}/${jobToDelete.id}?profileId=${activeProfile.id}&confirmed=false`
      );
      if (res.success && res.data?.requireConfirmation) {
        setDeleteModalVisible(false);
        setPendingBidsMessage(res.data.message || 'This job has pending bids. Are you sure you want to delete it?');
        setPendingBidsModalVisible(true);
        return;
      }
      if (res.success && res.data?.success) {
        closeDeleteModals();
        showToast(res.data.message || 'Job deleted successfully.');
        fetchJobs();
      } else {
        showToast(res.data?.message || res.message || 'Failed to delete job.', 'error');
      }
    } catch (error) {
      showToast('Failed to delete job.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteJobAnyway = async () => {
    if (!jobToDelete || !activeProfile?.id) return;
    setDeleting(true);
    try {
      const res = await api.delete<DeleteJobResponse>(
        `${ENDPOINTS.TASK.DELETE_JOB}/${jobToDelete.id}?profileId=${activeProfile.id}&confirmed=true`
      );
      if (res.success && res.data?.success) {
        closeDeleteModals();
        showToast(res.data.message || 'Job deleted successfully.');
        fetchJobs();
      } else {
        showToast(res.data?.message || res.message || 'Failed to delete job.', 'error');
      }
    } catch (error) {
      showToast('Failed to delete job.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openJobDetail = async (job: MyJob) => {
    const status = normalizeStatus(job.status);
    if (status !== 'pending' && status !== 'paymentpending' && status !== 'closed') return;

    setSelectedJob(job);
    setDetailModalVisible(true);
    if (status === 'pending') {
      await fetchBids(job.id);
    }
  };

  const closeJobDetail = () => {
    setDetailModalVisible(false);
    setSelectedJob(null);
    setBids([]);
  };

  const handleAcceptBid = async (bidId: number) => {
    setBidActionLoading(bidId);
    try {
      const res = await api.post<string>(`${ENDPOINTS.TASK.ACCEPT_BID}/${bidId}`, {});
      if (res.success) {
        showToast('Bid accepted');
        closeJobDetail();
        fetchJobs();
      } else {
        showToast(res.message || 'Failed to accept bid.', 'error');
      }
    } catch {
      showToast('Failed to accept bid.', 'error');
    } finally {
      setBidActionLoading(null);
    }
  };

  const handleRejectBid = async (bidId: number) => {
    setBidActionLoading(bidId);
    try {
      const res = await api.post<string>(`${ENDPOINTS.TASK.REJECT_BID}/${bidId}`, {});
      if (res.success) {
        showToast('Bid rejected');
        if (selectedJob) {
          await fetchBids(selectedJob.id);
        }
      } else {
        showToast(res.message || 'Failed to reject bid.', 'error');
      }
    } catch {
      showToast('Failed to reject bid.', 'error');
    } finally {
      setBidActionLoading(null);
    }
  };

  const handleDownloadReceipt = async (taskId: number) => {
    setReceiptDownloading(true);
    try {
      const result = await api.downloadBinary(`${ENDPOINTS.TASK.DOWNLOAD_RECEIPT}/${taskId}`);
      if (!result.ok || !result.data) {
        showToast(result.message || 'Failed to download receipt.', 'error');
        return;
      }

      const fileName = `receipt-${taskId}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      const base64 = arrayBufferToBase64(result.data);

      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Save Receipt',
          UTI: 'com.adobe.pdf',
        });
      }

      showToast('Receipt saved successfully.');
    } catch (error) {
      console.error('Error downloading receipt:', error);
      showToast('Failed to download receipt.', 'error');
    } finally {
      setReceiptDownloading(false);
    }
  };

  const bidStats = bids.length
    ? {
        lowest: Math.min(...bids.map((b) => b.offerAmount)),
        highest: Math.max(...bids.map((b) => b.offerAmount)),
        avg: bids.reduce((sum, b) => sum + b.offerAmount, 0) / bids.length,
      }
    : null;

  const suggestedBid = bids[0] || null;
  const detailStatus = selectedJob ? normalizeStatus(selectedJob.status) : '';
  const detailStatusColor = selectedJob ? getStatusColor(selectedJob.status) : '#F4C430';
  const detailIcon = selectedJob ? getCategoryIcon(selectedJob.categoryIcon || 'fa-briefcase') : 'briefcase-outline';

  const renderJobFooter = (job: MyJob) => {
    const isClosed = normalizeStatus(job.status) === 'closed';

    if (isClosed) {
      const ratingValue = job.rating ?? 0;
      return (
        <View style={styles.jobFooter}>
          <Text style={styles.budgetDate}>{job.date}</Text>
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={12} color="#F4C430" />
            <Text style={styles.ratingPillText}>{ratingValue}/5</Text>
          </View>
        </View>
      );
    }

    // Taskers don't own jobs, no delete button
    if (isTasker) {
      return (
        <View style={styles.jobFooter}>
          <Text style={styles.budgetDate}>{job.date}</Text>
          {job.createdByName ? (
            <View style={styles.clientNamePill}>
              <Ionicons name="person-outline" size={11} color="#9CA3AF" style={{ marginRight: 4 }} />
              <Text style={styles.clientNameText}>{job.createdByName}</Text>
            </View>
          ) : null}
        </View>
      );
    }

    return (
      <View style={styles.jobFooter}>
        <Text style={styles.budgetDate}>{job.date}</Text>
        <TouchableOpacity
          style={styles.deleteBtn}
          activeOpacity={0.7}
          onPress={() => openDeleteModal(job)}
        >
          <Ionicons name="trash-outline" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </View>
    );
  };

  const renderBidCard = (bid: JobBid, index: number) => {
    const isRecommended = index === 0;
    const isLoading = bidActionLoading === bid.id;

    return (
      <View key={bid.id} style={[styles.bidCard, isRecommended && styles.bidCardRecommended]}>
        <View style={styles.bidCardTop}>
          <View style={styles.bidRankCircle}>
            <Text style={styles.bidRankText}>#{index + 1}</Text>
          </View>
          <View style={styles.bidAvatar}>
            <Text style={styles.bidAvatarText}>{getInitials(bid.userName)}</Text>
          </View>
          <View style={styles.bidInfo}>
            <View style={styles.bidNameRow}>
              <Text style={styles.bidName}>{bid.userName}</Text>
              {isRecommended && (
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>Recommended</Text>
                </View>
              )}
            </View>
            <StarRating rating={bid.rating} totalReviews={bid.totalReviews} />
            <Text style={styles.bidExperience}>{bid.experience} experience</Text>
          </View>
        </View>

        <View style={styles.bidPriceRow}>
          <Text style={styles.bidPrice}>{formatCurrency(bid.offerAmount)}</Text>
          <Text style={styles.bidBalanceHint}>Good balance</Text>
        </View>

        <View style={styles.bidActionsRow}>
          <TouchableOpacity
            style={styles.acceptBidBtn}
            activeOpacity={0.8}
            disabled={isLoading}
            onPress={() => handleAcceptBid(bid.id)}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#4ADE80" />
            ) : (
              <Text style={styles.acceptBidText}>Accept</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.rejectBidBtn}
            activeOpacity={0.8}
            disabled={isLoading}
            onPress={() => handleRejectBid(bid.id)}
          >
            <Text style={styles.rejectBidText}>Reject</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderClosedDetail = () => {
    if (!selectedJob) return null;

    const totalPaid = selectedJob.assignedProvider?.offerAmount != null
      ? formatCurrency(selectedJob.assignedProvider.offerAmount).replace(/\.00$/, '')
      : selectedJob.budget;
    const completedBy = selectedJob.assignedProvider?.userName || '—';
    const ratingValue = selectedJob.rating ?? 0;

    return (
      <>
        <View style={styles.completedBox}>
          <View style={styles.completedIconCircle}>
            <Ionicons name="checkmark" size={28} color="#4ADE80" />
          </View>
          <Text style={styles.completedTitle}>Task Fully Completed</Text>
          <Text style={styles.completedDesc}>
            Payment has been claimed and this task is now closed.
          </Text>

          <View style={styles.completedInfoRow}>
            <Text style={styles.completedInfoLabel}>Completed By</Text>
            <Text style={styles.completedInfoValue}>{completedBy}</Text>
          </View>
          <View style={styles.completedInfoRow}>
            <Text style={styles.completedInfoLabel}>Total Paid</Text>
            <Text style={styles.completedInfoValue}>{totalPaid}</Text>
          </View>
          <View style={styles.completedInfoRow}>
            <Text style={styles.completedInfoLabel}>Status</Text>
            <View style={styles.completedStatusValue}>
              <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
              <Text style={styles.completedStatusText}>Task Closed Successfully</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.downloadReceiptBtn, receiptDownloading && styles.downloadReceiptBtnDisabled]}
          activeOpacity={0.8}
          disabled={receiptDownloading}
          onPress={() => handleDownloadReceipt(selectedJob.id)}
        >
          {receiptDownloading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="download-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.downloadReceiptText}>Download Receipt</Text>
            </>
          )}
        </TouchableOpacity>

        {selectedJob.isRated && (
          <View style={styles.ratedBox}>
            <View style={styles.ratedStarsRow}>
              {Array.from({ length: 5 }, (_, i) => (
                <Ionicons
                  key={i}
                  name={i < Math.round(ratingValue) ? 'star' : 'star-outline'}
                  size={18}
                  color="#F4C430"
                  style={{ marginRight: 2 }}
                />
              ))}
              <Text style={styles.ratedScore}>{ratingValue}/5</Text>
            </View>
            <Text style={styles.ratedTitle}>You already rated this worker</Text>
            {selectedJob.review ? (
              <Text style={styles.ratedReview}>{selectedJob.review}</Text>
            ) : null}
          </View>
        )}
      </>
    );
  };

  const renderJobDetailModal = () => {
    if (!selectedJob) return null;

    return (
      <Modal visible={detailModalVisible} transparent animationType="fade" onRequestClose={closeJobDetail}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.detailModalCard}>
            <TouchableOpacity style={styles.detailModalClose} onPress={closeJobDetail}>
              <Text style={styles.detailModalCloseText}>×</Text>
            </TouchableOpacity>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.detailHeader}>
                <View style={styles.detailHeaderLeft}>
                  <View style={styles.jobIconBox}>
                    <Ionicons name={detailIcon} size={22} color="#FFFFFF" />
                  </View>
                  <View style={styles.detailHeaderText}>
                    <Text style={styles.detailTitle}>{selectedJob.title}</Text>
                    <Text style={styles.detailSubtitle}>
                      {selectedJob.category} · {selectedJob.taskTypeName}
                    </Text>
                  </View>
                </View>
                <View style={[styles.statusPill, { borderColor: detailStatusColor }]}>
                  <View style={[styles.statusDotSmall, { backgroundColor: detailStatusColor }]} />
                  <Text style={[styles.statusPillText, { color: detailStatusColor }]}>
                    {getStatusLabel(selectedJob.status)}
                  </Text>
                </View>
              </View>

              <View style={styles.detailMetaRow}>
                <View style={styles.detailMetaChip}>
                  <Ionicons name="cash-outline" size={14} color="#9CA3AF" />
                  <Text style={styles.detailMetaText}>{selectedJob.budget}</Text>
                </View>
                <View style={styles.detailMetaChip}>
                  <Ionicons name="calendar-outline" size={14} color="#9CA3AF" />
                  <Text style={styles.detailMetaText}>{selectedJob.date}</Text>
                </View>
                {selectedJob.location && selectedJob.location.trim() !== '' && selectedJob.location.trim() !== ',' ? (
                  <View style={[styles.detailMetaChip, styles.detailMetaChipWide]}>
                    <Ionicons name="location-outline" size={14} color="#9CA3AF" />
                    <Text style={styles.detailMetaText} numberOfLines={1}>
                      {selectedJob.location}
                    </Text>
                  </View>
                ) : null}
              </View>

              {detailStatus === 'paymentpending' ? (
                <View style={styles.paymentPendingBox}>
                  <View style={styles.paymentPendingIconBox}>
                    <Ionicons name="time-outline" size={22} color="#fb923c" />
                  </View>
                  <View style={styles.paymentPendingTextCol}>
                    <Text style={styles.paymentPendingTitle}>
                      {isTasker ? 'Payment Verification Pending' : 'Payment Pending'}
                    </Text>
                    <Text style={styles.paymentPendingDesc}>
                      {isTasker
                        ? 'Work can begin after admin confirms client payment.'
                        : 'Waiting for admin to confirm your payment.'}
                    </Text>
                  </View>
                </View>
              ) : detailStatus === 'closed' ? (
                renderClosedDetail()
              ) : (
                <>
                  <View style={styles.offersSectionHeader}>
                    <Text style={styles.offersSectionTitle}>Service Provider Offers</Text>
                    <Text style={styles.offersSectionCount}>
                      {bids.length} offer(s) received
                    </Text>
                  </View>

                  {bidsLoading ? (
                    <ActivityIndicator size="large" color="#F4C430" style={{ marginVertical: 32 }} />
                  ) : bids.length === 0 ? (
                    <View style={styles.noOffersState}>
                      <Ionicons name="hourglass-outline" size={48} color="#6B7280" />
                      <Text style={styles.noOffersText}>No offers received yet. Check back soon!</Text>
                    </View>
                  ) : (
                    <>
                      {suggestedBid && bidStats && (
                        <View style={styles.suggestedMatchCard}>
                          <Text style={styles.suggestedMatchLabel}>SUGGESTED MATCH</Text>
                          <Text style={styles.suggestedMatchName}>{suggestedBid.userName}</Text>
                          <Text style={styles.suggestedMatchStats}>
                            Lowest {formatCurrency(bidStats.lowest)} · Avg {formatCurrency(bidStats.avg)} · Highest{' '}
                            {formatCurrency(bidStats.highest)}
                          </Text>
                        </View>
                      )}
                      {bids.map((bid, index) => renderBidCard(bid, index))}
                    </>
                  )}
                </>
              )}

              <TouchableOpacity style={styles.detailCloseBtn} onPress={closeJobDetail} activeOpacity={0.8}>
                <Text style={styles.detailCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    );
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
        <ImageBackground source={require('../assets/bg6.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.bgTint} />

          <View style={styles.mainCard}>
            <View style={styles.topWrapper}>
              <View style={styles.profileRow}>
                <View style={styles.profileAvatar}>
                  <Text style={styles.profileAvatarText}>{displayInitials}</Text>
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>{displayName}</Text>
                  <View style={styles.profileBadge}>
                    <Text style={styles.profileBadgeText}>
                      {profile?.profileName || activeProfile?.profileName || ''}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.statsGrid}>
                {STAT_BOXES.map((box) => {
                  const count = statusCounts[box.countKey] ?? 0;
                  return (
                    <TouchableOpacity
                      key={box.label}
                      style={styles.statCard}
                      onPress={() => handleStatusSelect(box.status)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.statNumber, { color: box.color }]}>{count}</Text>
                      <Text style={styles.statLabel}>{box.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.categoriesLabel}>FILTER BY STATUS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusFilterScroll}>
                {STATUS_FILTERS.map((filter) => {
                  const isActive = selectedStatus === filter.value;
                  return (
                    <TouchableOpacity
                      key={filter.label}
                      style={[styles.statusFilterBtn, isActive && styles.statusFilterBtnActive]}
                      onPress={() => handleStatusSelect(filter.value)}
                      activeOpacity={0.8}
                    >
                      {filter.value ? (
                        <View style={[styles.statusDot, { backgroundColor: filter.color }]} />
                      ) : (
                        <FontAwesome6
                          name="list-check"
                          size={14}
                          color={isActive ? '#F4C430' : '#9CA3AF'}
                          style={{ marginRight: 2 }}
                        />
                      )}
                      <Text style={[styles.statusFilterText, isActive && styles.statusFilterTextActive]}>
                        {filter.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.bottomWrapper}>
              {!isTasker && (
                <TouchableOpacity
                  style={styles.postJobBtn}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('PostJob')}
                >
                  <Ionicons name="add" size={20} color="#131313" style={{ marginRight: 6 }} />
                  <Text style={styles.postJobText}>Post New Job</Text>
                </TouchableOpacity>
              )}

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>My Jobs</Text>
                <View style={styles.countBubble}>
                  <Text style={styles.countBubbleText}>{totalCount} jobs</Text>
                </View>
              </View>

              <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search jobs..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={handleSearchChange}
                />
              </View>

              {loading ? (
                <ActivityIndicator size="large" color="#F4C430" style={{ marginTop: 40 }} />
              ) : jobs.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="file-tray-outline" size={56} color="#6B7280" style={{ marginBottom: 20 }} />
                  <Text style={styles.emptyTitle}>No jobs found</Text>
                  <Text style={styles.emptySubtitle}>Try a different search or filter</Text>
                  {!isTasker && (
                    <TouchableOpacity
                      style={styles.emptyPostBtn}
                      activeOpacity={0.85}
                      onPress={() => navigation.navigate('PostJob')}
                    >
                      <Text style={styles.emptyPostBtnText}>Post your first job</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <View style={styles.jobsList}>
                  {jobs.map((job) => {
                    const statusColor = getStatusColor(job.status);
                    const IconName = getCategoryIcon(job.categoryIcon || 'fa-briefcase');
                    const status = normalizeStatus(job.status);
                    const isClickable =
                      status === 'pending' || status === 'paymentpending' || status === 'closed';

                    return (
                      <TouchableOpacity
                        key={job.id}
                        style={[styles.jobCard, { borderLeftColor: statusColor }]}
                        activeOpacity={isClickable ? 0.85 : 1}
                        onPress={() => openJobDetail(job)}
                      >
                        <View style={styles.jobCardTopRow}>
                          <View style={styles.jobIconBox}>
                            <Ionicons name={IconName} size={22} color="#FFFFFF" />
                          </View>
                          <View style={[styles.statusPill, { borderColor: statusColor }]}>
                            <View style={[styles.statusDotSmall, { backgroundColor: statusColor }]} />
                            <Text style={[styles.statusPillText, { color: statusColor }]}>
                              {getStatusLabel(job.status)}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.jobCardTitle}>{job.title}</Text>
                        <Text style={styles.jobCardMeta}>{job.category.toUpperCase()}</Text>

                        <View style={styles.jobDetailsRow}>
                          <View style={styles.jobDetailItem}>
                            <Ionicons name="location-outline" size={14} color="#9CA3AF" />
                            <Text style={styles.jobDetailText}>{job.taskTypeName}</Text>
                          </View>
                          <View style={styles.jobDetailItem}>
                            <Ionicons name="cash-outline" size={14} color="#9CA3AF" />
                            <Text style={styles.jobDetailText}>{job.budget}</Text>
                          </View>
                        </View>

                        {renderJobFooter(job)}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {totalPages > 1 && (
                <View style={styles.paginationRow}>
                  <TouchableOpacity
                    style={[styles.paginationBtn, pageNumber === 1 && styles.paginationBtnDisabled]}
                    disabled={pageNumber === 1}
                    onPress={() => setPageNumber(1)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === 1 && styles.paginationNavTextDisabled]}>
                      {'«'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.paginationBtn, pageNumber === 1 && styles.paginationBtnDisabled]}
                    disabled={pageNumber === 1}
                    onPress={() => setPageNumber((p) => Math.max(1, p - 1))}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === 1 && styles.paginationNavTextDisabled]}>
                      {'‹'}
                    </Text>
                  </TouchableOpacity>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <TouchableOpacity
                      key={page}
                      style={[
                        styles.paginationBtn,
                        styles.paginationPageNumber,
                        pageNumber === page && styles.paginationPageNumberActive,
                      ]}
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
                    <Text
                      style={[styles.paginationNavText, pageNumber === totalPages && styles.paginationNavTextDisabled]}
                    >
                      {'›'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.paginationBtn, pageNumber === totalPages && styles.paginationBtnDisabled]}
                    disabled={pageNumber === totalPages}
                    onPress={() => setPageNumber(totalPages)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[styles.paginationNavText, pageNumber === totalPages && styles.paginationNavTextDisabled]}
                    >
                      {'»'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </ImageBackground>
      </ScrollView>

      <Modal visible={deleteModalVisible} transparent animationType="fade" onRequestClose={closeDeleteModals}>
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModalCard}>
            <Ionicons name="trash-outline" size={36} color="#FFFFFF" style={{ marginBottom: 16 }} />
            <Text style={styles.deleteModalTitle}>Delete Job?</Text>
            <Text style={styles.deleteModalMessage}>
              Are you sure you want to delete "{jobToDelete?.title}"? This cannot be undone.
            </Text>
            <View style={styles.deleteModalActions}>
              <TouchableOpacity style={styles.deleteCancelBtn} onPress={closeDeleteModals} activeOpacity={0.8}>
                <Text style={styles.deleteCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteConfirmBtn}
                onPress={handleDeleteJob}
                activeOpacity={0.8}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#EF4444" />
                ) : (
                  <Text style={styles.deleteConfirmText}>Yes, Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={pendingBidsModalVisible} transparent animationType="fade" onRequestClose={closeDeleteModals}>
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModalCard}>
            <Ionicons name="warning-outline" size={36} color="#FFFFFF" style={{ marginBottom: 16 }} />
            <Text style={styles.deleteModalTitle}>Pending Bids Found</Text>
            <Text style={styles.deleteModalMessage}>{pendingBidsMessage}</Text>
            <View style={styles.deleteModalActions}>
              <TouchableOpacity style={styles.deleteCancelBtn} onPress={closeDeleteModals} activeOpacity={0.8}>
                <Text style={styles.deleteCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteConfirmBtn}
                onPress={handleDeleteJobAnyway}
                activeOpacity={0.8}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#EF4444" />
                ) : (
                  <Text style={styles.deleteConfirmText}>Yes, Delete Anyway</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {renderJobDetailModal()}

      <FloatingFormMessage
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage(null)}
        overlay={detailModalVisible || deleteModalVisible || pendingBidsModalVisible}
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
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  profileAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(244, 196, 48, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244, 196, 48, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  profileAvatarText: {
    color: '#F4C430',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  profileBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#f4c43040',
    backgroundColor: '#f4c4301f',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  profileBadgeText: {
    color: '#F4C430',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    width: '31%',
    flexGrow: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    fontFamily: 'LeagueSpartan_600SemiBold',
    color: '#6B7280',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  categoriesLabel: {
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#6B7280',
    letterSpacing: 1,
    marginBottom: 12,
  },
  statusFilterScroll: {
    flexDirection: 'row',
  },
  statusFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 10,
    backgroundColor: 'transparent',
    gap: 6,
  },
  statusFilterBtnActive: {
    borderColor: '#f4c43059',
    backgroundColor: '#f4c4301f',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusFilterText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  statusFilterTextActive: {
    color: '#F4C430',
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  postJobBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  postJobText: {
    color: '#131313',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '800',
    color: '#F4C430',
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  jobsList: {
    gap: 16,
  },
  jobCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    borderLeftColor: 'rgba(255, 255, 255, 0.08)',
    borderLeftWidth: 4,
    borderRadius: 16,
    padding: 16,
  },
  jobCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  jobIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobCardTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 4,
  },
  jobCardMeta: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_600SemiBold',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
  },
  statusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 10,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.5,
  },
  jobDetailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 12,
  },
  jobDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  jobDetailText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  jobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
  },
  budgetDate: {
    color: '#6B7280',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_500Medium',
  },
  deleteBtn: {
    padding: 8,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#F4C430',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ratingPillText: {
    color: '#F4C430',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_600SemiBold',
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
  emptyTitle: {
    fontSize: 20,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyPostBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  emptyPostBtnText: {
    color: '#131313',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  deleteModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 28,
    alignItems: 'center',
  },
  deleteModalTitle: {
    fontSize: 22,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  deleteModalMessage: {
    fontSize: 14,
    color: '#9CA3AF',
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  deleteModalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  deleteCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteCancelText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  deleteConfirmBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteConfirmText: {
    color: '#EF4444',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  detailModalCard: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: '#131313',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
  },
  detailModalClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailModalCloseText: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 24,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingRight: 36,
  },
  detailHeaderLeft: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 8,
  },
  detailHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  detailTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 4,
  },
  detailSubtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  detailMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  detailMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailMetaChipWide: {
    width: '100%',
  },
  detailMetaText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    flexShrink: 1,
  },
  paymentPendingBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(251, 146, 60, 0.5)',
    borderRadius: 12,
    backgroundColor: 'rgba(251, 146, 60, 0.08)',
    padding: 14,
    marginBottom: 20,
    gap: 12,
  },
  paymentPendingIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(251, 146, 60, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  paymentPendingTextCol: {
    flex: 1,
  },
  paymentPendingTitle: {
    color: '#fb923c',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 4,
  },
  paymentPendingDesc: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 18,
  },
  offersSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  offersSectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  offersSectionCount: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  noOffersState: {
    alignItems: 'center',
    paddingVertical: 40,
    marginBottom: 16,
  },
  noOffersText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'center',
    marginTop: 16,
  },
  suggestedMatchCard: {
    borderWidth: 1,
    borderColor: '#F4C430',
    borderRadius: 12,
    backgroundColor: 'rgba(244, 196, 48, 0.06)',
    padding: 14,
    marginBottom: 16,
  },
  suggestedMatchLabel: {
    color: '#F4C430',
    fontSize: 10,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  suggestedMatchName: {
    color: '#F4C430',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 4,
  },
  suggestedMatchStats: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  bidCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  bidCardRecommended: {
    borderColor: '#F4C430',
  },
  bidCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bidRankCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F4C430',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  bidRankText: {
    color: '#131313',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  bidAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(244, 196, 48, 0.2)',
    borderWidth: 1,
    borderColor: '#F4C430',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  bidAvatarText: {
    color: '#F4C430',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  bidInfo: {
    flex: 1,
  },
  bidNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  bidName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  recommendedBadge: {
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  recommendedText: {
    color: '#131313',
    fontSize: 10,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  starCountText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
    marginLeft: 4,
  },
  bidExperience: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  bidPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  bidPrice: {
    color: '#F4C430',
    fontSize: 22,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  bidBalanceHint: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  bidActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  acceptBidBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#4ADE80',
    borderRadius: 100,
    paddingVertical: 12,
    alignItems: 'center',
  },
  acceptBidText: {
    color: '#4ADE80',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  rejectBidBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 100,
    paddingVertical: 12,
    alignItems: 'center',
  },
  rejectBidText: {
    color: '#EF4444',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  detailCloseBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 100,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  detailCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  completedBox: {
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.35)',
    borderRadius: 12,
    backgroundColor: 'rgba(74, 222, 128, 0.08)',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  completedIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  completedTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  completedDesc: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  completedInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  completedInfoLabel: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
  },
  completedInfoValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
  },
  completedStatusValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  completedStatusText: {
    color: '#4ADE80',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  downloadReceiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 100,
    paddingVertical: 14,
    marginBottom: 16,
    minHeight: 48,
  },
  downloadReceiptBtnDisabled: {
    opacity: 0.7,
  },
  downloadReceiptText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  ratedBox: {
    borderWidth: 1,
    borderColor: '#F4C430',
    borderRadius: 12,
    backgroundColor: 'rgba(244, 196, 48, 0.06)',
    padding: 16,
    marginBottom: 16,
  },
  ratedStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  ratedScore: {
    color: '#F4C430',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_700Bold',
    marginLeft: 8,
  },
  ratedTitle: {
    color: '#F4C430',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
    marginBottom: 8,
  },
  ratedReview: {
    color: '#9CA3AF',
    fontSize: 13,
    fontFamily: 'LeagueSpartan_400Regular',
    lineHeight: 20,
  },
  clientNamePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  clientNameText: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: 'LeagueSpartan_500Medium',
  },
});

export default MyJobsScreen;
