import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import {
  detectPossibleImpact,
  SENSOR_INTERVAL_MS,
  type ImpactSeverity,
} from './src/impactDetector';
import { loadImpactEvents, saveImpactEvents } from './src/eventStorage';
import { fetchRoadIssues, syncImpactEvents, type RoadIssue } from './src/api';
import MapPanel from './src/MapPanel';
import OnboardingScreen from './src/screens/OnboardingScreen';
import TripHistoryScreen from './src/screens/TripHistoryScreen';
import EventDetailScreen from './src/screens/EventDetailScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { loadSettings, type AppSettings, type LabeledImpactEvent, type Trip } from './src/tripStorage';
import { type EventLabel } from './src/eventLabels';

export type ImpactEvent = {
  id: string;
  timestamp: Date;
  magnitude: number;
  severity: ImpactSeverity;
  speedKmh: number | null;
  latitude: number | null;
  longitude: number | null;
};

export type { ImpactSeverity } from './src/impactDetector';

const LOCATION_INTERVAL_MS = 1000;
const DEMO_LOCATION = {
  latitude: 20.5937,
  longitude: 78.9629,
};

type Screen =
  | 'home'
  | 'history'
  | 'event-detail'
  | 'settings'
  | 'onboarding';

function formatSpeed(speedKmh: number | null): string {
  if (speedKmh === null) return 'Waiting for GPS';
  return `${Math.round(speedKmh)} km/h`;
}

function formatCoordinates(event: ImpactEvent): string {
  if (event.latitude === null || event.longitude === null) {
    return 'Location not available yet';
  }
  return `${event.latitude.toFixed(5)}, ${event.longitude.toFixed(5)}`;
}

