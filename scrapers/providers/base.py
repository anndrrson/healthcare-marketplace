"""
Base Healthcare Data Provider

Abstract base class for all country-specific healthcare data providers.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import List, Optional, Dict, Any, Generator
import json
import requests
from tenacity import retry, stop_after_attempt, wait_exponential


@dataclass
class StandardizedDoctor:
    """
    Country-agnostic doctor data model.
    All providers must convert their data to this format.
    """
    # Required fields
    first_name: str
    last_name: str
    specialty_primary: str
    country_code: str

    # Credential information (international)
    credential_system: str  # e.g., 'NPI', 'GMC', 'AHPRA'
    credential_id: str

    # Optional fields
    specialty_secondary: Optional[str] = None

    # Contact info
    phone: Optional[str] = None
    phone_country_code: Optional[str] = None
    email: Optional[str] = None

    # Practice info
    practice_name: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    region: Optional[str] = None  # State/province/region
    postal_code: Optional[str] = None

    # Coordinates
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    # License info
    license_number: Optional[str] = None
    license_region: Optional[str] = None

    # Additional info
    board_certified: bool = False
    years_experience: Optional[int] = None
    accepts_new_patients: bool = True
    languages: List[str] = field(default_factory=list)

    # Legacy US fields (for backward compatibility)
    npi: Optional[str] = None
    state: Optional[str] = None
    zip: Optional[str] = None
    license_state: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API submission."""
        data = asdict(self)
        # Remove None values
        return {k: v for k, v in data.items() if v is not None}

    def to_json(self) -> str:
        """Convert to JSON string."""
        return json.dumps(self.to_dict(), indent=2)


class HealthcareDataProvider(ABC):
    """
    Abstract base class for healthcare data providers.

    Each country-specific provider must implement:
    - fetch_doctors(): Generator that yields StandardizedDoctor objects
    - get_provider_info(): Returns metadata about the provider
    """

    def __init__(
        self,
        rate_limit_delay: float = 0.5,
        max_retries: int = 3,
    ):
        """
        Initialize the provider.

        Args:
            rate_limit_delay: Delay between API requests in seconds
            max_retries: Maximum number of retry attempts for failed requests
        """
        self.rate_limit_delay = rate_limit_delay
        self.max_retries = max_retries
        self.session = requests.Session()
        self._setup_session()

    def _setup_session(self):
        """Configure the HTTP session."""
        self.session.headers.update({
            'User-Agent': f'HealthcareMarketplace-{self.__class__.__name__}/1.0',
            'Accept': 'application/json',
        })

    @property
    @abstractmethod
    def country_code(self) -> str:
        """Return the ISO 3166-1 alpha-2 country code."""
        pass

    @property
    @abstractmethod
    def credential_system(self) -> str:
        """Return the credential system code (e.g., 'NPI', 'GMC')."""
        pass

    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Return a human-readable name for the provider."""
        pass

    @abstractmethod
    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from the data source.

        This is a generator that yields StandardizedDoctor objects.
        Implementing classes should handle pagination internally.

        Args:
            region: Optional region/state filter
            specialty: Optional specialty filter
            max_records: Optional maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        pass

    @abstractmethod
    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate a credential ID format.

        Args:
            credential_id: The credential ID to validate

        Returns:
            True if valid, False otherwise
        """
        pass

    def get_provider_info(self) -> Dict[str, Any]:
        """
        Return metadata about this provider.

        Returns:
            Dictionary with provider information
        """
        return {
            'country_code': self.country_code,
            'credential_system': self.credential_system,
            'provider_name': self.provider_name,
            'rate_limit_delay': self.rate_limit_delay,
        }

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
    )
    def _make_request(
        self,
        url: str,
        method: str = 'GET',
        params: Optional[Dict] = None,
        data: Optional[Dict] = None,
        timeout: int = 30,
    ) -> requests.Response:
        """
        Make an HTTP request with retry logic.

        Args:
            url: Request URL
            method: HTTP method
            params: Query parameters
            data: Request body
            timeout: Request timeout in seconds

        Returns:
            Response object
        """
        response = self.session.request(
            method=method,
            url=url,
            params=params,
            json=data,
            timeout=timeout,
        )
        response.raise_for_status()
        return response

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """
        Format phone number. Override in subclasses for country-specific formatting.

        Args:
            phone: Raw phone number

        Returns:
            Formatted phone number or None
        """
        if not phone:
            return None

        # Basic cleanup
        digits = ''.join(c for c in phone if c.isdigit())
        return digits if digits else None

    def normalize_specialty(self, specialty: str) -> str:
        """
        Normalize specialty name. Override in subclasses for country-specific mapping.

        Args:
            specialty: Raw specialty name

        Returns:
            Normalized specialty name
        """
        return specialty.strip().title()

    def close(self):
        """Close the session."""
        self.session.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()
