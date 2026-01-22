# Deployment Guide

This guide covers deploying the Healthcare Marketplace to production.

## Prerequisites

- GitHub account with repository access
- Railway, Render, or similar PaaS account
- Vercel account (for frontend)
- Domain name (optional but recommended)

## Architecture Overview

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Vercel    │────▶│   Railway   │────▶│  PostgreSQL │
│  (Frontend) │     │  (Backend)  │     │   (Managed) │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │    Redis    │
                    │  (Managed)  │
                    └─────────────┘
```

## Step 1: Deploy PostgreSQL

### Option A: Railway

1. Create a new project in Railway
2. Add PostgreSQL plugin
3. Copy the `DATABASE_URL` from Settings > Variables
4. Run init script:
   ```bash
   psql $DATABASE_URL < database/init.sql
   ```

### Option B: Render

1. Go to Render Dashboard
2. Create New PostgreSQL
3. Select free tier or paid plan
4. Copy connection string

### Option C: Supabase

1. Create new Supabase project
2. Go to Database Settings
3. Copy Connection String
4. Run init.sql in SQL Editor

## Step 2: Deploy Redis

### Railway
1. Add Redis plugin to your project
2. Copy `REDIS_URL` from Settings

### Render
1. Create new Redis instance
2. Copy connection URL

### Upstash (Serverless)
1. Create new Redis database
2. Copy REST URL and token

## Step 3: Deploy Backend

### Railway Deployment

1. Fork/clone the repository to your GitHub

2. In Railway:
   - New Project > Deploy from GitHub repo
   - Select your repository
   - Configure root directory: `backend`
   - Add environment variables:

   ```
   NODE_ENV=production
   PORT=3001
   DATABASE_URL=<from step 1>
   REDIS_URL=<from step 2>
   JWT_SECRET=<generate 64 char random string>
   ADMIN_API_KEY=<generate secure API key>
   CORS_ORIGIN=https://your-domain.vercel.app
   ```

3. Configure build command: `npm run build`
4. Configure start command: `npm start`
5. Add health check path: `/api/health`

### Render Deployment

1. New Web Service > Connect GitHub
2. Select repository
3. Configure:
   - Root Directory: `backend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
4. Add environment variables (same as Railway)
5. Configure health check: `/api/health`

## Step 4: Deploy Frontend

### Vercel Deployment

1. Import project from GitHub
2. Configure:
   - Framework Preset: Next.js
   - Root Directory: `frontend`
3. Add environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.railway.app
   ```
4. Deploy

### Custom Domain Setup

1. In Vercel: Settings > Domains > Add Domain
2. Configure DNS:
   - A Record: `@` → Vercel IP
   - CNAME: `www` → `cname.vercel-dns.com`

## Step 5: Configure Email (Optional)

For booking confirmation emails, configure SMTP:

### SendGrid
```
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<your sendgrid api key>
EMAIL_FROM=noreply@yourdomain.com
```

### AWS SES
```
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=<aws access key>
SMTP_PASS=<aws secret key>
EMAIL_FROM=noreply@yourdomain.com
```

## Step 6: Set Up Monitoring

### Sentry (Error Tracking)

1. Create Sentry project
2. Add DSN to environment:
   ```
   SENTRY_DSN=https://xxx@sentry.io/xxx
   ```

### BetterStack (Uptime Monitoring)

1. Create BetterStack account
2. Add monitor for `/api/health` endpoint
3. Configure alerts

### Analytics

1. Sign up for Plausible or PostHog
2. Add tracking script to frontend
3. Configure custom events

## Step 7: Initial Data Load

1. Run NPI scraper locally:
   ```bash
   cd scrapers
   python npi_scraper.py --state CA --all-specialties --import \
     --backend-url https://your-backend.railway.app
   ```

2. Verify data loaded:
   ```bash
   curl https://your-backend.railway.app/api/doctors/search?specialty=Family%20Medicine&zip=90210
   ```

## Security Checklist

- [ ] All secrets are in environment variables (not in code)
- [ ] JWT_SECRET is at least 64 characters
- [ ] ADMIN_API_KEY is unique and secure
- [ ] CORS_ORIGIN is set to production domain only
- [ ] HTTPS is enabled (automatic on Railway/Vercel)
- [ ] Rate limiting is configured
- [ ] Database connections use SSL
- [ ] Redis is password protected

## Scaling Considerations

### Backend
- Railway: Enable auto-scaling in Pro plan
- Render: Upgrade to team plan for auto-scaling
- Consider adding read replicas for database

### Database
- Enable connection pooling (PgBouncer)
- Set up automated backups
- Monitor query performance

### Redis
- Increase memory for larger datasets
- Enable persistence if needed

## Troubleshooting

### Backend won't start
- Check `DATABASE_URL` format
- Verify PostgreSQL is accessible
- Check Node.js version (requires 18+)

### Frontend can't reach API
- Verify `NEXT_PUBLIC_API_URL` is correct
- Check CORS_ORIGIN matches frontend domain
- Ensure backend health check passes

### Database connection errors
- Verify connection string
- Check if SSL is required (add `?sslmode=require`)
- Verify IP allowlist if applicable

### Email not sending
- Check SMTP credentials
- Verify sender domain is verified
- Check spam folders

## Useful Commands

```bash
# Check backend health
curl https://your-backend/api/health

# Test search
curl "https://your-backend/api/doctors/search?specialty=Cardiology&zip=10001"

# Import doctors (with admin key)
curl -X POST https://your-backend/api/doctors/bulk-import \
  -H "Content-Type: application/json" \
  -H "X-Admin-API-Key: your-key" \
  -d '{"doctors": [...]}'
```

## Rollback Procedure

### Railway
1. Go to Deployments
2. Click on previous successful deployment
3. Click "Rollback"

### Vercel
1. Go to Deployments
2. Find previous deployment
3. Click "..." > "Promote to Production"

### Database
- Restore from automated backup
- Use point-in-time recovery if available
