# Admin Guide

This guide explains how to manage the Healthcare Marketplace as an administrator.

## Accessing Admin Dashboard

1. Navigate to `/admin` on the frontend
2. The admin dashboard provides an overview of:
   - Total doctors in the database
   - Search activity (24h, 7d, 30d)
   - Pending bookings
   - Doctors needing availability updates

## Authentication

Admin endpoints require the `X-Admin-API-Key` header:

```bash
curl -H "X-Admin-API-Key: your-admin-key" https://api.example.com/api/admin/endpoint
```

For the web interface, admin features will prompt for authentication.

## Managing Bookings

### Viewing Bookings

1. Go to Admin Dashboard > Manage Bookings
2. Filter by status: Pending, Confirmed, Cancelled, Completed
3. Click on a booking to view details

### Processing a Booking

When a patient submits a booking request:

1. **Review the request**
   - Patient name, phone, email
   - Preferred dates
   - Reason for visit
   - Insurance provider

2. **Contact the doctor's office**
   - Call the phone number listed
   - Ask if they can accommodate the patient
   - Confirm one of the preferred dates

3. **Update the booking**
   - Set status to "Confirmed" if successful
   - Enter the confirmed appointment time
   - Add any notes (e.g., "Confirmed with receptionist Maria")
   - The patient will receive an email confirmation

4. **If unsuccessful**
   - Set status to "Cancelled"
   - Add notes explaining why
   - Patient will be notified

### Booking Statuses

| Status | Description |
|--------|-------------|
| Pending | New request, not yet processed |
| Confirmed | Appointment successfully booked |
| Cancelled | Could not book, patient notified |
| Completed | Appointment occurred |

## Updating Availability

### Why Update Availability?

Accurate availability information:
- Improves user trust
- Reduces booking failures
- Helps patients find available doctors faster

### How to Update

1. Go to Admin Dashboard > Update Availability
2. Doctors are sorted by last check date (oldest first)
3. Click on a doctor to open the update form
4. Call the office phone number
5. Ask: "When is your next available appointment for a new patient?"
6. Enter the date and save

### Call Script

```
"Hi, I'm calling to check on appointment availability for [Doctor Name].
I'm helping a patient find an appointment.
When would your next available appointment be for a new patient?"

[Record the date]

"Thank you! Have a great day."
```

### Recording Results

- **Got availability**: Enter the next available date
- **Left voicemail**: Click "Left Voicemail" button, save
- **No answer**: Try again later or mark as "No answer"
- **Not accepting new patients**: Click "Not Accepting" button
- **Bad phone number**: Click "Bad Number" button

### Prioritization

Focus on doctors that:
1. Have never been checked
2. Haven't been checked in 7+ days
3. Are in popular specialties
4. Are in high-demand areas

## Importing Doctor Data

### Using the NPI Scraper

The NPI scraper fetches data from the CMS NPI Registry:

```bash
cd scrapers

# Scrape all doctors in California
python npi_scraper.py --state CA --all-specialties --output doctors_ca.json

# Import to the backend
python npi_scraper.py --state CA --all-specialties --import
```

### Manual Import via API

```bash
curl -X POST https://api.example.com/api/doctors/bulk-import \
  -H "Content-Type: application/json" \
  -H "X-Admin-API-Key: your-key" \
  -d '{
    "doctors": [
      {
        "npi": "1234567890",
        "first_name": "John",
        "last_name": "Smith",
        "specialty_primary": "Cardiology",
        "phone": "(555) 123-4567",
        "practice_name": "Heart Center",
        "address_line1": "123 Medical Dr",
        "city": "New York",
        "state": "NY",
        "zip": "10001"
      }
    ]
  }'
```

### Validating Imported Data

After importing, verify:
1. Phone numbers are valid and callable
2. Addresses are complete
3. Specialties are correctly categorized
4. Check a sample of doctors by calling their offices

## Analytics

### Dashboard Metrics

- **Total Doctors**: Active doctors in the database
- **Searches (24h/7d/30d)**: Search volume
- **Pending Bookings**: Bookings awaiting processing
- **Conversion Rate**: (Confirmed + Completed) / Total bookings
- **Doctors Needing Update**: Not checked in 7+ days

### Popular Specialties

View which specialties are most searched to:
- Focus data collection efforts
- Prioritize availability updates
- Identify gaps in coverage

### API Access

```bash
# Get dashboard metrics
curl -H "X-Admin-API-Key: your-key" \
  https://api.example.com/api/analytics/dashboard

# Get search trends
curl -H "X-Admin-API-Key: your-key" \
  https://api.example.com/api/analytics/trends?days=30
```

## Troubleshooting

### Patient can't find doctors

1. Check if doctors exist for that specialty/location
2. Verify doctor records have valid coordinates
3. Increase search radius
4. Check if `accepts_new_patients` is false

### Booking emails not sending

1. Check SMTP configuration in environment
2. Verify email addresses are valid
3. Check spam folders
4. Review server logs for email errors

### Search returns wrong distances

1. Verify doctor coordinates are correct
2. Check ZIP code to coordinate mapping
3. Ensure latitude/longitude are not swapped

### Doctor appears multiple times

1. Check for duplicate NPI numbers
2. Merge duplicate records if found
3. Re-run scraper with deduplication

## Best Practices

### Daily Tasks
- Process pending bookings within 24 hours
- Check for booking cancellation requests
- Review any error alerts

### Weekly Tasks
- Update availability for top 50 doctors
- Review popular specialties
- Check conversion rates
- Import new doctors as needed

### Monthly Tasks
- Full availability check cycle
- Review and clean up old data
- Analyze trends and metrics
- Update taxonomy mappings if needed

## Security Notes

- Never share your admin API key
- Use HTTPS for all API calls
- Log out of admin sessions when done
- Regularly rotate the admin API key
- Monitor for unusual activity

## Support

For technical issues:
1. Check server logs
2. Review error tracking (Sentry)
3. Check database connectivity
4. Verify environment variables

For feature requests or bugs, create an issue in the repository.
