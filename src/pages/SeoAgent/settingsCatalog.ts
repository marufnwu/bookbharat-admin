export interface SettingCopy {
  key: string;
  label: string;
  description: string;
}

export interface SettingGroup {
  id: 'limits' | 'pilot' | 'content';
  title: string;
  description: string;
  fields: SettingCopy[];
}

/**
 * Keys that are controlled by the operating-mode selector, the budget input,
 * or the dedicated "Block agent publishing" card above. Keeping them out of
 * the generic field grid avoids exposing two controls for the same decision.
 */
export const hiddenSettingKeys = new Set([
  'enabled',
  'dry_run',
  'tier_1_enabled',
  'tier_2_enabled',
  'tier_3_enabled',
  'kill_switch',
  'monthly_budget_usd',
]);

/**
 * Operator-facing settings with plain-language labels. Everything not listed
 * here is treated as a developer tuning setting and hidden behind the
 * "Show developer settings" disclosure unless a technical operator opens it.
 */
export const operatorGroups: SettingGroup[] = [
  {
    id: 'limits',
    title: 'Daily limits',
    description: 'Safety limits on how many changes the agent can make. Keep these low while testing.',
    fields: [
      {
        key: 'daily_cap',
        label: 'Changes allowed per day',
        description: 'The maximum number of product changes the agent may make in one day. Lower is safer.',
      },
      {
        key: 'category_cap',
        label: 'Changes per category per day',
        description: 'The maximum number of changes allowed in one product category each day.',
      },
      {
        key: 'cooldown_days',
        label: 'Wait between changes to the same book (days)',
        description: 'After changing a book, wait this many days before changing the same book again.',
      },
    ],
  },
  {
    id: 'pilot',
    title: 'Pilot and safety',
    description: 'Controls for testing on a small group before allowing automatic publishing.',
    fields: [
      {
        key: 'pilot_product_ids',
        label: 'Only work on these product IDs (optional)',
        description: 'While testing, limit the agent to specific product IDs. Leave blank to allow the whole catalogue.',
      },
      {
        key: 'enforce_rollout_gates',
        label: 'Require safety checks before automatic publishing',
        description: 'When on, automatic publishing is blocked until enough drafts have been reviewed and measured. Changes approved by a person are not blocked.',
      },
      {
        key: 'auto_rollback_enabled',
        label: 'Automatically undo changes that make results worse',
        description: 'Leave off while testing. Turn on only after a measured pilot shows the safety checks are reliable.',
      },
      {
        key: 'gate_min_reviewed_drafts',
        label: 'Reviewed drafts required first',
        description: 'How many AI drafts a person must review before live changes can be published.',
      },
      {
        key: 'gate_max_rejection_rate',
        label: 'Maximum rejected drafts allowed',
        description: 'If more than this share of drafts are rejected, automatic publishing stays blocked. Use 0.1 for 10%.',
      },
      {
        key: 'gate_automation_min_days',
        label: 'Days of results required',
        description: 'How long a pilot must be measured before automatic publishing is allowed.',
      },
      {
        key: 'gate_rejection_rise_tolerance',
        label: 'Stop if rejection rate rises by',
        description: 'Automatic publishing pauses if the recent rejection rate rises more than this amount. Use 0.1 for 10 percentage points.',
      },
      {
        key: 'cohort_min_members',
        label: 'Minimum pages in a test group',
        description: 'A pilot group needs at least this many pages before its results are trusted.',
      },
      {
        key: 'cohort_min_impressions',
        label: 'Minimum impressions per tested page',
        description: 'Pages with fewer search impressions than this are left out of pilot measurement.',
      },
    ],
  },
  {
    id: 'content',
    title: 'Content rules',
    description: 'Words and topics the AI must handle carefully. Separate items with commas or new lines.',
    fields: [
      {
        key: 'brand_query_patterns',
        label: 'Your brand name variations',
        description: 'Words or phrases that mean your own brand. Those searches are excluded from non-brand growth numbers.',
      },
      {
        key: 'health_keywords',
        label: 'Extra health-related keywords',
        description: 'Additional words that mark a book as health or medical content.',
      },
      {
        key: 'banned_superlatives',
        label: 'Words the AI must never use',
        description: 'Banned claims or superlatives, such as guarantees or “best ever”.',
      },
      {
        key: 'health_claims',
        label: 'Medical claims the AI must never make',
        description: 'Medical claims or promises the AI must avoid in product copy.',
      },
    ],
  },
];

const visibleCopy = new Map<string, SettingCopy>();
for (const group of operatorGroups) {
  for (const field of group.fields) {
    visibleCopy.set(field.key, field);
  }
}

export const getOperatorCopy = (key: string): SettingCopy | undefined => visibleCopy.get(key);

export const isVisibleOperatorSetting = (key: string): boolean => visibleCopy.has(key);
