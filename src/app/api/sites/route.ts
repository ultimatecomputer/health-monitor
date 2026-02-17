import { NextResponse } from 'next/server';
import { HealthCheckResult } from '../health-check/route';

// In-memory storage for monitored URLs
// In production, use a database like Redis or PostgreSQL
const monitoredUrls = new Map<string, HealthCheckResult>();

export interface MonitoredSite {
  url: string;
  name: string;
  addedAt: string;
  lastChecked?: HealthCheckResult;
}

// GET /api/sites - List all monitored sites
export async function GET() {
  const sites: MonitoredSite[] = Array.from(monitoredUrls.entries()).map(([url, lastChecked]) => ({
    url,
    name: new URL(url).hostname,
    addedAt: new Date().toISOString(),
    lastChecked,
  }));

  return NextResponse.json({ sites });
}

// POST /api/sites - Add a new site to monitor
export async function POST(request: Request) {
  try {
    const { url, name } = await request.json();

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Normalize URL
    let targetUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      targetUrl = `https://${url}`;
    }

    // Check if already exists
    if (monitoredUrls.has(targetUrl)) {
      return NextResponse.json(
        { error: 'Site is already being monitored' },
        { status: 409 }
      );
    }

    // Perform initial health check
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const startTime = Date.now();
    let lastChecked: HealthCheckResult;

    try {
      const response = await fetch(targetUrl, {
        method: 'HEAD',
        signal: controller.signal,
        headers: {
          'User-Agent': 'WebsiteHealthMonitor/1.0',
        },
      });

      clearTimeout(timeoutId);

      const responseTime = Date.now() - startTime;

      lastChecked = {
        url: targetUrl,
        status: response.status,
        statusText: response.statusText,
        responseTime,
        isUp: response.status >= 200 && response.status < 400,
        checkedAt: new Date().toISOString(),
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      lastChecked = {
        url: targetUrl,
        status: 0,
        statusText: 'Error',
        responseTime,
        isUp: false,
        checkedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    monitoredUrls.set(targetUrl, lastChecked);

    const site: MonitoredSite = {
      url: targetUrl,
      name: name || new URL(targetUrl).hostname,
      addedAt: new Date().toISOString(),
      lastChecked,
    };

    return NextResponse.json(site, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to add site' },
      { status: 500 }
    );
  }
}

// DELETE /api/sites - Remove a site from monitoring
export async function DELETE(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Normalize URL
    let targetUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      targetUrl = `https://${url}`;
    }

    if (!monitoredUrls.has(targetUrl)) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    monitoredUrls.delete(targetUrl);

    return NextResponse.json({ message: 'Site removed successfully' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to remove site' },
      { status: 500 }
    );
  }
}
