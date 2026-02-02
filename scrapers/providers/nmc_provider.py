"""
NMC Provider - India

Fetches healthcare provider data from the National Medical Commission.
Uses file-based import pattern with data from state medical councils.
"""

from typing import Generator, Optional, Dict
import csv
import re
from pathlib import Path

from .base import HealthcareDataProvider, StandardizedDoctor


# Indian specialty mapping to standardized names
INDIAN_SPECIALTY_MAP: Dict[str, str] = {
    'General Medicine': 'Internal Medicine',
    'General Surgery': 'General Surgery',
    'Obstetrics & Gynaecology': 'Obstetrics & Gynecology',
    'Paediatrics': 'Pediatrics',
    'Psychiatry': 'Psychiatry',
    'Anaesthesiology': 'Anesthesiology',
    'Radio-Diagnosis': 'Diagnostic Radiology',
    'Orthopaedics': 'Orthopedic Surgery',
    'Ophthalmology': 'Ophthalmology',
    'Dermatology, Venereology & Leprosy': 'Dermatology',
    'Cardiology': 'Cardiology',
    'Gastroenterology': 'Gastroenterology',
    'Neurology': 'Neurology',
    'Nephrology': 'Nephrology',
    'Urology': 'Urology',
    'Plastic Surgery': 'Plastic Surgery',
    'ENT': 'Otolaryngology',
    'Otorhinolaryngology': 'Otolaryngology',
    'Rheumatology': 'Rheumatology',
    'PMR': 'Physical Medicine & Rehabilitation',
    'Physical Medicine & Rehabilitation': 'Physical Medicine & Rehabilitation',
    'Haematology': 'Hematology-Oncology',
    'Medical Oncology': 'Medical Oncology',
    'Radiation Oncology': 'Radiation Oncology',
    'Geriatric Medicine': 'Geriatric Medicine',
    'Infectious Diseases': 'Infectious Disease',
    'Endocrinology': 'Endocrinology',
    'Pulmonary Medicine': 'Pulmonology',
    'Respiratory Medicine': 'Pulmonology',
    'Immunology': 'Allergy & Immunology',
    'Pathology': 'Anatomic Pathology',
    'Neurosurgery': 'Neurological Surgery',
    'Cardiothoracic Surgery': 'Thoracic Surgery',
    'CTVS': 'Thoracic Surgery',
    'Vascular Surgery': 'Vascular Surgery',
    'Nuclear Medicine': 'Nuclear Medicine',
    'Critical Care Medicine': 'Critical Care Medicine',
    'Emergency Medicine': 'Emergency Medicine',
    'Neonatology': 'Neonatal-Perinatal Medicine',
    'Family Medicine': 'Family Medicine',
    'Community Medicine': 'Preventive Medicine',
    'Forensic Medicine': 'Forensic Pathology',
    'Microbiology': 'Medical Microbiology',
    'Biochemistry': 'Clinical Pathology',
    'Pharmacology': 'Clinical Pharmacology',
    'Anatomy': 'Clinical Pathology',
    'Physiology': 'Clinical Pathology',
}

# Indian states and union territories
INDIAN_STATES: Dict[str, str] = {
    'AN': 'Andaman and Nicobar Islands',
    'AP': 'Andhra Pradesh',
    'AR': 'Arunachal Pradesh',
    'AS': 'Assam',
    'BR': 'Bihar',
    'CH': 'Chandigarh',
    'CT': 'Chhattisgarh',
    'DD': 'Dadra and Nagar Haveli and Daman and Diu',
    'DL': 'Delhi',
    'GA': 'Goa',
    'GJ': 'Gujarat',
    'HP': 'Himachal Pradesh',
    'HR': 'Haryana',
    'JH': 'Jharkhand',
    'JK': 'Jammu and Kashmir',
    'KA': 'Karnataka',
    'KL': 'Kerala',
    'LA': 'Ladakh',
    'LD': 'Lakshadweep',
    'MH': 'Maharashtra',
    'ML': 'Meghalaya',
    'MN': 'Manipur',
    'MP': 'Madhya Pradesh',
    'MZ': 'Mizoram',
    'NL': 'Nagaland',
    'OR': 'Odisha',
    'PB': 'Punjab',
    'PY': 'Puducherry',
    'RJ': 'Rajasthan',
    'SK': 'Sikkim',
    'TN': 'Tamil Nadu',
    'TG': 'Telangana',
    'TR': 'Tripura',
    'UK': 'Uttarakhand',
    'UP': 'Uttar Pradesh',
    'WB': 'West Bengal',
}


