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
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { user, logout } = useAuth();

  const isHomeActive = route.name === 'Home';

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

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
            
            <TouchableOpacity style={styles.avatarWidgetRow} activeOpacity={0.7}>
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
    paddingTop: 80, // Approximate height of header + padding
    paddingRight: 24,
    alignItems: 'flex-end',
  },
  avatarWidgetContainer: {
    backgroundColor: '#0F100B', // Very dark olive background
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
});

export default Header;

