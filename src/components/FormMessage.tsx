import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FormMessageProps {
  type: 'error' | 'success';
  message: string;
}

const FormMessage: React.FC<FormMessageProps> = ({ type, message }) => {
  if (!message) return null;

  const isError = type === 'error';

  return (
    <View style={[styles.container, isError ? styles.errorContainer : styles.successContainer]}>
      <Ionicons
        name={isError ? "alert-circle" : "checkmark-circle"}
        size={20}
        color={isError ? "#ff6b6b" : "#60C8A4"}
      />
      <Text style={[styles.text, isError ? styles.errorText : styles.successText]}>
        {message}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 5,
    marginVertical: 15,
  },
  errorContainer: {
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderColor: '#ff6b6b',
  },
  successContainer: {
    backgroundColor: 'rgba(96, 200, 164, 0.1)',
    borderColor: '#60C8A4',
  },
  text: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: 'bold',
    flex: 1,
  },
  errorText: {
    color: '#ff6b6b',
  },
  successText: {
    color: '#60C8A4',
  },
});

export default FormMessage;
