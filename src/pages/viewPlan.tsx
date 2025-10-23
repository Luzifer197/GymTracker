import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  BackHandler
} from 'react-native';
import * as SQLite from 'expo-sqlite';
import CustomAlert from '../component/alert';
import WorkoutDetail from './workoutDetail';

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

export default function ViewPlan({ plan, onClose }: Props) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  
  const showAlert = (message: string) => {
    setAlertMessage(message);
    setAlertVisible(true);
    setTimeout(() => setAlertVisible(false), 3000);
  };

  useEffect(() => {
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
  }

  if (selectedWorkout) {
    return (
      <WorkoutDetail
        workout={selectedWorkout}
        onClose={() => setSelectedWorkout(null)}
      />
    );
  }

  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>{plan.name}</Text>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {workouts.length === 0 && (
          <Text style={styles.noWorkoutText}>Keine Workouts vorhanden</Text>
        )}

        {workouts.map((w) => (
          <TouchableOpacity
            key={w.id}
            style={styles.workoutCard}
            onPress={() => setSelectedWorkout(w)}
          >
            <Text style={styles.workoutName}>{w.name}</Text>
            <Text style={styles.workoutValue}>{w.value}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Text style={styles.closeText}>Zurück</Text>
      </TouchableOpacity>

      <CustomAlert visible={alertVisible} message={alertMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#121212', padding: 20 },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '600',
    marginTop: '20%',
    marginBottom: 15,
    textAlign: 'center'
  },
  scrollContent: { paddingBottom: 20 },
  workoutCard: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10
  },
  workoutName: { color: '#fff', fontSize: 16 },
  workoutValue: { color: '#ccc', fontSize: 14, marginTop: 5 },
  noWorkoutText: { color: '#666', textAlign: 'center', marginTop: 10 },
  closeButton: {
    alignSelf: 'center',
    backgroundColor: '#444',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 10,
    marginTop: 15
  },
  closeText: { color: '#fff', fontSize: 16 }
});
