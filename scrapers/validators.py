"""
Country-specific Validators

Provides validation functions for healthcare credentials, phone numbers,
and address formats across different countries.
"""

import re
from typing import Dict, Optional, Tuple, Pattern
from dataclasses import dataclass


@dataclass
class CredentialFormat:
    """Defines the format for a country's healthcare credential."""
    country_code: str
    system_code: str
    name: str
    regex: Pattern
    description: str
    example: str


# Country-specific credential formats
CREDENTIAL_FORMATS: Dict[str, CredentialFormat] = {
    # United States - NPI (National Provider Identifier)
    'US': CredentialFormat(
        country_code='US',
        system_code='NPI',
        name='National Provider Identifier',
        regex=re.compile(r'^[12]\d{9}$'),
        description='10-digit number starting with 1 or 2',
        example='1234567890'
    ),

    # United Kingdom - GMC (General Medical Council)
    'GB': CredentialFormat(
        country_code='GB',
        system_code='GMC',
        name='General Medical Council Number',
        regex=re.compile(r'^\d{7}$'),
        description='7-digit number',
        example='1234567'
    ),

    # Australia - AHPRA
    'AU': CredentialFormat(
        country_code='AU',
        system_code='AHPRA',
        name='AHPRA Registration Number',
        regex=re.compile(r'^MED\d{10}$'),
        description='MED followed by 10 digits',
        example='MED0001234567'
    ),

    # Canada - CPSO (College of Physicians and Surgeons of Ontario)
    'CA': CredentialFormat(
        country_code='CA',
        system_code='CPSO',
        name='CPSO Registration Number',
        regex=re.compile(r'^\d{5,6}$'),
        description='5-6 digit number',
        example='123456'
    ),

    # Germany - BÄK (Bundesärztekammer)
    'DE': CredentialFormat(
        country_code='DE',
        system_code='BAK',
        name='Landesärztekammer Registration',
        regex=re.compile(r'^[A-Z]{2}\d{6,8}$'),
        description='2-letter state code + 6-8 digits',
        example='BY12345678'
    ),

    # France - RPPS (Répertoire Partagé des Professionnels de Santé)
    'FR': CredentialFormat(
        country_code='FR',
        system_code='RPPS',
        name='RPPS Number',
        regex=re.compile(r'^[18]\d{10}$'),
        description='11-digit number starting with 1 or 8',
        example='10123456789'
    ),

    # Japan - MHLW (Ministry of Health, Labour and Welfare)
    'JP': CredentialFormat(
        country_code='JP',
        system_code='MHLW',
        name='Medical License Number',
        regex=re.compile(r'^\d{6}$'),
        description='6-digit number',
        example='123456'
    ),

    # India - NMC (National Medical Commission)
    'IN': CredentialFormat(
        country_code='IN',
        system_code='NMC',
        name='NMC Registration Number',
        regex=re.compile(r'^[A-Z]{2,3}\d{5,8}$'),
        description='State code + 5-8 digits',
        example='MH12345678'
    ),

    # Brazil - CRM (Conselho Regional de Medicina)
    'BR': CredentialFormat(
        country_code='BR',
        system_code='CRM',
        name='CRM Registration Number',
        regex=re.compile(r'^CRM[/-]?[A-Z]{2}[/-]?\d{4,6}$', re.IGNORECASE),
        description='CRM + state code + 4-6 digits',
        example='CRM-SP123456'
    ),

    # Mexico - Cédula Profesional
    'MX': CredentialFormat(
        country_code='MX',
        system_code='CEDULA',
        name='Cédula Profesional',
        regex=re.compile(r'^\d{6,8}$'),
        description='6-8 digit number',
        example='12345678'
    ),
}


def validate_credential(credential_id: str, country_code: str) -> Tuple[bool, Optional[str]]:
    """
    Validate a healthcare credential ID for a specific country.

    Args:
        credential_id: The credential ID to validate
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Tuple of (is_valid, error_message)
    """
    country_code = country_code.upper()

    if country_code not in CREDENTIAL_FORMATS:
        return False, f"Unknown country code: {country_code}"

    fmt = CREDENTIAL_FORMATS[country_code]
    credential_id = credential_id.strip()

    if not credential_id:
        return False, "Credential ID is empty"

    if fmt.regex.match(credential_id):
        return True, None

    return False, (
        f"Invalid {fmt.system_code} format for {country_code}. "
        f"Expected: {fmt.description}. Example: {fmt.example}"
    )


