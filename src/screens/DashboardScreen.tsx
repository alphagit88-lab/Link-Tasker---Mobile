import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import BottomNavBar from '../components/BottomNavBar';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Category {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

interface Job {
  id: string;
  title: string;
  category: string;
  date: string;
  amount: string;
  status: 'PENDING' | 'ACTIVE' | 'DONE';
}

// ─── Static Data (replace with API later) ─────────────────────────────────────
const CATEGORIES: Category[] = [
  { id: '1', label: 'Home Services', icon: 'home-outline', color: '#F4C430' },
  { id: '2', label: 'Beauty & Wellness', icon: 'flower-outline', color: '#22C55E' },
  { id: '3', label: 'Automotive Services', icon: 'car-outline', color: '#EF4444' },
  { id: '4', label: 'Technology & IT', icon: 'laptop-outline', color: '#3B82F6' },
  { id: '5', label: 'Event & Party Services', icon: 'gift-outline', color: '#A855F7' },
  { id: '6', label: 'Educational Services', icon: 'school-outline', color: '#F97316' },
];

const RECENT_JOBS: Job[] = [
  { id: '1', title: 'Build Company Portfolio', category: 'Technology & IT', date: '30 May', amount: '$5000.00', status: 'PENDING' },
  { id: '2', title: 'Landscaping test task', category: 'Construction & Labour', date: '13 May', amount: '$50000.00', status: 'PENDING' },
  { id: '3', title: 'dfdsf', category: 'Construction & Labour', date: '30 Apr', amount: '$50000.00', status: 'PENDING' },
  { id: '4', title: 'drone testing', category: 'Event & Party Services', date: '30 Apr', amount: '$500.00', status: 'PENDING' },
];

// ─── Sub-components ────────────────────────────────────────────────────────────
const StatCard: React.FC<{ value: number | string; label: string; valueColor?: string }> = ({
  value, label, valueColor = '#FFFFFF',
}) => (
  <View style={styles.statCard}>
    <Text style={[styles.statValue, { color: valueColor }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const CategoryCard: React.FC<{ item: Category }> = ({ item }) => (
  <TouchableOpacity style={styles.categoryCard} activeOpacity={0.75}>
    <View style={[styles.categoryIconBg, { backgroundColor: item.color + '20' }]}>
      <Ionicons name={item.icon} size={24} color={item.color} />
    </View>
    <Text style={styles.categoryLabel}>{item.label}</Text>
  </TouchableOpacity>
);

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#F4C430',
  ACTIVE: '#22C55E',
  DONE: '#9CA3AF',
};

const JobCard: React.FC<{ job: Job }> = ({ job }) => (
  <TouchableOpacity style={styles.jobCard} activeOpacity={0.8}>
    <View style={styles.jobIcon}>
      <Ionicons name="document-text-outline" size={20} color="#9CA3AF" />
    </View>
    <View style={styles.jobInfo}>
      <Text style={styles.jobTitle} numberOfLines={1}>{job.title}</Text>
      <Text style={styles.jobMeta}>{job.category} • {job.date}</Text>
    </View>
    <View style={styles.jobRight}>
      <Text style={styles.jobAmount}>{job.amount}</Text>
      <View style={[styles.statusBadge, { borderColor: STATUS_COLORS[job.status] }]}>
        <Text style={[styles.statusText, { color: STATUS_COLORS[job.status] }]}>{job.status}</Text>
      </View>
    </View>
  </TouchableOpacity>
);

// ─── Main Screen ───────────────────────────────────────────────────────────────
const DashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const firstName = user?.name?.split(' ')[0] ?? 'User';

  return (
    <View style={styles.root}>
      <Header showAvatar={true} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Welcome Card ───────────────────────────────────────── */}
        <View style={styles.welcomeCard}>
          {/* Avatar + greeting */}
          <View style={styles.welcomeTop}>
            <View style={styles.welcomeAvatar}>
              <Text style={styles.welcomeAvatarText}>
                {user?.name ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase() : '?'}
              </Text>
            </View>
            <View>
              <Text style={styles.welcomeTitle}>Hello, {firstName}.</Text>
              <Text style={styles.welcomeSubtitle}>What do you need done today?</Text>
            </View>
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <StatCard value={7} label="TOTAL JOBS" />
            <StatCard value={5} label="ACTIVE" valueColor="#F4C430" />
            <StatCard value={2} label="DONE" valueColor="#22C55E" />
            <StatCard value={1} label="PENDING" valueColor="#FB923C" />
          </View>

          {/* Quick Actions */}
          <View style={styles.divider} />
          <Text style={styles.sectionLabelSmall}>QUICK ACTIONS</Text>
          <TouchableOpacity style={styles.quickActionBtn} activeOpacity={0.8}>
            <Ionicons name="briefcase-outline" size={16} color="#9CA3AF" />
            <Text style={styles.quickActionText}>View My Jobs</Text>
          </TouchableOpacity>
        </View>

        {/* ── Launch Section ─────────────────────────────────────── */}
        <Text style={styles.launchTitle}>Launch Your Request.</Text>
        <Text style={styles.launchSubtitle}>Search a category or pick one below to get started</Text>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color="#6B7280" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search task category..."
            placeholderTextColor="#6B7280"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <TouchableOpacity style={styles.startJobBtn} activeOpacity={0.85}>
          <Text style={styles.startJobText}>Start a Job</Text>
          <Ionicons name="arrow-forward" size={18} color="#000" />
        </TouchableOpacity>

        {/* ── Categories ─────────────────────────────────────────── */}
        <Text style={styles.sectionLabel}>POPULAR CATEGORIES</Text>
        <View style={styles.categoriesGrid}>
          {CATEGORIES.map((cat) => <CategoryCard key={cat.id} item={cat} />)}
        </View>

        {/* ── Recent Jobs ────────────────────────────────────────── */}
        <Text style={styles.sectionLabel}>RECENT JOBS</Text>
        <View style={styles.jobsList}>
          {RECENT_JOBS.map((job) => <JobCard key={job.id} job={job} />)}
        </View>

        {/* Bottom spacing for fixed bottom nav */}
        <View style={{ height: 72 }} />
      </ScrollView>

      <BottomNavBar activeRoute="Dashboard" />
    </View>
  );
};

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  // Welcome Card
  welcomeCard: {
    backgroundColor: '#1B1B1C',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.25)',
    marginBottom: 28,
  },
  welcomeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  welcomeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F4C430',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#131313',
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#242426',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'flex-start',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    marginTop: 2,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(57,57,57,0.3)',
    marginBottom: 14,
  },
  sectionLabelSmall: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#242426',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  quickActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },

  // Launch section
  launchTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#F4C430',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    marginBottom: 6,
  },
  launchSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B1B1C',
    borderRadius: 40,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.4)',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  startJobBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 40,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 28,
  },
  startJobText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },

  // Categories
  sectionLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 12,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 28,
  },
  categoryCard: {
    width: '30%',
    backgroundColor: '#1B1B1C',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.3)',
    gap: 8,
  },
  categoryIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },

  // Jobs
  jobsList: {
    gap: 10,
  },
  jobCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1B1B1C',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.3)',
    gap: 12,
  },
  jobIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#242426',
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
    fontSize: 12,
  },
  jobRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  jobAmount: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default DashboardScreen;
