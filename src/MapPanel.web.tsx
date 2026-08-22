import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ImpactEvent } from '../App';
import type { RoadIssue } from './api';
import type { MapPanelProps } from './MapPanel.native';

type Point = {
  id: string;
  latitude: number;
  longitude: number;
  color: string;
  title: string;
};

function clamp(value: number): number {
  return Math.min(94, Math.max(6, value));
}

function pointsForProps(events: ImpactEvent[], sharedIssues: RoadIssue[]): Point[] {
  const localPoints = events.flatMap((event) => {
    if (event.latitude === null || event.longitude === null) return [];
    return [{
      id: event.id,
      latitude: event.latitude,
      longitude: event.longitude,
      color: event.severity === 'High' ? '#d45b67' : event.severity === 'Medium' ? '#e1a52e' : '#6570e8',
      title: 'Local impact',
    }];
  });

  const sharedPoints = sharedIssues.map((issue) => ({
    id: `shared-${issue.key}`,
    latitude: issue.latitude,
    longitude: issue.longitude,
    color: issue.severity === 'High' ? '#a72e3e' : '#3d52bd',
    title: 'Shared issue',
  }));

  return [...localPoints, ...sharedPoints];
}

export default function MapPanel({
  events,
  sharedIssues,
  onRefresh,
  isRefreshing,
}: MapPanelProps) {
  const points = pointsForProps(events, sharedIssues);
  const centerLatitude = points.length
    ? points.reduce((total, point) => total + point.latitude, 0) / points.length
    : 20;
  const centerLongitude = points.length
    ? points.reduce((total, point) => total + point.longitude, 0) / points.length
    : 0;
  const latitudeSpan = Math.max(
    0.02,
    ...points.map((point) => Math.abs(point.latitude - centerLatitude) * 2),
  );
  const longitudeSpan = Math.max(
    0.02,
    ...points.map((point) => Math.abs(point.longitude - centerLongitude) * 2),
  );

  return (
    <View style={styles.mapCard}>
      <View style={styles.mapHeader}>
        <View>
          <Text style={styles.cardLabel}>PC DEMO MAP</Text>
          <Text style={styles.mapTitle}>Local event preview</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isRefreshing}
          onPress={onRefresh}
          style={styles.refreshButton}
        >
          {isRefreshing ? (
            <ActivityIndicator color="#5963cd" size="small" />
          ) : (
            <Text style={styles.refreshText}>{points.length} markers · Refresh</Text>
          )}
        </Pressable>
      </View>
      <View style={styles.canvas}>
        <View style={[styles.gridLine, styles.horizontalLineOne]} />
        <View style={[styles.gridLine, styles.horizontalLineTwo]} />
        <View style={[styles.gridLine, styles.verticalLineOne]} />
        <View style={[styles.gridLine, styles.verticalLineTwo]} />
        <Text style={styles.demoLabel}>Browser demo — simulated map surface</Text>
        {points.map((point) => {
          const left = clamp(50 + ((point.longitude - centerLongitude) / longitudeSpan) * 88);
          const top = clamp(50 - ((point.latitude - centerLatitude) / latitudeSpan) * 88);
          return (
            <View
              key={point.id}
              style={[styles.marker, { backgroundColor: point.color, left: `${left}%`, top: `${top}%` }]}
            >
              <Text style={styles.markerText}>{point.title}</Text>
            </View>
          );
        })}
        {points.length === 0 ? (
          <Text style={styles.emptyText}>Use the demo controls below to create sample events.</Text>
        ) : null}
      </View>
      <Text style={styles.mapAttribution}>PC preview only · phone builds use OpenStreetMap tiles</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 24,
    overflow: 'hidden',
  },
  mapHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  cardLabel: {
    color: '#6570d8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  mapTitle: {
    color: '#252942',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
  },
  refreshButton: {
    alignItems: 'center',
    backgroundColor: '#e4e7ff',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 30,
    paddingHorizontal: 10,
  },
  refreshText: {
    color: '#5963cd',
    fontSize: 11,
    fontWeight: '800',
  },
  canvas: {
    backgroundColor: '#e9eff1',
    height: 250,
    overflow: 'hidden',
    position: 'relative',
  },
  gridLine: {
    backgroundColor: '#c7d2d4',
    position: 'absolute',
  },
  horizontalLineOne: {
    height: 2,
    left: 0,
    right: 0,
    top: '33%',
  },
  horizontalLineTwo: {
    height: 2,
    left: 0,
    right: 0,
    top: '66%',
  },
  verticalLineOne: {
    bottom: 0,
    left: '33%',
    top: 0,
    width: 2,
  },
  verticalLineTwo: {
    bottom: 0,
    left: '66%',
    top: 0,
    width: 2,
  },
  demoLabel: {
    color: '#77858a',
    fontSize: 11,
    left: 12,
    position: 'absolute',
    top: 10,
  },
  marker: {
    alignItems: 'center',
    borderColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 2,
    height: 16,
    justifyContent: 'center',
    marginLeft: -8,
    marginTop: -8,
    position: 'absolute',
    width: 16,
  },
  markerText: {
    color: '#36404b',
    fontSize: 10,
    left: 12,
    position: 'absolute',
    top: -2,
    width: 80,
  },
  emptyText: {
    color: '#77858a',
    fontSize: 13,
    left: 20,
    position: 'absolute',
    right: 20,
    textAlign: 'center',
    top: '50%',
  },
  mapAttribution: {
    color: '#777c90',
    fontSize: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
