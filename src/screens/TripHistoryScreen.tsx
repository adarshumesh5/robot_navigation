import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Trip } from '../tripStorage';
import {
  addTrip,
  deleteTrip,
  exportEventsAsCsv,
  exportTripsAsCsv,
  exportTripsAsJson,
  loadTrips,
  tripDuration,
  tripSummary,
} from '../tripStorage';

type Props = {
  currentTrip: Trip | null;
  onSaveTrip: () => void;
  onBack: () => void;
};

function downloadFile(content: string, filename: string, mimeType: string) {
  if (Platform.OS !== 'web') return;
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = (document as unknown as { createElement: (tag: string) => HTMLAnchorElement }).createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TripHistoryScreen({ currentTrip, onSaveTrip, onBack }: Props) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const saved = await loadTrips();
    setTrips(saved);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSaveCurrent = async () => {
    if (!currentTrip) return;
    await addTrip(currentTrip);
    onSaveTrip();
    await refresh();
  };

  const handleDelete = async (id: string) => {
    await deleteTrip(id);
    if (expandedId === id) setExpandedId(null);
    await refresh();
  };

  const handleExportJson = () => {
    downloadFile(exportTripsAsJson(trips), 'road-monitor-trips.json', 'application/json');
  };

  const handleExportCsv = () => {
    downloadFile(exportTripsAsCsv(trips), 'road-monitor-trips.csv', 'text/csv');
  };

  const handleExportEventsCsv = () => {
    downloadFile(exportEventsAsCsv(trips), 'road-monitor-events.csv', 'text/csv');
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.screenTitle}>Trip History</Text>
      </View>

      {currentTrip ? (
        <Pressable
          accessibilityRole="button"
          onPress={handleSaveCurrent}
          style={({ pressed }) => [styles.saveTripBtn, pressed && styles.pressed]}
        >
          <Text style={styles.saveTripText}>
            💾 Save current trip ({currentTrip.events.length} events)
          </Text>
        </Pressable>
      ) : null}

      {trips.length > 0 ? (
        <View style={styles.exportRow}>
          <Pressable
            accessibilityRole="button"
            onPress={handleExportJson}
            style={({ pressed }) => [styles.exportBtn, pressed && styles.pressed]}
          >
            <Text style={styles.exportBtnText}>Export JSON</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleExportCsv}
            style={({ pressed }) => [styles.exportBtn, pressed && styles.pressed]}
          >
            <Text style={styles.exportBtnText}>Export Trips CSV</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleExportEventsCsv}
            style={({ pressed }) => [styles.exportBtn, pressed && styles.pressed]}
          >
            <Text style={styles.exportBtnText}>Export Events CSV</Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator color="#5963cd" style={{ marginTop: 40 }} />
      ) : trips.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>No saved trips</Text>
          <Text style={styles.emptyText}>
            Start a trip, collect some events, and save it here. Trips are stored locally on your device.
          </Text>
        </View>
      ) : (
        trips.map((trip) => {
          const summary = tripSummary(trip);
          const isExpanded = expandedId === trip.id;
          return (
            <Pressable
              key={trip.id}
              accessibilityRole="button"
              onPress={() => setExpandedId(isExpanded ? null : trip.id)}
              style={styles.tripCard}
            >
              <View style={styles.tripHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tripName}>{trip.name}</Text>
                  <Text style={styles.tripDate}>
                    {new Date(trip.startedAt).toLocaleDateString()} · {tripDuration(trip)}
                  </Text>
                </View>
                <View style={styles.tripBadges}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{summary.total} events</Text>
                  </View>
                  {summary.potholes > 0 ? (
                    <View style={[styles.badge, styles.badgePothole]}>
                      <Text style={styles.badgeText}>{summary.potholes} 🕳️</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              {isExpanded ? (
                <View style={styles.tripDetails}>
                  <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{summary.high}</Text>
                      <Text style={styles.statLabel}>High</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{summary.medium}</Text>
                      <Text style={styles.statLabel}>Medium</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{summary.low}</Text>
                      <Text style={styles.statLabel}>Low</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statNumber}>{summary.speedBumps}</Text>
                      <Text style={styles.statLabel}>Bumps</Text>
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void handleDelete(trip.id)}
                    style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.deleteBtnText}>Delete trip</Text>
                  </Pressable>
                </View>
              ) : null}
            </Pressable>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f7f8fc',
    flex: 1,
    padding: 22,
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
  saveTripBtn: {
    alignItems: 'center',
    backgroundColor: '#39b982',
    borderRadius: 14,
    marginBottom: 14,
    minHeight: 48,
    justifyContent: 'center',
  },
  saveTripText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  exportRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  exportBtn: {
    alignItems: 'center',
    backgroundColor: '#eef0ff',
    borderColor: '#cfd4ff',
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  exportBtnText: {
    color: '#5963cd',
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 40,
    padding: 30,
  },
  emptyIcon: {
    fontSize: 42,
  },
  emptyTitle: {
    color: '#252942',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  emptyText: {
    color: '#777c90',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },
  tripCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    padding: 16,
  },
  tripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tripName: {
    color: '#252942',
    fontSize: 15,
    fontWeight: '800',
  },
  tripDate: {
    color: '#888da0',
    fontSize: 12,
    marginTop: 4,
  },
  tripBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    backgroundColor: '#e4e7ff',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgePothole: {
    backgroundColor: '#ffe2e4',
  },
  badgeText: {
    color: '#4d5368',
    fontSize: 11,
    fontWeight: '700',
  },
  tripDetails: {
    marginTop: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    backgroundColor: '#f7f8fc',
    borderRadius: 12,
    flex: 1,
    alignItems: 'center',
    padding: 10,
  },
  statNumber: {
    color: '#252942',
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    color: '#888da0',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  deleteBtn: {
    alignItems: 'center',
    backgroundColor: '#ffe2e4',
    borderRadius: 10,
    marginTop: 12,
    minHeight: 38,
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: '#d45b67',
    fontSize: 13,
    fontWeight: '700',
  },
});
