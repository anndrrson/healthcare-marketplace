# Deployment Guide

## Quick Deploy (Free Tier)

### 1. Database (Neon - Free PostgreSQL)

1. Go to [neon.tech](https://neon.tech) and sign up
2. Create a new project called "nowmed"
3. Copy the connection string (looks like `postgresql://user:pass@host/db`)
4. Run the database migrations:
   - In Neon console, go to SQL Editor
   - Copy contents of `database/init.sql` and run it

### 2. Redis (Upstash - Free)

1. Go to [upstash.com](https://upstash.com) and sign up
2. Create a new Redis database called "nowmed"
3. Copy the Redis URL (looks like `rediss://user:pass@host:port`)

### 3. Backend (Render - Free)

1. Go to [render.com](https://render.com) and sign up
2. Click "New +" → "Web Service"
3. Connect your GitHub repo: `anndrrson/healthcare-marketplace`
4. Configure:
   - **Name**: nowmed-api
   - **Root Directory**: backend
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
5. Add Environment Variables:
   - `NODE_ENV`: production
   - `PORT`: 3001
   - `DATABASE_URL`: (paste Neon connection string)
   - `REDIS_URL`: (paste Upstash Redis URL)
   - `CORS_ORIGIN`: https://nowmed.app
6. Click "Create Web Service"

### 4. Connect Frontend to Backend

1. Go to [vercel.com](https://vercel.com) → nowmed project → Settings → Environment Variables
2. Add:
   - `NEXT_PUBLIC_API_URL`: https://nowmed-api.onrender.com (your Render URL)
3. Redeploy the frontend

## URLs After Deployment

- **Frontend**: https://nowmed.app
- **Backend API**: https://nowmed-api.onrender.com
- **Health Check**: https://nowmed-api.onrender.com/api/health

## Test the Deployment

```bash
# Test API health
curl https://nowmed-api.onrender.com/api/health

# Test doctor matching
curl "https://nowmed-api.onrender.com/api/urgent/match?procedure=mri&postal_code=10001&radius=50"
```
