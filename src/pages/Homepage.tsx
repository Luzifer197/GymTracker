import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';

export default function Homepage() {
  const handlePress = (action: string) => {
    Alert.alert('Aktion', `${action} wurde gewählt.`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>GymTracker</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => handlePress('Trainingspläne ansehen')}
      >
        <Text style={styles.buttonText}>Trainingspläne ansehen</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.createButton]}
        onPress={() => handlePress('Trainingsplan erstellen')}
      >
        <Text style={styles.buttonText}>Trainingsplan erstellen</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.editButton]}
        onPress={() => handlePress('Trainingsplan bearbeiten')}
      >
        <Text style={styles.buttonText}>Trainingsplan bearbeiten</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.deleteButton]}
        onPress={() => handlePress('Trainingsplan löschen')}
      >
        <Text style={styles.buttonText}>Trainingsplan löschen</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1B1B1D', // Graphit-Schwarz
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#F3F3F3', // heller, neutraler Kontrast
    marginBottom: 48,
    letterSpacing: 1,
  },
  button: {
    backgroundColor: '#2C2C2E',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: '#353538',
  },
  editButton: {
    backgroundColor: '#404043',
  },
  deleteButton: {
    backgroundColor: '#702B2B',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
