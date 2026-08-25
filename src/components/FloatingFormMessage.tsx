import React, { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FloatingFormMessageProps {
  message: string | null;
  type: 'error' | 'success';
  onClose: () => void;
  duration?: number;
  overlay?: boolean;
}

const FloatingFormMessage: React.FC<FloatingFormMessageProps> = ({
  message,
  type,
  onClose,
  duration = 5000,
  overlay = false,
}) => {
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (message) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        closeMessage();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [message]);

  const closeMessage = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  if (!message) return null;

  const isError = type === 'error';
  const color = isError ? '#ef4444' : '#22c55e';
  const icon = isError ? 'close' : 'checkmark';

  const content = (
    <Animated.View style={[styles.container, { transform: [{ translateY }], opacity }]}>
      <TouchableOpacity activeOpacity={0.8} onPress={closeMessage}>
        <View style={[styles.box, { borderColor: color }]}>
          <Ionicons name={icon} size={18} color={color} style={styles.icon} />
          <Text style={[styles.text, { color }]}>{message}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  if (overlay) {
    return (
      <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={closeMessage}>
        <View style={styles.overlayRoot} pointerEvents="box-none">
          {content}
        </View>
      </Modal>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
  },
  container: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 9999,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131313',
    borderWidth: 1,
    borderRadius: 30,
    paddingVertical: 12,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  icon: {
    marginRight: 10,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    marginEnd: 10
  },
});

export default FloatingFormMessage;