def normalize_credential(credential_id: str, country_code: str) -> str:
    """
    Normalize a credential ID to a standard format.

    Args:
        credential_id: The credential ID to normalize
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Normalized credential ID
    """
    credential_id = credential_id.strip().upper()

    if country_code == 'BR':
        # Normalize Brazilian CRM: remove separators
        credential_id = re.sub(r'[/-]', '', credential_id)
        if not credential_id.startswith('CRM'):
            credential_id = 'CRM' + credential_id

    return credential_id


# Phone number formats by country
PHONE_FORMATS: Dict[str, Dict] = {
    'US': {
        'country_code': '+1',
        'national_length': 10,
        'format': '({0}{1}{2}) {3}{4}{5}-{6}{7}{8}{9}',
        'regex': re.compile(r'^[2-9]\d{9}$'),
    },
    'GB': {
        'country_code': '+44',
        'national_length': 10,
        'format': '{0}{1}{2}{3} {4}{5}{6} {7}{8}{9}',
        'regex': re.compile(r'^[1-9]\d{9}$'),
    },
    'AU': {
        'country_code': '+61',
        'national_length': 9,
        'format': '{0}{1} {2}{3}{4}{5} {6}{7}{8}',
        'regex': re.compile(r'^[2-9]\d{8}$'),
    },
    'CA': {
        'country_code': '+1',
        'national_length': 10,
        'format': '({0}{1}{2}) {3}{4}{5}-{6}{7}{8}{9}',
        'regex': re.compile(r'^[2-9]\d{9}$'),
    },
    'DE': {
        'country_code': '+49',
        'national_length': 10,
        'format': '{0}{1}{2}{3} {4}{5}{6}{7}{8}{9}',
        'regex': re.compile(r'^\d{10,12}$'),
    },
    'FR': {
        'country_code': '+33',
        'national_length': 9,
        'format': '{0} {1}{2} {3}{4} {5}{6} {7}{8}',
        'regex': re.compile(r'^[1-9]\d{8}$'),
    },
    'JP': {
        'country_code': '+81',
        'national_length': 10,
        'format': '{0}{1}-{2}{3}{4}{5}-{6}{7}{8}{9}',
        'regex': re.compile(r'^\d{10,11}$'),
    },
    'IN': {
        'country_code': '+91',
        'national_length': 10,
        'format': '{0}{1}{2}{3}{4} {5}{6}{7}{8}{9}',
        'regex': re.compile(r'^[6-9]\d{9}$'),
    },
    'BR': {
        'country_code': '+55',
        'national_length': 11,
        'format': '({0}{1}) {2}{3}{4}{5}{6}-{7}{8}{9}{10}',
        'regex': re.compile(r'^[1-9]{2}[2-9]\d{7,8}$'),
    },
    'MX': {
        'country_code': '+52',
        'national_length': 10,
        'format': '{0}{1} {2}{3}{4}{5} {6}{7}{8}{9}',
        'regex': re.compile(r'^[1-9]\d{9}$'),
    },
}


def validate_phone(phone: str, country_code: str) -> Tuple[bool, Optional[str]]:
    """
    Validate a phone number for a specific country.

    Args:
        phone: The phone number to validate (digits only)
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Tuple of (is_valid, error_message)
    """
    country_code = country_code.upper()

    if country_code not in PHONE_FORMATS:
        return False, f"Unknown country code: {country_code}"

    # Extract digits only
    digits = ''.join(c for c in phone if c.isdigit())

    if not digits:
        return False, "Phone number has no digits"

    fmt = PHONE_FORMATS[country_code]

    # Remove country code if present
    if digits.startswith(fmt['country_code'].replace('+', '')):
        digits = digits[len(fmt['country_code']) - 1:]

    if fmt['regex'].match(digits):
        return True, None

    return False, (
        f"Invalid phone format for {country_code}. "
        f"Expected {fmt['national_length']} digits."
    )


def format_phone(phone: str, country_code: str) -> Optional[str]:
    """
    Format a phone number according to country conventions.

    Args:
        phone: The phone number to format
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Formatted phone number or None if invalid
    """
    country_code = country_code.upper()

    if country_code not in PHONE_FORMATS:
        return None

    # Extract digits only
    digits = ''.join(c for c in phone if c.isdigit())

    if not digits:
        return None

    fmt = PHONE_FORMATS[country_code]

    # Remove country code if present
    int_prefix = fmt['country_code'].replace('+', '')
    if digits.startswith(int_prefix):
        digits = digits[len(int_prefix):]

    # Pad or truncate to expected length
    digits = digits[:fmt['national_length']].ljust(fmt['national_length'], '0')

    try:
        formatted = fmt['format'].format(*digits)
        return f"{fmt['country_code']} {formatted}"
    except (IndexError, KeyError):
        return None


