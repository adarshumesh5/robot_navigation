import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  getDefaultSettings,
  loadSettings,
  saveSettings,
  type AppSettings,
} from '../tripStorage';

type Props = {
  onBack: () => void;
};

export default function SettingsScreen({ onBack }: Props) {
  const [settings, setSettings] = useState<AppSettings>(getDefaultSettings());

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  const update = async (partial: Partial<AppSettings>) => {
    const next = { ...settings, ...partial };
    setSettings(next);
    await saveSettings(next);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.screenTitle}>Settings</Text>
      </View>

      <Text style={styles.sectionTitle}>Detection</Text>
      <View style={styles.card}>
        <SettingRow
          label="Impact threshold"
          value={`${settings.impactThreshold.toFixed(2)} g`}
          hint="Lower = more sensitive. Typical range: 0.30 – 1.00"
          onDecrease={() => update({ impactThreshold: Math.max(0.1, settings.impactThreshold - 0.05) })}
          onIncrease={() => update({ impactThreshold: Math.min(2.0, settings.impactThreshold + 0.05) })}
        />
        <SettingRow
          label="Cooldown"
          value={`${(settings.cooldownMs / 1000).toFixed(1)}s`}
          hint="Minimum time between detections"
          onDecrease={() => update({ cooldownMs: Math.max(500, settings.cooldownMs - 500) })}
          onIncrease={() => update({ cooldownMs: Math.min(10000, settings.cooldownMs + 500) })}
        />
        <SettingRow
          label="Minimum speed"
          value={`${settings.minSpeedKmh} km/h`}
          hint="Ignore impacts below this speed"
          onDecrease={() => update({ minSpeedKmh: Math.max(0, settings.minSpeedKmh - 2) })}
          onIncrease={() => update({ minSpeedKmh: Math.min(50, settings.minSpeedKmh + 2) })}
        />
        <SettingRow
          label="Max events per trip"
          value={`${settings.maxEventsPerTrip}`}
          hint="Stop recording after this many events"
          onDecrease={() => update({ maxEventsPerTrip: Math.max(10, settings.maxEventsPerTrip - 10) })}
          onIncrease={() => update({ maxEventsPerTrip: Math.min(500, settings.maxEventsPerTrip + 10) })}
        />
      </View>

      <Text style={styles.sectionTitle}>Severity thresholds</Text>
      <View style={styles.card}>
        <SettingRow
          label="High severity"
          value={`${settings.highSeverityThreshold.toFixed(2)} g`}
          hint="Signal strength for high severity"
          onDecrease={() => update({ highSeverityThreshold: Math.max(0.5, settings.highSeverityThreshold - 0.1) })}
          onIncrease={() => update({ highSeverityThreshold: Math.min(3.0, settings.highSeverityThreshold + 0.1) })}
        />
        <SettingRow
          label="Medium severity"
          value={`${settings.mediumSeverityThreshold.toFixed(2)} g`}
          hint="Signal strength for medium severity"
          onDecrease={() => update({ mediumSeverityThreshold: Math.max(0.3, settings.mediumSeverityThreshold - 0.1) })}
          onIncrease={() => update({ mediumSeverityThreshold: Math.min(2.0, settings.mediumSeverityThreshold + 0.1) })}
        />
      </View>

      <Text style={styles.sectionTitle}>About</Text>
      <View style={styles.card}>
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>Version</Text>
          <Text style={styles.aboutValue}>0.1.0 prototype</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>Map provider</Text>
          <Text style={styles.aboutValue}>OpenStreetMap (free)</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>Data storage</Text>
          <Text style={styles.aboutValue}>Local device only</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>Repository</Text>
          <Text style={styles.aboutValue}>github.com/adarshumesh5/robot_navigation</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          await saveSettings(getDefaultSettings());
          setSettings(getDefaultSettings());
        }}
        style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
      >
        <Text style={styles.resetBtnText}>Reset to defaults</Text>
      </Pressable>
    </ScrollView>
  );
}

function SettingRow({
  label,
  value,
  hint,
  onDecrease,
  onIncrease,
}: {
  label: string;
  value: string;
  hint: string;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={settingStyles.row}>
      <View style={{ flex: 1 }}>
        <Text style={settingStyles.label}>{label}</Text>
        <Text style={settingStyles.hint}>{hint}</Text>
      </View>
      <View style={settingStyles.stepper}>
        <Pressable
          accessibilityRole="button"
          onPress={onDecrease}
          style={({ pressed }) => [settingStyles.stepBtn, pressed && styles.pressed]}
        >
          <Text style={settingStyles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={settingStyles.value}>{value}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onIncrease}
          style={({ pressed }) => [settingStyles.stepBtn, pressed && styles.pressed]}
        >
          <Text style={settingStyles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const settingStyles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: 12,
  },
  label: {
    color: '#252942',
    fontSize: 14,
    fontWeight: '700',
  },
  hint: {
    color: '#888da0',
    fontSize: 11,
    marginTop: 2,
  },
  stepper: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  stepBtn: {
    alignItems: 'center',
    backgroundColor: '#eef0ff',
    borderRadius: 8,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  stepBtnText: {
    color: '#5963cd',
    fontSize: 18,
    fontWeight: '800',
  },
  value: {
    color: '#252942',
    fontSize: 14,
    fontWeight: '800',
    minWidth: 60,
    textAlign: 'center',
  },
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f7f8fc',
    flex: 1,
  },
  content: {
    padding: 22,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  backBtn: {
    marginRight: 14,
    padding: 4,
  },
  backText: {
    color: '#5963cd',
    fontSize: 15,
    fontWeight: '700',
  },
  screenTitle: {
    color: '#171a2b',
    fontSize: 22,
    fontWeight: '800',
  },
  sectionTitle: {
    color: '#888da0',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 16,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e8eaf2',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  divider: {
    backgroundColor: '#eef0f5',
    height: 1,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  aboutLabel: {
    color: '#888da0',
    fontSize: 13,
  },
  aboutValue: {
    color: '#252942',
    fontSize: 13,
    fontWeight: '700',
  },
  resetBtn: {
    alignItems: 'center',
    backgroundColor: '#ffe2e4',
    borderRadius: 12,
    marginTop: 24,
    minHeight: 44,
    justifyContent: 'center',
  },
  resetBtnText: {
    color: '#d45b67',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
