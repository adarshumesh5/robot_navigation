# Road Monitor

A cross-platform mobile proof of concept for detecting possible road impacts (potholes, speed bumps, cracks) from phone motion sensors and location data, then mapping them for road authorities.

> **Important:** This is an experimental road-impact detector, not a certified safety system. It can produce false positives and must not be used to operate a vehicle or make emergency decisions.

## Features

### Core detection
- Start and stop a trip manually.
- Read the phone accelerometer and gyroscope while the trip is active.
- Read foreground GPS location and speed.
- Flag large motion changes as possible road impacts while the vehicle is moving.
- Ignore stationary movement and apply a short cooldown between detections.

### Event management
- Keep detected events on the phone after the app is restarted.
- **Tap any event to classify it** as: pothole, speed bump, rough road, manhole cover, crack, drain grate, false positive, or unknown.
- View detailed event information (time, severity, signal strength, speed, coordinates, classification).

### Map display
- **Android/iPhone:** Real OpenStreetMap tiles with event markers (free, no API key needed).
- **PC browser:** Interactive Leaflet OpenStreetMap with clickable markers and popups.
- Color-coded markers by severity (red = High, orange = Medium, blue = Low).
- Shared road issues shown with report counts.

### Trip history and export
- Save completed trips with all labeled events.
- View past trips with summary statistics (total events, potholes, severity breakdown).
- **Export data** as JSON or CSV for analysis and government reporting.
- Export individual events or full trip summaries.

### Settings
- Adjust impact detection threshold (sensitivity).
- Configure cooldown between detections.
- Set minimum travel speed.
- Adjust severity thresholds.
- Reset to defaults.

### Onboarding
- 4-step welcome guide for first-time users.
- Explains how the app works, safety guidelines, and how to classify events.

### Synchronization
- Upload events to a local development API.
- Group nearby events into shared road issues with confidence scores.

## Project structure

```text
App.tsx                              Main application screen with tab navigation
src/impactDetector.ts                Motion detector (accelerometer + gyroscope)
src/eventStorage.ts                  On-device event persistence
src/tripStorage.ts                   Trip history, settings, and export helpers
src/eventLabels.ts                   Event classification labels
src/api.ts                           Mobile-to-API client
src/MapPanel.tsx                     Platform-agnostic map export
src/MapPanel.native.tsx              OpenStreetMap tile map (Android/iPhone)
src/MapPanel.web.tsx                 Leaflet interactive map (browser)
src/screens/OnboardingScreen.tsx     First-time user guide
src/screens/TripHistoryScreen.tsx    Trip list, statistics, and data export
src/screens/EventDetailScreen.tsx    Event detail and classification
src/screens/SettingsScreen.tsx       App settings and sensitivity tuning
server/index.js                      Local development API
server/aggregation.js                Nearby-event grouping and confidence scoring
server/README.md                     API-specific instructions
```

## Requirements

- Node.js 20.19.4 or newer.
- npm.
- An Android phone or iPhone for meaningful sensor testing.
- Expo Go for the easiest development installation.
- A computer and phone connected to the same Wi-Fi network (for API sync).

## Quick start

### Run on your phone (recommended)

```bash
npm install
npm start
```

1. Install **Expo Go** from Google Play or the Apple App Store.
2. Scan the QR code shown by Expo.
3. Allow location permission when starting a trip.
4. Mount the phone securely. Do not operate it while driving.
5. Start a trip and review possible events after traveling.

### Run the PC browser demo

Test the complete workflow without a phone (simulated sensors):

```bash
npm install
npm run web
```

Open the local URL. Use **Generate sample trip** or **Simulate impact** to create test events. You can:
- See events on the interactive Leaflet map.
- Tap events to classify them (pothole, speed bump, etc.).
- View trip summary statistics.
- Test Sync and Refresh controls.

### Run the local API (optional)

For event synchronization testing:

```bash
npm run server
```

For a physical phone, create `.env.local` in the project root:

```text
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:8787
```

Restart Expo after adding that file.

## Testing workflow

1. Mount the phone securely in a vehicle.
2. Start a trip before driving.
3. Drive a safe, known route.
4. Stop the trip after driving.
5. **Classify each event** by tapping it in the event list.
6. Save the trip from the History tab.
7. Export the data as CSV for analysis.
8. Repeat with different phone positions and vehicles.

## Build an installable Android APK

1. Create a free Expo account at [expo.dev](https://expo.dev/).
2. Log in: `npx eas-cli login`
3. Build: `npm run build:android:preview`
4. Download the APK from the EAS build page.
5. Install on an Android phone and allow installation from the file manager.

## Free map provider

The app does **not** use Google Maps. It uses **OpenStreetMap** tiles:
- No Google Maps API key required.
- No billing account required.
- Free with attribution for small-scale testing.
- Public tile servers have usage limits; a hosted provider is needed for production.

## Git branch workflow

```text
main (stable)
  → feature/phase-0-foundation
  → feature/phase-1-sensor-trip
  → feature/phase-2-local-storage
  → feature/phase-3-map-view
  → feature/phase-4-backend-sync
  → feature/phase-5-report-aggregation
  → feature/android-apk-free-map
  → feature/pc-browser-demo
  → feature/utility-features    ← current: all utility features
```

Each later branch contains commits from earlier phases.

## Before a public release

- Background location permissions and battery optimization.
- Production database and hosting.
- Authentication and authorization.
- Encryption, rate limiting, and abuse protection.
- Privacy policy and data deletion controls.
- ML-based pothole classification (train on labeled data).
- Testing across phone models, vehicles, and road types.
- Administrator dashboard and authority reporting workflow.
- Signed Android and iOS builds.
- Production map-tile provider.
