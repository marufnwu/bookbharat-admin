import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Shield } from 'lucide-react';
import { Banner, Badge, Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Input, LoadingSpinner, Select } from '../../components';
import { seoAgentApi } from '../../api/seoAgent';
import { toast } from '../../utils/toast';
import { WorkspaceError } from './WorkspaceLayout';
import { agentMode, editsForMode, isOn, type AgentMode, type SettingsValues } from './settingsModes';
import { hiddenSettingKeys, operatorGroups } from './settingsCatalog';
import ProtectedProducts from './ProtectedProducts';

const modes = [
  { value: 'paused', label: 'Paused' },
  { value: 'checks', label: 'Checks only' },
  { value: 'drafts', label: 'Drafts for review' },
];

const modeHelp: Record<AgentMode, string> = {
  paused: 'Scheduled SEO work is paused.',
  checks: 'Runs checks and reports what the agent would do. Existing drafts can still be approved.',
  drafts: 'Runs checks and queues drafts. A person approves each change before it goes live.',
  custom: 'This setup uses advanced automation controls. Pick a mode to switch to a standard setup.',
};

function SettingsDisclosure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-gray-200 bg-white">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-900 sm:px-6">{title}</summary>
      <div className="border-t border-gray-100 p-4 sm:px-6">{children}</div>
    </details>
  );
}

