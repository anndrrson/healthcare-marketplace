"""
ZocDoc Availability Scraper
Scrapes real availability from ZocDoc for doctors in the database
"""

import requests
import json
import time
import re
from datetime import datetime, timedelta
from typing import Optional, Dict, List
import os

# ZocDoc's internal API endpoints (discovered via browser inspection)
ZOCDOC_SEARCH_URL = "https://www.zocdoc.com/api/search/v3/directory/search"
ZOCDOC_AVAILABILITY_URL = "https://www.zocdoc.com/api/availability"

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    'Accept': 'application/json',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://www.zocdoc.com/',
}

def search_zocdoc_doctor(name: str, location: str, specialty: str = None) -> Optional[Dict]:
    """Search for a doctor on ZocDoc and return their profile if found"""
    try:
        # ZocDoc search URL pattern
        search_url = f"https://www.zocdoc.com/search"
        params = {
            'address': location,
            'searchText': name,
        }
        
        response = requests.get(search_url, headers=HEADERS, params=params, timeout=10)
        
        if response.status_code == 200:
            # Parse the response for doctor matches
            # ZocDoc embeds JSON data in the page
            match = re.search(r'window\.__INITIAL_STATE__\s*=\s*({.*?});', response.text)
            if match:
                data = json.loads(match.group(1))
                return data
        return None
    except Exception as e:
        print(f"Error searching ZocDoc: {e}")
        return None

def get_zocdoc_availability(doctor_id: str) -> List[Dict]:
    """Get availability slots for a ZocDoc doctor"""
    try:
        # ZocDoc availability API
        url = f"https://www.zocdoc.com/api/scheduling/v2/slots"
        params = {
            'providerId': doctor_id,
            'startDate': datetime.now().strftime('%Y-%m-%d'),
            'endDate': (datetime.now() + timedelta(days=14)).strftime('%Y-%m-%d'),
        }
        
        response = requests.get(url, headers=HEADERS, params=params, timeout=10)
        
        if response.status_code == 200:
            return response.json().get('slots', [])
        return []
    except Exception as e:
        print(f"Error getting availability: {e}")
        return []

def scrape_availability_from_webpage(url: str) -> List[Dict]:
    """Scrape availability from a doctor's ZocDoc profile page"""
    try:
        response = requests.get(url, headers=HEADERS, timeout=10)
        if response.status_code != 200:
            return []
            
        # Look for availability data in the page
        # ZocDoc embeds slot data in script tags
        slots = []
        
        # Pattern for finding time slots in the HTML
        slot_pattern = r'"startTime":"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})"'
        matches = re.findall(slot_pattern, response.text)
        
        for match in matches:
            slots.append({
                'datetime': match,
                'available': True
            })
        
        return slots
    except Exception as e:
        print(f"Error scraping webpage: {e}")
        return []

if __name__ == "__main__":
    # Test with a sample search
    print("Testing ZocDoc scraper...")
    
    # Try to find a doctor
    result = search_zocdoc_doctor("Family Medicine", "New York, NY")
    if result:
        print(f"Found data: {json.dumps(result, indent=2)[:500]}...")
    else:
        print("No results or blocked by ZocDoc")
