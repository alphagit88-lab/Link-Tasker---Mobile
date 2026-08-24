import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';

const themeColors = {
  primary: '#F4C430',
  dark: '#0E0E0E',
};

const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const { user, activeProfile } = useAuth();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#131313" />

      {/* --- HEADER --- */}
      <Header />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* --- HERO SECTION --- */}
        <View style={styles.heroSection}>
          <View style={styles.heroBadge}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadgeText}>Bridging Communities Through Service</Text>
          </View>

          <Text style={styles.heroTitle}>
            Daily Tasks,{'\n'}
            <Text style={styles.heroTitleAccent}>Accelerated.</Text>
          </Text>

          <Text style={styles.heroSubtitle}>
            Connect with local experts to tackle your to-do list, or put your skills to work and earn on your own terms.
          </Text>

          <TouchableOpacity
            style={styles.heroPrimaryBtn}
            onPress={() => {
              if (user) {
                if (activeProfile?.profileCategory?.toLowerCase() === 'tasker') {
                  navigation.navigate('Login', { fromPostJob: true as never });
                } else {
                  navigation.navigate('PostJob' as never);
                }
              } else {
                navigation.navigate('Login', { fromPostJob: true as never });
              }
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.heroPrimaryBtnText}>Post a Job</Text>
            <Ionicons name="arrow-forward" size={18} color="#000000" style={{ marginLeft: 8 }} />
          </TouchableOpacity>

          {user ? (
            <TouchableOpacity
              style={styles.heroSecondaryBtn}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Dashboard')}
            >
              <Text style={styles.heroSecondaryBtnText}>Dashboard</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.heroSecondaryBtn} activeOpacity={0.85} onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.heroSecondaryBtnText}>Join Our Team</Text>
            </TouchableOpacity>
          )}

          <View style={styles.trustBadgesRow}>
            <View style={styles.trustBadgeItem}>
              <Ionicons name="checkmark-circle" size={13} color={themeColors.primary} />
              <Text style={styles.trustBadgeText}>No card required</Text>
            </View>
            <View style={styles.trustBadgeDot} />
            <View style={styles.trustBadgeItem}>
              <Ionicons name="checkmark-circle" size={13} color={themeColors.primary} />
              <Text style={styles.trustBadgeText}>10-day free trial</Text>
            </View>
            <View style={styles.trustBadgeDot} />
            <View style={styles.trustBadgeItem}>
              <Ionicons name="checkmark-circle" size={13} color={themeColors.primary} />
              <Text style={styles.trustBadgeText}>Cancel anytime</Text>
            </View>
          </View>
        </View>

        {/* --- APP PREVIEW MOCKUP --- */}
        <View style={styles.mockupContainer}>
          <View style={styles.mockupPhone}>
            <View style={styles.mockupWorkerArea}>
              <Image
                source={require('../assets/img1.png')}
                style={styles.mockupWorkerImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.mockupDotsContainer}>
              <View style={styles.mockupDotActive} />
              <View style={styles.mockupDot} />
              <View style={styles.mockupDot} />
              <View style={styles.mockupDot} />
              <View style={styles.mockupDot} />
            </View>

            <View style={styles.floatingLeftCard}>
              <Text style={styles.floatingLeftCardValue}>13k+</Text>
              <Text style={styles.floatingLeftCardLabel}>PROJECTS COMPLETED</Text>
              <View style={styles.progressBarTrack}>
                <View style={styles.progressBarFill} />
              </View>
            </View>

            <View style={styles.floatingRightCard}>
              <Ionicons name="people-circle-outline" size={42} color={themeColors.primary} />
              <Text style={styles.floatingRightCardText}>connected.</Text>
            </View>
          </View>
        </View>

        {/* --- BRIDGING SECTION --- */}
        <View style={styles.bridgingSection}>
          <Text style={styles.bridgingTitle}>
            Bridging <Text style={styles.bridgingTitleAccent}>Communities{'\n'}Through Service.</Text>
          </Text>
          <Text style={styles.bridgingSubtitle}>
            We connect local experts with people needing tasks done, creating a seamless, trusted marketplace.
          </Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>13k+</Text>
              <Text style={styles.statBoxLabel}>Tasks{'\n'}Completed</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>120+</Text>
              <Text style={styles.statBoxLabel}>Verified{'\n'}Taskers</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>98%</Text>
              <Text style={styles.statBoxLabel}>Customer{'\n'}Satisfactions</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>24/7</Text>
              <Text style={styles.statBoxLabel}>Support{'\n'}Available</Text>
            </View>
          </View>
        </View>

        {/* --- FASTEST WAY CARD --- */}
        <View style={styles.fastestCard}>
          <Text style={styles.fastestQuoteIcon}>"</Text>
          <Text style={styles.fastestTitle}>
            The fastest way to finish{'\n'}my chores.
          </Text>
          <View style={styles.fastestRatingRow}>
            <View style={styles.ratingBlock}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={styles.ratingValue}>4.9</Text>
                <Ionicons name="star-outline" size={16} color={themeColors.primary} />
              </View>
              <Text style={styles.ratingLabel}>AVERAGE RATING</Text>
            </View>
            <View style={styles.ratingDivider} />
            <View style={styles.ratingBlock}>
              <Text style={styles.ratingValue}>98%</Text>
              <Text style={styles.ratingLabel}>SATISFACTION RATE</Text>
            </View>
          </View>
        </View>

        {/* --- QUALITY HELP SECTION --- */}
        <View style={styles.qualitySection}>
          <View style={[styles.sectionLabelRow, { justifyContent: 'center' }]}>
            <Text style={styles.sectionLabelText}>NEED A HAND?</Text>
          </View>
          <Text style={[styles.qualityTitle, { textAlign: 'center' }]}>Quality Help, Right Now</Text>
          <Text style={[styles.qualitySubtitle, { textAlign: 'center' }]}>
            Stop searching through messy directories.{'\n'}Post your task, set your price, and let the best{'\n'}local pros come to you.
          </Text>

          <View style={styles.qualityCard}>
            <Text style={styles.qualityCardWatermark}>01</Text>
            <View style={styles.qualityCardIconWrap}>
              <Ionicons name="chatbox-outline" size={22} color={themeColors.primary} />
            </View>
            <Text style={styles.qualityCardTitle}>TaskerBuddy</Text>
            <Text style={styles.qualityCardDesc}>
              Post any task and receive competitive offers from skilled professionals in minutes.
            </Text>
            <View style={styles.qualityCardWorker}>
              <Image source={require('../assets/img1.png')} style={styles.qualityCardWorkerImage} resizeMode="contain" />
            </View>
          </View>

          <View style={[styles.qualityCard, { backgroundColor: '#131313' }]}>
            <Text style={styles.qualityCardWatermark}>02</Text>
            <View style={[styles.qualityCardIconWrap, { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' }]}>
              <Ionicons name="cash-outline" size={22} color="#60C8A4" />
            </View>
            <Text style={styles.qualityCardTitle}>Ready to Earn?</Text>
            <Text style={styles.qualityCardDesc}>
              Find flexible work opportunities in your area and grow your local service business.
            </Text>
            <View style={styles.qualityCardWorker}>
              <Image source={require('../assets/img2.png')} style={styles.qualityCardWorkerImage} resizeMode="contain" />
            </View>
          </View>
        </View>

        {/* --- TRUST SECTION --- */}
        <View style={styles.trustSection}>
          <View style={styles.sectionLabelRow}>
            <View style={styles.sectionDot} />
            <Text style={styles.sectionLabelText}>THE LINEUP EDGE</Text>
          </View>
          <Text style={styles.trustTitle}>
            Trusted, <Text style={styles.trustTitleItalic}>Secure</Text>, and{'\n'}Local
          </Text>
          <Text style={styles.trustSectionSubtitle}>
            Experience a marketplace built on transparency, safety, and high-quality service for everyone.
          </Text>
          <View style={styles.trustItemCard}>
            <View style={styles.trustItemIcon}>
              <Ionicons name="shield-checkmark-outline" size={22} color={themeColors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustItemTitle}>Strict Verification</Text>
              <Text style={styles.trustItemDesc}>Every member undergoes a rigorous identity and background check.</Text>
            </View>
          </View>
          <View style={styles.trustItemCard}>
            <View style={styles.trustItemIcon}>
              <Ionicons name="lock-closed-outline" size={22} color={themeColors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustItemTitle}>Secure Payments</Text>
              <Text style={styles.trustItemDesc}>Our escrow system ensures your money is always protected.</Text>
            </View>
          </View>
          <View style={styles.trustItemCard}>
            <View style={styles.trustItemIcon}>
              <Ionicons name="umbrella-outline" size={22} color={themeColors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.trustItemTitle}>Insurance Covered</Text>
              <Text style={styles.trustItemDesc}>Enjoy peace of mind with our comprehensive task insurance.</Text>
            </View>
          </View>
        </View>

        {/* --- TESTIMONIAL --- */}
        <View style={styles.testimonialCard}>
          <Text style={styles.testimonialQuote}>
            "Reliable help is{'\n'}finally just a few{'\n'}clicks away."
          </Text>
          <View style={styles.testimonialInnerCard}>
            <View style={styles.testimonialAvatar}>
              <Text style={styles.testimonialAvatarText}>SJ</Text>
            </View>
            <Text style={styles.testimonialName}>Stefan Jong</Text>
            <Text style={styles.testimonialRole}>Local user</Text>
            <View style={styles.testimonialStars}>
              {[1, 2, 3, 4, 5].map(i => (
                <Ionicons key={i} name="star" size={16} color={themeColors.primary} />
              ))}
            </View>
          </View>
          <View style={styles.satisfactionBadge}>
            <Text style={styles.satisfactionValue}>95%</Text>
            <Text style={styles.satisfactionLabel}>Customer satisfaction</Text>
          </View>
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>

      {/* --- BOTTOM TAB BAR --- */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bottomBarGold}
          onPress={() => {
            if (user) {
              if (activeProfile?.profileCategory?.toLowerCase() === 'tasker') {
                navigation.navigate('Login', { fromPostJob: true as never });
              } else {
                navigation.navigate('PostJob' as never);
              }
            } else {
              navigation.navigate('Login', { fromPostJob: true as never });
            }
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.bottomBarGoldText}>Post a Job</Text>
        </TouchableOpacity>
        {user ? (
          <TouchableOpacity
            style={styles.bottomBarDark}
            onPress={() => navigation.navigate('Dashboard')}
            activeOpacity={0.85}
          >
            <Text style={styles.bottomBarDarkText}>Dashboard</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.bottomBarDark} activeOpacity={0.85} onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.bottomBarDarkText}>Join Team</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0E0E0E' },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 0 },
  heroSection: { paddingHorizontal: 24, paddingTop: 40, paddingBottom: 32, alignItems: 'center' },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20,
    backgroundColor: 'rgba(244,196,48,0.08)', paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 50, borderWidth: 1, borderColor: 'rgba(244,196,48,0.18)',
  },
  heroBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#F4C430' },
  heroBadgeText: { fontSize: 11, color: '#F4C430', letterSpacing: 0.3 },
  heroTitle: { fontWeight: '800', fontSize: 40, color: '#FFFFFF', lineHeight: 48, marginBottom: 16, textAlign: 'center' },
  heroTitleAccent: { color: '#F4C430', fontStyle: 'italic' },
  heroSubtitle: { fontSize: 15, color: '#979897', lineHeight: 24, marginBottom: 28, textAlign: 'center' },
  heroPrimaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F4C430', borderRadius: 50, paddingVertical: 17, paddingHorizontal: 32, marginBottom: 14,
    width: '100%', maxWidth: 280,
  },
  heroPrimaryBtnText: { fontWeight: '700', fontSize: 16, color: '#000000' },
  heroSecondaryBtn: {
    alignItems: 'center', justifyContent: 'center', borderRadius: 50,
    paddingVertical: 16, paddingHorizontal: 32, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', marginBottom: 24,
    width: '100%', maxWidth: 280,
  },
  heroSecondaryBtnText: { fontWeight: '600', fontSize: 16, color: '#FFFFFF' },
  trustBadgesRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 8 },
  trustBadgeItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustBadgeText: { fontSize: 12, color: '#979897' },
  trustBadgeDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#555' },
  mockupContainer: { alignItems: 'center', paddingHorizontal: 32, paddingBottom: 40 },
  mockupPhone: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#161616',
    borderRadius: 32,
    padding: 24,
    position: 'relative',
  },
  mockupWorkerArea: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#202230',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  mockupWorkerImage: { width: '100%', height: '100%' },
  mockupDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  mockupDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(244,196,48,0.3)' },
  mockupDotActive: { width: 4, height: 4, borderRadius: 2, backgroundColor: themeColors.primary },
  floatingLeftCard: {
    position: 'absolute',
    bottom: 40,
    left: -15,
    backgroundColor: '#262626',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  floatingLeftCardValue: {
    fontWeight: '800',
    fontSize: 24,
    color: themeColors.primary,
    marginBottom: 6,
    textAlign: 'center',
  },
  floatingLeftCardLabel: {
    fontWeight: '700',
    fontSize: 10,
    color: '#979897',
    letterSpacing: 0.5,
    marginBottom: 16,
    textAlign: 'center',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    width: '100%',
  },
  progressBarFill: {
    height: 6,
    backgroundColor: themeColors.primary,
    borderRadius: 3,
    width: '75%',
  },
  floatingRightCard: {
    position: 'absolute',
    bottom: 60,
    right: -10,
    backgroundColor: '#262626',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    width: 140,
    height: 120,
  },
  floatingRightCardText: {
    fontSize: 13,
    color: '#979897',
    marginTop: 12,
  },
  bridgingSection: { paddingHorizontal: 24, paddingVertical: 40 },
  bridgingTitle: { fontWeight: '800', fontSize: 27, color: '#FFFFFF', lineHeight: 35, marginBottom: 14 },
  bridgingTitleAccent: { color: '#F4C430' },
  bridgingSubtitle: { fontSize: 14, color: '#979897', lineHeight: 22, marginBottom: 28 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statBox: { flex: 1, minWidth: '44%', backgroundColor: '#1A1A1A', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: 'rgba(78,70,52,0.3)' },
  statBoxValue: { fontWeight: '800', fontSize: 28, color: '#F4C430', marginBottom: 4 },
  statBoxLabel: { fontSize: 12, color: '#979897', lineHeight: 17 },
  fastestCard: { marginHorizontal: 24, marginBottom: 40, backgroundColor: '#1A1A1A', borderRadius: 24, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(78,70,52,0.3)' },
  fastestQuoteIcon: { fontWeight: '800', fontSize: 48, color: '#F4C430', marginBottom: 8, lineHeight: 48 },
  fastestTitle: { fontWeight: '700', fontSize: 20, color: '#FFFFFF', textAlign: 'center', lineHeight: 28, marginBottom: 24 },
  fastestRatingRow: { flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'space-around' },
  ratingBlock: { alignItems: 'center', flex: 1 },
  ratingValue: { fontWeight: '800', fontSize: 32, color: '#FFFFFF', marginBottom: 2 },
  ratingLabel: { fontWeight: '500', fontSize: 10, color: '#666', letterSpacing: 0.5, textAlign: 'center', marginTop: 6 },
  ratingDivider: { width: 1, height: 50, backgroundColor: 'rgba(78,70,52,0.4)' },
  qualitySection: { paddingHorizontal: 24, paddingBottom: 40, borderTopWidth: 1, borderTopColor: 'rgba(57,57,57,0.3)', paddingTop: 36 },
  sectionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#F4C430' },
  sectionLabelText: { fontWeight: '500', fontSize: 11, color: '#F4C430', letterSpacing: 1.3 },
  qualityTitle: { fontWeight: '800', fontSize: 26, color: '#FFFFFF', lineHeight: 33, marginBottom: 12 },
  qualitySubtitle: { fontSize: 14, color: '#979897', lineHeight: 22, marginBottom: 24 },
  qualityCard: { backgroundColor: '#1A1A1A', borderRadius: 24, padding: 24, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(78,70,52,0.3)', overflow: 'hidden' },
  qualityCardIconWrap: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(244,196,48,0.12)', justifyContent: 'center', alignItems: 'center', marginBottom: 14, borderWidth: 1, borderColor: 'rgba(244,196,48,0.2)' },
  qualityCardTitle: { fontWeight: '700', fontSize: 18, color: '#FFFFFF', marginBottom: 8 },
  qualityCardDesc: { fontSize: 14, color: '#979897', lineHeight: 21, marginBottom: 20 },
  qualityCardWatermark: { position: 'absolute', top: -5, right: 20, fontSize: 90, color: 'rgba(255,255,255,0.03)' },
  qualityCardWorker: { marginTop: 10, overflow: 'hidden', aspectRatio: 1, width: '100%' },
  qualityCardWorkerImage: { width: '100%', height: '100%' },
  trustSection: { paddingHorizontal: 24, paddingBottom: 40, borderTopWidth: 1, borderTopColor: 'rgba(57,57,57,0.3)', paddingTop: 36 },
  trustTitle: { fontWeight: '800', fontSize: 28, color: '#FFFFFF', lineHeight: 36, marginBottom: 12 },
  trustTitleItalic: { color: '#F4C430', fontStyle: 'italic' },
  trustSectionSubtitle: { fontSize: 14, color: '#979897', lineHeight: 22, marginBottom: 24 },
  trustItemCard: { flexDirection: 'row', backgroundColor: '#1A1A1A', borderRadius: 18, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(78,70,52,0.3)', gap: 16, alignItems: 'flex-start' },
  trustItemIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(244,196,48,0.12)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(244,196,48,0.2)' },
  trustItemTitle: { fontWeight: '700', fontSize: 15, color: '#FFFFFF', marginBottom: 4 },
  trustItemDesc: { fontSize: 13, color: '#979897', lineHeight: 19 },
  testimonialCard: { marginHorizontal: 24, marginBottom: 12, backgroundColor: '#1B4D30', borderRadius: 24, padding: 24, paddingTop: 36 },
  testimonialQuote: { fontWeight: '700', fontSize: 26, color: '#FFFFFF', lineHeight: 34, marginBottom: 24 },
  testimonialInnerCard: { backgroundColor: '#113A22', borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 16 },
  testimonialAvatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#F4C430', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  testimonialAvatarText: { fontWeight: '700', fontSize: 24, color: '#000000' },
  testimonialName: { fontWeight: '700', fontSize: 18, color: '#FFFFFF', marginBottom: 4 },
  testimonialRole: { fontSize: 12, color: '#9EBAA9', marginBottom: 12 },
  testimonialStars: { flexDirection: 'row', gap: 4 },
  satisfactionBadge: { backgroundColor: '#F4C430', borderRadius: 16, padding: 24 },
  satisfactionValue: { fontSize: 32, color: '#000000', marginBottom: 4 },
  satisfactionLabel: { fontWeight: '700', fontSize: 12, color: '#4E3E0C', textTransform: 'uppercase' },
  bottomBar: { flexDirection: 'row', position: 'absolute', bottom: 0, left: 0, right: 0, height: 72, backgroundColor: '#0E0E0E', paddingHorizontal: 16, paddingVertical: 10, gap: 10, borderTopWidth: 1, borderTopColor: 'rgba(57,57,57,0.3)' },
  bottomBarGold: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4C430', borderRadius: 50 },
  bottomBarGoldText: { fontWeight: '700', fontSize: 16, color: '#000000' },
  bottomBarDark: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A1A1A', borderRadius: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  bottomBarDarkText: { fontWeight: '700', fontSize: 16, color: '#FFFFFF' },
});

export default HomeScreen;

