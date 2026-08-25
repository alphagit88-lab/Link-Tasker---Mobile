import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Header from '../components/Header';
import FloatingFormMessage from '../components/FloatingFormMessage';
import { api } from '../config/api';
import { ENDPOINTS } from '../config/endpoints';
import { useAuth } from '../contexts/AuthContext';

interface EarningItem {
  taskId: number;
  jobTitle: string;
  client: string;
  amount: number;
  status: string;
  date: string;
}

interface EarningsData {
  items: EarningItem[];
  totalCount: number;
  totalEarned: number;
  pendingEarnings: number;
}

const PAGE_SIZE = 6;

const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

const formatDate = (dateStr: string) => {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'paid':
    case 'completed':
      return '#4ADE80';
    case 'pending':
      return '#fb923c';
    case 'cancelled':
      return '#EF4444';
    default:
      return '#9CA3AF';
  }
};

const getStatusLabel = (status: string) => {
  switch (status.toLowerCase()) {
    case 'paid': return 'PAID';
    case 'pending': return 'PENDING';
    case 'completed': return 'COMPLETED';
    case 'cancelled': return 'CANCELLED';
    default: return status.toUpperCase();
  }
};

const EarningsScreen: React.FC = () => {
  const { activeProfile } = useAuth();
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<EarningsData | null>(null);
  const [pageNumber, setPageNumber] = useState(1);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastType(type);
    setToastMessage(message);
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / PAGE_SIZE)) : 1;

  const fetchEarnings = useCallback(async () => {
    if (!activeProfile?.id) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('profileId', String(activeProfile.id));
      params.append('pageNumber', String(pageNumber));
      params.append('pageSize', String(PAGE_SIZE));

      const res = await api.get<EarningsData>(
        `${ENDPOINTS.TASK.EARNINGS}?${params.toString()}`
      );

      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (error) {
      console.error('Error fetching earnings:', error);
      showToast('Failed to load earnings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeProfile?.id, pageNumber]);

  useFocusEffect(
    useCallback(() => {
      fetchEarnings();
    }, [fetchEarnings])
  );

  // availableBalance = totalEarned minus pending (only confirmed paid-out amounts)
  const availableBalance = data ? data.totalEarned : 0;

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
            {/* ── Header ───────────────────────────── */}
            <View style={styles.topWrapper}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.mainTitle}>YourEarnings.</Text>
                <Text style={styles.subTitle}>Track income &amp; withdraw funds</Text>
              </View>

              {/* ── Balance Card ─────────────────── */}
              <View style={styles.balanceCard}>
                <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
                <Text style={styles.balanceAmount}>{formatCurrency(availableBalance)}</Text>
                <TouchableOpacity
                  style={styles.withdrawBtn}
                  activeOpacity={0.85}
                  onPress={() => showToast('Withdraw feature coming soon.', 'error')}
                >
                  <Text style={styles.withdrawBtnText}>Withdraw Funds →</Text>
                </TouchableOpacity>
              </View>

              {/* ── Stats Row ────────────────────── */}
              <View style={styles.statsRow}>
                <View style={styles.statChip}>
                  <Text style={styles.statChipLabel}>Total Earned</Text>
                  <Text style={[styles.statChipValue, { color: '#4ADE80' }]}>
                    {formatCurrency(data?.totalEarned ?? 0)}
                  </Text>
                </View>
                <View style={[styles.statChip, styles.statChipPending]}>
                  <Text style={styles.statChipLabel}>Pending</Text>
                  <Text style={[styles.statChipValue, { color: '#fb923c' }]}>
                    {formatCurrency(data?.pendingEarnings ?? 0)}
                  </Text>
                </View>
              </View>
            </View>

            {/* ── Transaction History ──────────────── */}
            <View style={styles.bottomWrapper}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Transaction History</Text>
                {data && (
                  <View style={styles.countBubble}>
                    <Text style={styles.countBubbleText}>{data.totalCount} transactions</Text>
                  </View>
                )}
              </View>

              {loading ? (
                <ActivityIndicator size="large" color="#F4C430" style={{ marginTop: 40 }} />
              ) : !data || data.items.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconBox}>
                    <Ionicons name="cash-outline" size={40} color="#6B7280" />
                  </View>
                  <Text style={styles.emptyTitle}>No earnings yet</Text>
                  <Text style={styles.emptySubtitle}>
                    Complete tasks and claim payments to see{'\n'}your earnings history.
                  </Text>
                  <TouchableOpacity
                    style={styles.emptyBrowseBtn}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('BrowseJobs')}
                  >
                    <Text style={styles.emptyBrowseBtnText}>Browse Jobs →</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.transactionList}>
                  {data.items.map((item) => {
                    const statusColor = getStatusColor(item.status);
                    return (
                      <View key={`${item.taskId}-${item.date}`} style={styles.transactionCard}>
                        <View style={styles.transactionLeft}>
                          <View style={styles.transactionIconBox}>
                            <Ionicons name="briefcase-outline" size={18} color="#F4C430" />
                          </View>
                          <View style={styles.transactionInfo}>
                            <Text style={styles.transactionTitle} numberOfLines={1}>
                              {item.jobTitle}
                            </Text>
                            <View style={styles.transactionClientRow}>
                              <Ionicons name="person-outline" size={11} color="#6B7280" />
                              <Text style={styles.transactionClient}>{item.client}</Text>
                            </View>
                            <Text style={styles.transactionDate}>{formatDate(item.date)}</Text>
                          </View>
                        </View>
                        <View style={styles.transactionRight}>
                          <Text style={styles.transactionAmount}>{formatCurrency(item.amount)}</Text>
                          <View style={[styles.statusPill, { borderColor: statusColor }]}>
                            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                            <Text style={[styles.statusPillText, { color: statusColor }]}>
                              {getStatusLabel(item.status)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              {/* ── Pagination ───────────────────── */}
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
                    <Text style={[styles.paginationNavText, pageNumber === totalPages && styles.paginationNavTextDisabled]}>
                      {'›'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.paginationBtn, pageNumber === totalPages && styles.paginationBtnDisabled]}
                    disabled={pageNumber === totalPages}
                    onPress={() => setPageNumber(totalPages)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.paginationNavText, pageNumber === totalPages && styles.paginationNavTextDisabled]}>
                      {'»'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </ImageBackground>
      </ScrollView>

      <FloatingFormMessage
        message={toastMessage}
        type={toastType}
        onClose={() => setToastMessage(null)}
        overlay={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  bgImage: { minHeight: '100%' },
  bgTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,5,0.82)',
  },
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1 },

  mainCard: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#080e06f6',
    borderWidth: 1,
    borderColor: '#ffffff1a',
  },

  // ── Top section ──────────────────────────────
  topWrapper: {
    backgroundColor: '#ebbd2d1a',
    padding: 20,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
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
    flexShrink: 1,
  },

  // ── Balance card ─────────────────────────────
  balanceCard: {
    backgroundColor: 'rgba(244,196,48,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.20)',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 11,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#9CA3AF',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 44,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#F4C430',
    marginBottom: 16,
  },
  withdrawBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 100,
    paddingVertical: 13,
    width: '100%',
    alignItems: 'center',
  },
  withdrawBtnText: {
    color: '#131313',
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
  },

  // ── Stats row ─────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statChip: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(74,222,128,0.20)',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  statChipPending: {
    borderColor: 'rgba(251,146,60,0.20)',
    backgroundColor: 'rgba(251,146,60,0.04)',
  },
  statChipLabel: {
    fontSize: 11,
    fontFamily: 'LeagueSpartan_600SemiBold',
    color: '#6B7280',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  statChipValue: {
    fontSize: 22,
    fontFamily: 'LeagueSpartan_700Bold',
  },

  // ── Bottom section ────────────────────────────
  bottomWrapper: {
    backgroundColor: '#ffffff1a',
    padding: 20,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: 'rgba(244,196,48,0.10)',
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
  },
  countBubbleText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'LeagueSpartan_500Medium',
  },

  // ── Empty state ───────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'LeagueSpartan_400Regular',
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyBrowseBtn: {
    backgroundColor: '#F4C430',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 100,
    marginTop: 24,
  },
  emptyBrowseBtnText: {
    color: '#131313',
    fontFamily: 'LeagueSpartan_700Bold',
    fontSize: 15,
  },

  // ── Transaction list ──────────────────────────
  transactionList: { gap: 12 },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 14,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  transactionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(244,196,48,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: { flex: 1 },
  transactionTitle: {
    fontSize: 15,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#FFFFFF',
    marginBottom: 3,
  },
  transactionClientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  transactionClient: {
    fontSize: 12,
    fontFamily: 'LeagueSpartan_400Regular',
    color: '#9CA3AF',
  },
  transactionDate: {
    fontSize: 11,
    fontFamily: 'LeagueSpartan_400Regular',
    color: '#6B7280',
  },
  transactionRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  transactionAmount: {
    fontSize: 17,
    fontFamily: 'LeagueSpartan_700Bold',
    color: '#F4C430',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: {
    fontSize: 10,
    fontFamily: 'LeagueSpartan_700Bold',
    letterSpacing: 0.5,
  },

  // ── Pagination ────────────────────────────────
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    gap: 6,
    flexWrap: 'wrap',
  },
  paginationBtn: {
    minWidth: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 8,
  },
  paginationBtnDisabled: { opacity: 0.35 },
  paginationNavText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  paginationNavTextDisabled: { color: '#4B5563' },
  paginationPageNumber: { minWidth: 36 },
  paginationPageNumberActive: {
    backgroundColor: '#F4C430',
    borderColor: '#F4C430',
  },
  paginationPageText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'LeagueSpartan_600SemiBold',
  },
  paginationPageTextActive: { color: '#131313' },
});

export default EarningsScreen;
