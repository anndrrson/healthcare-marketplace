"""
MHLW Provider - Japan

Fetches healthcare provider data from the Ministry of Health, Labour and Welfare.
Uses file-based import pattern as data is distributed via prefectural registries.
"""

from typing import Generator, Optional, Dict
import csv
import re
from pathlib import Path

from .base import HealthcareDataProvider, StandardizedDoctor


# Japanese specialty mapping to standardized names
JAPANESE_SPECIALTY_MAP: Dict[str, str] = {
    '内科': 'Internal Medicine',
    '一般内科': 'Internal Medicine',
    '外科': 'General Surgery',
    '一般外科': 'General Surgery',
    '産婦人科': 'Obstetrics & Gynecology',
    '産科': 'Obstetrics',
    '婦人科': 'Gynecology',
    '小児科': 'Pediatrics',
    '精神科': 'Psychiatry',
    '神経科': 'Neurology',
    '麻酔科': 'Anesthesiology',
    '放射線科': 'Diagnostic Radiology',
    '整形外科': 'Orthopedic Surgery',
    '眼科': 'Ophthalmology',
    '皮膚科': 'Dermatology',
    '循環器科': 'Cardiology',
    '循環器内科': 'Cardiology',
    '消化器科': 'Gastroenterology',
    '消化器内科': 'Gastroenterology',
    '神経内科': 'Neurology',
    '脳神経内科': 'Neurology',
    '腎臓内科': 'Nephrology',
    '泌尿器科': 'Urology',
    '形成外科': 'Plastic Surgery',
    '耳鼻咽喉科': 'Otolaryngology',
    'リウマチ科': 'Rheumatology',
    'リハビリテーション科': 'Physical Medicine & Rehabilitation',
    '血液内科': 'Hematology-Oncology',
    '腫瘍内科': 'Medical Oncology',
    '放射線治療科': 'Radiation Oncology',
    '老年科': 'Geriatric Medicine',
    '感染症科': 'Infectious Disease',
    '内分泌科': 'Endocrinology',
    '糖尿病内科': 'Endocrinology',
    '呼吸器科': 'Pulmonology',
    '呼吸器内科': 'Pulmonology',
    'アレルギー科': 'Allergy & Immunology',
    '病理科': 'Anatomic Pathology',
    '脳神経外科': 'Neurological Surgery',
    '心臓血管外科': 'Thoracic Surgery',
    '血管外科': 'Vascular Surgery',
    '救急科': 'Emergency Medicine',
    '集中治療科': 'Critical Care Medicine',
    '心療内科': 'Psychiatry',
    '緩和ケア科': 'Hospice and Palliative Medicine',
}

# Japanese prefectures
PREFECTURES: Dict[str, str] = {
    '01': 'Hokkaido', '02': 'Aomori', '03': 'Iwate', '04': 'Miyagi', '05': 'Akita',
    '06': 'Yamagata', '07': 'Fukushima', '08': 'Ibaraki', '09': 'Tochigi', '10': 'Gunma',
    '11': 'Saitama', '12': 'Chiba', '13': 'Tokyo', '14': 'Kanagawa', '15': 'Niigata',
    '16': 'Toyama', '17': 'Ishikawa', '18': 'Fukui', '19': 'Yamanashi', '20': 'Nagano',
    '21': 'Gifu', '22': 'Shizuoka', '23': 'Aichi', '24': 'Mie', '25': 'Shiga',
    '26': 'Kyoto', '27': 'Osaka', '28': 'Hyogo', '29': 'Nara', '30': 'Wakayama',
    '31': 'Tottori', '32': 'Shimane', '33': 'Okayama', '34': 'Hiroshima', '35': 'Yamaguchi',
    '36': 'Tokushima', '37': 'Kagawa', '38': 'Ehime', '39': 'Kochi', '40': 'Fukuoka',
    '41': 'Saga', '42': 'Nagasaki', '43': 'Kumamoto', '44': 'Oita', '45': 'Miyazaki',
    '46': 'Kagoshima', '47': 'Okinawa',
}


