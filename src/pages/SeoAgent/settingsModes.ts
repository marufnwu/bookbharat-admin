import type { SeoAgentSettings } from '../../types/seoAgent';

export type SettingsValues = SeoAgentSettings['values'];
export type AgentMode = 'paused' | 'checks' | 'drafts' | 'custom';

export const modeKeys = [
  'enabled', 'dry_run', 'tier_1_enabled', 'tier_2_enabled', 'tier_3_enabled', 'auto_rollback_enabled',
] as const;

export const isOn = (value: SettingsValues[string] | undefined) =>
  value === true || value === 1 || value === '1' || value === 'true';

export function agentMode(values: SettingsValues): AgentMode {
  if (!isOn(values.enabled)) return 'paused';
  if (isOn(values.auto_rollback_enabled)) return 'custom';
  if (isOn(values.dry_run)) return 'checks';
  if (isOn(values.tier_3_enabled) && !isOn(values.tier_1_enabled) && !isOn(values.tier_2_enabled)) return 'drafts';
  return 'custom';
}

export function editsForMode(mode: Exclude<AgentMode, 'custom'>, previousEdits: SettingsValues): SettingsValues {
  // Preserve independent settings and discard only unsaved edits to automation controls.
  const other = { ...previousEdits };
  for (const key of modeKeys) delete other[key];

  if (mode === 'paused') return { ...other, enabled: false };
  const safe = {
    ...other,
    enabled: true,
    tier_1_enabled: false,
    tier_2_enabled: false,
    auto_rollback_enabled: false,
  };

  return mode === 'checks' ? { ...safe, dry_run: true } : { ...safe, dry_run: false, tier_3_enabled: true };
}
