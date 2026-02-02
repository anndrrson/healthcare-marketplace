"""
BÄK Provider - Germany

Fetches healthcare provider data from the Bundesärztekammer (German Medical Association).
Uses file-based import pattern as data is provided via regional Landesärztekammer.
"""

from typing import Generator, Optional, Dict, List
import csv
import re
from pathlib import Path

from .base import HealthcareDataProvider, StandardizedDoctor


# German specialty (Facharzt) mapping to standardized names
FACHARZT_SPECIALTY_MAP: Dict[str, str] = {
    'Allgemeinmedizin': 'Family Medicine',
    'Innere Medizin': 'Internal Medicine',
    'Chirurgie': 'General Surgery',
    'Frauenheilkunde und Geburtshilfe': 'Obstetrics & Gynecology',
    'Kinder- und Jugendmedizin': 'Pediatrics',
    'Psychiatrie und Psychotherapie': 'Psychiatry',
    'Anästhesiologie': 'Anesthesiology',
    'Radiologie': 'Diagnostic Radiology',
    'Orthopädie und Unfallchirurgie': 'Orthopedic Surgery',
    'Augenheilkunde': 'Ophthalmology',
    'Haut- und Geschlechtskrankheiten': 'Dermatology',
    'Kardiologie': 'Cardiology',
    'Gastroenterologie': 'Gastroenterology',
    'Neurologie': 'Neurology',
    'Nephrologie': 'Nephrology',
    'Urologie': 'Urology',
    'Plastische Chirurgie': 'Plastic Surgery',
    'Hals-Nasen-Ohren-Heilkunde': 'Otolaryngology',
    'Rheumatologie': 'Rheumatology',
    'Physikalische und Rehabilitative Medizin': 'Physical Medicine & Rehabilitation',
    'Hämatologie und Onkologie': 'Hematology-Oncology',
    'Strahlentherapie': 'Radiation Oncology',
    'Geriatrie': 'Geriatric Medicine',
    'Infektiologie': 'Infectious Disease',
    'Endokrinologie und Diabetologie': 'Endocrinology',
    'Pneumologie': 'Pulmonology',
    'Allergologie': 'Allergy & Immunology',
    'Pathologie': 'Anatomic Pathology',
    'Neurochirurgie': 'Neurological Surgery',
    'Herzchirurgie': 'Thoracic Surgery',
    'Gefäßchirurgie': 'Vascular Surgery',
    'Nuklearmedizin': 'Nuclear Medicine',
    'Intensivmedizin': 'Critical Care Medicine',
    'Kinder- und Jugendpsychiatrie': 'Child & Adolescent Psychiatry',
    'Notfallmedizin': 'Emergency Medicine',
    'Palliativmedizin': 'Hospice and Palliative Medicine',
    'Arbeitsmedizin': 'Occupational Medicine',
    'Rechtsmedizin': 'Forensic Pathology',
    'Mikrobiologie': 'Medical Microbiology',
    'Humangenetik': 'Medical Genetics',
    'Mund-Kiefer-Gesichtschirurgie': 'Oral and Maxillofacial Surgery',
    'Transfusionsmedizin': 'Blood Banking & Transfusion Medicine',
    'Neuropathologie': 'Neuropathology',
    'Klinische Pharmakologie': 'Clinical Pharmacology',
}

# German state codes (Bundesländer)
BUNDESLAENDER: Dict[str, str] = {
    'BW': 'Baden-Württemberg',
    'BY': 'Bayern',
    'BE': 'Berlin',
    'BB': 'Brandenburg',
    'HB': 'Bremen',
    'HH': 'Hamburg',
    'HE': 'Hessen',
    'MV': 'Mecklenburg-Vorpommern',
    'NI': 'Niedersachsen',
    'NW': 'Nordrhein-Westfalen',
    'RP': 'Rheinland-Pfalz',
    'SL': 'Saarland',
    'SN': 'Sachsen',
    'ST': 'Sachsen-Anhalt',
    'SH': 'Schleswig-Holstein',
    'TH': 'Thüringen',
}


