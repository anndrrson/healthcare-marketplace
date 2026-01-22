"""
NPI Provider - United States

Fetches healthcare provider data from the NPPES NPI Registry.
API Documentation: https://npiregistry.cms.hhs.gov/api-page
"""

import re
import time
from typing import Optional, Dict, Any, Generator

from .base import HealthcareDataProvider, StandardizedDoctor


# NPI API Configuration
NPI_API_URL = "https://npiregistry.cms.hhs.gov/api/"
NPI_API_VERSION = "2.1"

# Common taxonomy codes for medical specialties
TAXONOMY_CODES: Dict[str, str] = {
    "207Q00000X": "Family Medicine",
    "207R00000X": "Internal Medicine",
    "208000000X": "Pediatrics",
    "207RC0000X": "Cardiology",
    "207N00000X": "Dermatology",
    "207RE0101X": "Endocrinology",
    "207RG0100X": "Gastroenterology",
    "2084N0400X": "Neurology",
    "207V00000X": "Obstetrics & Gynecology",
    "207RX0202X": "Oncology",
    "207W00000X": "Ophthalmology",
    "207X00000X": "Orthopedics",
    "207Y00000X": "Otolaryngology",
    "2084P0800X": "Psychiatry",
    "103T00000X": "Psychology",
    "207RP1001X": "Pulmonology",
    "207RR0500X": "Rheumatology",
    "208800000X": "Urology",
    "207K00000X": "Allergy & Immunology",
    "207L00000X": "Anesthesiology",
    "207P00000X": "Emergency Medicine",
    "208600000X": "General Surgery",
    "208200000X": "Plastic Surgery",
    "2085R0202X": "Radiology",
    "207ZP0102X": "Pathology",
}

# Reverse mapping
SPECIALTY_TO_TAXONOMY = {v: k for k, v in TAXONOMY_CODES.items()}


class NPIProvider(HealthcareDataProvider):
    """
    Provider for fetching healthcare data from the US NPI Registry.
    """

    @property
    def country_code(self) -> str:
        return "US"

    @property
    def credential_system(self) -> str:
        return "NPI"

    @property
    def provider_name(self) -> str:
        return "NPPES NPI Registry"

    def validate_credential(self, credential_id: str) -> bool:
        """Validate NPI format (10 digits)."""
        return bool(re.match(r'^\d{10}$', credential_id))

    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from the NPI Registry.

        Args:
            region: Two-letter US state code (e.g., 'CA', 'NY')
            specialty: Specialty name or taxonomy code
            max_records: Maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        skip = 0
        limit = 200
        count = 0

        # Resolve specialty to taxonomy description
        taxonomy_desc = None
        if specialty:
            if specialty in TAXONOMY_CODES:
                taxonomy_desc = TAXONOMY_CODES[specialty]
            elif specialty in SPECIALTY_TO_TAXONOMY:
                taxonomy_desc = specialty
            else:
                taxonomy_desc = specialty

        while True:
            # Rate limiting
            if skip > 0:
                time.sleep(self.rate_limit_delay)

            params = {
                'version': NPI_API_VERSION,
                'enumeration_type': 'NPI-1',  # Individual providers only
                'limit': min(limit, 200),
                'skip': skip,
            }

            if region:
                params['state'] = region.upper()

            if taxonomy_desc:
                params['taxonomy_description'] = taxonomy_desc

            try:
                response = self._make_request(NPI_API_URL, params=params)
                data = response.json()
            except Exception as e:
                print(f"Error fetching NPI data at skip={skip}: {e}")
                break

            results = data.get('results', [])
            if not results:
                break

            for result in results:
                doctor = self._parse_result(result)
                if doctor:
                    yield doctor
                    count += 1

                    if max_records and count >= max_records:
                        return

            skip += len(results)

            if skip >= data.get('result_count', 0):
                break

    def _parse_result(self, result: Dict[str, Any]) -> Optional[StandardizedDoctor]:
        """Parse an NPI API result into a StandardizedDoctor."""
        try:
            basic = result.get('basic', {})
            addresses = result.get('addresses', [])
            taxonomies = result.get('taxonomies', [])

            npi = result.get('number')
            if not npi:
                return None

            # Find practice location address
            practice_address = None
            for addr in addresses:
                if addr.get('address_purpose') == 'LOCATION':
                    practice_address = addr
                    break
            if not practice_address and addresses:
                practice_address = addresses[0]

            # Get primary specialty
            primary_specialty = None
            secondary_specialty = None
            for tax in taxonomies:
                code = tax.get('code', '')
                desc = TAXONOMY_CODES.get(code, tax.get('desc', 'Unknown'))
                if tax.get('primary'):
                    primary_specialty = desc
                elif not secondary_specialty:
                    secondary_specialty = desc

            if not primary_specialty:
                return None

            # Get license info
            license_number = None
            license_state = None
            for tax in taxonomies:
                if tax.get('license') and tax.get('state'):
                    license_number = tax.get('license')
                    license_state = tax.get('state')
                    break

            # Build standardized doctor
            doctor = StandardizedDoctor(
                first_name=basic.get('first_name', '').title(),
                last_name=basic.get('last_name', '').title(),
                specialty_primary=primary_specialty,
                specialty_secondary=secondary_specialty,
                country_code=self.country_code,
                credential_system=self.credential_system,
                credential_id=npi,
                npi=npi,  # Legacy field
                practice_name=basic.get('organization_name') or
                    f"Dr. {basic.get('first_name', '')} {basic.get('last_name', '')}".strip(),
                license_number=license_number,
                license_region=license_state,
                license_state=license_state,  # Legacy field
                phone_country_code='+1',
            )

            # Add address info
            if practice_address:
                doctor.address_line1 = practice_address.get('address_1', '').title()
                doctor.address_line2 = (
                    practice_address.get('address_2', '').title()
                    if practice_address.get('address_2') else None
                )
                doctor.city = practice_address.get('city', '').title()
                doctor.region = practice_address.get('state')
                doctor.state = practice_address.get('state')  # Legacy field
                doctor.postal_code = practice_address.get('postal_code', '')[:5]
                doctor.zip = doctor.postal_code  # Legacy field
                doctor.phone = self.format_phone(practice_address.get('telephone_number'))

            return doctor

        except Exception as e:
            print(f"Error parsing NPI result: {e}")
            return None

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format US phone number."""
        if not phone:
            return None

        digits = ''.join(c for c in phone if c.isdigit())

        if len(digits) == 10:
            return f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
        elif len(digits) == 11 and digits[0] == '1':
            return f"({digits[1:4]}) {digits[4:7]}-{digits[7:]}"

        return phone

    def get_taxonomy_codes(self) -> Dict[str, str]:
        """Return available taxonomy codes and their descriptions."""
        return TAXONOMY_CODES.copy()
