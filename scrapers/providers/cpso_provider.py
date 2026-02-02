"""
CPSO Provider - Canada (Ontario)

Fetches healthcare provider data from the College of Physicians and Surgeons of Ontario.
Source: https://doctors.cpso.on.ca/ (public JSON API)
"""

from typing import Generator, Optional, Dict, List
import re

from .base import HealthcareDataProvider, StandardizedDoctor


# CPSO specialty mapping to standardized names
CPSO_SPECIALTY_MAP: Dict[str, str] = {
    'Family Medicine': 'Family Medicine',
    'General Practice': 'Family Medicine',
    'Internal Medicine': 'Internal Medicine',
    'General Surgery': 'General Surgery',
    'Obstetrics and Gynaecology': 'Obstetrics & Gynecology',
    'Paediatrics': 'Pediatrics',
    'Psychiatry': 'Psychiatry',
    'Anaesthesia': 'Anesthesiology',
    'Diagnostic Radiology': 'Diagnostic Radiology',
    'Emergency Medicine': 'Emergency Medicine',
    'Orthopaedic Surgery': 'Orthopedic Surgery',
    'Ophthalmology': 'Ophthalmology',
    'Dermatology': 'Dermatology',
    'Cardiology': 'Cardiology',
    'Gastroenterology': 'Gastroenterology',
    'Neurology': 'Neurology',
    'Nephrology': 'Nephrology',
    'Urology': 'Urology',
    'Plastic Surgery': 'Plastic Surgery',
    'Otolaryngology': 'Otolaryngology',
    'Rheumatology': 'Rheumatology',
    'Physical Medicine and Rehabilitation': 'Physical Medicine & Rehabilitation',
    'Haematology': 'Hematology-Oncology',
    'Medical Oncology': 'Medical Oncology',
    'Radiation Oncology': 'Radiation Oncology',
    'Geriatric Medicine': 'Geriatric Medicine',
    'Infectious Diseases': 'Infectious Disease',
    'Endocrinology and Metabolism': 'Endocrinology',
    'Respirology': 'Pulmonology',
    'Clinical Immunology and Allergy': 'Allergy & Immunology',
    'Anatomical Pathology': 'Anatomic Pathology',
    'General Pathology': 'Clinical Pathology',
    'Neurosurgery': 'Neurological Surgery',
    'Cardiac Surgery': 'Thoracic Surgery',
    'Vascular Surgery': 'Vascular Surgery',
    'Nuclear Medicine': 'Nuclear Medicine',
    'Critical Care Medicine': 'Critical Care Medicine',
    'Neonatology': 'Neonatal-Perinatal Medicine',
    'Sports Medicine': 'Sports Medicine',
    'Pain Medicine': 'Pain Medicine',
    'Palliative Medicine': 'Hospice and Palliative Medicine',
}


class CPSOProvider(HealthcareDataProvider):
    """
    Provider for fetching Ontario physician data from CPSO.

    The CPSO maintains a public register of all physicians licensed
    to practice in Ontario, Canada.
    """

    BASE_URL = "https://doctors.cpso.on.ca/api/search"

    @property
    def country_code(self) -> str:
        return "CA"

    @property
    def credential_system(self) -> str:
        return "CPSO"

    @property
    def provider_name(self) -> str:
        return "College of Physicians and Surgeons of Ontario"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate CPSO registration number format.
        CPSO numbers are 5-6 digits.
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip()
        return bool(re.match(r'^\d{5,6}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from CPSO register.

        Args:
            region: City name filter (e.g., 'Toronto', 'Ottawa')
            specialty: Specialty filter
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        page = 1
        page_size = 50
        total_fetched = 0

        # Check for resume checkpoint
        checkpoint = self.get_checkpoint()
        if checkpoint and checkpoint.region == region and checkpoint.specialty == specialty:
            page = checkpoint.last_processed_page + 1
            total_fetched = checkpoint.total_processed
            print(f"Resuming from page {page}, {total_fetched} records already processed")

        while True:
            if max_records and total_fetched >= max_records:
                break

            params = {
                'page': page,
                'pageSize': page_size,
                'status': 'active',  # Only active licenses
            }

            if region:
                params['city'] = region
            if specialty:
                params['specialty'] = specialty

            try:
                response = self._make_request(self.BASE_URL, params=params)
                data = response.json()
            except Exception as e:
                print(f"Error fetching page {page}: {e}")
                break

            doctors = data.get('doctors', [])
            if not doctors:
                break

            for doc in doctors:
                if max_records and total_fetched >= max_records:
                    break

                doctor = self._parse_doctor(doc)
                if doctor:
                    total_fetched += 1
                    self._update_checkpoint(
                        last_processed_id=doctor.credential_id,
                        last_processed_page=page,
                        region=region,
                        specialty=specialty
                    )
                    yield doctor

            # Check if we've reached the last page
            total_pages = data.get('totalPages', 1)
            if page >= total_pages:
                break

            page += 1

        # Clear checkpoint on successful completion
        self.clear_checkpoint()

    def _parse_doctor(self, data: Dict) -> Optional[StandardizedDoctor]:
        """Parse CPSO API response into StandardizedDoctor."""
        try:
            # Extract name
            first_name = data.get('firstName', '').strip()
            last_name = data.get('lastName', '').strip()

            if not first_name or not last_name:
                return None

            # Extract CPSO number
            cpso_number = str(data.get('cpsoNumber', '')).strip()
            if not self.validate_credential(cpso_number):
                return None

            # Get primary specialty
            specialties = data.get('specialties', [])
            primary_specialty = specialties[0] if specialties else 'General Practice'
            secondary_specialty = specialties[1] if len(specialties) > 1 else None

            # Normalize specialty names
            primary_specialty = self._normalize_specialty(primary_specialty)
            if secondary_specialty:
                secondary_specialty = self._normalize_specialty(secondary_specialty)

            # Get practice address
            address = data.get('address', {})
            practice = data.get('practice', {})

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=primary_specialty,
                specialty_secondary=secondary_specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=cpso_number,
                phone=self.format_phone(data.get('phone')),
                phone_country_code='+1',
                practice_name=practice.get('name'),
                address_line1=address.get('line1'),
                address_line2=address.get('line2'),
                city=address.get('city', 'Toronto'),
                region='ON',  # CPSO is Ontario-only
                postal_code=address.get('postalCode'),
                accepts_new_patients=data.get('acceptingPatients', True),
                languages=data.get('languages', []),
            )
        except Exception as e:
            print(f"Error parsing doctor: {e}")
            return None

    def _normalize_specialty(self, specialty: str) -> str:
        """Map CPSO specialty to standardized name."""
        return CPSO_SPECIALTY_MAP.get(specialty, specialty)

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format Canadian phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        # Remove country code if present
        if digits.startswith('1') and len(digits) == 11:
            digits = digits[1:]

        if len(digits) != 10:
            return None

        return digits
