"""
RPPS Provider - France

Fetches healthcare provider data from the Répertoire Partagé des Professionnels de Santé.
Source: https://annuaire.sante.fr/web/site-pro/extractions-publiques (open data CSV)
"""

from typing import Generator, Optional, Dict, List
import csv
import re
from pathlib import Path

from .base import HealthcareDataProvider, StandardizedDoctor


# French specialty mapping to standardized names
FRENCH_SPECIALTY_MAP: Dict[str, str] = {
    'Médecine générale': 'Family Medicine',
    'Médecine interne': 'Internal Medicine',
    'Chirurgie générale': 'General Surgery',
    'Gynécologie-obstétrique': 'Obstetrics & Gynecology',
    'Pédiatrie': 'Pediatrics',
    'Psychiatrie': 'Psychiatry',
    'Anesthésie-réanimation': 'Anesthesiology',
    'Radiodiagnostic et imagerie médicale': 'Diagnostic Radiology',
    'Médecine physique et de réadaptation': 'Physical Medicine & Rehabilitation',
    'Chirurgie orthopédique et traumatologie': 'Orthopedic Surgery',
    'Ophtalmologie': 'Ophthalmology',
    'Dermatologie et vénéréologie': 'Dermatology',
    'Cardiologie et maladies vasculaires': 'Cardiology',
    'Gastro-entérologie et hépatologie': 'Gastroenterology',
    'Neurologie': 'Neurology',
    'Néphrologie': 'Nephrology',
    'Urologie': 'Urology',
    'Chirurgie plastique, reconstructrice et esthétique': 'Plastic Surgery',
    'Oto-rhino-laryngologie et chirurgie cervico-faciale': 'Otolaryngology',
    'Rhumatologie': 'Rheumatology',
    'Hématologie': 'Hematology-Oncology',
    'Oncologie': 'Medical Oncology',
    'Radiothérapie': 'Radiation Oncology',
    'Gériatrie': 'Geriatric Medicine',
    'Maladies infectieuses et tropicales': 'Infectious Disease',
    'Endocrinologie-diabétologie-nutrition': 'Endocrinology',
    'Pneumologie': 'Pulmonology',
    'Allergologie': 'Allergy & Immunology',
    'Anatomie et cytologie pathologiques': 'Anatomic Pathology',
    'Neurochirurgie': 'Neurological Surgery',
    'Chirurgie thoracique et cardiovasculaire': 'Thoracic Surgery',
    'Chirurgie vasculaire': 'Vascular Surgery',
    'Médecine nucléaire': 'Nuclear Medicine',
    'Médecine intensive-réanimation': 'Critical Care Medicine',
    'Psychiatrie de l\'enfant et de l\'adolescent': 'Child & Adolescent Psychiatry',
    'Médecine d\'urgence': 'Emergency Medicine',
    'Médecine du travail': 'Occupational Medicine',
    'Médecine légale': 'Forensic Pathology',
    'Génétique médicale': 'Medical Genetics',
    'Chirurgie maxillo-faciale': 'Oral and Maxillofacial Surgery',
    'Biologie médicale': 'Clinical Pathology',
    'Santé publique': 'Preventive Medicine',
}

# French regions
FRENCH_REGIONS: Dict[str, str] = {
    '75': 'Île-de-France',
    '69': 'Auvergne-Rhône-Alpes',
    '13': 'Provence-Alpes-Côte d\'Azur',
    '31': 'Occitanie',
    '33': 'Nouvelle-Aquitaine',
    '59': 'Hauts-de-France',
    '44': 'Pays de la Loire',
    '35': 'Bretagne',
    '67': 'Grand Est',
    '06': 'Provence-Alpes-Côte d\'Azur',
}


