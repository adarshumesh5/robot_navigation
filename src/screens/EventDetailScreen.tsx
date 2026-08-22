import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { LabeledImpactEvent } from '../tripStorage';
import {
  EVENT_LABEL_OPTIONS,
  type EventLabel,
  emojiForValue,
  labelForValue,
} from '../eventLabels';

type Props = {
  event: LabeledImpactEvent;
  onLabel: (label: EventLabel) => void;
  onBack: () => void;
};

export default function EventDetailScreen({ event, onLabel, onBack }: Props) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.screenTitle}>Event detail</Text>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Time</Text>
          <Text style={styles.infoValue}>
            {event.timestamp.toLocaleTimeString()} · {event.timestamp.toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Severity</Text>
          <View style={[styles.severityBadge, styles[`severity${event.severity}`]]}>
            <Text style={styles.severityText}>{event.severity}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Signal</Text>
          <Text style={styles.infoValue}>{event.magnitude.toFixed(3)} g</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Speed</Text>
          <Text style={styles.infoValue}>
            {event.speedKmh !== null ? `${Math.round(event.speedKmh)} km/h` : 'Unknown'}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Location</Text>
          <Text style={styles.infoValue}>
            {event.latitude !== null && event.longitude !== null
              ? `${event.latitude.toFixed(5)}, ${event.longitude.toFixed(5)}`
              : 'Not available'}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Current label</Text>
          <Text style={styles.infoValue}>
            {emojiForValue(event.label)} {labelForValue(event.label)}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>What was this?</Text>
      <Text style={styles.sectionHint}>
        Tap the correct label to help train the detector. This data stays on your phone.
      </Text>

      <View style={styles.labelGrid}>
        {EVENT_LABEL_OPTIONS.filter((o) => o.value !== 'unclassified').map((option) => {
          const isActive = event.label === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              onPress={() => onLabel(option.value)}
              style={({ pressed }) => [
                styles.labelBtn,
                isActive && styles.labelBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.labelEmoji}>{option.emoji}</Text>
              <Text
                style={[styles.labelText, isActive && styles.labelTextActive]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f7f8fc',
    flex: 1,
  },
  content: {
    padding: 22,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  backBtn: {
    marginRight: 14,
    padding: 4,
  },
  backText: {
    color: '#5963cd',
    fontSize: 15,
    fontWeight: '700',
  },
  screenTitle: {
    color: '#171a2b',
    fontSize: 22,
    fontWeight: '800',
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 24,
    padding: 16,
  },
  infoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  infoLabel: {
    color: '#888da0',
    fontSize: 13,
    fontWeight: '600',
  },
  infoValue: {
    color: '#252942',
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    backgroundColor: '#eef0f5',
    height: 1,
  },
  severityBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  severityLow: {
    backgroundColor: '#e8f7ef',
  },
  severityMedium: {
    backgroundColor: '#fff2d7',
  },
  severityHigh: {
    backgroundColor: '#ffe2e4',
  },
  severityText: {
    color: '#4d5368',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionTitle: {
    color: '#171a2b',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  sectionHint: {
    color: '#888da0',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  labelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  labelBtn: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 14,
    borderWidth: 2,
    minWidth: 100,
    padding: 14,
  },
  labelBtnActive: {
    borderColor: '#6570e8',
    backgroundColor: '#eef0ff',
  },
  labelEmoji: {
    fontSize: 28,
  },
  labelText: {
    color: '#4d5368',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  labelTextActive: {
    color: '#5963cd',
  },
  pressed: {
    opacity: 0.8,
  },
});
