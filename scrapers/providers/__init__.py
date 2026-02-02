"""
Healthcare Data Providers

International pluggable provider system for fetching healthcare provider data
from various country-specific registries.
"""

from .base import (
    HealthcareDataProvider,
    StandardizedDoctor,
    CircuitBreaker,
    CircuitBreakerConfig,
    CircuitState,
    TokenBucket,
    Checkpoint,
    CheckpointManager,
)
from .npi_provider import NPIProvider
from .gmc_provider import GMCProvider
from .ahpra_provider import AHPRAProvider
from .cpso_provider import CPSOProvider
from .bak_provider import BAKProvider
from .rpps_provider import RPPSProvider
from .mhlw_provider import MHLWProvider
from .nmc_provider import NMCProvider
from .crm_provider import CRMProvider
from .cedula_provider import CedulaProvider

# Registry of available providers by country code
PROVIDERS = {
    'US': NPIProvider,      # United States - NPI Registry
    'GB': GMCProvider,      # United Kingdom - General Medical Council
    'AU': AHPRAProvider,    # Australia - AHPRA
    'CA': CPSOProvider,     # Canada - CPSO (Ontario)
    'DE': BAKProvider,      # Germany - Bundesärztekammer
    'FR': RPPSProvider,     # France - RPPS
    'JP': MHLWProvider,     # Japan - Ministry of Health
    'IN': NMCProvider,      # India - National Medical Commission
    'BR': CRMProvider,      # Brazil - Conselho Regional de Medicina
    'MX': CedulaProvider,   # Mexico - Cédula Profesional
}


def get_provider(country_code: str) -> type:
    """
    Get the provider class for a country code.

    Args:
        country_code: ISO 3166-1 alpha-2 country code

    Returns:
        Provider class

    Raises:
        ValueError: If no provider exists for the country
    """
    country_code = country_code.upper()
    if country_code not in PROVIDERS:
        raise ValueError(f"No provider available for country code: {country_code}")
    return PROVIDERS[country_code]


def list_supported_countries() -> list:
    """Get list of supported country codes."""
    return list(PROVIDERS.keys())


__all__ = [
    # Base classes
    'HealthcareDataProvider',
    'StandardizedDoctor',
    'CircuitBreaker',
    'CircuitBreakerConfig',
    'CircuitState',
    'TokenBucket',
    'Checkpoint',
    'CheckpointManager',
    # Providers
    'NPIProvider',
    'GMCProvider',
    'AHPRAProvider',
    'CPSOProvider',
    'BAKProvider',
    'RPPSProvider',
    'MHLWProvider',
    'NMCProvider',
    'CRMProvider',
    'CedulaProvider',
    # Registry
    'PROVIDERS',
    'get_provider',
    'list_supported_countries',
]
