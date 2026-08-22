# Robot Navigation

A cross-platform mobile proof of concept for detecting possible potholes from phone motion sensors and location data.

## Current MVP

- Start and stop a trip manually.
- Read the phone accelerometer and gyroscope while the trip is active.
- Read foreground GPS location and speed.
- Flag large motion changes as possible road impacts while the vehicle is moving.
- Ignore stationary movement and apply a short cooldown between detections.
- Keep detected events visible in the app for review.
- Display event markers on a local map.
- Upload saved events to the local development API with the Sync button.

This is an early experiment, not a certified pothole detector. The first goal is to collect real sensor data and learn which signals are useful.

## Run locally

1. Install Node.js.
2. From this directory run `npm install`.
3. Run `npm start`.
4. Open the project with Expo Go or an Android/iOS simulator.

A physical phone is required to test the motion sensors. Location permission is requested only when a trip starts. Background tracking is intentionally not included yet. The optional local development API is documented in `server/README.md`.

To run the local API in a second terminal:

```bash
npm run server
```

When using a physical phone, set `EXPO_PUBLIC_API_URL` to the computer's local network address instead of `localhost`.

## Next steps

1. Add shared report aggregation and confidence scoring.
2. Test on different phones and vehicles.
3. Tune the detector using labeled road data.
4. Replace the development API with authenticated production infrastructure.
