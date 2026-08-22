import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  onDone: () => void;
};

const STEPS = [
  {
    title: 'Welcome to Road Monitor',
    body: 'This app detects possible road impacts (like potholes) using your phone\'s sensors and maps them so road authorities can see problem areas.',
  },
  {
    title: 'How it works',
    body: '1. Start a trip before you begin driving.\n2. The app reads accelerometer and gyroscope data.\n3. When the phone detects a sharp jolt while moving, it records a possible road impact.\n4. After the trip, you can label each event (pothole, speed bump, etc.).',
  },
  {
    title: 'Safety first',
    body: '• Mount your phone securely.\n• Do NOT operate the phone while driving.\n• Start the trip before you start moving.\n• Review and label events after you arrive.',
  },
  {
    title: 'You are all set',
    body: 'Tap "Get started" below. You can always find setup instructions in the app settings.',
  },
];

export default function OnboardingScreen({ onDone }: Props) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.stepIndicator}>
          {step + 1} / {STEPS.length}
        </Text>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>
        <View style={styles.buttonRow}>
          {step > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setStep((s) => s - 1)}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryBtnText}>Back</Text>
            </Pressable>
          ) : (
            <View />
          )}
          {step < STEPS.length - 1 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setStep((s) => s + 1)}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.primaryBtnText}>Next</Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={onDone}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.primaryBtnText}>Get started</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={onDone} style={styles.skipBtn}>
        <Text style={styles.skipText}>Skip intro</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#f7f8fc',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 24,
    borderWidth: 1,
    maxWidth: 420,
    padding: 28,
    width: '100%',
  },
  stepIndicator: {
    color: '#888da0',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  title: {
    color: '#171a2b',
    fontSize: 24,
    fontWeight: '800',
  },
  body: {
    color: '#4d5368',
    fontSize: 15,
    lineHeight: 24,
    marginTop: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  primaryBtn: {
    alignItems: 'center',
    backgroundColor: '#6570e8',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 24,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    alignItems: 'center',
    backgroundColor: '#eef0ff',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 20,
  },
  secondaryBtnText: {
    color: '#5963cd',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  skipBtn: {
    marginTop: 20,
    padding: 10,
  },
  skipText: {
    color: '#888da0',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
