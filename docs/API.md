# API Documentation

## Base URL

```
Development: http://localhost:3001/api
Production: https://your-api-domain.com/api
```

## Authentication

Admin endpoints require the `X-Admin-API-Key` header:

```
X-Admin-API-Key: your-admin-api-key
```

## Rate Limiting

| Endpoint Type | Limit |
|--------------|-------|
| General | 100 requests/minute |
| Search | 30 requests/minute |
| Booking | 10 requests/hour |
| Admin | 100 requests/minute |

---

## Endpoints

### Health Check

Check API and service health.

```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-21T10:30:00.000Z",
  "services": {
    "database": "healthy",
    "redis": "healthy"
  }
}
```

---

### Search Doctors

Search for doctors by specialty, location, and other criteria.

```http
GET /doctors/search
```

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| specialty | string | Yes | Specialty name (e.g., "Cardiology") |
| latitude | number | No* | Search center latitude |
| longitude | number | No* | Search center longitude |
| zip | string | No* | ZIP code for location |
| radius | number | No | Search radius in miles (default: 25, max: 100) |
| insurance | string | No | Filter by insurance provider |
| accepts_new_patients | boolean | No | Filter by accepting new patients |
| sort_by | string | No | Sort by: "distance", "next_available", "name" |
| page | number | No | Page number (default: 1) |
| limit | number | No | Results per page (default: 20, max: 100) |

*Either `latitude`/`longitude` OR `zip` is required.

**Example:**
```bash
curl "http://localhost:3001/api/doctors/search?specialty=Cardiology&zip=10001&radius=25&insurance=Aetna"
```

**Response:**
```json
{
  "results": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Dr. Jane Smith",
      "specialty": "Cardiology",
      "practice_name": "Heart Health Center",
      "address": {
        "line1": "123 Medical Drive",
        "line2": "Suite 100",
        "city": "New York",
        "state": "NY",
        "zip": "10001"
      },
      "distance_miles": 3.2,
      "phone": "(555) 123-4567",
      "next_available": "2026-01-28T14:00:00Z",
      "last_verified": "2026-01-21T10:30:00Z",
      "accepts_new_patients": true,
      "insurance_accepted": ["Aetna", "Blue Cross Blue Shield"],
      "board_certified": true
    }
  ],
  "total": 47,
  "page": 1,
  "pages": 5,
  "limit": 20
}
```

---

### Get Doctor Profile

Get detailed doctor information.

```http
GET /doctors/:id
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "npi": "1234567890",
  "first_name": "Jane",
  "last_name": "Smith",
  "specialty_primary": "Cardiology",
  "specialty_secondary": "Internal Medicine",
  "phone": "(555) 123-4567",
  "email": "drsmith@example.com",
  "practice_name": "Heart Health Center",
  "address_line1": "123 Medical Drive",
  "address_line2": "Suite 100",
  "city": "New York",
  "state": "NY",
  "zip": "10001",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "license_number": "MD123456",
  "license_state": "NY",
  "license_status": "active",
  "license_expiry": "2027-12-31",
  "board_certified": true,
  "years_experience": 15,
  "accepts_new_patients": true,
  "bio": "Dr. Smith specializes in cardiovascular disease...",
  "languages": ["English", "Spanish"],
  "availability": [
    {
      "date": "2026-01-28",
      "time": "14:00:00",
      "slot_type": "new_patient",
      "is_booked": false
    }
  ],
  "insurance": ["Aetna", "Blue Cross Blue Shield", "Cigna"]
}
```

---

### List Specialties

Get all available specialties.

```http
GET /doctors/specialties
```

**Response:**
```json
[
  { "name": "Family Medicine", "category": "Primary Care" },
  { "name": "Cardiology", "category": "Specialist" },
  { "name": "Dermatology", "category": "Specialist" }
]
```

---

### List Insurance Providers

Get all insurance providers.

```http
GET /doctors/insurance
```

**Response:**
```json
[
  { "id": 1, "name": "Aetna" },
  { "id": 2, "name": "Blue Cross Blue Shield" },
  { "id": 3, "name": "Cigna" }
]
```

---

### Get Doctor Availability

Get available appointment slots for a doctor.

```http
GET /availability/:doctorId
```

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| start_date | string | No | Start date (YYYY-MM-DD) |
| end_date | string | No | End date (YYYY-MM-DD) |
| slot_type | string | No | Filter by: "new_patient", "follow_up", "urgent" |
| include_booked | boolean | No | Include booked slots (default: false) |

**Response:**
```json
{
  "doctor_id": "550e8400-e29b-41d4-a716-446655440000",
  "slots": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "available_date": "2026-01-28",
      "available_time": "14:00:00",
      "slot_type": "new_patient",
      "is_booked": false
    }
  ]
}
```

---

### Create Booking Request

Submit a new appointment booking request.

```http
POST /bookings
```

