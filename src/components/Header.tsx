import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';

const MenuIcon = () => (
  <View style={styles.menuIconContainer}>
    <View style={styles.menuBarFull} />
    <View style={styles.menuBarFull} />
    <View style={styles.menuBarShort} />
  </View>
);

interface HeaderProps {
  showAvatar?: boolean;
}

const Header: React.FC<HeaderProps> = ({ showAvatar = false }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [switchProfileOpen, setSwitchProfileOpen] = useState(false);
  const [switchProfileTab, setSwitchProfileTab] = useState<'provider' | 'worker'>('provider');
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { user, profiles, activeProfile, setActiveProfile, logout } = useAuth();

  const isHomeActive = route.name === 'Home';

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  // First profile is provider, rest are workers
  const providerProfile = profiles?.[0] || null;
  const workerProfiles = profiles?.slice(1) || [];
  const isWorkerActive = activeProfile && profiles.indexOf(activeProfile) > 0;

  const getProfileInitial = (name: string) => name ? name[0].toUpperCase() : '?';

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.headerLogo}>TaskerBuddy</Text>
        <View style={styles.headerActions}>
          {showAvatar && (
            <TouchableOpacity 
              style={styles.avatarCircle} 
              activeOpacity={0.7} 
              onPress={() => setAvatarMenuOpen(true)}
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.headerRight} activeOpacity={0.7} onPress={() => setMenuOpen(true)}>
            <MenuIcon />
          </TouchableOpacity>
        </View>
      </View>

      {/* Avatar Dropdown Modal */}
      <Modal visible={avatarMenuOpen} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.avatarModalOverlay} activeOpacity={1} onPress={() => setAvatarMenuOpen(false)}>
          <View style={styles.avatarWidgetContainer}>
            
            <TouchableOpacity 
              style={styles.avatarWidgetRow} 
              activeOpacity={0.7}
              onPress={() => {
                setAvatarMenuOpen(false);
                navigation.navigate('Profile');
              }}
            >
              <View style={styles.avatarWidgetIconCircle}>
                <Ionicons name="person" size={16} color="#F4C430" />
              </View>
              <Text style={styles.avatarWidgetText}>Profile</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.avatarWidgetRow}
              activeOpacity={0.7}
              onPress={() => {
                setAvatarMenuOpen(false);
                setSwitchProfileTab('provider');
                setSwitchProfileOpen(true);
              }}
            >
              <View style={styles.avatarWidgetIconCircle}>
                <Ionicons name="swap-horizontal" size={16} color="#F4C430" />
              </View>
              <Text style={styles.avatarWidgetText}>Switch Account</Text>
            </TouchableOpacity>

            <View style={styles.avatarWidgetDivider} />

            <TouchableOpacity 
              style={styles.avatarWidgetRow} 
              activeOpacity={0.7}
              onPress={async () => {
                setAvatarMenuOpen(false);
                await logout();
                navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
              }}
            >
              <View style={styles.avatarWidgetIconCircleRed}>
                <Ionicons name="log-out-outline" size={18} color="#FF6B6B" />
              </View>
              <Text style={styles.avatarWidgetTextRed}>Sign Out</Text>
            </TouchableOpacity>

          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Switch Profile Modal ───────────── */}
      <Modal visible={switchProfileOpen} transparent={true} animationType="fade">
        <View style={styles.switchModalOverlay}>
          <View style={styles.switchModalCard}>

            {/* Close Button */}
            <TouchableOpacity style={styles.switchModalClose} onPress={() => setSwitchProfileOpen(false)}>
              <Text style={styles.switchModalCloseText}>×</Text>
            </TouchableOpacity>

            {/* Title */}
            <Text style={styles.switchModalTitle}>Switch Profile</Text>
            <Text style={styles.switchModalSubtitle}>Choose the profile you want to continue with</Text>

            {/* Tab Switcher */}
            <View style={styles.switchTabRow}>
              <TouchableOpacity
                style={[styles.switchTab, switchProfileTab === 'provider' && styles.switchTabActive]}
                activeOpacity={0.8}
                onPress={() => setSwitchProfileTab('provider')}
              >
                <Ionicons
                  name="person"
                  size={14}
                  color={switchProfileTab === 'provider' ? '#131313' : '#9CA3AF'}
                  style={{ marginRight: 5 }}
                />
                <Text style={[styles.switchTabText, switchProfileTab === 'provider' && styles.switchTabTextActive]}>
                  Provider
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.switchTab, switchProfileTab === 'worker' && styles.switchTabActive]}
                activeOpacity={0.8}
                onPress={() => setSwitchProfileTab('worker')}
              >
                <Ionicons
                  name="happy-outline"
                  size={14}
                  color={switchProfileTab === 'worker' ? '#131313' : '#9CA3AF'}
                  style={{ marginRight: 3 }}
                />
                <Ionicons
                  name="construct-outline"
                  size={13}
                  color={switchProfileTab === 'worker' ? '#131313' : '#9CA3AF'}
                  style={{ marginRight: 5 }}
                />
                <Text style={[styles.switchTabText, switchProfileTab === 'worker' && styles.switchTabTextActive]}>
                  Worker
                </Text>
              </TouchableOpacity>
            </View>

            {/* Profile List */}
            <View style={styles.switchProfileList}>
              {switchProfileTab === 'provider' ? (
                // Provider profiles (first profile)
                providerProfile ? (
                  <TouchableOpacity
                    style={[styles.switchProfileItem, styles.switchProfileItemActive]}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActiveProfile(providerProfile);
                      setSwitchProfileOpen(false);
                      navigation.navigate('Dashboard');
                    }}
                  >
                    <View style={styles.switchProfileAvatar}>
                      <Text style={styles.switchProfileAvatarText}>
                        {getProfileInitial(providerProfile.profileName)}
                      </Text>
                    </View>
                    <View style={styles.switchProfileInfo}>
                      <Text style={styles.switchProfileName}>{providerProfile.profileName}</Text>
                      <Text style={styles.switchProfileRole}>ACTIVE PROVIDER</Text>
                    </View>
                    {activeProfile?.id === providerProfile.id ? (
                      <View style={styles.switchProfileActiveBadge}>
                        <Text style={styles.switchProfileActiveBadgeText}>Active</Text>
                      </View>
                    ) : (
                      <Ionicons name="arrow-forward" size={18} color="#9CA3AF" />
                    )}
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.switchEmptyText}>No provider profile found.</Text>
                )
              ) : (
                // Worker profiles (remaining profiles)
                workerProfiles.length > 0 ? (
                  workerProfiles.map((wp) => (
                    <TouchableOpacity
                      key={wp.id}
                      style={[styles.switchProfileItem, activeProfile?.id === wp.id && styles.switchProfileItemActive]}
                      activeOpacity={0.8}
                      onPress={() => {
                        setActiveProfile(wp);
                        setSwitchProfileOpen(false);
                        navigation.navigate('Dashboard');
                      }}
                    >
                      <View style={styles.switchProfileAvatar}>
                        <Text style={styles.switchProfileAvatarText}>
                          {getProfileInitial(wp.profileName)}
                        </Text>
                      </View>
                      <View style={styles.switchProfileInfo}>
                        <Text style={styles.switchProfileName}>{wp.profileName}</Text>
                        <Text style={styles.switchProfileRole}>WORKER PROFILE</Text>
                      </View>
                      {activeProfile?.id === wp.id ? (
                        <View style={styles.switchProfileActiveBadge}>
                          <Text style={styles.switchProfileActiveBadgeText}>Active</Text>
                        </View>
                      ) : (
                        <Ionicons name="arrow-forward" size={18} color="#9CA3AF" />
                      )}
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.switchEmptyText}>No worker profiles found.</Text>
                )
              )}
            </View>

            {/* Footer Buttons */}
            <TouchableOpacity
              style={styles.switchCancelBtn}
              activeOpacity={0.8}
              onPress={() => setSwitchProfileOpen(false)}
            >
              <Text style={styles.switchCancelText}>Cancel</Text>
            </TouchableOpacity>

            {switchProfileTab === 'worker' && (
              <TouchableOpacity
                style={styles.switchCreateWorkerBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setSwitchProfileOpen(false);
                  navigation.navigate('Signup');
                }}
              >
                <Text style={styles.switchCreateWorkerText}>+ Create Worker Profile</Text>
              </TouchableOpacity>
            )}

          </View>
        </View>
      </Modal>

      <Modal visible={menuOpen} transparent={true} animationType="fade">
        <SafeAreaView style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={[styles.header, styles.modalHeader]}>
            <Text style={styles.headerLogo}>TaskerBuddy</Text>
            <TouchableOpacity
              style={styles.closeButton}
              activeOpacity={0.7}
              onPress={() => setMenuOpen(false)}
            >
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Menu Items */}
          <View style={styles.menuContent}>
            <TouchableOpacity
              style={[styles.menuItem, isHomeActive && styles.menuItemSelected]}
              onPress={() => {
                setMenuOpen(false);
                if (!isHomeActive) navigation.navigate('Home');
              }}
            >
              <Text style={[styles.menuItemText, isHomeActive && styles.menuItemTextSelected]}>Home</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <Text style={styles.menuItemText}>My Jobs</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <Text style={styles.menuItemText}>Browse Workers</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <Text style={styles.menuItemText}>My Profile</Text>
            </TouchableOpacity>
          </View>

          {/* Footer (Sign In / Sign Out) */}
          <View style={styles.menuFooter}>
            <TouchableOpacity style={styles.postJobBtn}>
              <Text style={styles.postJobText}>+ Post a Job</Text>
            </TouchableOpacity>
            {user ? (
              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={async () => {
                  setMenuOpen(false);
                  await logout();
                  navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                }}
              >
                <Ionicons name="log-out-outline" size={20} color="#fb923c" style={{ marginRight: 10 }} />
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.signOutBtn]}
                onPress={() => {
                  setMenuOpen(false);
                  navigation.navigate('Login');
                }}
              >
                <Ionicons name="log-in-outline" size={20} color="#fb923c" style={{ marginRight: 10 }} />
                <Text style={[styles.signOutText]}>Sign In</Text>
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#131313',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(57,57,57,0.4)',
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLogo: {
    fontWeight: '800',
    fontSize: 20,
    color: '#F4C430',
    letterSpacing: 0.5,
    fontStyle: 'italic',
  },
  headerRight: {
    width: 41,
    height: 41,
    borderRadius: 7.5,
    borderWidth: 1,
    borderColor: 'rgba(57,57,57,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F4C430',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#131313',
  },
  menuIconContainer: {
    width: 16,
    height: 12,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  menuBarFull: {
    width: 16,
    height: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
  },
  menuBarShort: {
    width: 7,
    height: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },
  modalHeader: {
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  closeButton: {
    width: 41,
    height: 41,
    borderRadius: 20.5,
    backgroundColor: '#262626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    flex: 1,
  },
  menuItem: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    marginBottom: 8,
    borderRadius: 12,
  },
  menuItemSelected: {
    borderWidth: 1,
    borderColor: '#F4C430',
    backgroundColor: 'rgba(244, 196, 48, 0.08)',
  },
  menuItemText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  menuItemTextSelected: {
    color: '#F4C430',
  },
  switchProfileBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 50,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  switchProfileText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  menuFooter: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(57,57,57,0.3)',
    paddingTop: 20,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(124, 45, 18, 0.4)',
    borderRadius: 50,
    paddingVertical: 16,
    backgroundColor: 'rgba(67, 20, 7, 0.2)'
  },
  signOutText: {
    color: '#fb923c',
    fontSize: 16,
    fontWeight: '600',
  },
  postJobBtn: {
    backgroundColor: '#F4C430',
    borderRadius: 50,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  postJobText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '700',
  },
  
  // Avatar Widget Styles
  avatarModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingTop: 80,
    paddingRight: 24,
    alignItems: 'flex-end',
  },
  avatarWidgetContainer: {
    backgroundColor: '#0F100B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    width: 220,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  avatarWidgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  avatarWidgetIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.3)',
    backgroundColor: 'rgba(244,196,48,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarWidgetText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  avatarWidgetDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 8,
  },
  avatarWidgetIconCircleRed: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,107,107,0.3)',
    backgroundColor: 'rgba(255,107,107,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarWidgetTextRed: {
    color: '#FF6B6B',
    fontSize: 15,
    fontWeight: '600',
  },

  // ── Switch Profile Modal Styles ───────────────────────
  switchModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  switchModalCard: {
    backgroundColor: '#141510',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    position: 'relative',
  },
  switchModalClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2A2A20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchModalCloseText: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '300',
  },
  switchModalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  switchModalSubtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },

  // Tabs
  switchTabRow: {
    flexDirection: 'row',
    backgroundColor: '#1E1E17',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  switchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  switchTabActive: {
    backgroundColor: '#F4C430',
  },
  switchTabText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '600',
  },
  switchTabTextActive: {
    color: '#131313',
  },

  // Profile List
  switchProfileList: {
    marginBottom: 16,
    gap: 10,
  },
  switchProfileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E17',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  switchProfileItemActive: {
    borderColor: 'rgba(244,196,48,0.35)',
    backgroundColor: 'rgba(244,196,48,0.06)',
  },
  switchProfileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F4C430',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchProfileAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#131313',
  },
  switchProfileInfo: {
    flex: 1,
  },
  switchProfileName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  switchProfileRole: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  switchProfileActiveBadge: {
    backgroundColor: 'rgba(244,196,48,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244,196,48,0.4)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  switchProfileActiveBadgeText: {
    color: '#F4C430',
    fontSize: 11,
    fontWeight: '700',
  },
  switchEmptyText: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 20,
    fontStyle: 'italic',
  },

  // Footer Buttons
  switchCancelBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    marginBottom: 10,
  },
  switchCancelText: {
    color: '#D1D5DB',
    fontSize: 15,
    fontWeight: '600',
  },
  switchCreateWorkerBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F4C430',
    alignItems: 'center',
  },
  switchCreateWorkerText: {
    color: '#131313',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default Header;
