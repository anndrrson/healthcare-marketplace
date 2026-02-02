"""
Cédula Provider - Mexico

Fetches healthcare provider data from the Secretaría de Educación Pública.
Uses file-based import pattern with data from the Cédula Profesional registry.
"""

from typing import Generator, Optional, Dict
import csv
import re
from pathlib import Path

from .base import HealthcareDataProvider, StandardizedDoctor


# Mexican specialty mapping to standardized names
MEXICAN_SPECIALTY_MAP: Dict[str, str] = {
    'Medicina General': 'Family Medicine',
    'Medicina Familiar': 'Family Medicine',
    'Medicina Interna': 'Internal Medicine',
    'Cirugía General': 'General Surgery',
    'Ginecología y Obstetricia': 'Obstetrics & Gynecology',
    'Pediatría': 'Pediatrics',
    'Psiquiatría': 'Psychiatry',
    'Anestesiología': 'Anesthesiology',
    'Radiología e Imagen': 'Diagnostic Radiology',
    'Imagenología Diagnóstica y Terapéutica': 'Diagnostic Radiology',
    'Traumatología y Ortopedia': 'Orthopedic Surgery',
    'Oftalmología': 'Ophthalmology',
    'Dermatología': 'Dermatology',
    'Cardiología': 'Cardiology',
    'Gastroenterología': 'Gastroenterology',
    'Neurología': 'Neurology',
    'Nefrología': 'Nephrology',
    'Urología': 'Urology',
    'Cirugía Plástica y Reconstructiva': 'Plastic Surgery',
    'Otorrinolaringología': 'Otolaryngology',
    'Reumatología': 'Rheumatology',
    'Medicina Física y Rehabilitación': 'Physical Medicine & Rehabilitation',
    'Hematología': 'Hematology-Oncology',
    'Oncología Médica': 'Medical Oncology',
    'Radio-Oncología': 'Radiation Oncology',
    'Geriatría': 'Geriatric Medicine',
    'Infectología': 'Infectious Disease',
    'Endocrinología': 'Endocrinology',
    'Neumología': 'Pulmonology',
    'Alergia e Inmunología Clínica': 'Allergy & Immunology',
    'Patología Clínica': 'Clinical Pathology',
    'Anatomía Patológica': 'Anatomic Pathology',
    'Neurocirugía': 'Neurological Surgery',
    'Cirugía Cardiotorácica': 'Thoracic Surgery',
    'Angiología y Cirugía Vascular': 'Vascular Surgery',
    'Medicina Nuclear': 'Nuclear Medicine',
    'Medicina del Enfermo en Estado Crítico': 'Critical Care Medicine',
    'Medicina de Urgencias': 'Emergency Medicine',
    'Neonatología': 'Neonatal-Perinatal Medicine',
    'Medicina del Trabajo': 'Occupational Medicine',
    'Medicina Legal': 'Forensic Pathology',
    'Genética Médica': 'Medical Genetics',
    'Cirugía Oncológica': 'Surgical Oncology',
    'Coloproctología': 'Colorectal Surgery',
    'Medicina del Deporte': 'Sports Medicine',
    'Algología': 'Pain Medicine',
    'Medicina Paliativa': 'Hospice and Palliative Medicine',
}

# Mexican states
MEXICAN_STATES: Dict[str, str] = {
    'AGU': 'Aguascalientes',
    'BCN': 'Baja California',
    'BCS': 'Baja California Sur',
    'CAM': 'Campeche',
    'CHP': 'Chiapas',
    'CHH': 'Chihuahua',
    'CMX': 'Ciudad de México',
    'COA': 'Coahuila',
    'COL': 'Colima',
    'DUR': 'Durango',
    'GUA': 'Guanajuato',
    'GRO': 'Guerrero',
    'HID': 'Hidalgo',
    'JAL': 'Jalisco',
    'MEX': 'Estado de México',
    'MIC': 'Michoacán',
    'MOR': 'Morelos',
    'NAY': 'Nayarit',
    'NLE': 'Nuevo León',
    'OAX': 'Oaxaca',
    'PUE': 'Puebla',
    'QUE': 'Querétaro',
    'ROO': 'Quintana Roo',
    'SLP': 'San Luis Potosí',
    'SIN': 'Sinaloa',
    'SON': 'Sonora',
    'TAB': 'Tabasco',
    'TAM': 'Tamaulipas',
    'TLA': 'Tlaxcala',
    'VER': 'Veracruz',
    'YUC': 'Yucatán',
    'ZAC': 'Zacatecas',
}