export default function App() {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [isTracking, setIsTracking] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState('');
  const [lastMotion, setLastMotion] = useState(0);
  const [lastRotation, setLastRotation] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);
  const [events, setEvents] = useState<ImpactEvent[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [routePoints, setRoutePoints] = useState<{ latitude: number; longitude: number }[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [sharedIssues, setSharedIssues] = useState<RoadIssue[]>([]);
  const [isRefreshingShared, setIsRefreshingShared] = useState(false);

  // Labels for events (unclassified by default)
  const [eventLabels, setEventLabels] = useState<Record<string, EventLabel>>({});

  // Trip history
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [tripStartTime, setTripStartTime] = useState<number | null>(null);
  const [currentTripName, setCurrentTripName] = useState('');

  // Settings
  const [settings, setSettings] = useState<AppSettings | null>(null);

  // Event detail
  const [selectedEvent, setSelectedEvent] = useState<LabeledImpactEvent | null>(null);

  const latestLocation = useRef<Location.LocationObject | null>(null);
  const lastImpactAt = useRef(0);
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);

  // Load settings
  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  useEffect(() => {
    let isMounted = true;

    loadImpactEvents()
      .then((savedEvents) => {
        if (!isMounted) return;
        setEvents(savedEvents);
        setStorageReady(true);
      })
      .catch(() => {
        if (isMounted) setStorageReady(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    void saveImpactEvents(events);
  }, [events, storageReady]);

  useEffect(() => {
    if (!isTracking || Platform.OS === 'web') return undefined;

    Accelerometer.setUpdateInterval(SENSOR_INTERVAL_MS);
    Gyroscope.setUpdateInterval(SENSOR_INTERVAL_MS);

    const accelerometerSubscription = Accelerometer.addListener(({ x, y, z }) => {
      const location = latestLocation.current;
      const speedKmh = location?.coords.speed
        ? Math.max(0, location.coords.speed * 3.6)
        : null;
      const now = Date.now();
      const motionChange = Math.abs(Math.sqrt(x * x + y * y + z * z) - 1);
      setLastMotion(motionChange);

      const detection = detectPossibleImpact({
        x,
        y,
        z,
        speedKmh,
        now,
        lastImpactAt: lastImpactAt.current,
      });
      if (!detection) return;

      lastImpactAt.current = now;

      const impactEvent: ImpactEvent = {
        id: `${now}`,
        timestamp: new Date(now),
        magnitude: detection.magnitude,
        severity: detection.severity,
        speedKmh,
        latitude: location?.coords.latitude ?? null,
        longitude: location?.coords.longitude ?? null,
      };

      setEvents((currentEvents) => [impactEvent, ...currentEvents].slice(0, 20));
    });

    const gyroscopeSubscription = Gyroscope.addListener(({ x, y, z }) => {
      const rotation = Math.sqrt(x * x + y * y + z * z);
      setLastRotation(rotation);
    });

    return () => {
      accelerometerSubscription.remove();
      gyroscopeSubscription.remove();
    };
  }, [isTracking]);

  useEffect(() => {
    return () => {
      locationSubscription.current?.remove();
    };
  }, []);

  const startTrip = async () => {
    if (isTracking || isStarting) return;

    setIsStarting(true);
    setPermissionMessage('');

    try {
      if (Platform.OS === 'web') {
        setCurrentLocation(DEMO_LOCATION);
        setCurrentSpeed(32);
        setRoutePoints([DEMO_LOCATION]);
        setIsTracking(true);
        setTripStartTime(Date.now());
        setCurrentTripName(`Trip ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`);
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setPermissionMessage(
          'Location permission is needed to place possible impacts on a map.',
        );
        return;
      }

      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: LOCATION_INTERVAL_MS,
          distanceInterval: 5,
        },
        (location) => {
          latestLocation.current = location;
          const speed = location.coords.speed;
          setCurrentSpeed(speed === null ? null : Math.max(0, speed * 3.6));
          const coord = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };
          setCurrentLocation(coord);
          setRoutePoints((prev) => {
            // Only add if moved at least ~3 meters
            if (prev.length > 0) {
              const last = prev[prev.length - 1];
              const dx = coord.latitude - last.latitude;
              const dy = coord.longitude - last.longitude;
              if (dx * dx + dy * dy < 0.0000001) return prev;
            }
            return [...prev, coord];
          });
        },
      );

      setIsTracking(true);
      setTripStartTime(Date.now());
      setCurrentTripName(`Trip ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`);
    } catch {
      setPermissionMessage('We could not start location tracking on this phone.');
    } finally {
      setIsStarting(false);
    }
  };

  const stopTrip = () => {
    locationSubscription.current?.remove();
    locationSubscription.current = null;
    setIsTracking(false);
    setCurrentSpeed(null);
  };

  const addDemoImpact = (severity: ImpactSeverity = 'Medium') => {
    const now = Date.now();
    const offset = (events.length % 4) * 0.00035;
    const magnitude = severity === 'High' ? 1.25 : severity === 'Medium' ? 0.9 : 0.65;
    const demoEvent: ImpactEvent = {
      id: `demo-${now}`,
      timestamp: new Date(now),
      magnitude,
      severity,
      speedKmh: 32,
      latitude: DEMO_LOCATION.latitude + offset,
      longitude: DEMO_LOCATION.longitude + offset,
    };

    setCurrentLocation(DEMO_LOCATION);
    setCurrentSpeed(32);
    setLastMotion(magnitude);
    setEvents((currentEvents) => [demoEvent, ...currentEvents].slice(0, 20));
  };

  const generateDemoEvents = () => {
    setIsTracking(true);
    setCurrentLocation(DEMO_LOCATION);
    setCurrentSpeed(32);
    setTripStartTime(Date.now());
    setCurrentTripName(`Demo trip ${new Date().toLocaleTimeString()}`);
    setEvents([
      {
        id: `demo-${Date.now()}-high`,
        timestamp: new Date(),
        magnitude: 1.25,
        severity: 'High',
        speedKmh: 32,
        latitude: DEMO_LOCATION.latitude,
        longitude: DEMO_LOCATION.longitude,
      },
      {
        id: `demo-${Date.now()}-medium`,
        timestamp: new Date(Date.now() - 60_000),
        magnitude: 0.9,
        severity: 'Medium',
        speedKmh: 29,
        latitude: DEMO_LOCATION.latitude + 0.0006,
        longitude: DEMO_LOCATION.longitude + 0.0005,
      },
      {
        id: `demo-${Date.now()}-low`,
        timestamp: new Date(Date.now() - 120_000),
        magnitude: 0.65,
        severity: 'Low',
        speedKmh: 27,
        latitude: DEMO_LOCATION.latitude - 0.0005,
        longitude: DEMO_LOCATION.longitude + 0.0007,
      },
    ]);
    setSyncMessage('Demo events generated on this computer.');
  };

  const clearDemoEvents = () => {
    setEvents([]);
    setEventLabels({});
    setSharedIssues([]);
    setRoutePoints([]);
    setSyncMessage('Demo events cleared.');
  };

  const refreshSharedReports = async () => {
    if (isRefreshingShared) return;

    setIsRefreshingShared(true);
    try {
      const issues = await fetchRoadIssues();
      setSharedIssues(issues);
      setSyncMessage(`${issues.length} shared road issue(s) found.`);
    } catch {
      setSyncMessage('Shared reports unavailable. Start the local API and try again.');
    } finally {
      setIsRefreshingShared(false);
    }
  };

  const syncEvents = async () => {
    if (isSyncing || events.length === 0) {
      if (events.length === 0) setSyncMessage('There are no events to sync yet.');
      return;
    }

    setIsSyncing(true);
    setSyncMessage('');
    try {
      const result = await syncImpactEvents(events);
      setSyncMessage(`${result.accepted} new event(s) uploaded.`);
      await refreshSharedReports();
    } catch {
      setSyncMessage('Sync unavailable. Start the local API and try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Build a Trip from current session
  const buildActiveTrip = (): Trip | null => {
    if (!tripStartTime) return null;
    const now = Date.now();
    const labeledEvents: LabeledImpactEvent[] = events.map((e) => ({
      ...e,
      label: eventLabels[e.id] ?? 'unclassified',
    }));
    return {
      id: `trip-${tripStartTime}`,
      name: currentTripName || `Trip ${new Date(tripStartTime).toLocaleTimeString()}`,
      startedAt: new Date(tripStartTime).toISOString(),
      endedAt: new Date(now).toISOString(),
      events: labeledEvents,
      startLatitude: events.length > 0 ? events[events.length - 1].latitude : currentLocation?.latitude ?? null,
      startLongitude: events.length > 0 ? events[events.length - 1].longitude : currentLocation?.longitude ?? null,
      endLatitude: events.length > 0 ? events[0].latitude : currentLocation?.latitude ?? null,
      endLongitude: events.length > 0 ? events[0].longitude : currentLocation?.longitude ?? null,
    };
  };

  // ── Tab bar ────────────────────────────────────────────
  const tabBar = (
    <View style={styles.tabBar}>
      <TabButton
        label="Monitor"
        active={currentScreen === 'home'}
        onPress={() => setCurrentScreen('home')}
      />
      <TabButton
        label="History"
        active={currentScreen === 'history'}
        onPress={() => setCurrentScreen('history')}
      />
      <TabButton
        label="Settings"
        active={currentScreen === 'settings'}
        onPress={() => setCurrentScreen('settings')}
      />
    </View>
  );

  // ── Onboarding ─────────────────────────────────────────
  if (showOnboarding) {
    return <OnboardingScreen onDone={() => setShowOnboarding(false)} />;
  }

  // ── Event detail ───────────────────────────────────────
  if (currentScreen === 'event-detail' && selectedEvent) {
    return (
      <EventDetailScreen
        event={selectedEvent}
        onLabel={(label) => {
          setEventLabels((prev) => ({ ...prev, [selectedEvent.id]: label }));
          // Update the event in the list
          setEvents((prev) =>
            prev.map((e) =>
              e.id === selectedEvent.id
                ? { ...e, label }
                : e,
            ),
          );
          setCurrentScreen('home');
        }}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  // ── Trip history ───────────────────────────────────────
  if (currentScreen === 'history') {
    return (
      <TripHistoryScreen
        currentTrip={buildActiveTrip()}
        onSaveTrip={() => {
          setTripStartTime(null);
          setActiveTrip(null);
        }}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  // ── Settings ───────────────────────────────────────────
  if (currentScreen === 'settings') {
    return <SettingsScreen onBack={() => setCurrentScreen('home')} />;
  }

  // ── Home / Monitor screen ──────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>ROAD MONITOR</Text>
            <Text style={styles.title}>Impact detector</Text>
            <Text style={styles.subtitle}>
              Detect and map possible road impacts using your phone&apos;s sensors.
            </Text>
          </View>
          <View style={[styles.statusDot, isTracking && styles.statusDotActive]} />
        </View>

        {/* Trip status */}
        <View style={styles.heroCard}>
          <Text style={styles.cardLabel}>TRIP STATUS</Text>
          <Text style={styles.heroTitle}>
            {isTracking ? 'Sensors are active' : 'Ready for a trip'}
          </Text>
          <Text style={styles.heroText}>
            {isTracking
              ? 'Keep the phone securely mounted. Possible road impacts will appear below.'
              : 'Start a trip to read motion and location data.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={isTracking ? stopTrip : startTrip}
            style={({ pressed }) => [
              styles.primaryButton,
              isTracking && styles.stopButton,
              pressed && styles.buttonPressed,
            ]}
          >
            {isStarting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isTracking ? 'Stop trip' : 'Start trip'}
              </Text>
            )}
          </Pressable>
          {permissionMessage ? (
            <Text style={styles.permissionMessage}>{permissionMessage}</Text>
          ) : null}
        </View>

        {/* Metrics */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>SPEED</Text>
            <Text style={styles.metricValue}>{formatSpeed(currentSpeed)}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>MOTION</Text>
            <Text style={styles.metricValue}>{lastMotion.toFixed(2)} g</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>ROTATION</Text>
            <Text style={styles.metricValue}>{lastRotation.toFixed(2)}</Text>
          </View>
        </View>

        {/* Map */}
        <MapPanel
          events={events}
          sharedIssues={sharedIssues}
          currentLocation={currentLocation}
          routePoints={routePoints}
          onRefresh={refreshSharedReports}
          isRefreshing={isRefreshingShared}
        />

        {/* PC Demo Controls */}
        {Platform.OS === 'web' ? (
          <View style={styles.demoCard}>
            <Text style={styles.cardLabel}>PC DEMO CONTROLS</Text>
            <Text style={styles.demoTitle}>Try the workflow without a phone</Text>
            <Text style={styles.demoText}>
              These buttons create safe sample readings. They do not use your computer&apos;s real motion sensors.
            </Text>
            <View style={styles.demoButtons}>
              <Pressable
                accessibilityRole="button"
                onPress={generateDemoEvents}
                style={({ pressed }) => [styles.demoButton, pressed && styles.buttonPressed]}
              >
                <Text style={styles.demoButtonText}>Generate sample trip</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setIsTracking(true);
                  addDemoImpact();
                }}
                style={({ pressed }) => [styles.demoButtonSecondary, pressed && styles.buttonPressed]}
              >
                <Text style={styles.demoButtonSecondaryText}>Simulate impact</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={clearDemoEvents}
                style={({ pressed }) => [styles.demoButtonSecondary, pressed && styles.buttonPressed]}
              >
                <Text style={styles.demoButtonSecondaryText}>Clear events</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Events list */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Detected events</Text>
            <Text style={styles.storageHint}>
              {storageReady ? 'Saved on this phone' : 'Loading saved events...'}
            </Text>
          </View>
          <View style={styles.sectionActions}>
            <Pressable
              accessibilityRole="button"
              disabled={isSyncing}
              onPress={syncEvents}
              style={({ pressed }) => [styles.syncButton, pressed && styles.buttonPressed]}
            >
              {isSyncing ? (
                <ActivityIndicator color="#5963cd" size="small" />
              ) : (
                <Text style={styles.syncButtonText}>Sync</Text>
              )}
            </Pressable>
            <Text style={styles.eventCount}>{events.length}</Text>
          </View>
        </View>
        {syncMessage ? <Text style={styles.syncMessage}>{syncMessage}</Text> : null}

        {events.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>◌</Text>
            <Text style={styles.emptyTitle}>No possible impacts yet</Text>
            <Text style={styles.emptyText}>
              When the motion signal crosses the threshold, the event will be listed here for review.
            </Text>
          </View>
        ) : (
          events.map((event) => {
            const label = eventLabels[event.id] ?? 'unclassified';
            return (
              <Pressable
                key={event.id}
                accessibilityRole="button"
                onPress={() => {
                  setSelectedEvent({ ...event, label });
                  setCurrentScreen('event-detail');
                }}
                style={({ pressed }) => [
                  styles.eventCard,
                  pressed && styles.buttonPressed,
                ]}
              >
                <View style={styles.eventTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventTitle}>Possible road impact</Text>
                    <Text style={styles.eventTime}>
                      {event.timestamp.toLocaleTimeString()}
                    </Text>
                  </View>
                  <View style={[styles.severityBadge, styles[`severity${event.severity}`]]}>
                    <Text style={styles.severityText}>{event.severity}</Text>
                  </View>
                </View>
                <Text style={styles.eventDetail}>
                  Signal {event.magnitude.toFixed(2)} g · {formatSpeed(event.speedKmh)}
                </Text>
                <Text style={styles.eventLocation}>{formatCoordinates(event)}</Text>
                {label !== 'unclassified' ? (
                  <Text style={styles.eventLabel}>
                    {label.replace('_', ' ')}
                  </Text>
                ) : (
                  <Text style={styles.eventLabelHint}>Tap to classify →</Text>
                )}
              </Pressable>
            );
          })
        )}

        {/* Trip summary when tracking */}
        {isTracking && events.length > 0 ? (
          <View style={styles.summaryCard}>
            <Text style={styles.cardLabel}>CURRENT TRIP SUMMARY</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{events.length}</Text>
                <Text style={styles.summaryLabel}>Events</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>
                  {events.filter((e) => e.severity === 'High').length}
                </Text>
                <Text style={styles.summaryLabel}>High</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>
                  {events.filter((e) => e.severity === 'Medium').length}
                </Text>
                <Text style={styles.summaryLabel}>Medium</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>
                  {events.filter((e) => e.severity === 'Low').length}
                </Text>
                <Text style={styles.summaryLabel}>Low</Text>
              </View>
            </View>
            <Text style={styles.summaryHint}>
              Stop the trip and save it from the History tab.
            </Text>
          </View>
        ) : null}

        <View style={styles.nextCard}>
          <Text style={styles.cardLabel}>NEXT STEPS</Text>
          <Text style={styles.nextTitle}>Real-world calibration</Text>
          <Text style={styles.nextText}>
            1. Mount your phone securely in a vehicle.
            {'\n'}2. Drive a known route with a passenger.
            {'\n'}3. After the trip, label each event.
            {'\n'}4. Export the data for analysis.
          </Text>
        </View>
      </ScrollView>
      {tabBar}
    </SafeAreaView>
  );
}

function TabButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tabBtn, active && styles.tabBtnActive, pressed && styles.buttonPressed]}
    >
      <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#f7f8fc',
    flex: 1,
  },
  container: {
    padding: 22,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  eyebrow: {
    color: '#6570d8',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    color: '#171a2b',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: '#6f7487',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    maxWidth: 310,
  },
  statusDot: {
    backgroundColor: '#c8cbd8',
    borderRadius: 12,
    height: 14,
    marginTop: 8,
    width: 14,
  },
  statusDotActive: {
    backgroundColor: '#39b982',
  },
  heroCard: {
    backgroundColor: '#20264d',
    borderRadius: 24,
    padding: 22,
    shadowColor: '#20264d',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 5,
  },
  cardLabel: {
    color: '#9fa8f5',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 10,
  },
  heroText: {
    color: '#c7cbe2',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#6570e8',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 52,
  },
  stopButton: {
    backgroundColor: '#d45b67',
  },
  buttonPressed: {
    opacity: 0.82,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  permissionMessage: {
    color: '#ffd6d8',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    marginHorizontal: -5,
    marginTop: 14,
  },
  metricCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    marginHorizontal: 5,
    minHeight: 82,
    padding: 12,
  },
  metricLabel: {
    color: '#858a9d',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  metricValue: {
    color: '#252942',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 10,
  },
  demoCard: {
    backgroundColor: '#eef0ff',
    borderRadius: 20,
    marginTop: 18,
    padding: 20,
  },
  demoTitle: {
    color: '#272d6b',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 8,
  },
  demoText: {
    color: '#60678e',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  demoButtons: {
    marginTop: 14,
  },
  demoButton: {
    alignItems: 'center',
    backgroundColor: '#6570e8',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
  },
  demoButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  demoButtonSecondary: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#cfd4ff',
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  demoButtonSecondaryText: {
    color: '#5963cd',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 30,
  },
  sectionActions: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  syncButton: {
    alignItems: 'center',
    backgroundColor: '#e4e7ff',
    borderRadius: 10,
    justifyContent: 'center',
    marginRight: 8,
    minHeight: 30,
    minWidth: 52,
    paddingHorizontal: 10,
  },
  syncButtonText: {
    color: '#5963cd',
    fontSize: 12,
    fontWeight: '800',
  },
  syncMessage: {
    color: '#68708c',
    fontSize: 12,
    marginBottom: 10,
    marginTop: -4,
  },
  sectionTitle: {
    color: '#1b1e31',
    fontSize: 20,
    fontWeight: '800',
  },
  storageHint: {
    color: '#8b90a2',
    fontSize: 12,
    marginTop: 4,
  },
  eventCount: {
    alignItems: 'center',
    backgroundColor: '#e4e7ff',
    borderRadius: 12,
    color: '#5963cd',
    fontSize: 13,
    fontWeight: '800',
    minWidth: 28,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
    textAlign: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 20,
    borderWidth: 1,
    padding: 26,
  },
  emptyIcon: {
    color: '#6570e8',
    fontSize: 42,
    fontWeight: '300',
  },
  emptyTitle: {
    color: '#252942',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 8,
  },
  emptyText: {
    color: '#777c90',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
    textAlign: 'center',
  },
  eventCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
    padding: 16,
  },
  eventTopRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eventTitle: {
    color: '#252942',
    fontSize: 15,
    fontWeight: '800',
  },
  eventTime: {
    color: '#888da0',
    fontSize: 12,
    marginTop: 4,
  },
  severityBadge: {
    borderRadius: 10,
    paddingHorizontal: 9,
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
    fontSize: 11,
    fontWeight: '800',
  },
  eventDetail: {
    color: '#565c72',
    fontSize: 13,
    marginTop: 14,
  },
  eventLocation: {
    color: '#858a9d',
    fontSize: 12,
    marginTop: 6,
  },
  eventLabel: {
    color: '#5963cd',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    textTransform: 'capitalize',
  },
  eventLabelHint: {
    color: '#c8cbd8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    fontStyle: 'italic',
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 16,
    padding: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 10,
  },
  summaryItem: {
    alignItems: 'center',
    backgroundColor: '#f7f8fc',
    borderRadius: 12,
    flex: 1,
    padding: 10,
  },
  summaryNumber: {
    color: '#252942',
    fontSize: 20,
    fontWeight: '800',
  },
  summaryLabel: {
    color: '#888da0',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  summaryHint: {
    color: '#888da0',
    fontSize: 12,
    marginTop: 12,
  },
  nextCard: {
    backgroundColor: '#eef0ff',
    borderRadius: 20,
    marginTop: 20,
    padding: 20,
  },
  nextTitle: {
    color: '#272d6b',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 8,
  },
  nextText: {
    color: '#60678e',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 6,
  },
  // ── Tab bar ──────────────────────────────────────────
  tabBar: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopColor: '#e8eaf2',
    borderTopWidth: 1,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    left: 0,
    paddingVertical: 10,
    position: 'absolute',
    right: 0,
  },
  tabBtn: {
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  tabBtnActive: {
    backgroundColor: '#eef0ff',
  },
  tabBtnText: {
    color: '#888da0',
    fontSize: 14,
    fontWeight: '700',
  },
  tabBtnTextActive: {
    color: '#5963cd',
  },
});
