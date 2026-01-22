#!/usr/bin/env python3
"""
NPI Registry Scraper

This script fetches doctor data from the NPPES NPI Registry API.
Documentation: https://npiregistry.cms.hhs.gov/api-page

Usage:
    python npi_scraper.py --state CA --specialty "Internal Medicine"
    python npi_scraper.py --state NY --all-specialties
"""

import argparse
import json
import os
import sys
import time
from datetime import datetime
from typing import Dict, List, Optional, Any

import requests
from dotenv import load_dotenv
from tenacity import retry, stop_after_attempt, wait_exponential
from tqdm import tqdm

# Load environment variables
load_dotenv()

# NPI Registry API base URL
NPI_API_URL = "https://npiregistry.cms.hhs.gov/api/"
API_VERSION = "2.1"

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

# Reverse mapping: specialty name to taxonomy code
SPECIALTY_TO_TAXONOMY = {v: k for k, v in TAXONOMY_CODES.items()}


class NPIScraper:
    """Scraper for the NPI Registry API."""

    def __init__(
        self,
        backend_url: Optional[str] = None,
        admin_api_key: Optional[str] = None,
        rate_limit_delay: float = 0.5,
    ):
        """
        Initialize the NPI scraper.

        Args:
            backend_url: URL of the backend API for importing doctors
            admin_api_key: API key for admin endpoints
            rate_limit_delay: Delay between API requests in seconds
        """
        self.backend_url = backend_url or os.getenv(
            "BACKEND_URL", "http://localhost:3001"
        )
        self.admin_api_key = admin_api_key or os.getenv("ADMIN_API_KEY", "")
        self.rate_limit_delay = rate_limit_delay
        self.session = requests.Session()
        self.session.headers.update(
            {
                "User-Agent": "HealthcareMarketplace-NPIScraper/1.0",
                "Accept": "application/json",
            }
        )

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
    )
    def _fetch_page(
        self,
        state: str,
        taxonomy_code: Optional[str] = None,
        skip: int = 0,
        limit: int = 200,
    ) -> Dict[str, Any]:
        """
        Fetch a page of results from the NPI API.

        Args:
            state: Two-letter state code
            taxonomy_code: Optional taxonomy code to filter by specialty
            skip: Number of records to skip
            limit: Maximum records per page (max 200)

        Returns:
            API response as dictionary
        """
        params = {
            "version": API_VERSION,
            "state": state,
            "enumeration_type": "NPI-1",  # Individual providers only
            "limit": min(limit, 200),
            "skip": skip,
        }

        if taxonomy_code:
            params["taxonomy_description"] = TAXONOMY_CODES.get(
                taxonomy_code, taxonomy_code
            )

        response = self.session.get(NPI_API_URL, params=params, timeout=30)
        response.raise_for_status()

        return response.json()

    def _parse_doctor(self, result: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Parse a single NPI result into our doctor format.

        Args:
            result: Raw NPI API result

        Returns:
            Parsed doctor data or None if invalid
        """
        try:
            basic = result.get("basic", {})
            addresses = result.get("addresses", [])
            taxonomies = result.get("taxonomies", [])

            # Find practice location address
            practice_address = None
            for addr in addresses:
                if addr.get("address_purpose") == "LOCATION":
                    practice_address = addr
                    break

            # Fall back to mailing address if no practice location
            if not practice_address and addresses:
                practice_address = addresses[0]

            # Get primary taxonomy/specialty
            primary_specialty = None
            secondary_specialty = None
            for tax in taxonomies:
                if tax.get("primary"):
                    code = tax.get("code", "")
                    primary_specialty = TAXONOMY_CODES.get(
                        code, tax.get("desc", "Unknown")
                    )
                elif not secondary_specialty:
                    code = tax.get("code", "")
                    secondary_specialty = TAXONOMY_CODES.get(
                        code, tax.get("desc")
                    )

            # Skip if no primary specialty
            if not primary_specialty:
                return None

            # Build doctor record
            doctor = {
                "npi": result.get("number"),
                "first_name": basic.get("first_name", "").title(),
                "last_name": basic.get("last_name", "").title(),
                "specialty_primary": primary_specialty,
                "specialty_secondary": secondary_specialty,
                "practice_name": basic.get("organization_name")
                or f"Dr. {basic.get('first_name', '')} {basic.get('last_name', '')}".strip(),
                "phone": None,
                "email": None,
                "license_number": None,
                "license_state": None,
                "board_certified": False,
                "accepts_new_patients": True,  # Default, will need verification
            }

            # Add address info
            if practice_address:
                doctor.update(
                    {
                        "address_line1": practice_address.get("address_1", "").title(),
                        "address_line2": practice_address.get("address_2", "").title()
                        if practice_address.get("address_2")
                        else None,
                        "city": practice_address.get("city", "").title(),
                        "state": practice_address.get("state"),
                        "zip": practice_address.get("postal_code", "")[:5],
                        "phone": self._format_phone(
                            practice_address.get("telephone_number")
                        ),
                    }
                )

            # Get license info from taxonomies
            for tax in taxonomies:
                if tax.get("license") and tax.get("state"):
                    doctor["license_number"] = tax.get("license")
                    doctor["license_state"] = tax.get("state")
                    break

            return doctor

        except Exception as e:
            print(f"Error parsing doctor: {e}")
            return None

    def _format_phone(self, phone: Optional[str]) -> Optional[str]:
        """Format phone number to standard format."""
        if not phone:
            return None

        # Remove non-digits
        digits = "".join(c for c in phone if c.isdigit())

        if len(digits) == 10:
            return f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
        elif len(digits) == 11 and digits[0] == "1":
            return f"({digits[1:4]}) {digits[4:7]}-{digits[7:]}"

        return phone

    def fetch_doctors_for_state(
        self,
        state: str,
        taxonomy_code: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Fetch all doctors for a state.

        Args:
            state: Two-letter state code
            taxonomy_code: Optional taxonomy code to filter by specialty
            max_records: Optional maximum number of records to fetch

        Returns:
            List of parsed doctor records
        """
        doctors = []
        skip = 0
        limit = 200
        total = None

        print(f"\nFetching doctors for state: {state}")
        if taxonomy_code:
            specialty_name = TAXONOMY_CODES.get(taxonomy_code, taxonomy_code)
            print(f"Filtering by specialty: {specialty_name}")

        pbar = None

        while True:
            # Respect rate limit
            time.sleep(self.rate_limit_delay)

            try:
                response = self._fetch_page(state, taxonomy_code, skip, limit)
            except requests.RequestException as e:
                print(f"\nError fetching page at skip={skip}: {e}")
                break

            result_count = response.get("result_count", 0)
            results = response.get("results", [])

            if total is None:
                total = result_count
                if max_records:
                    total = min(total, max_records)
                print(f"Total records to fetch: {total}")
                pbar = tqdm(total=total, desc="Fetching doctors")

            if not results:
                break

            # Parse each result
            for result in results:
                doctor = self._parse_doctor(result)
                if doctor:
                    doctors.append(doctor)

                if pbar:
                    pbar.update(1)

                if max_records and len(doctors) >= max_records:
                    break

            skip += len(results)

            if skip >= result_count or (max_records and len(doctors) >= max_records):
                break

        if pbar:
            pbar.close()

        print(f"\nSuccessfully parsed {len(doctors)} doctors")
        return doctors

    def import_to_backend(
        self, doctors: List[Dict[str, Any]], batch_size: int = 100
    ) -> Dict[str, int]:
        """
        Import doctors to the backend API.

        Args:
            doctors: List of doctor records
            batch_size: Number of doctors to import per request

        Returns:
            Summary of import results
        """
        if not self.admin_api_key:
            print("Warning: No admin API key provided. Cannot import to backend.")
            return {"imported": 0, "updated": 0, "errors": 0}

        results = {"imported": 0, "updated": 0, "errors": 0}

        print(f"\nImporting {len(doctors)} doctors to backend...")

        for i in tqdm(range(0, len(doctors), batch_size), desc="Importing batches"):
            batch = doctors[i : i + batch_size]

            try:
                response = self.session.post(
                    f"{self.backend_url}/api/doctors/bulk-import",
                    json={"doctors": batch},
                    headers={"X-Admin-API-Key": self.admin_api_key},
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

            # Small delay between batches
            time.sleep(0.1)

        print(f"\nImport complete:")
        print(f"  - Imported: {results['imported']}")
        print(f"  - Updated: {results['updated']}")
        print(f"  - Errors: {results['errors']}")

        return results

    def save_to_file(self, doctors: List[Dict[str, Any]], filename: str) -> None:
        """
        Save doctors to a JSON file.

        Args:
            doctors: List of doctor records
            filename: Output filename
        """
        with open(filename, "w") as f:
            json.dump(
                {
                    "scraped_at": datetime.now().isoformat(),
                    "count": len(doctors),
                    "doctors": doctors,
                },
                f,
                indent=2,
            )

        print(f"\nSaved {len(doctors)} doctors to {filename}")


def main():
    """Main entry point."""
    parser = argparse.ArgumentParser(
        description="Scrape doctor data from NPI Registry"
    )
    parser.add_argument(
        "--state",
        required=True,
        help="Two-letter state code (e.g., CA, NY)",
    )
    parser.add_argument(
        "--specialty",
        help="Specialty name to filter by (e.g., 'Internal Medicine')",
    )
    parser.add_argument(
        "--taxonomy-code",
        help="Taxonomy code to filter by (e.g., '207R00000X')",
    )
    parser.add_argument(
        "--all-specialties",
        action="store_true",
        help="Fetch all specialties defined in the scraper",
    )
    parser.add_argument(
        "--max-records",
        type=int,
        help="Maximum number of records to fetch",
    )
    parser.add_argument(
        "--output",
        help="Output JSON file path",
    )
    parser.add_argument(
        "--import",
        dest="do_import",
        action="store_true",
        help="Import to backend API",
    )
    parser.add_argument(
        "--backend-url",
        default=os.getenv("BACKEND_URL", "http://localhost:3001"),
        help="Backend API URL",
    )
    parser.add_argument(
        "--rate-limit",
        type=float,
        default=0.5,
        help="Delay between API requests in seconds",
    )

    args = parser.parse_args()

    # Validate state code
    if len(args.state) != 2:
        print("Error: State must be a two-letter code")
        sys.exit(1)

    state = args.state.upper()

    # Initialize scraper
    scraper = NPIScraper(
        backend_url=args.backend_url,
        rate_limit_delay=args.rate_limit,
    )

    all_doctors = []

    if args.all_specialties:
        # Fetch all defined specialties
        for taxonomy_code, specialty_name in TAXONOMY_CODES.items():
            print(f"\n{'='*60}")
            print(f"Processing specialty: {specialty_name}")
            print(f"{'='*60}")

            doctors = scraper.fetch_doctors_for_state(
                state,
                taxonomy_code=taxonomy_code,
                max_records=args.max_records,
            )
            all_doctors.extend(doctors)

            # Longer delay between specialties
            time.sleep(2)
    else:
        # Determine taxonomy code
        taxonomy_code = args.taxonomy_code
        if args.specialty and not taxonomy_code:
            taxonomy_code = SPECIALTY_TO_TAXONOMY.get(args.specialty)
            if not taxonomy_code:
                print(f"Warning: Unknown specialty '{args.specialty}', fetching all")

        all_doctors = scraper.fetch_doctors_for_state(
            state,
            taxonomy_code=taxonomy_code,
            max_records=args.max_records,
        )

    # Remove duplicates by NPI
    unique_doctors = {d["npi"]: d for d in all_doctors}.values()
    all_doctors = list(unique_doctors)

    print(f"\n{'='*60}")
    print(f"Total unique doctors: {len(all_doctors)}")
    print(f"{'='*60}")

    # Save to file if requested
    if args.output:
        scraper.save_to_file(all_doctors, args.output)

    # Import to backend if requested
    if args.do_import:
        scraper.import_to_backend(all_doctors)
    elif not args.output:
        # Default: save to file with auto-generated name
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"doctors_{state}_{timestamp}.json"
        scraper.save_to_file(all_doctors, filename)


if __name__ == "__main__":
    main()
