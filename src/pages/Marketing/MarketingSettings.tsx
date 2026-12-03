import { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/axios';

interface MetaCustomEvents {
    product: boolean;
    category: boolean;
    subcategory: boolean;
    author: boolean;
    publisher: boolean;
    collection: boolean;
}

interface MarketingSettings {
    google_analytics: { enabled: boolean; measurement_id: string };
    google_tag_manager: { enabled: boolean; container_id: string };
    google_ads: { enabled: boolean; conversion_id: string };
    meta_pixel: {
        enabled: boolean;
        pixel_id: string;
        access_token: string;
        test_event_code: string;
        graph_version: string;
        custom_events: MetaCustomEvents;
    };
}

interface MetaDiagnostics {
    pixel: { enabled: boolean; pixel_id: string; test_event_code: string };
    capi: {
        configured: boolean;
        token_configured: boolean;
        graph_version: string;
        custom_events: MetaCustomEvents;
    };
    delivery_log: { available: boolean; error: string | null };
    counts: { sent_24h: number; failed_24h: number; sent_7d: number; failed_7d: number };
    deduplication: {
        note: string;
        repeated_event_ids_24h: Array<{ event_id: string; deliveries: number }>;
    };
    catalog: {
        id_source: string;
        products_total: number;
        products_active: number;
        products_missing_price: number;
        products_out_of_stock: number;
        products_without_primary_image: number;
        error?: string;
    };
    recent_events: Array<{
        id: number;
        event_name: string;
        event_id: string;
        order_number: string | null;
        status: string;
        http_status: number | null;
        attempt: number;
        error: string | null;
        payload: Record<string, unknown> | null;
        created_at: string | null;
    }>;
}

const defaultCustomEvents: MetaCustomEvents = {
    product: false,
    category: false,
    subcategory: false,
    author: false,
    publisher: false,
    collection: false,
};

const defaultSettings: MarketingSettings = {
    google_analytics: { enabled: false, measurement_id: '' },
    google_tag_manager: { enabled: false, container_id: '' },
    google_ads: { enabled: false, conversion_id: '' },
    meta_pixel: {
        enabled: false,
        pixel_id: '',
        access_token: '',
        test_event_code: '',
        graph_version: '',
        custom_events: defaultCustomEvents,
    },
};

export default function MarketingSettings() {
    const [settings, setSettings] = useState<MarketingSettings>(defaultSettings);
    const [diagnostics, setDiagnostics] = useState<MetaDiagnostics | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const fetchDiagnostics = useCallback(async () => {
        try {
            const response = await api.get('/marketing/meta/diagnostics');
            setDiagnostics(response.data);
        } catch (error) {
            console.error('Failed to fetch Meta diagnostics:', error);
        }
    }, []);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await api.get('/marketing/settings');
                const data = response.data;
                setSettings({
                    google_analytics: { enabled: data?.google_analytics?.enabled ?? false, measurement_id: data?.google_analytics?.measurement_id ?? '' },
                    google_tag_manager: { enabled: data?.google_tag_manager?.enabled ?? false, container_id: data?.google_tag_manager?.container_id ?? '' },
                    google_ads: { enabled: data?.google_ads?.enabled ?? false, conversion_id: data?.google_ads?.conversion_id ?? '' },
                    meta_pixel: {
                        enabled: data?.meta_pixel?.enabled ?? false,
                        pixel_id: data?.meta_pixel?.pixel_id ?? '',
                        access_token: data?.meta_pixel?.access_token ?? '',
                        test_event_code: data?.meta_pixel?.test_event_code ?? '',
                        graph_version: data?.meta_pixel?.graph_version ?? '',
                        custom_events: {
                            ...defaultCustomEvents,
                            ...(data?.meta_pixel?.custom_events ?? {}),
                        },
                    },
                });
            } catch (error) {
                console.error('Failed to fetch settings:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
        fetchDiagnostics();
    }, [fetchDiagnostics]);

    const handleFieldChange = (path: string, value: any) => {
        setSettings(prev => {
            const keys = path.split('.');
            const newSettings = { ...prev };
            let current: any = newSettings;
            for (let i = 0; i < keys.length - 1; i++) {
                current = current[keys[i]];
            }
            current[keys[keys.length - 1]] = value;
            return newSettings;
        });
        setSaved(false);
    };

    const handleCustomEventChange = (key: keyof MetaCustomEvents, value: boolean) => {
        setSettings(prev => ({
            ...prev,
            meta_pixel: {
                ...prev.meta_pixel,
                custom_events: {
                    ...prev.meta_pixel.custom_events,
                    [key]: value,
                },
            },
        }));
        setSaved(false);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await api.post('/marketing/settings', settings);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
            fetchDiagnostics();
        } catch (error) {
            console.error('Failed to save settings:', error);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold">Marketing Settings</h1>
                    <p className="text-gray-500 mt-1">Configure your tracking and analytics</p>
                </div>

                <div className="space-y-6">
                    {/* Google Analytics */}
                    <div className="bg-white rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-medium">Google Analytics</h3>
                                <p className="text-sm text-gray-500">Track website traffic and user behavior</p>
                            </div>
                            <button
                                onClick={() => handleFieldChange('google_analytics.enabled', !settings.google_analytics.enabled)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.google_analytics.enabled ? 'bg-indigo-600' : 'bg-gray-200'}`}
                            >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.google_analytics.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                            </button>
                        </div>
                        {settings.google_analytics.enabled && (
                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Measurement ID (G-XXXXXXXXXX)
                                </label>
                                <input
                                    type="text"
                                    value={settings.google_analytics.measurement_id}
                                    onChange={(e) => handleFieldChange('google_analytics.measurement_id', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md"
                                    placeholder="G-XXXXXXXXXX"
                                />
                            </div>
                        )}
                    </div>

                    {/* Google Tag Manager */}
                    <div className="bg-white rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-medium">Google Tag Manager</h3>
                                <p className="text-sm text-gray-500">Container for multiple tags</p>
                            </div>
                            <button
                                onClick={() => handleFieldChange('google_tag_manager.enabled', !settings.google_tag_manager.enabled)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.google_tag_manager.enabled ? 'bg-indigo-600' : 'bg-gray-200'}`}
                            >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.google_tag_manager.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                            </button>
                        </div>
                        {settings.google_tag_manager.enabled && (
                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Container ID (GTM-XXXXXXX)
                                </label>
                                <input
                                    type="text"
                                    value={settings.google_tag_manager.container_id}
                                    onChange={(e) => handleFieldChange('google_tag_manager.container_id', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md"
                                    placeholder="GTM-XXXXXXX"
                                />
                            </div>
                        )}
                    </div>

                    {/* Google Ads */}
                    <div className="bg-white rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-medium">Google Ads Conversion</h3>
                                <p className="text-sm text-gray-500">Track conversions from Google Ads</p>
                            </div>
                            <button
                                onClick={() => handleFieldChange('google_ads.enabled', !settings.google_ads.enabled)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.google_ads.enabled ? 'bg-indigo-600' : 'bg-gray-200'}`}
                            >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.google_ads.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                            </button>
                        </div>
                        {settings.google_ads.enabled && (
                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Conversion ID (AW-XXXXXXXXX)
                                </label>
                                <input
                                    type="text"
                                    value={settings.google_ads.conversion_id}
                                    onChange={(e) => handleFieldChange('google_ads.conversion_id', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md"
                                    placeholder="AW-XXXXXXXXX"
                                />
                            </div>
                        )}
                    </div>

                    {/* Meta Pixel */}
                    <div className="bg-white rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-medium">Meta Pixel & Conversions API</h3>
                                <p className="text-sm text-gray-500">Track conversions from Facebook & Instagram</p>
                            </div>
                            <button
                                onClick={() => handleFieldChange('meta_pixel.enabled', !settings.meta_pixel.enabled)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.meta_pixel.enabled ? 'bg-indigo-600' : 'bg-gray-200'}`}
                            >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.meta_pixel.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                            </button>
                        </div>
                        {settings.meta_pixel.enabled && (
                            <div className="mt-4 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pixel ID</label>
                                    <input
                                        type="text"
                                        value={settings.meta_pixel.pixel_id}
                                        onChange={(e) => handleFieldChange('meta_pixel.pixel_id', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md"
                                        placeholder="123456789012345"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        15 or 16 digits. Used for the browser pixel and the Conversions API.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Conversions API Access Token
                                    </label>
                                    <input
                                        type="password"
                                        value={settings.meta_pixel.access_token}
                                        onChange={(e) => handleFieldChange('meta_pixel.access_token', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md"
                                        placeholder="EAAxxxxxxxxxxxxx"
                                        autoComplete="off"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Required for server-side Purchase events. Kept server-side and never sent to the storefront.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Test Event Code</label>
                                    <input
                                        type="text"
                                        value={settings.meta_pixel.test_event_code}
                                        onChange={(e) => handleFieldChange('meta_pixel.test_event_code', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md"
                                        placeholder="TEST12345"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Optional. Routes events to Test Events in Meta Events Manager instead of live reporting.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Graph API Version</label>
                                    <input
                                        type="text"
                                        value={settings.meta_pixel.graph_version}
                                        onChange={(e) => handleFieldChange('meta_pixel.graph_version', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md"
                                        placeholder="v23.0"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Must be a current, supported version (vN.N). Leave blank to use the server default.
                                    </p>
                                </div>

                                <div className="border-t pt-4">
                                    <h4 className="font-medium text-sm text-gray-900">Optional granular purchase events</h4>
                                    <p className="text-xs text-gray-500 mt-1 mb-3">
                                        Off by default. Standard Purchase plus catalog product sets cover most campaigns.
                                        Enable only the dimensions you actually report on. Granular values are net
                                        merchandise revenue (discounts allocated proportionally; shipping/tax excluded).
                                    </p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {([
                                            ['product', 'ProductPurchase'],
                                            ['category', 'CategoryPurchase (root)'],
                                            ['subcategory', 'SubcategoryPurchase (leaf)'],
                                            ['author', 'AuthorPurchase'],
                                            ['publisher', 'PublisherPurchase'],
                                            ['collection', 'CollectionPurchase'],
                                        ] as Array<[keyof MetaCustomEvents, string]>).map(([key, label]) => (
                                            <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                                                <input
                                                    type="checkbox"
                                                    checked={settings.meta_pixel.custom_events[key]}
                                                    onChange={(e) => handleCustomEventChange(key, e.target.checked)}
                                                />
                                                {label}
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mt-3">
                                        Category/author/publisher/collection names are never sent to Meta. Do not enable
                                        category-level events for categories that reveal sensitive beliefs or health data.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Save Button */}
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {saving ? 'Saving...' : 'Save Settings'}
                        </button>
                        {saved && <span className="text-green-600 text-sm">Settings saved!</span>}
                    </div>

                    {/* Meta diagnostics */}
                    <div className="bg-white rounded-lg border p-4">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-medium">Meta delivery diagnostics</h3>
                                <p className="text-sm text-gray-500">Recent CAPI outcomes, deduplication and catalog checks</p>
                            </div>
                            <button onClick={fetchDiagnostics} className="text-sm text-indigo-600 hover:underline">
                                Refresh
                            </button>
                        </div>
                        {!diagnostics ? (
                            <p className="text-sm text-gray-500">No diagnostics available.</p>
                        ) : (
                            <div className="space-y-4">
                                {!diagnostics.delivery_log.available && (
                                    <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                        Delivery log unavailable: {diagnostics.delivery_log.error || 'unknown error'}
                                    </div>
                                )}
                                {diagnostics.catalog.error && (
                                    <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                        Catalog checks unavailable: {diagnostics.catalog.error}
                                    </div>
                                )}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    <div className="rounded border p-3">
                                        <div className="text-xs text-gray-500">Sent (24h)</div>
                                        <div className="text-xl font-semibold">{diagnostics.counts.sent_24h}</div>
                                    </div>
                                    <div className="rounded border p-3">
                                        <div className="text-xs text-gray-500">Failed (24h)</div>
                                        <div className="text-xl font-semibold text-red-600">{diagnostics.counts.failed_24h}</div>
                                    </div>
                                    <div className="rounded border p-3">
                                        <div className="text-xs text-gray-500">Sent (7d)</div>
                                        <div className="text-xl font-semibold">{diagnostics.counts.sent_7d}</div>
                                    </div>
                                    <div className="rounded border p-3">
                                        <div className="text-xs text-gray-500">Failed (7d)</div>
                                        <div className="text-xl font-semibold text-red-600">{diagnostics.counts.failed_7d}</div>
                                    </div>
                                </div>

                                <div className="text-sm">
                                    <div><span className="font-medium">CAPI configured:</span> {diagnostics.capi.configured ? 'Yes' : 'No'}</div>
                                    <div><span className="font-medium">Token present:</span> {diagnostics.capi.token_configured ? 'Yes' : 'No'}</div>
                                    <div><span className="font-medium">Graph version:</span> {diagnostics.capi.graph_version}</div>
                                </div>

                                <div>
                                    <h4 className="font-medium text-sm mb-2">Catalog checks</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                                        <div className="rounded border p-2">ID source: {diagnostics.catalog.id_source}</div>
                                        <div className="rounded border p-2">Total: {diagnostics.catalog.products_total}</div>
                                        <div className="rounded border p-2">Active: {diagnostics.catalog.products_active}</div>
                                        <div className="rounded border p-2">Missing price: {diagnostics.catalog.products_missing_price}</div>
                                        <div className="rounded border p-2">Out of stock: {diagnostics.catalog.products_out_of_stock}</div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="font-medium text-sm mb-2">Deduplication diagnostics</h4>
                                    <p className="text-xs text-gray-500 mb-2">{diagnostics.deduplication.note}</p>
                                    {diagnostics.deduplication.repeated_event_ids_24h.length === 0 ? (
                                        <p className="text-sm text-gray-500">No repeated event ids in the last 24h.</p>
                                    ) : (
                                        <ul className="text-xs space-y-1">
                                            {diagnostics.deduplication.repeated_event_ids_24h.map((row) => (
                                                <li key={row.event_id} className="font-mono">
                                                    {row.event_id} — {row.deliveries} deliveries
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                <div>
                                    <h4 className="font-medium text-sm mb-2">Recent events (sanitised)</h4>
                                    <div className="max-h-80 overflow-auto border rounded">
                                        <table className="w-full text-xs">
                                            <thead className="bg-gray-50 text-left">
                                                <tr>
                                                    <th className="p-2">Event</th>
                                                    <th className="p-2">Event ID</th>
                                                    <th className="p-2">Status</th>
                                                    <th className="p-2">Attempt</th>
                                                    <th className="p-2">Time</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {diagnostics.recent_events.length === 0 ? (
                                                    <tr><td className="p-3 text-gray-500" colSpan={5}>No events logged yet.</td></tr>
                                                ) : diagnostics.recent_events.map((event) => (
                                                    <tr key={event.id} className="border-t align-top">
                                                        <td className="p-2">
                                                            <div className="font-medium">{event.event_name}</div>
                                                            {event.error && <div className="text-red-600">{event.error}</div>}
                                                        </td>
                                                        <td className="p-2 font-mono break-all">
                                                            {event.event_id}
                                                            {event.payload && (
                                                                <details className="mt-1">
                                                                    <summary className="cursor-pointer text-indigo-600">payload</summary>
                                                                    <pre className="mt-1 max-w-md overflow-auto rounded bg-gray-50 p-2 text-[10px]">
                                                                        {JSON.stringify(event.payload, null, 2)}
                                                                    </pre>
                                                                </details>
                                                            )}
                                                        </td>
                                                        <td className="p-2">
                                                            <span className={event.status === 'sent' ? 'text-green-700' : 'text-red-700'}>
                                                                {event.status}
                                                            </span>
                                                            {event.http_status != null && <span className="text-gray-500"> ({event.http_status})</span>}
                                                        </td>
                                                        <td className="p-2">{event.attempt}</td>
                                                        <td className="p-2 whitespace-nowrap">{event.created_at ? new Date(event.created_at).toLocaleString() : '—'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
