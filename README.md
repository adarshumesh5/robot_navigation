# Robot Navigation

A cross-platform mobile proof of concept for detecting possible potholes from phone motion sensors and location data.

> **Important:** This is an experimental road-impact detector, not a certified safety system. It can produce false positives and must not be used to operate a vehicle or make emergency decisions.

## Current MVP

- Start and stop a trip manually.
- Read the phone accelerometer and gyroscope while the trip is active.
- Read foreground GPS location and speed.
- Flag large motion changes as possible road impacts while the vehicle is moving.
- Ignore stationary movement and apply a short cooldown between detections.
- Keep detected events on the phone after the app is restarted.
- Display local event markers on a map.
- Upload saved events to a local development API with the **Sync** button.
- Group shared events into nearby road issues and calculate a starter confidence score.

The app currently senses while it is open and a trip is active. Background tracking, production hosting, user accounts, machine-learning classification, and government integration are not included yet.

## Project structure

```text
App.tsx                  Mobile application screen and sensor subscriptions
src/impactDetector.ts    Initial motion detector
src/eventStorage.ts      On-device event persistence
src/api.ts               Mobile-to-API client
server/index.js          Local development API
server/aggregation.js    Nearby-event grouping and confidence scoring
server/README.md         API-specific instructions
```

## Requirements

- Node.js 20.19.4 or newer.
- npm.
- An Android phone or iPhone for meaningful sensor testing.
- Expo Go for the easiest development installation.
- A computer and phone connected to the same Wi-Fi network.

## Run the app on a phone with Expo Go

1. Clone or download this repository.
2. Open a terminal in the project directory.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start Expo:

   ```bash
   npm start
   ```

5. Install **Expo Go** from Google Play or the Apple App Store.
6. Scan the QR code shown by Expo:
   - Android: scan it from inside Expo Go.
   - iPhone: scan it with the Camera app and open it in Expo Go.
7. Accept location permission when starting a trip.
8. Secure the phone in a fixed mount. Do not hold or operate it while driving.
9. Start a trip and review possible events after traveling over a safe, known road.

A simulator can check the interface, but a physical phone is required to test the accelerometer, gyroscope, GPS, and real road vibration.

## Run the local synchronization API

The app can work without the API. To test uploading and shared reports, open a second terminal in the project directory and run:

```bash
npm run server
```

The API listens on port `8787`.

When using a physical phone, `localhost` means the phone itself, not the computer. Set the computer's local IP address before starting Expo. Create a local `.env.local` file in the project root containing:

```text
EXPO_PUBLIC_API_URL=http://192.168.1.20:8787
```

Replace `192.168.1.20` with the computer's IPv4 address. Restart Expo after changing the file. If synchronization fails, check that:

- the phone and computer are on the same Wi-Fi network,
- the computer firewall allows port `8787`,
- the API terminal is still running,
- the URL uses the computer's local IP rather than `localhost`.

Then press **Sync** in the app. The local server stores development events in `server/data/events.json`; that file is ignored by Git and is not production storage.

## Testing workflow

Use only a safe, controlled route and have another person operate the test phone when possible.

1. Test the app while stationary. It should not create events from ordinary phone movement.
2. Test smooth roads and note any false detections.
3. Test a known speed bump or rough surface at a safe speed.
4. Test a known pothole only when it is safe and legal to do so.
5. Compare the event time and map location with the actual road feature.
6. Repeat the same route with different phone positions and vehicles.
7. Review false positives and missed events before changing thresholds.

The current algorithm is a starter heuristic based on acceleration magnitude, GPS speed, and a cooldown. It should not yet be described as an accurate pothole classifier.

## Useful commands

```bash
npm run typecheck  # TypeScript validation
npx expo-doctor    # Expo dependency and configuration checks
npm start          # Start the mobile app development server
npm run server     # Start the local development API
```

## Map notes

The mobile app displays custom event markers on top of a map. It does not modify Google Maps' official road data. Android production builds may require a map-provider API key; that configuration has intentionally not been added to this early prototype.

## Git branch workflow

The project was developed in dependency order:

```text
main
  → feature/phase-1-sensor-trip
  → feature/phase-2-local-storage
  → feature/phase-3-map-view
  → feature/phase-4-backend-sync
  → feature/phase-5-report-aggregation
```

Each later branch contains the commits from the earlier phase. To review the complete implementation, merge the final phase branch into `main`, or merge the phase branches one at a time in order.

## Before a public release

This prototype needs additional work before public distribution:

- background location permissions and battery optimization,
- production database and hosting,
- authentication and authorization,
- encryption, rate limiting, and abuse protection,
- privacy policy and data deletion controls,
- stronger pothole classification and road-segment matching,
- testing across phone models, vehicles, and road types,
- administrator dashboard and authority reporting workflow,
- signed Android and iOS builds.
