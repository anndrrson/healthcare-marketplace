"""
AHPRA Provider - Australia

Fetches healthcare provider data from the Australian Health Practitioner
Regulation Agency register.

Note: AHPRA provides a public register search but not a bulk API.
This provider demonstrates the structure for Australian data.
"""

import re
from typing import Optional, Dict, Any, Generator, List

from .base import HealthcareDataProvider, StandardizedDoctor


# Australian specialty mappings
AU_SPECIALTIES: Dict[str, str] = {
    "GP": "General Practice",
    "IM": "Internal Medicine",
    "CAR": "Cardiology",
    "DER": "Dermatology",
    "END": "Endocrinology",
    "GAS": "Gastroenterology",
    "NEU": "Neurology",
    "ONC": "Medical Oncology",
    "OPH": "Ophthalmology",
    "ORT": "Orthopaedic Surgery",
    "PED": "Paediatrics",
    "PSY": "Psychiatry",
    "RAD": "Radiology",
    "SUR": "General Surgery",
    "URO": "Urology",
    "ANE": "Anaesthesia",
    "EME": "Emergency Medicine",
    "OBG": "Obstetrics and Gynaecology",
    "PAT": "Pathology",
    "PUL": "Respiratory and Sleep Medicine",
    "RHE": "Rheumatology",
}

# Australian states
AU_STATES = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT']


class AHPRAProvider(HealthcareDataProvider):
    """
    Provider for fetching healthcare data from AHPRA.

    Note: AHPRA does not offer a public bulk API.
    This provider supports:
    1. Manual data imports
    2. Potential future API access
    3. Data from partner organizations
    """

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self._mock_data: List[Dict[str, Any]] = []

    @property
    def country_code(self) -> str:
        return "AU"

    @property
    def credential_system(self) -> str:
        return "AHPRA"

    @property
    def provider_name(self) -> str:
        return "Australian Health Practitioner Regulation Agency"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate AHPRA registration number format.
        Format: 3 letters + 10 digits (e.g., MED0001234567)
        """
        return bool(re.match(r'^[A-Z]{3}\d{10}$', credential_id.upper()))

    def set_mock_data(self, data: List[Dict[str, Any]]) -> None:
        """
        Set mock/imported data for testing or manual imports.

        Args:
            data: List of doctor dictionaries with AHPRA data
        """
        self._mock_data = data

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from available data sources.

        Args:
            region: Australian state code (e.g., 'NSW', 'VIC')
            specialty: Specialty name filter
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        count = 0

        for record in self._mock_data:
            # Apply filters
            if region:
                state = record.get('state', '').upper()
                if state != region.upper():
                    continue

            if specialty:
                spec = record.get('specialty', '')
                if specialty.lower() not in spec.lower():
                    continue

            doctor = self._parse_record(record)
            if doctor:
                yield doctor
                count += 1

                if max_records and count >= max_records:
                    return

    def _parse_record(self, record: Dict[str, Any]) -> Optional[StandardizedDoctor]:
        """Parse an AHPRA record into a StandardizedDoctor."""
        try:
            ahpra_number = record.get('ahpra_number', '').upper()
            if not ahpra_number or not self.validate_credential(ahpra_number):
                # Try alternative field names
                ahpra_number = record.get('registration_number', '').upper()
                if not ahpra_number or not self.validate_credential(ahpra_number):
                    return None

            # Normalize specialty
            specialty_code = record.get('specialty_code', '')
            specialty = AU_SPECIALTIES.get(specialty_code, record.get('specialty', 'Unknown'))

            doctor = StandardizedDoctor(
                first_name=record.get('first_name', '').title(),
                last_name=record.get('last_name', '').title(),
                specialty_primary=specialty,
                specialty_secondary=record.get('secondary_specialty'),
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=ahpra_number,
                practice_name=record.get('practice_name'),
                address_line1=record.get('address_line1'),
                address_line2=record.get('address_line2'),
                city=record.get('city') or record.get('suburb'),
                region=record.get('state'),
                postal_code=record.get('postcode'),
                phone=self.format_phone(record.get('phone')),
                phone_country_code='+61',
                email=record.get('email'),
                license_number=ahpra_number,
                license_region=record.get('state'),
            )

            return doctor

        except Exception as e:
            print(f"Error parsing AHPRA record: {e}")
            return None

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format Australian phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        # Remove leading 0 or 61
        if digits.startswith('61'):
            digits = digits[2:]
        if digits.startswith('0'):
            digits = digits[1:]

        if len(digits) == 9:
            # Format as 0X XXXX XXXX
            return f"0{digits[0]} {digits[1:5]} {digits[5:]}"

        return phone

    def get_specialties(self) -> Dict[str, str]:
        """Return available Australian specialties."""
        return AU_SPECIALTIES.copy()

    def get_states(self) -> List[str]:
        """Return Australian state codes."""
        return AU_STATES.copy()

    def import_from_file(self, filepath: str) -> int:
        """
        Import data from a JSON or CSV file.

        Args:
            filepath: Path to the data file

        Returns:
            Number of records imported
        """
        import json
        import csv
        from pathlib import Path

        path = Path(filepath)

        if path.suffix == '.json':
            with open(path) as f:
                data = json.load(f)
                if isinstance(data, dict) and 'doctors' in data:
                    self._mock_data = data['doctors']
                elif isinstance(data, list):
                    self._mock_data = data
        elif path.suffix == '.csv':
            with open(path, newline='') as f:
                reader = csv.DictReader(f)
                self._mock_data = list(reader)
        else:
            raise ValueError(f"Unsupported file format: {path.suffix}")

        return len(self._mock_data)
