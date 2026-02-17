import { NextResponse } from 'next/server';

export interface HealthCheckResult {
  url: string;
  status: number;
  statusText: string;
  responseTime: number;
  isUp: boolean;
  checkedAt: string;
  error?: string;
}

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Validate URL format
    let targetUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      targetUrl = `https://${url}`;
    }

    const startTime = Date.now();
    let result: HealthCheckResult;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const response = await fetch(targetUrl, {
        method: 'HEAD',
        signal: controller.signal,
        headers: {
          'User-Agent': 'WebsiteHealthMonitor/1.0',
        },
      });

      clearTimeout(timeoutId);

      const responseTime = Date.now() - startTime;

      result = {
        url: targetUrl,
        status: response.status,
        statusText: response.statusText,
        responseTime,
        isUp: response.status >= 200 && response.status < 400,
        checkedAt: new Date().toISOString(),
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      result = {
        url: targetUrl,
        status: 0,
        statusText: 'Error',
        responseTime,
        isUp: false,
        checkedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to check website health' },
      { status: 500 }
    );
  }
}
