#!/usr/bin/env python3
"""
Healthcare Data Scraper - Unified CLI

A unified command-line interface for fetching healthcare provider data
from international registries.

Usage:
    # Fetch US doctors from NPI Registry
    python main.py --country US --region CA --specialty "Internal Medicine"

    # Fetch UK doctors (from imported file)
    python main.py --country GB --import-file uk_doctors.json

    # List available providers
    python main.py --list-providers

    # List specialties for a country
    python main.py --country US --list-specialties
"""

import argparse
import json
import os
import sys
from datetime import datetime
from typing import Optional, List, Dict, Any

import requests
from dotenv import load_dotenv
from tqdm import tqdm

from providers import PROVIDERS, StandardizedDoctor

# Load environment variables
load_dotenv()


def list_providers():
    """List all available providers."""
    print("\nAvailable Healthcare Data Providers:")
    print("=" * 50)

    for country_code, provider_class in PROVIDERS.items():
        provider = provider_class()
        info = provider.get_provider_info()
        print(f"\n{country_code}: {info['provider_name']}")
        print(f"   Credential System: {info['credential_system']}")
        provider.close()


def list_specialties(country_code: str):
    """List available specialties for a country."""
    if country_code not in PROVIDERS:
        print(f"Error: No provider for country {country_code}")
        return

    provider_class = PROVIDERS[country_code]
    provider = provider_class()

    print(f"\nAvailable Specialties for {country_code}:")
    print("=" * 50)

    if hasattr(provider, 'get_taxonomy_codes'):
        specialties = provider.get_taxonomy_codes()
        for code, name in sorted(specialties.items(), key=lambda x: x[1]):
            print(f"  {code}: {name}")
    elif hasattr(provider, 'get_specialties'):
        specialties = provider.get_specialties()
        for code, name in sorted(specialties.items(), key=lambda x: x[1]):
            print(f"  {code}: {name}")
    else:
        print("  Specialty listing not available for this provider")

    provider.close()


def fetch_doctors(
    country_code: str,
    region: Optional[str] = None,
    specialty: Optional[str] = None,
    max_records: Optional[int] = None,
    import_file: Optional[str] = None,
) -> List[StandardizedDoctor]:
    """
    Fetch doctors using the appropriate provider.

    Args:
        country_code: ISO 3166-1 alpha-2 country code
        region: Region/state filter
        specialty: Specialty filter
        max_records: Maximum records to fetch
        import_file: File to import data from (for countries without APIs)

    Returns:
        List of StandardizedDoctor objects
    """
    if country_code not in PROVIDERS:
        raise ValueError(f"No provider for country {country_code}")

    provider_class = PROVIDERS[country_code]
    provider = provider_class()

    # Import from file if specified
    if import_file and hasattr(provider, 'import_from_file'):
        count = provider.import_from_file(import_file)
        print(f"Imported {count} records from {import_file}")

    doctors = []
    print(f"\nFetching doctors from {provider.provider_name}...")
    if region:
        print(f"Region filter: {region}")
    if specialty:
        print(f"Specialty filter: {specialty}")

    try:
        for doctor in tqdm(
            provider.fetch_doctors(region, specialty, max_records),
            desc="Fetching",
            total=max_records,
            disable=max_records is None,
        ):
            doctors.append(doctor)

    finally:
        provider.close()

    print(f"\nFetched {len(doctors)} doctors")
    return doctors


def import_to_backend(
    doctors: List[StandardizedDoctor],
    backend_url: str,
    admin_api_key: str,
    batch_size: int = 100,
) -> Dict[str, int]:
    """
    Import doctors to the backend API.

    Args:
        doctors: List of StandardizedDoctor objects
        backend_url: Backend API URL
        admin_api_key: Admin API key
        batch_size: Number of doctors per batch

    Returns:
        Summary of import results
    """
    if not admin_api_key:
        print("Warning: No admin API key provided. Cannot import to backend.")
        return {"imported": 0, "updated": 0, "errors": 0}

    results = {"imported": 0, "updated": 0, "errors": 0}
    session = requests.Session()

    print(f"\nImporting {len(doctors)} doctors to backend...")

    for i in tqdm(range(0, len(doctors), batch_size), desc="Importing batches"):
        batch = doctors[i:i + batch_size]
        batch_dicts = [d.to_dict() for d in batch]

        try:
            response = session.post(
                f"{backend_url}/api/doctors/bulk-import",
                json={"doctors": batch_dicts},
                headers={"X-Admin-API-Key": admin_api_key},
                timeout=60,
            )
            response.raise_for_status()

            data = response.json()
            results["imported"] += data.get("imported", 0)
            results["updated"] += data.get("updated", 0)
            results["errors"] += len(data.get("errors", []))

        except requests.RequestException as e:
            print(f"\nError importing batch: {e}")
            results["errors"] += len(batch)

    session.close()

    print(f"\nImport complete:")
    print(f"  - Imported: {results['imported']}")
    print(f"  - Updated: {results['updated']}")
    print(f"  - Errors: {results['errors']}")

    return results


