'use client';

import { useState, useEffect, useCallback } from 'react';
import { HealthCheckResult } from './api/health-check/route';
import { MonitoredSite } from './api/sites/route';

interface SiteFormData {
  url: string;
  name: string;
}

export default function Home() {
  const [sites, setSites] = useState<MonitoredSite[]>([]);
  const [formData, setFormData] = useState<SiteFormData>({ url: '', name: '' });
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // Fetch all monitored sites
  const fetchSites = useCallback(async () => {
    try {
      const response = await fetch('/api/sites');
      if (!response.ok) throw new Error('Failed to fetch sites');
      const data = await response.json();
      setSites(data.sites || []);
    } catch (err) {
      setError('Failed to load monitored sites');
    }
  }, []);

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  // Add a new site
  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.url) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to add site');
      }

      const newSite = await response.json();
      setSites(prev => [...prev, newSite]);
      setFormData({ url: '', name: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add site');
    } finally {
      setLoading(false);
    }
  };

  // Remove a site
  const handleRemoveSite = async (url: string) => {
    try {
      const response = await fetch('/api/sites', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) throw new Error('Failed to remove site');

      setSites(prev => prev.filter(site => site.url !== url));
    } catch (err) {
      setError('Failed to remove site');
    }
  };

  // Check health of a specific site
  const handleCheckHealth = async (url: string) => {
    setChecking(prev => new Set(prev).add(url));
    setError(null);

    try {
      const response = await fetch('/api/health-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) throw new Error('Health check failed');

      const result: HealthCheckResult = await response.json();

      setSites(prev =>
        prev.map(site =>
          site.url === url ? { ...site, lastChecked: result } : site
        )
      );
    } catch (err) {
      setError(`Failed to check health for ${url}`);
    } finally {
      setChecking(prev => {
        const next = new Set(prev);
        next.delete(url);
        return next;
      });
    }
  };

  // Check all sites
  const handleCheckAll = async () => {
    for (const site of sites) {
      await handleCheckHealth(site.url);
    }
  };

  const getStatusColor = (isUp: boolean) =>
    isUp
      ? 'bg-green-100 text-green-800 border-green-200'
      : 'bg-red-100 text-red-800 border-red-200';

  const getResponseTimeColor = (ms: number) => {
    if (ms < 500) return 'text-green-600';
    if (ms < 1500) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🌐 Website Health Monitor
          </h1>
          <p className="text-lg text-gray-600">
            Monitor the uptime and response time of your websites
          </p>
        </div>

        {/* Add Site Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Website to Monitor</h2>
          <form onSubmit={handleAddSite} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-1">
                  Website URL *
                </label>
                <input
                  type="text"
                  id="url"
                  placeholder="example.com or https://example.com"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Site Name (optional)
                </label>
                <input
                  type="text"
                  id="name"
                  placeholder="My Website"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding...' : 'Add Website'}
            </button>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-6">
            {error}
          </div>
        )}

        {/* Sites List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Monitored Websites</h2>
            {sites.length > 0 && (
              <button
                onClick={handleCheckAll}
                disabled={checking.size > 0}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checking.size > 0 ? 'Checking...' : 'Check All'}
              </button>
            )}
          </div>

          {sites.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg mb-2">No websites being monitored yet</p>
              <p className="text-sm">Add a website above to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sites.map((site) => (
                <div
                  key={site.url}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{site.name}</h3>
                      <p className="text-sm text-gray-500 mb-2">{site.url}</p>

                      {site.lastChecked ? (
                        <div className="flex items-center gap-3 flex-wrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                              site.lastChecked.isUp
                            )}`}
                          >
                            {site.lastChecked.isUp ? '✅ Up' : '❌ Down'}
                          </span>

                          {site.lastChecked.status > 0 && (
                            <span className="text-sm text-gray-600">
                              Status: {site.lastChecked.status} {site.lastChecked.statusText}
                            </span>
                          )}

                          <span
                            className={`text-sm font-medium ${getResponseTimeColor(
                              site.lastChecked.responseTime
                            )}`}
                          >
                            {site.lastChecked.responseTime}ms
                          </span>

                          <span className="text-xs text-gray-400">
                            Checked: {new Date(site.lastChecked.checkedAt).toLocaleString()}
                          </span>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400">No health check data yet</p>
                      )}

                      {site.lastChecked?.error && (
                        <p className="text-sm text-red-600 mt-2">
                          Error: {site.lastChecked.error}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => handleCheckHealth(site.url)}
                        disabled={checking.has(site.url)}
                        className="px-3 py-1 text-sm bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 disabled:opacity-50"
                      >
                        {checking.has(site.url) ? '⏳' : '🔄'}
                      </button>
                      <button
                        onClick={() => handleRemoveSite(site.url)}
                        className="px-3 py-1 text-sm bg-red-50 text-red-700 rounded-md hover:bg-red-100"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Built with Next.js & deployed on Vercel</p>
        </footer>
      </div>
    </div>
  );
}
