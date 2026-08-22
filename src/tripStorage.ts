import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ImpactEvent } from '../App';
import type { EventLabel } from './eventLabels';

const TRIPS_KEY = '@robot-navigation/trips';
const SETTINGS_KEY = '@robot-navigation/settings';

/**
 * A single trip groups detected events and stores summary metadata.
 */
export type Trip = {
  id: string;
  name: string;
  startedAt: string;
  endedAt: string;
  events: LabeledImpactEvent[];
  startLatitude: number | null;
  startLongitude: number | null;
  endLatitude: number | null;
  endLongitude: number | null;
};

export type LabeledImpactEvent = ImpactEvent & {
  label: EventLabel;
};

export type AppSettings = {
  impactThreshold: number;
  cooldownMs: number;
  minSpeedKmh: number;
  maxEventsPerTrip: number;
  highSeverityThreshold: number;
  mediumSeverityThreshold: number;
};

const DEFAULT_SETTINGS: AppSettings = {
  impactThreshold: 0.55,
  cooldownMs: 2500,
  minSpeedKmh: 8,
  maxEventsPerTrip: 100,
  highSeverityThreshold: 1.1,
  mediumSeverityThreshold: 0.8,
};

// ── Trip storage ────────────────────────────────────────

export async function loadTrips(): Promise<Trip[]> {
  const raw = await AsyncStorage.getItem(TRIPS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Trip[];
  } catch {
    return [];
  }
}

export async function saveTrips(trips: Trip[]): Promise<void> {
  await AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
}

export async function addTrip(trip: Trip): Promise<void> {
  const trips = await loadTrips();
  trips.unshift(trip);
  // Keep last 50 trips
  await saveTrips(trips.slice(0, 50));
}

export async function deleteTrip(tripId: string): Promise<void> {
  const trips = await loadTrips();
  await saveTrips(trips.filter((t) => t.id !== tripId));
}

// ── Settings storage ────────────────────────────────────

export async function loadSettings(): Promise<AppSettings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!raw) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getDefaultSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS };
}

// ── Helpers ─────────────────────────────────────────────

export function tripDuration(trip: Trip): string {
  const start = new Date(trip.startedAt).getTime();
  const end = new Date(trip.endedAt).getTime();
  const ms = end - start;
  if (ms < 0) return '—';
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export function tripSummary(trip: Trip) {
  const total = trip.events.length;
  const potholes = trip.events.filter((e) => e.label === 'pothole').length;
  const speedBumps = trip.events.filter((e) => e.label === 'speed_bump').length;
  const high = trip.events.filter((e) => e.severity === 'High').length;
  const medium = trip.events.filter((e) => e.severity === 'Medium').length;
  const low = trip.events.filter((e) => e.severity === 'Low').length;

  return { total, potholes, speedBumps, high, medium, low };
}

export function exportTripsAsJson(trips: Trip[]): string {
  return JSON.stringify(trips, null, 2);
}

export function exportTripsAsCsv(trips: Trip[]): string {
  const header = 'Trip,Date,Duration,Events,Potholes,Speed Bumps,High,Medium,Low';
  const rows = trips.map((trip) => {
    const s = tripSummary(trip);
    return [
      trip.name,
      new Date(trip.startedAt).toLocaleDateString(),
      tripDuration(trip),
      s.total,
      s.potholes,
      s.speedBumps,
      s.high,
      s.medium,
      s.low,
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export function exportEventsAsCsv(
  trips: Trip[],
): string {
  const header = 'Trip,Time,Severity,Magnitude,Speed km/h,Latitude,Longitude,Label';
  const rows = trips.flatMap((trip) =>
    trip.events.map((event) => [
      trip.name,
      event.timestamp,
      event.severity,
      event.magnitude.toFixed(3),
      event.speedKmh ?? '',
      event.latitude ?? '',
      event.longitude ?? '',
      event.label,
    ].join(',')),
  );
  return [header, ...rows].join('\n');
}
