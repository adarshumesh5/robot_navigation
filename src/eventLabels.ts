/**
 * Classification labels for detected road events.
 * Users can label an event after it is detected.
 */
export type EventLabel =
  | 'unclassified'
  | 'pothole'
  | 'speed_bump'
  | 'rough_road'
  | 'manhole_cover'
  | 'crack'
  | 'drain_grate'
  | 'false_positive'
  | 'unknown';

export const EVENT_LABEL_OPTIONS: { value: EventLabel; label: string; emoji: string }[] = [
  { value: 'unclassified', label: 'Not labeled yet', emoji: '🔲' },
  { value: 'pothole', label: 'Pothole', emoji: '🕳️' },
  { value: 'speed_bump', label: 'Speed bump', emoji: '⏫' },
  { value: 'rough_road', label: 'Rough road', emoji: '🪨' },
  { value: 'manhole_cover', label: 'Manhole cover', emoji: '🔘' },
  { value: 'crack', label: 'Crack', emoji: '💲' },
  { value: 'drain_grate', label: 'Drain grate', emoji: '🪟' },
  { value: 'false_positive', label: 'False positive', emoji: '❌' },
  { value: 'unknown', label: 'Not sure', emoji: '❓' },
];

export function labelForValue(value: EventLabel): string {
  return EVENT_LABEL_OPTIONS.find((opt) => opt.value === value)?.label ?? value;
}

export function emojiForValue(value: EventLabel): string {
  return EVENT_LABEL_OPTIONS.find((opt) => opt.value === value)?.emoji ?? '🔲';
}
