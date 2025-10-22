import React, { useEffect, useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, ScrollView, StyleSheet, KeyboardAvoidingView } from 'react-native';
import * as SQLite from 'expo-sqlite';

// Datenbank öffnen
const db = SQLite.openDatabaseSync('gymtracker.db');

interface Plan {
  id: number;
  name: string;
}

export default function Homepage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [newPlan, setNewPlan] = useState('');

  useEffect(() => {
    // Tabelle erstellen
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
    setPlans(result);
  }

  function addPlan() {
    if (!newPlan.trim()) return;
    db.runSync('INSERT INTO plans (name) VALUES (?)', [newPlan.trim()]);
    setNewPlan('');
    loadPlans();
  }

  function deletePlan(id: number) {
    db.runSync('DELETE FROM plans WHERE id = ?', [id]);
    loadPlans();
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.wrapper}>
      <View style={styles.container}>
        {/* Eingabefeld + Hinzufügen */}
        <View style={styles.addSection}>
          <TextInput
            style={styles.input}
            placeholder="Trainingsplan hinzufügen..."
            placeholderTextColor="#888"
            value={newPlan}
            onChangeText={setNewPlan}
          />
          <TouchableOpacity style={styles.addButton} onPress={addPlan}>
            <Text style={styles.addText}>＋</Text>
          </TouchableOpacity>
        </View>

        {/* Scrollbarer Bereich für bis zu 3 Pläne */}
        <View style={styles.scrollContainer}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {plans.map((plan) => (
              <View key={plan.id} style={styles.planCard}>
                <Text style={styles.planText}>{plan.name}</Text>
                <View style={styles.iconArea}>
                  <TouchableOpacity onPress={() => deletePlan(plan.id)}>
                    <Text style={styles.icon}>🗑️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <Text style={styles.icon}>✏️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#121212',
  },
  container: {
    flex: 1,
    justifyContent: 'center', // Mittig statt oben!
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  addSection: {
    flexDirection: 'row',
    marginBottom: 20,
    width: '100%',
  },
  input: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    color: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addButton: {
    marginLeft: 10,
    backgroundColor: '#333',
    borderRadius: 10,
    width: 45,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addText: {
    color: '#fff',
    fontSize: 26,
  },
  scrollContainer: {
    width: '100%',
    maxHeight: 240, // ~3 Kartenhöhe
  },
  scrollContent: {
    paddingBottom: 10,
  },
  planCard: {
    backgroundColor: '#1e1e1e',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    marginVertical: 6,
    borderRadius: 10,
  },
  planText: {
    color: '#fff',
    fontSize: 16,
  },
  iconArea: {
    flexDirection: 'row',
    gap: 10,
  },
  icon: {
    fontSize: 18,
  },
});
