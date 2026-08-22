import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, UrlTile, type Region } from 'react-native-maps';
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
  routePoints: Coordinate[];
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
  routePoints,
  onRefresh,
  isRefreshing,
}: MapPanelProps) {
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [followMode, setFollowMode] = useState(true);

  useEffect(() => {
    if (!currentLocation || !followMode) return;
    setRegion({
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      latitudeDelta: 0.008,
      longitudeDelta: 0.008,
    });
  }, [currentLocation, followMode]);

  return (
    <View style={styles.mapCard}>
      <View style={styles.mapHeader}>
        <View>
          <Text style={styles.cardLabel}>ROAD MAP</Text>
          <Text style={styles.mapTitle}>Live location tracking</Text>
        </View>
        <View style={styles.headerActions}>
          {currentLocation ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setFollowMode((prev) => !prev)}
              style={({ pressed }) => [
                styles.followButton,
                followMode && styles.followButtonActive,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.followText, followMode && styles.followTextActive]}>
                {followMode ? '📍 Following' : '📍 Follow me'}
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={isRefreshing}
            onPress={onRefresh}
            style={styles.refreshButton}
          >
            {isRefreshing ? (
              <ActivityIndicator color="#5963cd" size="small" />
            ) : (
              <Text style={styles.refreshText}>{sharedIssues.length} shared</Text>
            )}
          </Pressable>
        </View>
      </View>
      <MapView
        style={styles.map}
        initialRegion={DEFAULT_REGION}
        region={region}
        showsUserLocation={!!currentLocation}
        showsMyLocationButton={false}
        mapType="none"
      >
        <UrlTile
          urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          tileSize={256}
        />
        {/* GPS route trail */}
        {routePoints.length > 1 ? (
          <Polyline
            coordinates={routePoints}
            strokeColor="#6570e8"
            strokeWidth={4}
          />
        ) : null}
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
              title="Possible road impact"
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
      {routePoints.length > 1 ? (
        <Text style={styles.routeInfo}>
          🛤️ Route: {routePoints.length} GPS points recorded
        </Text>
      ) : null}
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
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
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
  followButton: {
    alignItems: 'center',
    backgroundColor: '#eef0ff',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 30,
    paddingHorizontal: 10,
  },
  followButtonActive: {
    backgroundColor: '#6570e8',
  },
  followText: {
    color: '#5963cd',
    fontSize: 11,
    fontWeight: '800',
  },
  followTextActive: {
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.8,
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
    height: 300,
    width: '100%',
  },
  routeInfo: {
    color: '#5963cd',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  mapAttribution: {
    color: '#777c90',
    fontSize: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
