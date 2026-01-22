"""
GMC Provider - United Kingdom

Fetches healthcare provider data from the UK General Medical Council register.
Note: The GMC does not provide a public API. This provider demonstrates
the structure for UK data and can be used with manual data imports or
future API access.
"""

import re
from typing import Optional, Dict, Any, Generator, List

from .base import HealthcareDataProvider, StandardizedDoctor


# UK Specialty mappings (GMC specialty codes to normalized names)
UK_SPECIALTIES: Dict[str, str] = {
    "GP": "General Practice",
    "IM": "Internal Medicine",
    "CAR": "Cardiology",
    "DER": "Dermatology",
    "END": "Endocrinology",
    "GAS": "Gastroenterology",
    "NEU": "Neurology",
    "ONC": "Oncology",
    "OPH": "Ophthalmology",
    "ORT": "Orthopaedics",
    "PED": "Paediatrics",
    "PSY": "Psychiatry",
    "RAD": "Radiology",
    "SUR": "General Surgery",
    "URO": "Urology",
    "ANE": "Anaesthetics",
    "EME": "Emergency Medicine",
    "OBG": "Obstetrics & Gynaecology",
    "PAT": "Pathology",
    "PUL": "Respiratory Medicine",
    "RHE": "Rheumatology",
}


class GMCProvider(HealthcareDataProvider):
    """
    Provider for fetching healthcare data from the UK GMC Register.

    Note: The GMC does not currently offer a public API for bulk data access.
    This provider is structured to support:
    1. Manual data imports from GMC register files
    2. Future API access if/when available
    3. Data from partner organizations
    """

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self._mock_data: List[Dict[str, Any]] = []

    @property
    def country_code(self) -> str:
        return "GB"

    @property
    def credential_system(self) -> str:
        return "GMC"

    @property
    def provider_name(self) -> str:
        return "General Medical Council (UK)"

    def validate_credential(self, credential_id: str) -> bool:
        """Validate GMC number format (7 digits)."""
        return bool(re.match(r'^\d{7}$', credential_id))

    def set_mock_data(self, data: List[Dict[str, Any]]) -> None:
        """
        Set mock/imported data for testing or manual imports.

        Args:
            data: List of doctor dictionaries with GMC data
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

        For UK data, this uses mock/imported data since no public API exists.

        Args:
            region: UK region filter (e.g., 'London', 'Scotland')
            specialty: Specialty name filter
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        count = 0

        for record in self._mock_data:
            # Apply filters
            if region and record.get('region', '').lower() != region.lower():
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
        """Parse a GMC record into a StandardizedDoctor."""
        try:
            gmc_number = record.get('gmc_number')
            if not gmc_number or not self.validate_credential(str(gmc_number)):
                return None

            # Normalize specialty
            specialty_code = record.get('specialty_code', '')
            specialty = UK_SPECIALTIES.get(specialty_code, record.get('specialty', 'Unknown'))

            doctor = StandardizedDoctor(
                first_name=record.get('first_name', '').title(),
                last_name=record.get('last_name', '').title(),
                specialty_primary=specialty,
                specialty_secondary=record.get('secondary_specialty'),
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=str(gmc_number),
                practice_name=record.get('practice_name'),
                address_line1=record.get('address_line1'),
                address_line2=record.get('address_line2'),
                city=record.get('city'),
                region=record.get('region'),  # UK region (London, Scotland, etc.)
                postal_code=record.get('postcode'),
                phone=self.format_phone(record.get('phone')),
                phone_country_code='+44',
                email=record.get('email'),
                license_number=str(gmc_number),  # In UK, GMC number is the license
                license_region='GB',
            )

            return doctor

        except Exception as e:
            print(f"Error parsing GMC record: {e}")
            return None

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format UK phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        # Remove leading 0 or 44
        if digits.startswith('44'):
            digits = digits[2:]
        if digits.startswith('0'):
            digits = digits[1:]

        if len(digits) == 10:
            # Format as 0XXXX XXXXXX
            return f"0{digits[:4]} {digits[4:]}"
        elif len(digits) == 11:
            return f"0{digits[:5]} {digits[5:]}"

        return phone

    def get_specialties(self) -> Dict[str, str]:
        """Return available UK specialties."""
        return UK_SPECIALTIES.copy()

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
