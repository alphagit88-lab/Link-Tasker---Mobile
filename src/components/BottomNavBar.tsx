import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { navigationRef } from '../navigation/navigationRef';

type NavItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Explore', icon: 'search-outline', route: 'Dashboard' },
  { label: 'My Tasks', icon: 'clipboard-outline', route: 'MyTasks' },
  { label: 'Messages', icon: 'chatbox-outline', route: 'Messages' },
  { label: 'Profile', icon: 'person-outline', route: 'Profile' },
];

interface BottomNavBarProps {
  activeRoute?: string;
}

const BottomNavBar: React.FC<BottomNavBarProps> = ({ activeRoute = 'Dashboard' }) => {
  return (
    <View style={styles.wrapper}>
      {NAV_ITEMS.map((item) => {
        const isActive = activeRoute === item.route;
        return (
          <TouchableOpacity
            key={item.route}
            style={styles.navItem}
            activeOpacity={0.7}
            onPress={() => {
              if (navigationRef.isReady()) {
                navigationRef.navigate(item.route as never);
              }
            }}
          >
            <View style={[styles.iconLabelWrapper, isActive && styles.iconLabelWrapperActive]}>
              <Ionicons
                name={item.icon}
                size={20}
                color={isActive ? '#ffe3a1' : '#d1c5ad'}
              />
              <Text style={[styles.label, isActive && styles.labelActive]}>
                {item.label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    backgroundColor: '#161616',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.27)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  iconLabelWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    width: '80%',
  },
  iconLabelWrapperActive: {
    backgroundColor: 'rgba(244, 196, 48, 0.14)',
  },
  label: {
    fontSize: 12,
    color: '#d1c5ad',
    fontWeight: '500',
  },
  labelActive: {
    color: '#ffe3a1',
    fontWeight: '600',
  },
});

export default BottomNavBar;