class RPPSProvider(HealthcareDataProvider):
    """
    Provider for fetching French physician data from RPPS.

    The RPPS (Répertoire Partagé des Professionnels de Santé) is the
    official registry of healthcare professionals in France.
    Data is available as open data CSV extracts.
    """

    @property
    def country_code(self) -> str:
        return "FR"

    @property
    def credential_system(self) -> str:
        return "RPPS"

    @property
    def provider_name(self) -> str:
        return "Répertoire Partagé des Professionnels de Santé"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate RPPS number format.
        Format: 11 digits starting with 1 or 8
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip()
        return bool(re.match(r'^[18]\d{10}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from RPPS data files.

        This method reads from CSV files that should be downloaded from
        https://annuaire.sante.fr and placed in data/imports/fr/

        Args:
            region: Department code filter (e.g., '75' for Paris)
            specialty: Specialty filter (French or English name)
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        data_dir = Path(__file__).parent.parent / 'data' / 'imports' / 'fr'

        if not data_dir.exists():
            print(f"Data directory not found: {data_dir}")
            print("Please download RPPS data from annuaire.sante.fr")
            return

        # Look for the RPPS extract file
        csv_files = list(data_dir.glob('*PS_Lib*.csv')) + list(data_dir.glob('*.csv'))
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
            try:
                for doctor in self._parse_csv_file(csv_file, region, specialty, skip_until):
                    if max_records and total_fetched >= max_records:
                        return

                    total_fetched += 1
                    skip_until = None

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

        self.clear_checkpoint()

    def _parse_csv_file(
        self,
        file_path: Path,
        region_filter: Optional[str],
        specialty_filter: Optional[str],
        skip_until: Optional[str]
    ) -> Generator[StandardizedDoctor, None, None]:
        """Parse an RPPS CSV file."""
        skipping = skip_until is not None

        # RPPS files may use different encodings
        encodings = ['utf-8', 'latin-1', 'cp1252']

        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    # Try to detect delimiter
                    sample = f.read(1024)
                    f.seek(0)

                    delimiter = ';' if ';' in sample else ','
                    reader = csv.DictReader(f, delimiter=delimiter)

                    for row in reader:
                        # Get RPPS number
                        rpps = row.get('Identification nationale PP', row.get('RPPS', '')).strip()

                        # Skip until we reach the checkpoint
                        if skipping:
                            if rpps == skip_until:
                                skipping = False
                            continue

                        # Only process physicians (category 10)
                        category = row.get('Code catégorie professionnelle', '')
                        if category and category != '10':
                            continue

                        doctor = self._parse_row(row)
                        if not doctor:
                            continue

                        # Apply region filter
                        if region_filter:
                            postal = doctor.postal_code or ''
                            if not postal.startswith(region_filter):
                                continue

                        # Apply specialty filter
                        if specialty_filter:
                            if not self._matches_specialty(doctor.specialty_primary, specialty_filter):
                                continue

                        yield doctor

                break  # Successfully parsed with this encoding
            except UnicodeDecodeError:
                continue
            except Exception as e:
                print(f"Error reading file: {e}")
                raise

    def _parse_row(self, row: Dict) -> Optional[StandardizedDoctor]:
        """Parse a CSV row into StandardizedDoctor."""
        try:
            # Get RPPS number
            rpps = row.get('Identification nationale PP', row.get('RPPS', '')).strip()
            if not self.validate_credential(rpps):
                return None

            # Extract name
            last_name = row.get('Nom d\'exercice', row.get('Nom', '')).strip()
            first_name = row.get('Prénom d\'exercice', row.get('Prénom', '')).strip()

            if not first_name or not last_name:
                return None

            # Get specialty
            specialty_fr = row.get('Libellé savoir-faire', row.get('Spécialité', 'Médecine générale'))
            specialty = self._normalize_specialty(specialty_fr)

            # Get address
            address = row.get('Adresse', row.get('Complément adresse', ''))
            postal_code = row.get('Code postal', '')
            city = row.get('Libellé commune', row.get('Ville', ''))

            # Get department for region
            dept_code = postal_code[:2] if postal_code and len(postal_code) >= 2 else ''
            region = FRENCH_REGIONS.get(dept_code, '')

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=rpps,
                phone=self.format_phone(row.get('Téléphone', row.get('Tel'))),
                phone_country_code='+33',
                email=row.get('Adresse e-mail'),
                practice_name=row.get('Raison sociale', row.get('Établissement')),
                address_line1=address,
                city=city,
                region=region,
                postal_code=postal_code,
                license_number=rpps,
                license_region=dept_code,
                languages=['fr'],
            )
        except Exception as e:
            print(f"Error parsing row: {e}")
            return None

    def _normalize_specialty(self, specialty_fr: str) -> str:
        """Map French specialty to standardized name."""
        specialty_fr = specialty_fr.strip()
        return FRENCH_SPECIALTY_MAP.get(specialty_fr, specialty_fr)

    def _matches_specialty(self, specialty: str, filter_str: str) -> bool:
        """Check if specialty matches filter (French or English)."""
        filter_lower = filter_str.lower()
        specialty_lower = specialty.lower()

        if filter_lower in specialty_lower:
            return True

        for fr_name, en_name in FRENCH_SPECIALTY_MAP.items():
            if filter_lower in fr_name.lower() and en_name.lower() == specialty_lower:
                return True

        return False

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format French phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        # Remove country code if present
        if digits.startswith('33'):
            digits = digits[2:]
        elif digits.startswith('0'):
            digits = digits[1:]

        if len(digits) != 9:
            return None

        return digits