class BAKProvider(HealthcareDataProvider):
    """
    Provider for fetching German physician data from BÄK/Landesärztekammer.

    This provider uses file-based import as German physician data is
    distributed through regional medical associations (Landesärztekammer).
    """

    @property
    def country_code(self) -> str:
        return "DE"

    @property
    def credential_system(self) -> str:
        return "BAK"

    @property
    def provider_name(self) -> str:
        return "Bundesärztekammer (German Medical Association)"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate German medical registration number format.
        Format: 2-letter state code + 6-8 digits
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip().upper()
        return bool(re.match(r'^[A-Z]{2}\d{6,8}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from imported BÄK data files.

        This method reads from CSV files that should be placed in the
        data/imports/de/ directory.

        Args:
            region: State code filter (e.g., 'BY' for Bayern)
            specialty: Specialty filter (German or English name)
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        data_dir = Path(__file__).parent.parent / 'data' / 'imports' / 'de'

        if not data_dir.exists():
            print(f"Data directory not found: {data_dir}")
            print("Please download BÄK data files and place them in this directory.")
            return

        # Find all CSV files in the directory
        csv_files = list(data_dir.glob('*.csv'))
        if not csv_files:
            print(f"No CSV files found in {data_dir}")
            return

        total_fetched = 0

        # Check for resume checkpoint
        checkpoint = self.get_checkpoint()
        skip_until = None
        if checkpoint and checkpoint.region == region and checkpoint.specialty == specialty:
            skip_until = checkpoint.last_processed_id
            total_fetched = checkpoint.total_processed
            print(f"Resuming from {skip_until}, {total_fetched} records already processed")

        for csv_file in csv_files:
            # Check if this file matches the region filter
            if region:
                file_region = csv_file.stem[:2].upper()
                if file_region != region.upper():
                    continue

            try:
                for doctor in self._parse_csv_file(csv_file, specialty, skip_until):
                    if max_records and total_fetched >= max_records:
                        return

                    total_fetched += 1
                    skip_until = None  # Only skip on first file after resume

                    self._update_checkpoint(
                        last_processed_id=doctor.credential_id,
                        last_processed_page=0,
                        region=region,
                        specialty=specialty
                    )
                    yield doctor

            except Exception as e:
                print(f"Error processing {csv_file}: {e}")
                continue

        # Clear checkpoint on successful completion
        self.clear_checkpoint()

    def _parse_csv_file(
        self,
        file_path: Path,
        specialty_filter: Optional[str],
        skip_until: Optional[str]
    ) -> Generator[StandardizedDoctor, None, None]:
        """Parse a BÄK CSV file."""
        skipping = skip_until is not None

        with open(file_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f, delimiter=';')

            for row in reader:
                reg_number = row.get('Registriernummer', '').strip()

                # Skip until we reach the checkpoint
                if skipping:
                    if reg_number == skip_until:
                        skipping = False
                    continue

                doctor = self._parse_row(row)
                if not doctor:
                    continue

                # Apply specialty filter
                if specialty_filter:
                    if not self._matches_specialty(doctor.specialty_primary, specialty_filter):
                        continue

                yield doctor

    def _parse_row(self, row: Dict) -> Optional[StandardizedDoctor]:
        """Parse a CSV row into StandardizedDoctor."""
        try:
            # Extract name (may be in format "Nachname, Vorname")
            full_name = row.get('Name', '')
            if ',' in full_name:
                parts = full_name.split(',', 1)
                last_name = parts[0].strip()
                first_name = parts[1].strip() if len(parts) > 1 else ''
            else:
                parts = full_name.split(None, 1)
                first_name = parts[0] if parts else ''
                last_name = parts[1] if len(parts) > 1 else ''

            if not first_name or not last_name:
                return None

            # Get registration number
            reg_number = row.get('Registriernummer', '').strip()
            if not self.validate_credential(reg_number):
                return None

            # Get specialty
            specialty_de = row.get('Facharzt', row.get('Fachgebiet', 'Allgemeinmedizin'))
            specialty = self._normalize_specialty(specialty_de)

            # Get region from registration number
            region_code = reg_number[:2] if len(reg_number) >= 2 else 'BY'
            region = BUNDESLAENDER.get(region_code, region_code)

            # Get address
            address = row.get('Adresse', '')
            postal_code = row.get('PLZ', '')
            city = row.get('Ort', '')

            # Parse postal code if embedded in address
            if not postal_code and address:
                plz_match = re.search(r'\b(\d{5})\b', address)
                if plz_match:
                    postal_code = plz_match.group(1)

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=reg_number,
                phone=self.format_phone(row.get('Telefon')),
                phone_country_code='+49',
                email=row.get('Email', row.get('E-Mail')),
                practice_name=row.get('Praxis', row.get('Einrichtung')),
                address_line1=address or row.get('Strasse'),
                city=city,
                region=region,
                postal_code=postal_code,
                license_number=reg_number,
                license_region=region_code,
                languages=['de'],  # German is the primary language
            )
        except Exception as e:
            print(f"Error parsing row: {e}")
            return None

    def _normalize_specialty(self, specialty_de: str) -> str:
        """Map German Facharzt designation to standardized name."""
        specialty_de = specialty_de.strip()
        return FACHARZT_SPECIALTY_MAP.get(specialty_de, specialty_de)

    def _matches_specialty(self, specialty: str, filter_str: str) -> bool:
        """Check if specialty matches filter (German or English)."""
        filter_lower = filter_str.lower()
        specialty_lower = specialty.lower()

        # Direct match
        if filter_lower in specialty_lower:
            return True

        # Check against German names
        for de_name, en_name in FACHARZT_SPECIALTY_MAP.items():
            if filter_lower in de_name.lower() and en_name.lower() == specialty_lower:
                return True

        return False

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format German phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        # Remove country code if present
        if digits.startswith('49'):
            digits = digits[2:]
        elif digits.startswith('0'):
            digits = digits[1:]

        if len(digits) < 6:
            return None

        return digits
