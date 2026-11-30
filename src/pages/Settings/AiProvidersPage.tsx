import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiProvidersApi } from '../../api/aiProviders';
import { aiTasksApi } from '../../api/aiTasks';
import { toast } from '../../utils/toast';
import {
  Plus,
  Loader2,
  Settings,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Sparkles,
  TrendingUp,
  Star,
  RefreshCw,
} from 'lucide-react';
import type { AiProvider } from '../../types/ai';

const COMPATIBILITY_TYPES = [
  { value: 'openai-compatible', label: 'OpenAI Compatible', description: 'Works with OpenAI, DeepSeek, Grok, Ollama, LiteLLM, and any /v1/chat/completions API' },
  { value: 'anthropic', label: 'Anthropic (Claude)', description: 'Native Claude API using /v1/messages endpoint' },
];

const AiProvidersPage: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingProvider, setEditingProvider] = useState<AiProvider | null>(null);
  const queryClient = useQueryClient();

  // Fetch providers
  const { data: providersData, isLoading } = useQuery({
    queryKey: ['ai-providers'],
    queryFn: aiProvidersApi.getAll,
  });

  // Fetch usage stats
  const { data: statsData } = useQuery({
    queryKey: ['ai-usage-stats'],
    queryFn: aiTasksApi.getUsageStats,
  });

  // Test connection mutation
  const testMutation = useMutation({
    mutationFn: aiProvidersApi.test,
    onSuccess: () => {
      toast.success('Connection test successful!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Connection test failed');
    },
  });

  // Toggle mutation
  const toggleMutation = useMutation({
    mutationFn: aiProvidersApi.toggle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-providers'] });
      toast.success('Provider status updated');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: aiProvidersApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-providers'] });
      toast.success('Provider deleted successfully');
    },
  });

  // Set default mutation
  const setDefaultMutation = useMutation({
    mutationFn: aiProvidersApi.setDefault,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-providers'] });
      toast.success('Default provider updated');
    },
  });

  const handleEdit = (provider: AiProvider) => {
    setEditingProvider(provider);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingProvider(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const providers = providersData?.data || [];
  const stats = statsData?.data;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-indigo-600" />
            AI Providers
          </h1>
          <p className="text-gray-600 mt-1">Configure AI providers for content generation</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Provider
        </button>
      </div>

      {/* Usage Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            title="Total Tasks"
            value={stats.total_tasks}
            icon={<Sparkles className="w-5 h-5" />}
            color="blue"
          />
          <StatCard
            title="Success Rate"
            value={`${stats.total_tasks > 0 ? ((Number(stats.successful_tasks) / Number(stats.total_tasks)) * 100).toFixed(1) : 0}%`}
            icon={<CheckCircle className="w-5 h-5" />}
            color="green"
          />
          <StatCard
            title="Total Tokens"
            value={Number(stats.total_tokens).toLocaleString()}
            icon={<TrendingUp className="w-5 h-5" />}
            color="purple"
          />
          <StatCard
            title="Total Cost"
            value={`$${Number(stats.total_cost).toFixed(4)}`}
            icon={<TrendingUp className="w-5 h-5" />}
            color="orange"
          />
        </div>
      )}

      {/* Providers List */}
      <div className="bg-white rounded-lg shadow">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Provider
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Model
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Priority
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Usage
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {providers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No AI providers configured. Click "Add Provider" to get started.
                  </td>
                </tr>
              ) : (
                providers.map((provider) => (
                  <tr key={provider.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {provider.is_default && (
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                        )}
                        <div>
                          <div className="font-medium text-gray-900">
                            {provider.display_name}
                          </div>
                          <div className="text-sm text-gray-500">{provider.provider_name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{provider.model}</td>
                    <td className="px-6 py-4">
                      {provider.is_enabled ? (
                        <span className="px-2 py-1 text-xs font-medium text-green-800 bg-green-100 rounded-full">
                          Enabled
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-medium text-gray-800 bg-gray-100 rounded-full">
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{provider.priority}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {provider.usage_stats.total_requests} requests
                      <br />
                      {Number(provider.usage_stats.total_tokens).toLocaleString()} tokens
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => testMutation.mutate(provider.id)}
                          disabled={testMutation.isPending}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Test Connection"
                        >
                          {testMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => toggleMutation.mutate(provider.id)}
                          className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg"
                          title={provider.is_enabled ? 'Disable' : 'Enable'}
                        >
                          {provider.is_enabled ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                        {!provider.is_default && (
                          <button
                            onClick={() => setDefaultMutation.mutate(provider.id)}
                            className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg"
                            title="Set as Default"
                          >
                            <Star className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleEdit(provider)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Edit"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            // eslint-disable-next-line no-restricted-globals
                            if (confirm('Are you sure you want to delete this provider?')) {
                              deleteMutation.mutate(provider.id);
                            }
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <ProviderFormModal
          provider={editingProvider}
          supportedMethods={providersData?.supported_methods || []}
          onClose={handleFormClose}
          onSuccess={() => {
            handleFormClose();
            queryClient.invalidateQueries({ queryKey: ['ai-providers'] });
          }}
        />
      )}
    </div>
  );
};

// Stat Card Component
const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}> = ({ title, value, icon, color }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colors[color as keyof typeof colors]}`}>{icon}</div>
      </div>
    </div>
  );
};

// Provider Form Modal Component
const ProviderFormModal: React.FC<{
  provider: AiProvider | null;
  supportedMethods: string[];
  onClose: () => void;
  onSuccess: () => void;
}> = ({ provider, supportedMethods, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    provider_name: provider?.provider_name || '',
    api_method: provider?.configuration?.api_method || 'openai-compatible',
    api_key: '',
    api_endpoint: provider?.api_endpoint || '',
    model: provider?.model || '',
    temperature: provider?.configuration?.temperature || 0.7,
    max_tokens: provider?.configuration?.max_tokens || 16000,
    // No timeout used to be configurable, so the provider fell back to 120 s
    // while the controller allows 300 s. A reasoning model writing a long
    // description can exceed 120 s, which surfaced as a transport error.
    timeout: provider?.configuration?.timeout || 180,
    priority: provider?.priority || 1,
    is_enabled: provider?.is_enabled ?? true,
  });

  const [models, setModels] = useState<Array<{ id: string; name: string; owned_by: string }>>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsFetched, setModelsFetched] = useState(false);

  const fetchModels = async () => {
    if (!formData.api_key) {
      toast.error('Please enter an API key first');
      return;
    }

    setLoadingModels(true);
    try {
      const response = await aiProvidersApi.fetchModels({
        api_key: formData.api_key,
        api_endpoint: formData.api_endpoint || undefined,
        compatibility: formData.api_method,
      });

      if (response.success) {
        setModels(response.data);
        setModelsFetched(true);
        if (response.data.length > 0 && !formData.model) {
          setFormData(prev => ({ ...prev, model: response.data[0].id }));
        }
        toast.success(`Found ${response.data.length} models`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch models');
    } finally {
      setLoadingModels(false);
    }
  };

  const mutation = useMutation({
    mutationFn: provider
      ? (data: any) => aiProvidersApi.update(provider.id, data)
      : aiProvidersApi.create,
    onSuccess: () => {
      toast.success(provider ? 'Provider updated!' : 'Provider created!');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save provider');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      provider_name: formData.provider_name,
      display_name: formData.provider_name,
      api_key: formData.api_key,
      api_endpoint: formData.api_endpoint,
      model: formData.model,
      priority: formData.priority,
      is_enabled: formData.is_enabled,
      configuration: {
        api_method: formData.api_method,
        temperature: formData.temperature,
        max_tokens: formData.max_tokens,
        timeout: formData.timeout,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-xl font-semibold">
            {provider ? 'Edit Provider' : 'Add New Provider'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Provider Name + API Method */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Provider Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.provider_name}
                onChange={(e) => setFormData({ ...formData, provider_name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="e.g., OpenAI, DeepSeek, Anthropic"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                API Method <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                {COMPATIBILITY_TYPES.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        api_method: type.value,
                        model: '',
                      }));
                      setModels([]);
                      setModelsFetched(false);
                    }}
                    className={`flex-1 p-2 border-2 rounded-lg text-center text-sm font-medium transition-all ${
                      formData.api_method === type.value
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* API Key + Base URL */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                API Key <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={formData.api_key}
                onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder={provider ? 'Leave blank to keep existing' : 'sk-...'}
                required={!provider}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Base URL (Optional)
              </label>
              <input
                type="text"
                value={formData.api_endpoint}
                onChange={(e) => setFormData({ ...formData, api_endpoint: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="Leave empty for default"
              />
            </div>
          </div>

          {/* Fetch Models */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">
                Model {!provider && <span className="text-red-500">*</span>}
              </label>
              <button
                type="button"
                onClick={fetchModels}
                disabled={loadingModels || !formData.api_key}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-indigo-600 hover:bg-indigo-50 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loadingModels ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {modelsFetched ? 'Refresh Models' : 'Fetch Models'}
              </button>
            </div>

            {modelsFetched && models.length > 0 ? (
              <select
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.owned_by ? `(${m.owned_by})` : ''}
                  </option>
                ))}
              </select>
            ) : modelsFetched && models.length === 0 ? (
              <div className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
                No models found. Check your API key and endpoint.
              </div>
            ) : (
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder={loadingModels ? 'Fetching models...' : 'Enter model name or click "Fetch Models"'}
                required
                disabled={loadingModels}
              />
            )}
          </div>

          {/* Settings */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Temperature</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Tokens</label>
              <input
                type="number"
                value={formData.max_tokens}
                onChange={(e) => setFormData({ ...formData, max_tokens: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
              <p className="mt-1 text-xs text-gray-500">
                A ceiling, not a reservation — you are billed only for tokens actually generated.
                Reasoning models spend ~3,700 tokens thinking before any output, so keep this well
                above that or the model returns an empty response.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timeout (seconds)</label>
              <input
                type="number"
                min="30"
                value={formData.timeout}
                onChange={(e) => setFormData({ ...formData, timeout: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
              <p className="mt-1 text-xs text-gray-500">
                How long to wait for the model. Long reasoning responses can take over two minutes.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={formData.is_enabled}
              onChange={(e) => setFormData({ ...formData, is_enabled: e.target.checked })}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <label className="ml-2 text-sm text-gray-700">Enable this provider</label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !formData.model}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
            >
              {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {provider ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AiProvidersPage;