class CedulaProvider(HealthcareDataProvider):
    """
    Provider for fetching Mexican physician data from the Cédula Profesional registry.

    The Secretaría de Educación Pública maintains the registry of
    professional licenses in Mexico.
    """

    @property
    def country_code(self) -> str:
        return "MX"

    @property
    def credential_system(self) -> str:
        return "CEDULA"

    @property
    def provider_name(self) -> str:
        return "Cédula Profesional (SEP)"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate Cédula Profesional format.
        Format: 6-8 digit number
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip()
        return bool(re.match(r'^\d{6,8}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from Cédula Profesional data files.

        Args:
            region: State code filter (e.g., 'CMX' for Ciudad de México)
            specialty: Specialty filter (Spanish or English)
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        data_dir = Path(__file__).parent.parent / 'data' / 'imports' / 'mx'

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
            try:
                for doctor in self._parse_csv_file(csv_file, region, specialty, skip_until):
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
        region_filter: Optional[str],
        specialty_filter: Optional[str],
        skip_until: Optional[str]
    ) -> Generator[StandardizedDoctor, None, None]:
        """Parse a Cédula CSV file."""
        skipping = skip_until is not None

        encodings = ['utf-8', 'latin-1', 'cp1252']

        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    sample = f.read(1024)
                    f.seek(0)

                    delimiter = '|' if '|' in sample else (',' if ',' in sample else ';')
                    reader = csv.DictReader(f, delimiter=delimiter)

                    for row in reader:
                        cedula = row.get('idCedula', row.get('Cédula', '')).strip()

                        if skipping:
                            if cedula == skip_until:
                                skipping = False
                            continue

                        # Filter by profession - only medical doctors
                        profession = row.get('desCarrera', row.get('Carrera', ''))
                        if 'médic' not in profession.lower() and 'medicina' not in profession.lower():
                            continue

                        doctor = self._parse_row(row)
                        if not doctor:
                            continue

                        # Apply region filter
                        if region_filter:
                            if not self._matches_region(doctor.region, region_filter):
                                continue

                        # Apply specialty filter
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
            cedula = row.get('idCedula', row.get('Cédula', '')).strip()
            if not self.validate_credential(cedula):
                return None

            # Extract name components
            first_name = row.get('nombre', row.get('Nombre', '')).strip()
            paterno = row.get('paterno', row.get('Apellido Paterno', '')).strip()
            materno = row.get('materno', row.get('Apellido Materno', '')).strip()

            if not first_name:
                return None

            # Combine last names (Mexican convention)
            last_name = f"{paterno} {materno}".strip()
            if not last_name:
                last_name = row.get('apellidos', 'Unknown')

            # Get specialty from career/profession field
            career = row.get('desCarrera', row.get('Carrera', 'Medicina General'))
            specialty = self._normalize_specialty(career)

            # Get state
            state_code = row.get('idEstado', row.get('Estado', '')).strip()
            state_name = row.get('desEstado', '')
            if not state_name and state_code:
                state_name = MEXICAN_STATES.get(state_code.upper(), state_code)

            # Get institution info
            institution = row.get('desInstitucion', row.get('Institución', ''))

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=cedula,
                phone=self.format_phone(row.get('Teléfono')),
                phone_country_code='+52',
                practice_name=institution,
                city=row.get('Ciudad', ''),
                region=state_name,
                postal_code=row.get('CP', row.get('Código Postal', '')),
                license_number=cedula,
                license_region=state_code,
                languages=['es'],
            )
        except Exception as e:
            print(f"Error parsing row: {e}")
            return None

    def _normalize_specialty(self, career: str) -> str:
        """Map Mexican career/specialty to standardized name."""
        career = career.strip()

        # Handle common patterns
        if 'especialidad' in career.lower():
            # Extract specialty name after "Especialidad en"
            match = re.search(r'(?:especialidad\s+en\s+)(.+)', career, re.IGNORECASE)
            if match:
                career = match.group(1).strip()

        return MEXICAN_SPECIALTY_MAP.get(career, career)

    def _matches_region(self, region: Optional[str], filter_str: str) -> bool:
        """Check if region matches filter."""
        if not region:
            return False

        filter_lower = filter_str.lower()
        region_lower = region.lower()

        if filter_lower in region_lower:
            return True

        # Check state codes
        for code, name in MEXICAN_STATES.items():
            if filter_lower == code.lower() and name.lower() in region_lower:
                return True

        return False

    def _matches_specialty(self, specialty: str, filter_str: str) -> bool:
        """Check if specialty matches filter."""
        filter_lower = filter_str.lower()
        specialty_lower = specialty.lower()

        if filter_lower in specialty_lower:
            return True

        for mx_name, en_name in MEXICAN_SPECIALTY_MAP.items():
            if filter_lower in mx_name.lower() and en_name.lower() == specialty_lower:
                return True

        return False

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format Mexican phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        if digits.startswith('52') and len(digits) >= 12:
            digits = digits[2:]

        if len(digits) != 10:
            return None

        return digits
