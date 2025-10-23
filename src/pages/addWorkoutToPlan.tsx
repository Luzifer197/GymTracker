import React, { useEffect, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  ScrollView,
  StyleSheet,
  Modal,
  BackHandler,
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

export default function AddWorkoutToPlan({ onClose }: { onClose: () => void }) {
  const [planName, setPlanName] = useState('');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [workoutName, setWorkoutName] = useState('');
  const [workoutValue, setWorkoutValue] = useState('');
  const [inputType, setInputType] = useState<'kg' | 'time'>('kg');
  const [timeUnit, setTimeUnit] = useState<'sec' | 'min'>('sec');

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [editedWorkoutName, setEditedWorkoutName] = useState('');
  const [editedWorkoutValue, setEditedWorkoutValue] = useState('');

  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const showAlert = (message: string) => {
    setAlertMessage(message);
    setAlertVisible(true);
    setTimeout(() => setAlertVisible(false), 3000);
  };

  // SQLite Tabellen erstellen
  useEffect(() => {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT
      );
    `);
    db.execSync(`
      CREATE TABLE IF NOT EXISTS workouts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER,
        name TEXT,
        value TEXT
      );
    `);
  }, []);

  // Hardware-Zurücktaste für Android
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


  function addWorkout() {
    if (!workoutName.trim()) {
      showAlert('Bitte fügen Sie einen angemessenen Namen zum Workout hinzu.');
      return;
    }

    if (!workoutValue.trim()) {
      showAlert('Bitte fügen Sie das Gewicht oder die Zeit hinzu.');
      return;
    }

    let planId = db.getFirstSync<{ id: number }>('SELECT id FROM plans WHERE name = ?', [planName.trim()])?.id;
    if (!planId) {
      db.runSync('INSERT INTO plans (name) VALUES (?)', [planName.trim()]);
      planId = db.getFirstSync<{ id: number }>('SELECT id FROM plans WHERE name = ?', [planName.trim()])!.id;
    }

    const finalValue =
      inputType === 'kg'
        ? `${workoutValue} kg`
        : `${workoutValue} ${timeUnit === 'sec' ? 'Sekunden' : 'Minuten'}`;

    db.runSync('INSERT INTO workouts (plan_id, name, value) VALUES (?, ?, ?)', [
      planId,
      workoutName.trim(),
      finalValue,
    ]);

    setWorkoutName('');
    setWorkoutValue('');
    loadWorkouts(planId);
    setModalVisible(false);
  }

  const cancelAddWorkout = () => {
    setWorkoutName('');
    setWorkoutValue('');
    setInputType('kg');      // optional zurücksetzen
    setTimeUnit('sec');      // optional zurücksetzen
    setModalVisible(false);
  };


  function loadWorkouts(planId: number) {
    const result = db.getAllSync<Workout>('SELECT * FROM workouts WHERE plan_id = ?', [planId]);
    setWorkouts(result);
  }

  function deleteWorkout(id: number) {
    db.runSync('DELETE FROM workouts WHERE id = ?', [id]);
    if (planName.trim()) {
      const plan = db.getFirstSync<{ id: number }>('SELECT id FROM plans WHERE name = ?', [planName.trim()]);
      if (plan) loadWorkouts(plan.id);
    }
  }

  function openEditModal(workout: Workout) {
    setSelectedWorkout(workout);
    setEditedWorkoutName(workout.name);
    setEditedWorkoutValue(workout.value.replace(/( kg| Sekunden| Minuten)/, ''));
    setEditModalVisible(true);
  }

  function saveWorkoutEdit() {
    if (!selectedWorkout || !editedWorkoutName.trim() || !editedWorkoutValue.trim()) {
      showAlert('Bitte füllen Sie alle Felder aus.');
      return;
    }

    const finalValue =
      editedWorkoutValue.includes('kg') ||
      editedWorkoutValue.includes('Sekunden') ||
      editedWorkoutValue.includes('Minuten')
        ? editedWorkoutValue
        : `${editedWorkoutValue}`;

    db.runSync('UPDATE workouts SET name = ?, value = ? WHERE id = ?', [
      editedWorkoutName.trim(),
      finalValue.trim(),
      selectedWorkout.id,
    ]);

    setEditModalVisible(false);

    const plan = db.getFirstSync<{ id: number }>('SELECT id FROM plans WHERE name = ?', [planName.trim()]);
    if (plan) loadWorkouts(plan.id);
  }

  function handleClose() {
    if (!planName.trim()) {
      showAlert('Bitte geben Sie Ihrem Trainingsplan einen Namen.');
      return;
    }

    const plan = db.getFirstSync<{ id: number }>('SELECT id FROM plans WHERE name = ?', [planName.trim()]);
    if (plan) loadWorkouts(plan.id);

    if (workouts.length === 0) {
      showAlert('Ihr Trainingsplan enthält keine Workouts.');
      return;
    }

    onClose();
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <Text style={styles.title}>Neuer Trainingsplan</Text>

        <TextInput
          style={styles.input}
          placeholder="Planname"
          placeholderTextColor="#777"
          value={planName}
          onChangeText={setPlanName}
        />

        <ScrollView style={styles.scroll}>
          {workouts.map((w) => (
            <View key={w.id} style={styles.workoutCard}>
              <Text style={styles.workoutText}>
                {w.name} - {w.value}
              </Text>
              <View style={styles.workoutActions}>
                <TouchableOpacity onPress={() => openEditModal(w)}>
                  <Text style={styles.editText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteWorkout(w.id)}>
                  <Text style={styles.deleteText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <Text style={styles.closeText}>Plan Speichern</Text>
        </TouchableOpacity>
      </View>

      {/* + Button unten rechts */}
      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>

      {/* Modal: Workout hinzufügen */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Workout hinzufügen</Text>

            <TextInput
              style={styles.input}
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
              style={styles.input}
              placeholder={inputType === 'kg' ? 'Gewicht (z. B. 15)' : 'Zeit'}
              placeholderTextColor="#777"
              value={workoutValue}
              onChangeText={setWorkoutValue}
              keyboardType="numeric"
            />

            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <TouchableOpacity style={styles.addWorkoutBtn} onPress={addWorkout}>
                <Text style={styles.addWorkoutText}>Workout speichern</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.addWorkoutBtn, { backgroundColor: '#555', marginLeft: 10 }]}
                onPress={cancelAddWorkout}
              >
                <Text style={styles.addWorkoutText}>Abbrechen</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Workout bearbeiten */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Workout bearbeiten</Text>
            <TextInput
              style={styles.input}
              value={editedWorkoutName}
              onChangeText={setEditedWorkoutName}
              placeholder="Workoutname"
              placeholderTextColor="#777"
            />
            <TextInput
              style={styles.input}
              value={editedWorkoutValue}
              onChangeText={setEditedWorkoutValue}
              placeholder="Wert"
              placeholderTextColor="#777"
            />

            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <TouchableOpacity style={styles.addWorkoutBtn} onPress={saveWorkoutEdit}>
                <Text style={styles.addWorkoutText}>Änderung speichern</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.addWorkoutBtn, { backgroundColor: '#555', marginLeft: 10 }]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.addWorkoutText}>Abbrechen</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom Alert */}
      <CustomAlert visible={alertVisible} message={alertMessage} />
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
    justifyContent: 'flex-start',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '600',
    marginTop: '30%',
    marginBottom: 15,
  },
  input: {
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
  scroll: {
    flexGrow: 1,
    marginTop: 15,
    marginBottom: 15,
    width: '100%',
  },
  workoutCard: {
    backgroundColor: '#1f1f1f',
    padding: 12,
    marginVertical: 5,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workoutText: { 
    color: '#fff', 
    fontSize: 15 
  },
  workoutActions: { 
    flexDirection: 'row', 
    gap: 10 
  },
  editText: { 
    fontSize: 18 
  },
  deleteText: { 
    fontSize: 18 
  },
closeButton: {
    alignSelf: 'center',
    backgroundColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 10,
    marginBottom: 15, // Abstand vom unteren Rand
},
  closeText: { 
    color: '#fff', 
    fontSize: 16 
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
  addButtonText: { 
    color: '#fff', 
    fontSize: 32, 
    lineHeight: 32 
  },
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
  modalTitle: { 
    color: '#fff', 
    fontSize: 18, 
    marginBottom: 15 
  },
  selectorRow: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    marginBottom: 10 
  },
  selectorButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginHorizontal: 5,
  },
  activeSelector: { 
    backgroundColor: '#444' 
  },
  selectorText: { 
    color: '#fff' 
  },
  addWorkoutBtn: {
    backgroundColor: '#333',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  addWorkoutText: { 
    color: '#fff', 
    fontSize: 16 
  },
  cancelText: { 
    color: '#999', 
    marginTop: 10 
  },
});
