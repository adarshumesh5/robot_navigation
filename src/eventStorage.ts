import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ImpactEvent } from '../App';

const IMPACT_EVENTS_KEY = '@robot-navigation/impact-events';

type StoredImpactEvent = Omit<ImpactEvent, 'timestamp'> & {
  timestamp: string;
};

export async function loadImpactEvents(): Promise<ImpactEvent[]> {
  const rawEvents = await AsyncStorage.getItem(IMPACT_EVENTS_KEY);
  if (!rawEvents) return [];

  try {
    const parsedEvents = JSON.parse(rawEvents) as StoredImpactEvent[];
    return parsedEvents
      .filter((event) => event && typeof event.timestamp === 'string')
      .map((event) => ({
        ...event,
        timestamp: new Date(event.timestamp),
      }));
  } catch {
    return [];
  }
}

export async function saveImpactEvents(events: ImpactEvent[]): Promise<void> {
  const storedEvents: StoredImpactEvent[] = events.map((event) => ({
    ...event,
    timestamp: event.timestamp.toISOString(),
  }));

  await AsyncStorage.setItem(IMPACT_EVENTS_KEY, JSON.stringify(storedEvents));
}

export async function clearImpactEvents(): Promise<void> {
  await AsyncStorage.removeItem(IMPACT_EVENTS_KEY);
}
