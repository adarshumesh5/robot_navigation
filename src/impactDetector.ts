export type ImpactSeverity = 'Low' | 'Medium' | 'High';

export type ImpactSample = {
  x: number;
  y: number;
  z: number;
  speedKmh: number | null;
  now: number;
  lastImpactAt: number;
};

export type ImpactDetection = {
  magnitude: number;
  severity: ImpactSeverity;
};

export const SENSOR_INTERVAL_MS = 100;
export const IMPACT_THRESHOLD_G = 0.55;
export const IMPACT_COOLDOWN_MS = 2500;
export const MIN_TRAVEL_SPEED_KMH = 8;

/**
 * Returns the size of the acceleration vector after removing the phone's
 * approximate 1g resting acceleration. This is orientation-independent for
 * the first prototype, regardless of how the phone is mounted.
 */
export function motionChangeInG(x: number, y: number, z: number): number {
  const totalAcceleration = Math.sqrt(x * x + y * y + z * z);
  return Math.abs(totalAcceleration - 1);
}

export function severityForMagnitude(magnitude: number): ImpactSeverity {
  if (magnitude >= 1.1) return 'High';
  if (magnitude >= 0.8) return 'Medium';
  return 'Low';
}

export function detectPossibleImpact(sample: ImpactSample): ImpactDetection | null {
  const magnitude = motionChangeInG(sample.x, sample.y, sample.z);
  const isMoving = sample.speedKmh !== null && sample.speedKmh >= MIN_TRAVEL_SPEED_KMH;
  const isPastCooldown = sample.now - sample.lastImpactAt >= IMPACT_COOLDOWN_MS;

  if (!isMoving || magnitude < IMPACT_THRESHOLD_G || !isPastCooldown) {
    return null;
  }

  return {
    magnitude,
    severity: severityForMagnitude(magnitude),
  };
}