export default function Settings() {
  const client = useQueryClient();
  const [edits, setEdits] = useState<SettingsValues>({});
  const [showProtected, setShowProtected] = useState(false);
  const [showDeveloper, setShowDeveloper] = useState(false);
  const query = useQuery({ queryKey: ['seo-agent-settings'], queryFn: seoAgentApi.settings });
  const saved = query.data?.values || {};
  const values = { ...saved, ...edits };
  const mode = agentMode(values);
  const savedMode = agentMode(saved);
  const dirty = Object.fromEntries(Object.entries(edits).filter(([key, value]) => {
    if (typeof value === 'boolean') return isOn(saved[key]) !== value;
    return String(saved[key] ?? '') !== String(value ?? '');
  }));
  const hasChanges = Object.keys(dirty).length > 0;

  const save = useMutation({
    mutationFn: seoAgentApi.updateSettings,
    onSuccess: data => {
      client.setQueryData(['seo-agent-settings'], data);
      setEdits({});
      client.invalidateQueries({ queryKey: ['seo-agent-dashboard'] });
      toast.success('SEO agent settings saved');
    },
    onError: (error: any) => toast.error(error?.response?.data?.message || 'Could not save settings'),
  });

  if (query.isLoading) return <div className="flex justify-center p-8"><LoadingSpinner /></div>;
  if (query.isError || !query.data) return <WorkspaceError retry={() => query.refetch()} />;

  const fields = query.data.fields;
  const visibleKeys = new Set(operatorGroups.flatMap(group => group.fields.map(field => field.key)));
  const operatorSections = operatorGroups
    .map(group => ({
      ...group,
      fields: group.fields.filter(field => fields[field.key] && fields[field.key].is_editable !== false),
    }))
    .filter(group => group.fields.length > 0);
  const developerFields = Object.entries(fields)
    .filter(([key, field]) => !hiddenSettingKeys.has(key) && field.is_editable !== false && !visibleKeys.has(key))
    .sort(([keyA, fieldA], [keyB, fieldB]) => (fieldA.label || keyA).localeCompare(fieldB.label || keyB));
  const setValue = (key: string, value: SettingsValues[string]) => setEdits(current => ({ ...current, [key]: value }));

  const renderField = (key: string, label: string, description?: string) => {
    const field = fields[key];
    if (!field) return null;
    const numeric = field.type === 'number';

    if (field.type === 'boolean' || field.input_type === 'switch') {
      return <label key={key} className="flex items-start gap-3 text-sm text-gray-800">
        <Checkbox checked={isOn(values[key])} className="mt-0.5 shrink-0" onCheckedChange={value => setValue(key, value)} />
        <span>{label}{description && <span className="mt-1 block text-xs text-gray-500">{description}</span>}</span>
      </label>;
    }

    return <Input key={key} label={label} helper={description} type={numeric ? 'number' : 'text'}
      step={numeric ? 'any' : undefined} value={String(values[key] ?? '')}
      onChange={event => setValue(key, numeric && event.target.value !== '' ? Number(event.target.value) : event.target.value)} />;
  };

  const renderFieldGrid = (items: Array<{ key: string; label: string; description?: string }>) => (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      {items.map(item => renderField(item.key, item.label, item.description))}
    </div>
  );

  return (
    <div className="space-y-4">
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault();
        if (hasChanges && !save.isPending) save.mutate(dirty);
      }}>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">SEO agent settings</h1>
            <p className="mt-1 text-sm text-gray-500">Choose how the agent runs and set an AI spending limit.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hasChanges && <span className="text-xs font-medium text-gray-500" role="status">Unsaved changes</span>}
            <Button type="submit" disabled={!hasChanges} loading={save.isPending} leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>Save settings</Button>
          </div>
        </header>
        {isOn(saved.kill_switch) && <Banner tone="warning" title="Agent publishing is blocked"
          description="The agent cannot apply new changes or publish existing drafts through its approval workflow." />}
        <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
          <Card variant="bordered">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
              <CardTitle as="h2">Agent mode</CardTitle>
              <Badge size="sm" variant={savedMode === 'paused' ? 'default' : 'info'}>
                Saved: {modes.find(option => option.value === savedMode)?.label || 'Custom'}
              </Badge>
            </CardHeader>
            <CardContent className="grid items-start gap-5 p-4 sm:grid-cols-2 sm:px-6">
              <Select label="Operating mode" value={mode} helper={modeHelp[mode]}
                options={mode === 'custom' ? [{ value: 'custom', label: 'Custom settings' }, ...modes] : modes}
                onChange={event => {
                  if (event.target.value !== 'custom') {
                    const next = event.target.value as Exclude<AgentMode, 'custom'>;
                    setEdits(current => editsForMode(next, current));
                  }
                }} />
              <Input label="Monthly AI budget (USD)" type="number" min={0} step="any" required
                value={String(values.monthly_budget_usd ?? '')} helper="Enter a positive amount to cap spending. 0 removes the cap."
                onChange={event => setValue('monthly_budget_usd', event.target.value === '' ? '' : Number(event.target.value))} />
            </CardContent>
          </Card>
          <Card variant="bordered" padding="sm">
            <label className="flex cursor-pointer items-start gap-3">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="flex-1 text-sm font-medium text-gray-900">
                Block agent publishing
                <span className="mt-1 block text-xs font-normal text-gray-500">Stops agent changes and draft approvals after you save. Checks can still run.</span>
              </span>
              <Checkbox checked={isOn(values.kill_switch)} className="mt-0.5 shrink-0" onCheckedChange={value => setValue('kill_switch', value)} />
            </label>
          </Card>
          {operatorSections.map(group => (
            <SettingsDisclosure key={group.id} title={group.title}>
              <p className="mb-4 text-sm text-gray-500">{group.description}</p>
              {renderFieldGrid(group.fields.map(field => ({
                key: field.key,
                label: field.label,
                description: field.description,
              })))}
            </SettingsDisclosure>
          ))}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-900">Need to tune the engine?</p>
            <p className="mt-1 text-xs text-amber-800">
              Developer settings control AI token limits, opportunity scores, link matching and statistical
              measurement. Leave these at their defaults unless a technical administrator asks you to change them.
            </p>
            <button
              type="button"
              onClick={() => setShowDeveloper(value => !value)}
              className="mt-3 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              aria-expanded={showDeveloper}
            >
              {showDeveloper ? 'Hide developer settings' : 'Show developer settings'}
            </button>
          </div>
          {showDeveloper && (
            <SettingsDisclosure title="Developer settings">
              <p className="mb-4 text-sm text-gray-500">
                Advanced engine tuning. Only change these if you are a developer or following support instructions.
              </p>
              {renderFieldGrid(developerFields.map(([key, field]) => ({
                key,
                label: field.label || key,
                description: field.description,
              })))}
            </SettingsDisclosure>
          )}
        </fieldset>
      </form>
      <details className="rounded-xl border border-gray-200 bg-white" onToggle={event => setShowProtected(event.currentTarget.open)}>
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-900 sm:px-6">Protected products and pages</summary>
        {showProtected && <ProtectedProducts />}
      </details>
    </div>
  );
}
