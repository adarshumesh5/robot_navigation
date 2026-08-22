import type { ImpactEvent } from '../App';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';

export type SyncResult = {
  accepted: number;
  duplicates: number;
};

export type RoadIssue = {
  key: string;
  latitude: number;
  longitude: number;
  reports: number;
  severity: 'Low' | 'Medium' | 'High';
  averageMagnitude: number;
  confidence: number;
  firstSeen: string;
  lastSeen: string;
};

export async function fetchRoadIssues(): Promise<RoadIssue[]> {
  const response = await fetch(`${API_BASE_URL}/api/road-issues`);
  if (!response.ok) {
    throw new Error(`Could not load road issues: ${response.status}`);
  }

  const payload = (await response.json()) as { issues: RoadIssue[] };
  return payload.issues;
}

export async function syncImpactEvents(events: ImpactEvent[]): Promise<SyncResult> {
  const response = await fetch(`${API_BASE_URL}/api/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      events: events.map((event) => ({
        ...event,
        timestamp: event.timestamp.toISOString(),
      })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Sync failed with status ${response.status}`);
  }

  return (await response.json()) as SyncResult;
}
