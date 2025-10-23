import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import * as SQLite from 'expo-sqlite';
import CustomAlert from '../component/alert';

const db = SQLite.openDatabaseSync('gymtracker.db');

export default function WorkoutDetail({ workout, onClose }: { workout: any, onClose: () => void }) {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onClose();
        return true;
      }
    );
    return () => backHandler.remove();
  }, []);

  const loadHistory = () => {
    const result = db.getAllSync(
      `SELECT * FROM workout_history WHERE workout_id = ? ORDER BY date DESC`,
      [workout.id]
    );
    setHistory(result);
  };

  const renderHistoryCard = (h: any, isLatest: boolean) => {
    const date = new Date(h.date);
    const formattedDate = `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
    const isKg = h.value.toString().includes('kg');
    const isTime = h.value.toString().includes('Sekunden') || h.value.toString().includes('Minuten');

    const label = isKg ? 'Gewicht' : isTime ? 'Zeit' : 'Wert';
    const valueDisplay = h.value;

    return (
      <View
        key={h.id || h.date}
        style={[styles.historyCard, isLatest ? styles.latestCard : styles.gridCard]}
      >
        <Text style={styles.historyLabel}>Datum:</Text>
        <Text style={styles.historyValue}>{formattedDate}</Text>
        <Text style={styles.historyLabel}>{label}:</Text>
        <Text style={styles.historyValue}>{valueDisplay}</Text>
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>{workout.name}</Text>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {history.length === 0 && (
          <Text style={styles.noHistory}>Keine bisherigen Einträge</Text>
        )}

        {history.map((h, index) =>
          renderHistoryCard(h, index === 0)
        )}
      </ScrollView>

      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Text style={styles.closeText}>Zurück</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#121212', padding: 20 },
  title: { 
    color: '#fff', 
    fontSize: 22, 
    fontWeight: '600', 
    marginTop: '30%', 
    marginBottom: 15, 
    textAlign: 'center' 
  },
  scrollContent: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'center', 
    gap: 10,
    paddingBottom: 25 + 15, // Button bottom + 15px Abstand
  },
  noHistory: { color: '#ccc', textAlign: 'center', marginTop: 10 },

  historyCard: {
    backgroundColor: '#1e1e1e',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  latestCard: {
    width: '100%',
    padding: 20,
    alignSelf: 'center',
  },
  gridCard: {
    width: '47%',
    padding: 15,
    alignSelf: 'center',
  },

  historyLabel: { color: '#999', fontSize: 12, marginTop: 5 },
  historyValue: { color: '#fff', fontSize: 16, fontWeight: '600' },

  closeButton: { 
    position: 'absolute',
    bottom: '25%',
    alignSelf: 'center',
    backgroundColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 10,
  },
  closeText: { color: '#fff', fontSize: 16 },
});
