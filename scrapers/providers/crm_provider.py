"""
CRM Provider - Brazil

Fetches healthcare provider data from Conselho Regional de Medicina.
Uses file-based import pattern with data from state medical councils.
"""

from typing import Generator, Optional, Dict
import csv
import re
from pathlib import Path

from .base import HealthcareDataProvider, StandardizedDoctor


# Brazilian specialty mapping to standardized names
BRAZILIAN_SPECIALTY_MAP: Dict[str, str] = {
    'Clínica Médica': 'Internal Medicine',
    'Medicina Interna': 'Internal Medicine',
    'Cirurgia Geral': 'General Surgery',
    'Ginecologia e Obstetrícia': 'Obstetrics & Gynecology',
    'Pediatria': 'Pediatrics',
    'Psiquiatria': 'Psychiatry',
    'Anestesiologia': 'Anesthesiology',
    'Radiologia e Diagnóstico por Imagem': 'Diagnostic Radiology',
    'Ortopedia e Traumatologia': 'Orthopedic Surgery',
    'Oftalmologia': 'Ophthalmology',
    'Dermatologia': 'Dermatology',
    'Cardiologia': 'Cardiology',
    'Gastroenterologia': 'Gastroenterology',
    'Neurologia': 'Neurology',
    'Nefrologia': 'Nephrology',
    'Urologia': 'Urology',
    'Cirurgia Plástica': 'Plastic Surgery',
    'Otorrinolaringologia': 'Otolaryngology',
    'Reumatologia': 'Rheumatology',
    'Medicina Física e Reabilitação': 'Physical Medicine & Rehabilitation',
    'Hematologia e Hemoterapia': 'Hematology-Oncology',
    'Oncologia Clínica': 'Medical Oncology',
    'Radioterapia': 'Radiation Oncology',
    'Geriatria': 'Geriatric Medicine',
    'Infectologia': 'Infectious Disease',
    'Endocrinologia e Metabologia': 'Endocrinology',
    'Pneumologia': 'Pulmonology',
    'Alergia e Imunologia': 'Allergy & Immunology',
    'Patologia': 'Anatomic Pathology',
    'Patologia Clínica/Medicina Laboratorial': 'Clinical Pathology',
    'Neurocirurgia': 'Neurological Surgery',
    'Cirurgia Cardiovascular': 'Thoracic Surgery',
    'Cirurgia Vascular': 'Vascular Surgery',
    'Medicina Nuclear': 'Nuclear Medicine',
    'Medicina Intensiva': 'Critical Care Medicine',
    'Medicina de Emergência': 'Emergency Medicine',
    'Neonatologia': 'Neonatal-Perinatal Medicine',
    'Medicina de Família e Comunidade': 'Family Medicine',
    'Medicina do Trabalho': 'Occupational Medicine',
    'Medicina Legal e Perícia Médica': 'Forensic Pathology',
    'Genética Médica': 'Medical Genetics',
    'Cirurgia da Mão': 'Hand Surgery',
    'Cirurgia de Cabeça e Pescoço': 'Head and Neck Surgery',
    'Cirurgia do Aparelho Digestivo': 'Gastroenterology',
    'Cirurgia Torácica': 'Thoracic Surgery',
    'Coloproctologia': 'Colorectal Surgery',
    'Mastologia': 'Breast Surgery',
    'Medicina Esportiva': 'Sports Medicine',
    'Nutrologia': 'Nutrition',
    'Acupuntura': 'Acupuncture',
    'Homeopatia': 'Homeopathy',
}

# Brazilian states
BRAZILIAN_STATES: Dict[str, str] = {
    'AC': 'Acre',
    'AL': 'Alagoas',
    'AM': 'Amazonas',
    'AP': 'Amapá',
    'BA': 'Bahia',
    'CE': 'Ceará',
    'DF': 'Distrito Federal',
    'ES': 'Espírito Santo',
    'GO': 'Goiás',
    'MA': 'Maranhão',
    'MG': 'Minas Gerais',
    'MS': 'Mato Grosso do Sul',
    'MT': 'Mato Grosso',
    'PA': 'Pará',
    'PB': 'Paraíba',
    'PE': 'Pernambuco',
    'PI': 'Piauí',
    'PR': 'Paraná',
    'RJ': 'Rio de Janeiro',
    'RN': 'Rio Grande do Norte',
    'RO': 'Rondônia',
    'RR': 'Roraima',
    'RS': 'Rio Grande do Sul',
    'SC': 'Santa Catarina',
    'SE': 'Sergipe',
    'SP': 'São Paulo',
    'TO': 'Tocantins',
}


