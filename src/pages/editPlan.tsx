import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  BackHandler
} from 'react-native';
import * as SQLite from 'expo-sqlite';
import CustomAlert from '../component/alert';

const db = SQLite.openDatabaseSync('gymtracker.db');

interface Workout {
  id: number;
  plan_id: number;
  name: string;
  value: string;
}

interface Plan {
  id: number;
  name: string;
}

interface Props {
  plan: Plan;
  onClose: () => void;
}

export default function EditPlan({ plan, onClose }: Props) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [tempWorkouts, setTempWorkouts] = useState<Workout[]>([]);

  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const [workoutName, setWorkoutName] = useState('');
  const [workoutValue, setWorkoutValue] = useState('');
  const [inputType, setInputType] = useState<'kg' | 'time'>('kg');
  const [timeUnit, setTimeUnit] = useState<'sec' | 'min'>('sec');

  const [editedWorkoutName, setEditedWorkoutName] = useState('');
  const [editedWorkoutValue, setEditedWorkoutValue] = useState('');

  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const showAlert = (message: string) => {
    setAlertMessage(message);
    setAlertVisible(true);
    setTimeout(() => setAlertVisible(false), 3000);
  };

  useEffect(() => {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER,
        name TEXT,
        value TEXT
      );
    `);

    db.execSync(`
        CREATE TABLE IF NOT EXISTS workout_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workout_id INTEGER,
        plan_id INTEGER,
        value TEXT,
        date TEXT
        );
    `);
    loadWorkouts();
  }, []);

    useEffect(() => {
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          onClose(); // Callback aufrufen
          return true; // Event abfangen, sonst schließt die App
        }
      );
  
      return () => backHandler.remove();
    }, [modalVisible, editModalVisible]);

  function loadWorkouts() {
    const result = db.getAllSync<Workout>(
      'SELECT * FROM workouts WHERE plan_id = ?',
      [plan.id]
    );
    setWorkouts(result);
    setTempWorkouts(result.map(w => ({ ...w })));
  }

  // Temporäre Änderungen
  function addWorkoutTemp() {
    if (!workoutName.trim() || !workoutValue.trim()) {
      showAlert('Bitte Name und Wert angeben.');
      return;
    }

    const finalValue =
      inputType === 'kg'
        ? `${workoutValue} kg`
        : `${workoutValue} ${timeUnit === 'sec' ? 'Sekunden' : 'Minuten'}`;

    const newWorkout: Workout = {
      id: Date.now(), // temporäre ID
      plan_id: plan.id,
      name: workoutName.trim(),
      value: finalValue,
    };

    setTempWorkouts(prev => [...prev, newWorkout]);
    setWorkoutName('');
    setWorkoutValue('');
    setInputType('kg');
    setTimeUnit('sec');
    setModalVisible(false);
  }

  function openEditModal(workout: Workout) {
    setSelectedWorkout(workout);
    setEditedWorkoutName(workout.name);
    const valueWithoutUnit = workout.value.replace(/( kg| Sekunden| Minuten)/, '');
    setEditedWorkoutValue(valueWithoutUnit);

    if (workout.value.includes('kg')) {
      setInputType('kg');
    } else if (workout.value.includes('Sekunden')) {
      setInputType('time');
      setTimeUnit('sec');
    } else {
      setInputType('time');
      setTimeUnit('min');
    }

    setEditModalVisible(true);
  }

  function saveWorkoutTempEdit() {
    if (!selectedWorkout || !editedWorkoutValue.trim()) {
      showAlert('Bitte Wert angeben.');
      return;
    }

    const finalValue =
      inputType === 'kg'
        ? `${editedWorkoutValue} kg`
        : `${editedWorkoutValue} ${timeUnit === 'sec' ? 'Sekunden' : 'Minuten'}`;

    setTempWorkouts(prev =>
      prev.map(w =>
        w.id === selectedWorkout.id
          ? { ...w, value: finalValue, name: editedWorkoutName }
          : w
      )
    );

    setEditModalVisible(false);
    setSelectedWorkout(null);
  }

  function deleteWorkoutTemp(id: number) {
    setTempWorkouts(prev => prev.filter(w => w.id !== id));
  }

  function cancelAddWorkout() {
    setWorkoutName('');
    setWorkoutValue('');
    setInputType('kg');
    setTimeUnit('sec');
    setModalVisible(false);
  }

  function cancelEditWorkout() {
    setEditedWorkoutName('');
    setEditedWorkoutValue('');
    setSelectedWorkout(null);
    setEditModalVisible(false);
  }

  // Änderungen in DB speichern
  function saveAllChanges() {
    tempWorkouts.forEach(w => {
        const exists = workouts.find(orig => orig.id === w.id);
        if (exists) {
            // Alte Werte in History speichern
            db.runSync(
            'INSERT INTO workout_history (workout_id, plan_id, value, date) VALUES (?, ?, ?, ?)',
            [exists.id, exists.plan_id, exists.value, new Date().toISOString()]
            );

            // Workout aktualisieren
            db.runSync('UPDATE workouts SET name = ?, value = ? WHERE id = ?', [
            w.name,
            w.value,
            w.id,
            ]);
        } else {
            db.runSync('INSERT INTO workouts (plan_id, name, value) VALUES (?, ?, ?)', [
            w.plan_id,
            w.name,
            w.value,
            ]);
        }
        });

    // Update / Insert
    tempWorkouts.forEach(w => {
      const exists = workouts.find(orig => orig.id === w.id);
      if (exists) {
        db.runSync('UPDATE workouts SET name = ?, value = ? WHERE id = ?', [
          w.name,
          w.value,
          w.id,
        ]);
      } else {
        db.runSync('INSERT INTO workouts (plan_id, name, value) VALUES (?, ?, ?)', [
          w.plan_id,
          w.name,
          w.value,
        ]);
      }
    });

    // Delete
    workouts.forEach(orig => {
      if (!tempWorkouts.find(w => w.id === orig.id)) {
        db.runSync('DELETE FROM workouts WHERE id = ?', [orig.id]);
      }
    });
  }

  return (
    <View style={styles.wrapper}>
        <View style={styles.container}>
        
        <Text style={styles.title}>{plan.name}</Text>

        <ScrollView contentContainerStyle={styles.scrollContent}>
            {tempWorkouts.map(w => (
            <View key={w.id} style={styles.workoutCard}>
                <Text style={styles.workoutName}>
                {w.name} - {w.value}
                </Text>
                <View style={styles.workoutActions}>
                <TouchableOpacity onPress={() => openEditModal(w)}>
                    <Text style={styles.editText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteWorkoutTemp(w.id)}>
                    <Text style={styles.deleteText}>🗑️</Text>
                </TouchableOpacity>
                </View>
            </View>
            ))}
        </ScrollView>

        {/* + Button zum Hinzufügen */}
        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
            <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>

        {/* Modal: Workout hinzufügen */}
        <Modal visible={modalVisible} transparent animationType="slide">
            <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
                <Text style={styles.modalTitle}>Workout hinzufügen</Text>

                <TextInput
                style={styles.new_workout_input}
                placeholder="Workoutname"
                placeholderTextColor="#777"
                value={workoutName}
                onChangeText={setWorkoutName}
                />

                <View style={styles.selectorRow}>
                <TouchableOpacity
                    style={[styles.selectorButton, inputType === 'kg' && styles.activeSelector]}
                    onPress={() => setInputType('kg')}
                >
                    <Text style={styles.selectorText}>Gewicht</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.selectorButton, inputType === 'time' && styles.activeSelector]}
                    onPress={() => setInputType('time')}
                >
                    <Text style={styles.selectorText}>Zeit</Text>
                </TouchableOpacity>
                </View>

                {inputType === 'time' && (
                <View style={styles.selectorRow}>
                    <TouchableOpacity
                    style={[styles.selectorButton, timeUnit === 'sec' && styles.activeSelector]}
                    onPress={() => setTimeUnit('sec')}
                    >
                    <Text style={styles.selectorText}>Sekunden</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                    style={[styles.selectorButton, timeUnit === 'min' && styles.activeSelector]}
                    onPress={() => setTimeUnit('min')}
                    >
                    <Text style={styles.selectorText}>Minuten</Text>
                    </TouchableOpacity>
                </View>
                )}

                <TextInput
                style={styles.new_workout_input}
                placeholder={inputType === 'kg' ? 'Gewicht (z. B. 15)' : 'Zeit'}
                placeholderTextColor="#777"
                value={workoutValue}
                onChangeText={setWorkoutValue}
                keyboardType="numeric"
                />

                <TouchableOpacity style={styles.addWorkoutBtn} onPress={addWorkoutTemp}>
                <Text style={styles.addWorkoutText}>Workout speichern</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={cancelAddWorkout}>
                <Text style={styles.cancelText}>Abbrechen</Text>
                </TouchableOpacity>
            </View>
            </View>
        </Modal>

        {/* Modal: Workout bearbeiten */}
        <Modal visible={editModalVisible} transparent animationType="fade">
            <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
                <Text style={styles.modalTitle}>
                {selectedWorkout?.value.includes('kg') ? 'Gewicht bearbeiten' : 'Zeit erhöhen'}
                </Text>

                {selectedWorkout?.value.includes('kg') ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', width: '100%', marginVertical: 10 }}>
                    <TouchableOpacity
                    style={styles.addWorkoutBtn}
                    onPress={() => {
                        const current = parseInt(editedWorkoutValue || '0', 10);
                        setEditedWorkoutValue((current - 5).toString());
                    }}
                    >
                    <Text style={styles.addWorkoutText}>-5 kg</Text>
                    </TouchableOpacity>

                    <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600', marginHorizontal: 10 }}>
                    {editedWorkoutValue} kg
                    </Text>

                    <TouchableOpacity
                    style={styles.addWorkoutBtn}
                    onPress={() => {
                        const current = parseInt(editedWorkoutValue || '0', 10);
                        setEditedWorkoutValue((current + 5).toString());
                    }}
                    >
                    <Text style={styles.addWorkoutText}>+5 kg</Text>
                    </TouchableOpacity>
                </View>
                ) : (
                <TextInput
                    style={styles.new_workout_input}
                    value={editedWorkoutValue}
                    onChangeText={setEditedWorkoutValue}
                    placeholder="Zeit in Sekunden oder Minuten"
                    placeholderTextColor="#777"
                    keyboardType="numeric"
                />
                )}

                <View style={{ flexDirection: 'row', marginTop: 10 }}>
                <TouchableOpacity style={styles.addWorkoutBtn} onPress={saveWorkoutTempEdit}>
                    <Text style={styles.addWorkoutText}>
                    {selectedWorkout?.value.includes('kg') ? 'Gewicht speichern' : 'Zeit speichern'}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.addWorkoutBtn, { backgroundColor: '#555', marginLeft: 10 }]}
                    onPress={cancelEditWorkout}
                >
                    <Text style={styles.addWorkoutText}>Abbrechen</Text>
                </TouchableOpacity>
                </View>
            </View>
            </View>
        </Modal>

        {/* Speichern Button ganz unten */}
        <TouchableOpacity
        style={styles.closeButton}
        onPress={() => {
            saveAllChanges(); // Alle Änderungen in DB schreiben
            onClose();        // EditPlan schließen
        }}
        >
        <Text style={styles.closeText}>Änderungen speichern</Text>
        </TouchableOpacity>


        {/* Custom Alert */}
        <CustomAlert visible={alertVisible} message={alertMessage} />
      </View>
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
    paddingHorizontal: 20,
    paddingBottom: '54%', // Abstand vom oberen Bildschirmrand für den Title
    justifyContent: 'space-between', // ScrollView oben, Button unten
},
title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '600',
    marginTop: '30%', // 30% vom oberen Bildschirmrand
    marginBottom: 15,
    textAlign: "center",
},
  scrollContent: { 
    marginBottom: '30%', // Platz lassen für den Button unten
  },
  workoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: '#1e1e1e',
    padding: 10,
    borderRadius: 10,
    justifyContent: 'space-between',
  },
  workoutName: { color: '#fff', flex: 1 },
  workoutActions: { flexDirection: 'row', gap: 10 },
  editText: { fontSize: 18 },
  deleteText: { fontSize: 18 },
  new_workout_input: {
    backgroundColor: '#1e1e1e',
    color: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c2c2c',
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: '100%',
    marginVertical: 6,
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
  addButtonText: { color: '#fff', fontSize: 36 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 20,
    width: '85%',
    alignItems: 'center',
  },
  modalTitle: { color: '#fff', fontSize: 18, marginBottom: 15 },
  selectorRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 10 },
  selectorButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginHorizontal: 5,
  },
  activeSelector: { backgroundColor: '#444' },
  selectorText: { color: '#fff' },
  addWorkoutBtn: {
    backgroundColor: '#333',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  addWorkoutText: { color: '#fff', fontSize: 16 },
  cancelText: { color: '#999', marginTop: 10 },
  closeText: { 
    color: '#fff', 
    fontSize: 16 
  },
  closeButton: {
    position: 'absolute',
    bottom: '25%', // Button immer 25% über dem unteren Bildschirmrand
    alignSelf: 'center',
    backgroundColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 10,
  },
});


