# Healthcare Marketplace

A full-stack healthcare marketplace MVP that helps patients find available doctors. Built with Node.js/Express, Next.js 14, PostgreSQL, and Python scrapers.

## Features

- **Doctor Search**: Search for doctors by specialty, location, and insurance
- **Verified Availability**: Track and verify appointment availability
- **Booking Requests**: Multi-step booking flow with email confirmations
- **Admin Dashboard**: Manage bookings and update availability
- **NPI Scraper**: Automated data collection from NPI Registry
- **Voice AI Ready**: Service layer for future voice AI integration

## Tech Stack

### Backend
- Node.js with Express
- TypeScript
- PostgreSQL 15
- Redis for caching/rate limiting
- Zod for validation
- Pino for logging

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- React Query
- React Hook Form

### Scrapers
- Python 3.10+
- NPI Registry API integration

## Project Structure

```
healthcare-marketplace/
├── backend/              # Express API
│   ├── src/
│   │   ├── config/       # Configuration files
│   │   ├── controllers/  # Route controllers
│   │   ├── middleware/   # Express middleware
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── types/        # TypeScript types
│   │   └── utils/        # Utility functions
│   ├── Dockerfile
│   └── package.json
├── frontend/             # Next.js app
│   ├── src/
│   │   ├── app/          # App router pages
│   │   ├── components/   # React components
│   │   ├── hooks/        # Custom hooks
│   │   ├── lib/          # Utility functions
│   │   └── types/        # TypeScript types
│   └── package.json
├── scrapers/             # Python scripts
│   ├── npi_scraper.py
│   ├── taxonomy_mapping.py
│   └── requirements.txt
├── database/             # SQL scripts
│   └── init.sql
├── docker-compose.yml
└── .env.example
```

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- Docker and Docker Compose
- PostgreSQL client (optional, for direct DB access)

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd healthcare-marketplace

# Install backend dependencies
cd backend && npm install && cd ..

# Install frontend dependencies
cd frontend && npm install && cd ..

# Install scraper dependencies
cd scrapers && pip install -r requirements.txt && cd ..
```

### 2. Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your values
# Required: DATABASE_URL, JWT_SECRET, ADMIN_API_KEY
```

### 3. Start Services with Docker

```bash
# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Wait for services to be healthy
docker-compose ps
```

### 4. Run Migrations

The database schema is automatically applied when PostgreSQL starts via `init.sql`.

### 5. Start Development Servers

```bash
# Terminal 1: Start backend
cd backend && npm run dev

# Terminal 2: Start frontend
cd frontend && npm run dev
```

### 6. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- API Health Check: http://localhost:3001/api/health

## Running the NPI Scraper

The NPI scraper fetches doctor data from the CMS NPI Registry.

```bash
cd scrapers

# Scrape all doctors in California
python npi_scraper.py --state CA --output doctors_ca.json

# Scrape specific specialty in New York
python npi_scraper.py --state NY --specialty "Cardiology"

# Scrape and import directly to backend
python npi_scraper.py --state CA --import --backend-url http://localhost:3001

# Scrape all defined specialties
python npi_scraper.py --state CA --all-specialties --max-records 1000
```

## API Endpoints

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/doctors/search` | Search doctors |
| GET | `/api/doctors/:id` | Get doctor profile |
| GET | `/api/doctors/specialties` | List specialties |
| GET | `/api/doctors/insurance` | List insurance providers |
| GET | `/api/availability/:doctorId` | Get doctor availability |
| POST | `/api/bookings` | Create booking request |

### Admin Endpoints (require X-Admin-API-Key header)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/doctors` | Create doctor |
| PATCH | `/api/doctors/:id` | Update doctor |
| POST | `/api/doctors/bulk-import` | Bulk import doctors |
| GET | `/api/bookings` | List all bookings |
| PATCH | `/api/bookings/:id` | Update booking |
| POST | `/api/availability/check` | Record availability check |
| GET | `/api/availability/needs-update` | Doctors needing check |
| GET | `/api/analytics/dashboard` | Dashboard metrics |

## Search API Example

```bash
# Search for cardiologists within 25 miles of ZIP 10001
curl "http://localhost:3001/api/doctors/search?specialty=Cardiology&zip=10001&radius=25"
```

Response:
```json
{
  "results": [
    {
      "id": "uuid",
      "name": "Dr. Jane Smith",
      "specialty": "Cardiology",
      "practice_name": "Heart Health Center",
      "address": {
        "city": "New York",
        "state": "NY",
        "zip": "10001"
      },
      "distance_miles": 3.2,
      "phone": "(555) 123-4567",
      "next_available": "2026-01-28T14:00:00Z",
      "accepts_new_patients": true,
      "insurance_accepted": ["Blue Cross", "Aetna"]
    }
  ],
  "total": 47,
  "page": 1,
  "pages": 5
}
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `JWT_SECRET` | Secret for JWT tokens (min 32 chars) | Yes |
| `ADMIN_API_KEY` | API key for admin endpoints | Yes |
| `PORT` | Backend server port | No (default: 3001) |
| `CORS_ORIGIN` | Allowed CORS origins | No (default: localhost:3000) |
| `SMTP_HOST` | Email server host | No |
| `SMTP_PORT` | Email server port | No |
| `SMTP_USER` | Email username | No |
| `SMTP_PASS` | Email password | No |
| `BLAND_AI_API_KEY` | Bland AI API key (voice AI) | No |
| `VAPI_API_KEY` | Vapi API key (voice AI) | No |

## Deployment

### Backend (Railway/Render)

1. Connect your GitHub repository
2. Set environment variables
3. Deploy the `backend` directory
4. Configure health check: `/api/health`

### Frontend (Vercel)

1. Connect your GitHub repository
2. Set root directory to `frontend`
3. Set environment variable: `NEXT_PUBLIC_API_URL`
4. Deploy

### Database (Managed PostgreSQL)

Recommended providers:
- Railway PostgreSQL
- Render PostgreSQL
- Supabase
- Neon

## Manual Availability Checks

For MVP, availability is tracked through manual phone calls:

1. Access Admin Dashboard: `/admin`
2. Go to Availability page
3. Click on a doctor to update
4. Call the office phone number
5. Ask about next available appointment
6. Record the response and save

## Security Considerations

- All API endpoints are rate-limited
- Admin endpoints require API key authentication
- Input validation on all endpoints with Zod
- SQL injection prevention via parameterized queries
- CORS configured for production origins
- Helmet.js for security headers
- Patient data handling prepared for HIPAA compliance

## License

MIT License