class MHLWProvider(HealthcareDataProvider):
    """
    Provider for fetching Japanese physician data from MHLW.

    The Ministry of Health, Labour and Welfare maintains physician
    registration through prefectural medical associations.
    """

    @property
    def country_code(self) -> str:
        return "JP"

    @property
    def credential_system(self) -> str:
        return "MHLW"

    @property
    def provider_name(self) -> str:
        return "Ministry of Health, Labour and Welfare"

    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate Japanese medical license number.
        Format: 6-digit number
        """
        if not credential_id:
            return False
        credential_id = credential_id.strip()
        return bool(re.match(r'^\d{6}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from MHLW data files.

        Args:
            region: Prefecture code or name filter
            specialty: Specialty filter (Japanese or English)
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        data_dir = Path(__file__).parent.parent / 'data' / 'imports' / 'jp'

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
        """Parse a MHLW CSV file."""
        skipping = skip_until is not None

        # Japanese files often use Shift-JIS encoding
        encodings = ['utf-8', 'shift_jis', 'cp932', 'euc-jp']

        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    reader = csv.DictReader(f)

                    for row in reader:
                        license_num = row.get('医籍登録番号', row.get('登録番号', '')).strip()

                        if skipping:
                            if license_num == skip_until:
                                skipping = False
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
            except Exception as e:
                print(f"Error reading file: {e}")
                raise

    def _parse_row(self, row: Dict) -> Optional[StandardizedDoctor]:
        """Parse a CSV row into StandardizedDoctor."""
        try:
            license_num = row.get('医籍登録番号', row.get('登録番号', '')).strip()
            if not self.validate_credential(license_num):
                return None

            # Japanese names - may need special handling
            last_name = row.get('姓', row.get('氏名', '')).strip()
            first_name = row.get('名', '').strip()

            # If full name is in one field, try to split
            if not first_name and last_name:
                parts = last_name.split()
                if len(parts) >= 2:
                    last_name = parts[0]
                    first_name = parts[1]

            if not first_name or not last_name:
                return None

            # Get specialty
            specialty_jp = row.get('診療科', row.get('専門科', '内科'))
            specialty = self._normalize_specialty(specialty_jp)

            # Get postal code and region
            postal_code = row.get('郵便番号', '')
            # Japanese postal codes are 7 digits, often written as XXX-XXXX
            if postal_code:
                postal_code = postal_code.replace('-', '').strip()
                if len(postal_code) == 7:
                    postal_code = f'{postal_code[:3]}-{postal_code[3:]}'

            # Determine prefecture from postal code
            region = ''
            if postal_code:
                prefix = postal_code[:3].replace('-', '')
                # Map postal prefix to prefecture (simplified)
                region = row.get('都道府県', 'Tokyo')

            return StandardizedDoctor(
                first_name=first_name,
                last_name=last_name,
                specialty_primary=specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=license_num,
                phone=self.format_phone(row.get('電話番号', row.get('電話'))),
                phone_country_code='+81',
                practice_name=row.get('医療機関名', row.get('病院名')),
                address_line1=row.get('住所', row.get('所在地')),
                city=row.get('市区町村', ''),
                region=region,
                postal_code=postal_code,
                license_number=license_num,
                languages=['ja'],
            )
        except Exception as e:
            print(f"Error parsing row: {e}")
            return None

    def _normalize_specialty(self, specialty_jp: str) -> str:
        """Map Japanese specialty to standardized name."""
        specialty_jp = specialty_jp.strip()
        return JAPANESE_SPECIALTY_MAP.get(specialty_jp, specialty_jp)

    def _matches_region(self, region: Optional[str], filter_str: str) -> bool:
        """Check if region matches filter."""
        if not region:
            return False
        filter_lower = filter_str.lower()
        region_lower = region.lower()

        if filter_lower in region_lower:
            return True

        # Check prefecture codes
        for code, name in PREFECTURES.items():
            if filter_lower == code or filter_lower in name.lower():
                if name.lower() in region_lower:
                    return True

        return False

    def _matches_specialty(self, specialty: str, filter_str: str) -> bool:
        """Check if specialty matches filter."""
        filter_lower = filter_str.lower()
        specialty_lower = specialty.lower()

        if filter_lower in specialty_lower:
            return True

        for jp_name, en_name in JAPANESE_SPECIALTY_MAP.items():
            if filter_str in jp_name and en_name.lower() == specialty_lower:
                return True

        return False

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format Japanese phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        if digits.startswith('81'):
            digits = digits[2:]
        elif digits.startswith('0'):
            digits = digits[1:]

        if len(digits) < 9 or len(digits) > 11:
            return None

        return digits
