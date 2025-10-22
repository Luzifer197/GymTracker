import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, Text, ScrollView, StyleSheet } from 'react-native';
import * as SQLite from 'expo-sqlite';
import AddWorkoutToPlan from './src/pages/addWorkoutToPlan';
import CustomAlert from './src/component/alert';

const db = SQLite.openDatabaseSync('gymtracker.db');

interface Plan {
  id: number;
  name: string;
}

export default function App() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [showAddPage, setShowAddPage] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    // Tabelle erstellen, falls sie noch nicht existiert
    db.execSync(`
      CREATE TABLE IF NOT EXISTS plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT
      );
    `);
    loadPlans();
  }, []);

  function loadPlans() {
    const result = db.getAllSync<Plan>('SELECT * FROM plans');
    console.log('Plans loaded:', result); // Debug
    setPlans(result);
  }

  function deletePlan(id: number) {
    db.runSync('DELETE FROM plans WHERE id = ?', [id]);
    loadPlans();
  }

  const showAlert = (message: string) => {
    setAlertMessage(message);
    setAlertVisible(true);
    setTimeout(() => setAlertVisible(false), 3000);
  };

  // Wenn AddWorkout geöffnet ist, zeige diese Seite stattdessen
  if (showAddPage) {
    return (
      <AddWorkoutToPlan
        onClose={() => {
          setShowAddPage(false);
          loadPlans();
        }}
      />
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <Text style={styles.title}>Trainingspläne</Text>

        {/* + Button */}
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddPage(true)}>
          <Text style={styles.addText}>＋</Text>
        </TouchableOpacity>

        {/* Liste der Pläne */}
        <View style={styles.scrollContainer}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {plans.length === 0 && (
              <Text style={styles.emptyText}>Noch keine Trainingspläne</Text>
            )}

            {plans.map((plan) => (
              <View key={plan.id} style={styles.planCard}>
                <Text style={styles.planText}>{plan.name}</Text>
                <View style={styles.iconArea}>
                  <TouchableOpacity onPress={() => deletePlan(plan.id)}>
                    <Text style={styles.icon}>🗑️</Text>
                  </TouchableOpacity>
                  {/* Optional: Edit Funktion später */}
                  <TouchableOpacity>
                    <Text style={styles.icon}>✏️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Custom Alert */}
      <CustomAlert
        visible={alertVisible}
        message={alertMessage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { 
    flex: 1, 
    backgroundColor: '#121212' 
  },
  container: { 
    flex: 1, 
    justifyContent: 'flex-start', // wichtig für Abstand vom Header
    alignItems: 'center', 
    paddingHorizontal: 20 
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '600',
    marginTop: '30%', // Abstand ganz oben
    marginBottom: 15,
  },
  addButton: {
    backgroundColor: '#333',
    borderRadius: 999, 
    width: 65,
    height: 65,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: 30,
    right: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  addText: { 
    color: '#fff', 
    fontSize: 36, 
    lineHeight: 36 
  },
  scrollContainer: { 
    width: '100%', 
    maxHeight: 240 
  },
  scrollContent: {
    paddingBottom: 10 
  },
  planCard: {
    backgroundColor: '#1e1e1e',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    marginVertical: 6,
    borderRadius: 10,
    width: '100%',
  },
  planText: { 
    color: '#fff', 
    fontSize: 16 
  },
  iconArea: { 
    flexDirection: 'row', 
    gap: 10 
  },
  icon: { 
    fontSize: 18 
  },
  emptyText: { 
    color: '#666', 
    textAlign: 'center', 
    marginTop: 10 
  },
});