**Request Body:**
```json
{
  "doctor_id": "550e8400-e29b-41d4-a716-446655440000",
  "patient_name": "John Doe",
  "patient_phone": "(555) 987-6543",
  "patient_email": "john@example.com",
  "insurance_provider": "Blue Cross Blue Shield",
  "preferred_dates": ["2026-01-28", "2026-01-29", "2026-01-30"],
  "reason_for_visit": "Annual checkup and cholesterol screening"
}
```

**Response:**
```json
{
  "message": "Booking request submitted successfully",
  "booking": {
    "id": "770e8400-e29b-41d4-a716-446655440002",
    "doctor_id": "550e8400-e29b-41d4-a716-446655440000",
    "patient_name": "John Doe",
    "patient_phone": "(555) 987-6543",
    "patient_email": "john@example.com",
    "insurance_provider": "Blue Cross Blue Shield",
    "preferred_dates": ["2026-01-28", "2026-01-29", "2026-01-30"],
    "reason_for_visit": "Annual checkup and cholesterol screening",
    "status": "pending",
    "created_at": "2026-01-21T10:30:00Z"
  }
}
```

---

## Admin Endpoints

All admin endpoints require the `X-Admin-API-Key` header.

### Create Doctor

```http
POST /doctors
```

**Request Body:**
```json
{
  "npi": "1234567890",
  "first_name": "Jane",
  "last_name": "Smith",
  "specialty_primary": "Cardiology",
  "phone": "(555) 123-4567",
  "practice_name": "Heart Health Center",
  "address_line1": "123 Medical Drive",
  "city": "New York",
  "state": "NY",
  "zip": "10001",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "accepts_new_patients": true
}
```

---

### Update Doctor

```http
PATCH /doctors/:id
```

**Request Body:** (any fields from Create Doctor)
```json
{
  "accepts_new_patients": false,
  "phone": "(555) 999-8888"
}
```

---

### Bulk Import Doctors

```http
POST /doctors/bulk-import
```

**Request Body:**
```json
{
  "doctors": [
    {
      "npi": "1234567890",
      "first_name": "Jane",
      "last_name": "Smith",
      "specialty_primary": "Cardiology",
      "phone": "(555) 123-4567",
      "city": "New York",
      "state": "NY",
      "zip": "10001"
    }
  ]
}
```

**Response:**
```json
{
  "message": "Bulk import completed",
  "imported": 1,
  "updated": 0,
  "errors": []
}
```

---

### List Bookings

```http
GET /bookings
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| status | string | Filter by status |
| doctor_id | string | Filter by doctor |
| page | number | Page number |
| limit | number | Results per page |

---

### Update Booking

```http
PATCH /bookings/:id
```

**Request Body:**
```json
{
  "status": "confirmed",
  "booked_slot_time": "2026-01-28T14:00:00Z",
  "admin_notes": "Confirmed with receptionist"
}
```

---

### Record Availability Check

```http
POST /availability/check
```

**Request Body:**
```json
{
  "doctor_id": "550e8400-e29b-41d4-a716-446655440000",
  "next_available": "2026-01-28T14:00:00Z",
  "notes": "Spoke with receptionist, confirmed availability",
  "method": "manual"
}
```

---

### Get Doctors Needing Update

```http
GET /availability/needs-update?limit=50
```

**Response:**
```json
{
  "doctors": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Dr. Jane Smith",
      "phone": "(555) 123-4567",
      "specialty": "Cardiology",
      "last_checked": "2026-01-14T10:30:00Z",
      "days_since_check": 7
    }
  ],
  "total": 25
}
```

---

### Dashboard Metrics

```http
GET /analytics/dashboard
```

**Response:**
```json
{
  "total_doctors": 5000,
  "searches_24h": 150,
  "searches_7d": 980,
  "searches_30d": 3500,
  "popular_specialties": [
    { "specialty": "Family Medicine", "count": 450 },
    { "specialty": "Cardiology", "count": 280 }
  ],
  "popular_locations": [
    { "city": "New York", "state": "NY", "count": 320 }
  ],
  "booking_conversion_rate": 45,
  "doctors_needing_update": 150,
  "pending_bookings": 12,
  "recent_bookings": []
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "details": {}
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Invalid request data |
| UNAUTHORIZED | 401 | Missing authentication |
| FORBIDDEN | 403 | Invalid credentials |
| NOT_FOUND | 404 | Resource not found |
| CONFLICT | 409 | Resource already exists |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |

---

## Pagination

Paginated responses include:

```json
{
  "results": [],
  "total": 100,
  "page": 1,
  "pages": 10,
  "limit": 10
}
```

---

## Data Types

### Doctor Status
- `active`: Licensed and practicing
- `inactive`: License expired or not practicing
- `suspended`: License suspended

### Booking Status
- `pending`: Awaiting processing
- `confirmed`: Appointment booked
- `cancelled`: Could not book
- `completed`: Appointment occurred

### Slot Type
- `new_patient`: For new patients
- `follow_up`: Follow-up appointments
- `urgent`: Urgent/same-day

### Verification Method
- `manual`: Phone call by staff
- `voice_ai`: Automated voice call
- `api`: Direct API integration
