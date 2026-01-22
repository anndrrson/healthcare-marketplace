"""
Healthcare Data Providers

International pluggable provider system for fetching healthcare provider data
from various country-specific registries.
"""

from .base import HealthcareDataProvider, StandardizedDoctor
from .npi_provider import NPIProvider
from .gmc_provider import GMCProvider
from .ahpra_provider import AHPRAProvider

# Registry of available providers
PROVIDERS = {
    'US': NPIProvider,
    'GB': GMCProvider,
    'AU': AHPRAProvider,
}

__all__ = [
    'HealthcareDataProvider',
    'StandardizedDoctor',
    'NPIProvider',
    'GMCProvider',
    'AHPRAProvider',
    'PROVIDERS',
]
