# 🌐 Website Health Monitor

A modern web application for monitoring the uptime and response time of your websites. Built with Next.js, TypeScript, and Tailwind CSS.

## Features

- ✅ **Add websites** to monitor with custom names
- 🔄 **Real-time health checks** with response time tracking
- 📊 **Status indicators** showing up/down status
- ⚡ **Response time analysis** with color-coded performance indicators
- 🗑️ **Easy management** - add, remove, and re-check websites
- 📱 **Responsive design** - works on desktop and mobile

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Deployment:** Vercel

## API Endpoints

### POST /api/sites
Add a new website to monitor.
```json
{
  "url": "https://example.com",
  "name": "My Website"
}
```

### GET /api/sites
List all monitored websites with their latest health status.

### DELETE /api/sites
Remove a website from monitoring.
```json
{
  "url": "https://example.com"
}
```

### POST /api/health-check
Check the health of a specific website.
```json
{
  "url": "https://example.com"
}
```

## Health Check Response

```typescript
{
  "url": "https://example.com",
  "status": 200,
  "statusText": "OK",
  "responseTime": 245,
  "isUp": true,
  "checkedAt": "2025-02-17T22:55:00.000Z"
}
```

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Deployment

This app is configured for easy deployment on Vercel:

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

## License

MIT
