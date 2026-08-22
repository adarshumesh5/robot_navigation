import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, UrlTile, type Region } from 'react-native-maps';
import type { ImpactEvent } from '../App';
import type { RoadIssue } from './api';

type Coordinate = {
  latitude: number;
  longitude: number;
};

export type MapPanelProps = {
  events: ImpactEvent[];
  sharedIssues: RoadIssue[];
  currentLocation: Coordinate | null;
  onRefresh: () => void;
  isRefreshing: boolean;
};

const DEFAULT_REGION: Region = {
  latitude: 20,
  longitude: 0,
  latitudeDelta: 80,
  longitudeDelta: 80,
};

function formatSpeed(speedKmh: number | null): string {
  if (speedKmh === null) return 'Waiting for GPS';
  return `${Math.round(speedKmh)} km/h`;
}

export default function MapPanel({
  events,
  sharedIssues,
  currentLocation,
  onRefresh,
  isRefreshing,
}: MapPanelProps) {
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);

  useEffect(() => {
    if (!currentLocation) return;
    setRegion({
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      latitudeDelta: 0.03,
      longitudeDelta: 0.03,
    });
  }, [currentLocation]);

  return (
    <View style={styles.mapCard}>
      <View style={styles.mapHeader}>
        <View>
          <Text style={styles.cardLabel}>ROAD MAP</Text>
          <Text style={styles.mapTitle}>Possible impact locations</Text>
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
            <Text style={styles.refreshText}>{sharedIssues.length} shared · Refresh</Text>
          )}
        </Pressable>
      </View>
      <MapView
        style={styles.map}
        initialRegion={DEFAULT_REGION}
        region={region}
        mapType="none"
      >
        <UrlTile
          urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          tileSize={256}
        />
        {events.map((event) =>
          event.latitude !== null && event.longitude !== null ? (
            <Marker
              key={event.id}
              coordinate={{ latitude: event.latitude, longitude: event.longitude }}
              pinColor={
                event.severity === 'High'
                  ? '#d45b67'
                  : event.severity === 'Medium'
                    ? '#e1a52e'
                    : '#6570e8'
              }
              title="Local possible road impact"
              description={`${event.severity} · ${formatSpeed(event.speedKmh)}`}
            />
          ) : null,
        )}
        {sharedIssues.map((issue) => (
          <Marker
            key={`shared-${issue.key}`}
            coordinate={{ latitude: issue.latitude, longitude: issue.longitude }}
            pinColor={issue.severity === 'High' ? '#a72e3e' : '#3d52bd'}
            title="Shared road issue"
            description={`${issue.reports} report(s) · ${issue.confidence}% confidence`}
          />
        ))}
      </MapView>
      <Text style={styles.mapAttribution}>© OpenStreetMap contributors</Text>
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
  map: {
    height: 250,
    width: '100%',
  },
  mapAttribution: {
    color: '#777c90',
    fontSize: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
