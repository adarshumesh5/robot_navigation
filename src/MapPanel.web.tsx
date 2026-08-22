import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ImpactEvent } from '../App';
import type { RoadIssue } from './api';
import type { MapPanelProps } from './MapPanel.native';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeafletMap = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeafletLib = any;

export default function MapPanel({
  events,
  sharedIssues,
  currentLocation,
  routePoints,
  onRefresh,
  isRefreshing,
}: MapPanelProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<unknown[]>([]);
  const trailRef = useRef<unknown>(null);
  const followRef = useRef(true);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const init = async () => {
      if (typeof document !== 'undefined' && !document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      const L: LeafletLib = (await import('leaflet')).default;

      const map: LeafletMap = L.map(mapRef.current!, {
        center: currentLocation
          ? [currentLocation.latitude, currentLocation.longitude]
          : [20.5937, 78.9629],
        zoom: 16,
        zoomControl: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    };

    void init();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pan map to follow current location
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !currentLocation || !followRef.current) return;
    map.setView([currentLocation.latitude, currentLocation.longitude], 16);
  }, [currentLocation]);

  // Update markers and trail
  useEffect(() => {
    const updateMap = async () => {
      const map: LeafletMap = mapInstanceRef.current;
      if (!map) return;

      const L: LeafletLib = (await import('leaflet')).default;

      // Clear old markers
      markersRef.current.forEach((m) => map.removeLayer(m));
      markersRef.current = [];

      // Event markers
      events.forEach((event) => {
        if (event.latitude === null || event.longitude === null) return;
        const color =
          event.severity === 'High'
            ? '#d45b67'
            : event.severity === 'Medium'
              ? '#e1a52e'
              : '#6570e8';
        const icon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="
            width:14px;height:14px;border-radius:50%;
            background:${color};border:2px solid #fff;
            box-shadow:0 1px 4px rgba(0,0,0,0.3);
          "></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        const marker = L.marker([event.latitude, event.longitude], { icon })
          .bindPopup(
            `<b>Possible impact</b><br/>Severity: ${event.severity}<br/>Signal: ${event.magnitude.toFixed(2)} g<br/>${event.speedKmh !== null ? `${Math.round(event.speedKmh)} km/h` : 'Speed unknown'}`,
          )
          .addTo(map);
        markersRef.current.push(marker);
      });

      // Shared issue markers
      sharedIssues.forEach((issue) => {
        const color = issue.severity === 'High' ? '#a72e3e' : '#3d52bd';
        const icon = L.divIcon({
          className: 'custom-marker shared',
          html: `<div style="
            width:18px;height:18px;border-radius:50%;
            background:${color};border:3px solid #fff;
            box-shadow:0 2px 6px rgba(0,0,0,0.35);
            display:flex;align-items:center;justify-content:center;
            font-size:10px;color:#fff;font-weight:bold;
          ">${issue.reports}</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        const marker = L.marker([issue.latitude, issue.longitude], { icon })
          .bindPopup(
            `<b>Shared road issue</b><br/>Reports: ${issue.reports}<br/>Confidence: ${issue.confidence}%<br/>Avg magnitude: ${issue.averageMagnitude.toFixed(2)} g`,
          )
          .addTo(map);
        markersRef.current.push(marker);
      });

      // Current location marker
      if (currentLocation) {
        const locIcon = L.divIcon({
          className: 'current-location',
          html: `<div style="
            width:14px;height:14px;border-radius:50%;
            background:#4285f4;border:3px solid #fff;
            box-shadow:0 0 10px rgba(66,133,244,0.7);
          "></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        const locMarker = L.marker(
          [currentLocation.latitude, currentLocation.longitude],
          { icon: locIcon, zIndexOffset: 1000 },
        )
          .bindPopup('<b>📍 Your location</b>')
          .addTo(map);
        markersRef.current.push(locMarker);
      }

      // Route trail polyline
      if (trailRef.current) {
        map.removeLayer(trailRef.current);
        trailRef.current = null;
      }
      if (routePoints.length > 1) {
        const latlngs = routePoints.map(
          (p) => [p.latitude, p.longitude] as [number, number],
        );
        trailRef.current = L.polyline(latlngs, {
          color: '#6570e8',
          weight: 4,
          opacity: 0.8,
        }).addTo(map);
      }
    };

    void updateMap();
  }, [events, sharedIssues, currentLocation, routePoints]);

  const totalMarkers =
    events.length + sharedIssues.length + (currentLocation ? 1 : 0);

  return (
    <View style={styles.mapCard}>
      <View style={styles.mapHeader}>
        <View>
          <Text style={styles.cardLabel}>ROAD MAP</Text>
          <Text style={styles.mapTitle}>Live location tracking</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              followRef.current = !followRef.current;
            }}
            style={styles.refreshButton}
          >
            <Text style={styles.refreshText}>📍 Follow</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={isRefreshing}
            onPress={onRefresh}
            style={styles.refreshButton}
          >
            {isRefreshing ? (
              <ActivityIndicator color="#5963cd" size="small" />
            ) : (
              <Text style={styles.refreshText}>
                {totalMarkers} markers
              </Text>
            )}
          </Pressable>
        </View>
      </View>
      <div
        ref={mapRef}
        style={{
          height: 350,
          width: '100%',
          borderRadius: 0,
          zIndex: 1,
        }}
      />
      {routePoints.length > 1 ? (
        <Text style={styles.routeInfo}>
          🛤️ Route: {routePoints.length} GPS points recorded
        </Text>
      ) : null}
      <Text style={styles.mapAttribution}>
        © OpenStreetMap contributors · Live tracking preview
      </Text>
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