def save_to_file(doctors: List[StandardizedDoctor], filename: str) -> None:
    """
    Save doctors to a JSON file.

    Args:
        doctors: List of StandardizedDoctor objects
        filename: Output filename
    """
    data = {
        "scraped_at": datetime.now().isoformat(),
        "count": len(doctors),
        "doctors": [d.to_dict() for d in doctors],
    }

    with open(filename, "w") as f:
        json.dump(data, f, indent=2)

    print(f"\nSaved {len(doctors)} doctors to {filename}")


def main():
    """Main entry point."""
    parser = argparse.ArgumentParser(
        description="Fetch healthcare provider data from international registries"
    )

    # Provider options
    parser.add_argument(
        "--country",
        help="ISO 3166-1 alpha-2 country code (e.g., US, GB, AU)",
    )
    parser.add_argument(
        "--region",
        help="Region/state filter (e.g., CA for California, NSW for New South Wales)",
    )
    parser.add_argument(
        "--specialty",
        help="Specialty name or code to filter by",
    )
    parser.add_argument(
        "--max-records",
        type=int,
        help="Maximum number of records to fetch",
    )

    # Import options
    parser.add_argument(
        "--import-file",
        help="Import data from a JSON/CSV file (for countries without APIs)",
    )

    # Output options
    parser.add_argument(
        "--output",
        help="Output JSON file path",
    )
    parser.add_argument(
        "--import-to-backend",
        action="store_true",
        help="Import to backend API",
    )
    parser.add_argument(
        "--backend-url",
        default=os.getenv("BACKEND_URL", "http://localhost:3001"),
        help="Backend API URL",
    )

    # Listing options
    parser.add_argument(
        "--list-providers",
        action="store_true",
        help="List available providers",
    )
    parser.add_argument(
        "--list-specialties",
        action="store_true",
        help="List available specialties for a country",
    )

    args = parser.parse_args()

    # Handle listing commands
    if args.list_providers:
        list_providers()
        return

    if args.list_specialties:
        if not args.country:
            print("Error: --country is required for --list-specialties")
            sys.exit(1)
        list_specialties(args.country.upper())
        return

    # Validate country argument
    if not args.country:
        print("Error: --country is required")
        parser.print_help()
        sys.exit(1)

    country_code = args.country.upper()

    if country_code not in PROVIDERS:
        print(f"Error: No provider available for country {country_code}")
        print(f"Available countries: {', '.join(PROVIDERS.keys())}")
        sys.exit(1)

    # Fetch doctors
    try:
        doctors = fetch_doctors(
            country_code=country_code,
            region=args.region,
            specialty=args.specialty,
            max_records=args.max_records,
            import_file=args.import_file,
        )
    except Exception as e:
        print(f"Error fetching doctors: {e}")
        sys.exit(1)

    if not doctors:
        print("No doctors fetched")
        sys.exit(0)

    # Save to file if requested
    if args.output:
        save_to_file(doctors, args.output)

    # Import to backend if requested
    if args.import_to_backend:
        admin_api_key = os.getenv("ADMIN_API_KEY", "")
        import_to_backend(doctors, args.backend_url, admin_api_key)
    elif not args.output:
        # Default: save to auto-generated filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        region_part = f"_{args.region}" if args.region else ""
        filename = f"doctors_{country_code}{region_part}_{timestamp}.json"
        save_to_file(doctors, filename)


if __name__ == "__main__":
    main()