# Postal code formats by country
POSTAL_FORMATS: Dict[str, Dict] = {
    'US': {
        'regex': re.compile(r'^\d{5}(-\d{4})?$'),
        'example': '12345 or 12345-6789',
        'normalize': lambda x: x.split('-')[0][:5],
    },
    'GB': {
        'regex': re.compile(r'^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$', re.IGNORECASE),
        'example': 'SW1A 1AA',
        'normalize': lambda x: x.upper().replace(' ', ''),
    },
    'AU': {
        'regex': re.compile(r'^\d{4}$'),
        'example': '2000',
        'normalize': lambda x: x[:4],
    },
    'CA': {
        'regex': re.compile(r'^[A-Z]\d[A-Z]\s*\d[A-Z]\d$', re.IGNORECASE),
        'example': 'M5V 3L9',
        'normalize': lambda x: x.upper().replace(' ', ''),
    },
    'DE': {
        'regex': re.compile(r'^\d{5}$'),
        'example': '10115',
        'normalize': lambda x: x[:5],
    },
    'FR': {
        'regex': re.compile(r'^\d{5}$'),
        'example': '75001',
        'normalize': lambda x: x[:5],
    },
    'JP': {
        'regex': re.compile(r'^\d{3}-?\d{4}$'),
        'example': '100-0001',
        'normalize': lambda x: x.replace('-', '')[:7],
    },
    'IN': {
        'regex': re.compile(r'^\d{6}$'),
        'example': '110001',
        'normalize': lambda x: x[:6],
    },
    'BR': {
        'regex': re.compile(r'^\d{5}-?\d{3}$'),
        'example': '01310-100',
        'normalize': lambda x: x.replace('-', '')[:8],
    },
    'MX': {
        'regex': re.compile(r'^\d{5}$'),
        'example': '06600',
        'normalize': lambda x: x[:5],
    },
    'ES': {
        'regex': re.compile(r'^\d{5}$'),
        'example': '28001',
        'normalize': lambda x: x[:5],
    },
    'IT': {
        'regex': re.compile(r'^\d{5}$'),
        'example': '00100',
        'normalize': lambda x: x[:5],
    },
    'NL': {
        'regex': re.compile(r'^\d{4}\s?[A-Z]{2}$', re.IGNORECASE),
        'example': '1011 AB',
        'normalize': lambda x: x.upper().replace(' ', ''),
    },
    'SG': {
        'regex': re.compile(r'^\d{6}$'),
        'example': '238823',
        'normalize': lambda x: x[:6],
    },
    'NZ': {
        'regex': re.compile(r'^\d{4}$'),
        'example': '1010',
        'normalize': lambda x: x[:4],
    },
}


def validate_postal_code(postal_code: str, country_code: str) -> Tuple[bool, Optional[str]]:
    """
    Validate a postal code for a specific country.

    Args:
        postal_code: The postal code to validate
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Tuple of (is_valid, error_message)
    """
    country_code = country_code.upper()

    if country_code not in POSTAL_FORMATS:
        # Unknown country - accept any non-empty postal code
        return bool(postal_code.strip()), "Unknown country code"

    postal_code = postal_code.strip()

    if not postal_code:
        return False, "Postal code is empty"

    fmt = POSTAL_FORMATS[country_code]

    if fmt['regex'].match(postal_code):
        return True, None

    return False, f"Invalid postal code format. Expected: {fmt['example']}"


def normalize_postal_code(postal_code: str, country_code: str) -> str:
    """
    Normalize a postal code to a standard format.

    Args:
        postal_code: The postal code to normalize
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Normalized postal code
    """
    country_code = country_code.upper()
    postal_code = postal_code.strip()

    if country_code in POSTAL_FORMATS:
        return POSTAL_FORMATS[country_code]['normalize'](postal_code)

    return postal_code


def get_supported_countries() -> list:
    """Get list of countries with credential validation support."""
    return list(CREDENTIAL_FORMATS.keys())


def get_credential_info(country_code: str) -> Optional[Dict]:
    """
    Get information about the credential format for a country.

    Args:
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Dictionary with credential format info or None
    """
    country_code = country_code.upper()

    if country_code not in CREDENTIAL_FORMATS:
        return None

    fmt = CREDENTIAL_FORMATS[country_code]
    return {
        'country_code': fmt.country_code,
        'system_code': fmt.system_code,
        'name': fmt.name,
        'description': fmt.description,
        'example': fmt.example,
    }