class NMCProvider(HealthcareDataProvider):
    """
    Provider for fetching Indian physician data from NMC.

    The National Medical Commission maintains the Indian Medical Register
    through state medical councils.
    """

    @property
    def country_code(self) -> str:
        return "IN"

    @property
    def credential_system(self) -> str:
        return "NMC"

    @property
    def provider_name(self) -> str:
        return "National Medical Commission"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate NMC registration number format.
        Format: State code (2-3 letters) + 5-8 digits
        Example: MH12345678, KA123456
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip().upper()
        return bool(re.match(r'^[A-Z]{2,3}\d{5,8}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from NMC data files.

        Args:
            region: State code filter (e.g., 'MH' for Maharashtra)
            specialty: Specialty filter
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        data_dir = Path(__file__).parent.parent / 'data' / 'imports' / 'in'

        if not data_dir.exists():
            print(f"Data directory not found: {data_dir}")
            return

        csv_files = list(data_dir.glob('*.csv'))
        if not csv_files:
            print(f"No CSV files found in {data_dir}")
            return

        total_fetched = 0
        checkpoint = self.get_checkpoint()
        skip_until = None

        if checkpoint and checkpoint.region == region and checkpoint.specialty == specialty:
            skip_until = checkpoint.last_processed_id
            total_fetched = checkpoint.total_processed

        for csv_file in csv_files:
            # Check region filter
            if region:
                file_region = csv_file.stem[:2].upper()
                if file_region != region.upper():
                    continue

            try:
                for doctor in self._parse_csv_file(csv_file, specialty, skip_until):
                    if max_records and total_fetched >= max_records:
                        return

                    total_fetched += 1
                    skip_until = None

                    self._update_checkpoint(
                        last_processed_id=doctor.credential_id,
                        region=region,
                        specialty=specialty
                    )
                    yield doctor

            except Exception as e:
                print(f"Error processing {csv_file}: {e}")
                continue

        self.clear_checkpoint()

    def _parse_csv_file(
        self,
        file_path: Path,
        specialty_filter: Optional[str],
        skip_until: Optional[str]
    ) -> Generator[StandardizedDoctor, None, None]:
        """Parse an NMC CSV file."""
        skipping = skip_until is not None

        encodings = ['utf-8', 'cp1252', 'latin-1']

        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    reader = csv.DictReader(f)

                    for row in reader:
                        reg_num = row.get('Registration Number', row.get('RegNo', '')).strip()

                        if skipping:
                            if reg_num == skip_until:
                                skipping = False
                            continue

                        doctor = self._parse_row(row)
                        if not doctor:
                            continue

                        if specialty_filter:
                            if not self._matches_specialty(doctor.specialty_primary, specialty_filter):
                                continue

                        yield doctor

                break
            except UnicodeDecodeError:
                continue

    def _parse_row(self, row: Dict) -> Optional[StandardizedDoctor]:
        """Parse a CSV row into StandardizedDoctor."""
        try:
            reg_num = row.get('Registration Number', row.get('RegNo', '')).strip().upper()
            if not self.validate_credential(reg_num):
                return None

            # Extract name
            full_name = row.get('Name', row.get('Doctor Name', ''))
            # Remove title prefixes
            full_name = re.sub(r'^(Dr\.?|DR\.?)\s*', '', full_name, flags=re.IGNORECASE)

            parts = full_name.strip().split()
            if len(parts) < 2:
                return None

            first_name = parts[0]
            last_name = ' '.join(parts[1:])

            # Get specialty
            specialty_raw = row.get('Qualification', row.get('Specialty', 'General Medicine'))
            # Extract primary qualification
            if ',' in specialty_raw:
                specialty_raw = specialty_raw.split(',')[0].strip()
            specialty = self._normalize_specialty(specialty_raw)

            # Get state from registration number
            state_code = reg_num[:2]
            state = INDIAN_STATES.get(state_code, state_code)

            # Get address
            address = row.get('Address', '')
            city = row.get('City', row.get('District', ''))
            postal_code = row.get('Pin Code', row.get('Pincode', ''))

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=reg_num,
                phone=self.format_phone(row.get('Phone', row.get('Mobile'))),
                phone_country_code='+91',
                email=row.get('Email'),
                practice_name=row.get('Hospital', row.get('Institution')),
                address_line1=address,
                city=city,
                region=state,
                postal_code=postal_code,
                license_number=reg_num,
                license_region=state_code,
                languages=['en', 'hi'],
            )
        except Exception as e:
            print(f"Error parsing row: {e}")
            return None

    def _normalize_specialty(self, specialty: str) -> str:
        """Map Indian specialty to standardized name."""
        specialty = specialty.strip()

        # Handle degree-based naming (e.g., "MD - General Medicine")
        if ' - ' in specialty:
            parts = specialty.split(' - ', 1)
            specialty = parts[1] if len(parts) > 1 else parts[0]

        return INDIAN_SPECIALTY_MAP.get(specialty, specialty)

    def _matches_specialty(self, specialty: str, filter_str: str) -> bool:
        """Check if specialty matches filter."""
        filter_lower = filter_str.lower()
        specialty_lower = specialty.lower()

        if filter_lower in specialty_lower:
            return True

        for in_name, en_name in INDIAN_SPECIALTY_MAP.items():
            if filter_lower in in_name.lower() and en_name.lower() == specialty_lower:
                return True

        return False

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format Indian phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        if digits.startswith('91') and len(digits) == 12:
            digits = digits[2:]
        elif digits.startswith('0'):
            digits = digits[1:]

        if len(digits) != 10:
            return None

        # Indian mobile numbers start with 6-9
        if digits[0] not in '6789':
            return None

        return digits