class CRMProvider(HealthcareDataProvider):
    """
    Provider for fetching Brazilian physician data from CRM.

    Each Brazilian state has its own Conselho Regional de Medicina (CRM)
    that maintains physician registration.
    """

    @property
    def country_code(self) -> str:
        return "BR"

    @property
    def credential_system(self) -> str:
        return "CRM"

    @property
    def provider_name(self) -> str:
        return "Conselho Regional de Medicina"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate CRM registration number format.
        Format: CRM + state code + 4-6 digits
        Example: CRM-SP123456, CRM/RJ12345
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip().upper()
        # Normalize format
        credential_id = re.sub(r'[/-]', '', credential_id)
        return bool(re.match(r'^CRM[A-Z]{2}\d{4,6}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from CRM data files.

        Args:
            region: State code filter (e.g., 'SP' for São Paulo)
            specialty: Specialty filter (Portuguese or English)
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        data_dir = Path(__file__).parent.parent / 'data' / 'imports' / 'br'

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
        """Parse a CRM CSV file."""
        skipping = skip_until is not None

        # Brazilian files often use different encodings
        encodings = ['utf-8', 'latin-1', 'cp1252', 'iso-8859-1']

        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    sample = f.read(1024)
                    f.seek(0)

                    delimiter = ';' if ';' in sample else ','
                    reader = csv.DictReader(f, delimiter=delimiter)

                    for row in reader:
                        crm = row.get('CRM', row.get('Número CRM', '')).strip()

                        if skipping:
                            if self._normalize_crm(crm) == skip_until:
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

    def _normalize_crm(self, crm: str) -> str:
        """Normalize CRM number to standard format."""
        crm = crm.strip().upper()
        crm = re.sub(r'[/-\s]', '', crm)
        if not crm.startswith('CRM'):
            crm = 'CRM' + crm
        return crm

    def _parse_row(self, row: Dict) -> Optional[StandardizedDoctor]:
        """Parse a CSV row into StandardizedDoctor."""
        try:
            crm = row.get('CRM', row.get('Número CRM', '')).strip()
            crm = self._normalize_crm(crm)
            if not self.validate_credential(crm):
                return None

            # Extract name
            full_name = row.get('Nome', row.get('Médico', ''))
            # Remove title
            full_name = re.sub(r'^(Dr\.?|Dra\.?)\s*', '', full_name, flags=re.IGNORECASE)

            parts = full_name.strip().split()
            if len(parts) < 2:
                return None

            first_name = parts[0]
            last_name = ' '.join(parts[1:])

            # Get specialty
            specialty_pt = row.get('Especialidade', row.get('Especialidades', 'Clínica Médica'))
            if ',' in specialty_pt:
                specialty_pt = specialty_pt.split(',')[0].strip()
            specialty = self._normalize_specialty(specialty_pt)

            # Get state from CRM number
            state_match = re.search(r'CRM([A-Z]{2})', crm)
            state_code = state_match.group(1) if state_match else 'SP'
            state = BRAZILIAN_STATES.get(state_code, state_code)

            # Get address
            address = row.get('Endereço', '')
            city = row.get('Cidade', row.get('Município', ''))
            postal_code = row.get('CEP', '')

            # Normalize postal code
            if postal_code:
                postal_code = re.sub(r'[^\d-]', '', postal_code)

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=crm,
                phone=self.format_phone(row.get('Telefone', row.get('Celular'))),
                phone_country_code='+55',
                email=row.get('Email', row.get('E-mail')),
                practice_name=row.get('Clínica', row.get('Hospital')),
                address_line1=address,
                city=city,
                region=state,
                postal_code=postal_code,
                license_number=crm,
                license_region=state_code,
                languages=['pt'],
            )
        except Exception as e:
            print(f"Error parsing row: {e}")
            return None

    def _normalize_specialty(self, specialty_pt: str) -> str:
        """Map Brazilian specialty to standardized name."""
        specialty_pt = specialty_pt.strip()
        return BRAZILIAN_SPECIALTY_MAP.get(specialty_pt, specialty_pt)

    def _matches_specialty(self, specialty: str, filter_str: str) -> bool:
        """Check if specialty matches filter."""
        filter_lower = filter_str.lower()
        specialty_lower = specialty.lower()

        if filter_lower in specialty_lower:
            return True

        for pt_name, en_name in BRAZILIAN_SPECIALTY_MAP.items():
            if filter_lower in pt_name.lower() and en_name.lower() == specialty_lower:
                return True

        return False

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format Brazilian phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        if digits.startswith('55') and len(digits) >= 12:
            digits = digits[2:]

        # Brazilian numbers: 2-digit area code + 8-9 digit number
        if len(digits) < 10 or len(digits) > 11:
            return None

        return digits
