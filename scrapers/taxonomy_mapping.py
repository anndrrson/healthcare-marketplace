#!/usr/bin/env python3
"""
Taxonomy Code Mapping

Comprehensive mapping of NPI taxonomy codes to readable specialty names.
This file can be used to update the database taxonomy_codes table.

Sources:
- https://www.cms.gov/medicare/health-care-providers/taxonomy
- https://taxonomy.nucc.org/
"""

from typing import Dict, List, Tuple

# Full taxonomy code mapping
# Format: (code, specialty_name, category, description)
TAXONOMY_CODES: List[Tuple[str, str, str, str]] = [
    # Primary Care
    ("207Q00000X", "Family Medicine", "Primary Care", "Family Medicine Physician"),
    ("207QA0000X", "Family Medicine - Adolescent Medicine", "Primary Care", "Adolescent Medicine"),
    ("207QA0505X", "Family Medicine - Adult Medicine", "Primary Care", "Adult Medicine"),
    ("207QG0300X", "Family Medicine - Geriatric Medicine", "Primary Care", "Geriatric Medicine"),
    ("207QS0010X", "Family Medicine - Sports Medicine", "Primary Care", "Sports Medicine"),

    ("207R00000X", "Internal Medicine", "Primary Care", "Internal Medicine Physician"),
    ("207RA0000X", "Internal Medicine - Adolescent Medicine", "Primary Care", "Adolescent Medicine"),
    ("207RI0011X", "Internal Medicine - Immunology", "Primary Care", "Clinical & Laboratory Immunology"),

    ("208000000X", "Pediatrics", "Primary Care", "Pediatric Physician"),
    ("2080A0000X", "Pediatrics - Adolescent Medicine", "Primary Care", "Pediatric Adolescent Medicine"),
    ("2080C0008X", "Pediatrics - Child Abuse", "Primary Care", "Child Abuse Pediatrics"),
    ("2080N0001X", "Pediatrics - Neonatal-Perinatal", "Primary Care", "Neonatal-Perinatal Medicine"),

    # Cardiology
    ("207RC0000X", "Cardiology", "Specialist", "Cardiovascular Disease"),
    ("207RI0001X", "Clinical Cardiac Electrophysiology", "Specialist", "Clinical Cardiac Electrophysiology"),
    ("207RC0001X", "Interventional Cardiology", "Specialist", "Interventional Cardiology"),

    # Dermatology
    ("207N00000X", "Dermatology", "Specialist", "Dermatology"),
    ("207ND0101X", "Dermatopathology", "Specialist", "Dermatopathology"),
    ("207NI0002X", "Immunodermatology", "Specialist", "Clinical & Laboratory Dermatological Immunology"),
    ("207NP0225X", "Pediatric Dermatology", "Specialist", "Pediatric Dermatology"),
    ("207NS0135X", "Dermatology - Surgery", "Specialist", "Procedural Dermatology"),

    # Endocrinology
    ("207RE0101X", "Endocrinology", "Specialist", "Endocrinology, Diabetes & Metabolism"),

    # Gastroenterology
    ("207RG0100X", "Gastroenterology", "Specialist", "Gastroenterology"),
    ("207RG0300X", "Hepatology", "Specialist", "Hepatology"),

    # Neurology
    ("2084N0400X", "Neurology", "Specialist", "Neurology"),
    ("2084N0402X", "Neurology - Neurocritical Care", "Specialist", "Neurocritical Care"),
    ("2084P0802X", "Neurology - Neuromuscular", "Specialist", "Neuromuscular Medicine"),
    ("2084P0804X", "Neurology - Psychiatry", "Specialist", "Psychiatry & Neurology"),
    ("2084P2900X", "Pain Medicine", "Specialist", "Pain Medicine"),
    ("2084S0010X", "Neurology - Sports Medicine", "Specialist", "Sports Medicine"),
    ("2084S0012X", "Sleep Medicine", "Specialist", "Sleep Medicine"),
    ("2084V0102X", "Vascular Neurology", "Specialist", "Vascular Neurology"),

    # OB/GYN
    ("207V00000X", "Obstetrics & Gynecology", "Specialist", "Obstetrics & Gynecology"),
    ("207VC0200X", "Critical Care OB/GYN", "Specialist", "Critical Care Medicine"),
    ("207VF0040X", "Female Pelvic Medicine", "Specialist", "Female Pelvic Medicine and Reconstructive Surgery"),
    ("207VG0400X", "Gynecology", "Specialist", "Gynecology"),
    ("207VM0101X", "Maternal-Fetal Medicine", "Specialist", "Maternal & Fetal Medicine"),
    ("207VX0000X", "Obstetrics", "Specialist", "Obstetrics"),
    ("207VX0201X", "Gynecologic Oncology", "Specialist", "Gynecologic Oncology"),

    # Oncology
    ("207RX0202X", "Medical Oncology", "Specialist", "Medical Oncology"),
    ("207RH0003X", "Hematology-Oncology", "Specialist", "Hematology & Oncology"),

    # Ophthalmology
    ("207W00000X", "Ophthalmology", "Specialist", "Ophthalmology"),
    ("207WX0200X", "Pediatric Ophthalmology", "Specialist", "Pediatric Ophthalmology"),

    # Orthopedics
    ("207X00000X", "Orthopedic Surgery", "Surgical", "Orthopaedic Surgery"),
    ("207XP3100X", "Pediatric Orthopedics", "Surgical", "Pediatric Orthopaedic Surgery"),
    ("207XS0106X", "Orthopedic Hand Surgery", "Surgical", "Hand Surgery"),
    ("207XS0114X", "Orthopedic Sports Medicine", "Surgical", "Adult Reconstructive Orthopaedic Surgery"),
    ("207XS0117X", "Orthopedic Surgery - Trauma", "Surgical", "Orthopaedic Trauma"),

    # ENT
    ("207Y00000X", "Otolaryngology", "Specialist", "Otolaryngology"),
    ("207YP0228X", "Pediatric Otolaryngology", "Specialist", "Pediatric Otolaryngology"),
    ("207YS0123X", "Facial Plastic Surgery", "Surgical", "Facial Plastic Surgery"),
    ("207YX0602X", "Otolaryngic Allergy", "Specialist", "Otolaryngic Allergy"),
    ("207YX0905X", "Otology & Neurotology", "Specialist", "Otology & Neurotology"),
    ("207YX0901X", "Sleep Medicine - ENT", "Specialist", "Sleep Medicine"),

    # Psychiatry
    ("2084P0800X", "Psychiatry", "Mental Health", "Psychiatry"),
    ("2084A0401X", "Addiction Psychiatry", "Mental Health", "Addiction Psychiatry"),
    ("2084P0804X", "Psychiatry & Neurology", "Mental Health", "Psychiatry & Neurology"),
    ("2084P0805X", "Child & Adolescent Psychiatry", "Mental Health", "Child & Adolescent Psychiatry"),
    ("2084P0015X", "Forensic Psychiatry", "Mental Health", "Forensic Psychiatry"),
    ("2084P2900X", "Pain Psychiatry", "Mental Health", "Pain Medicine"),
    ("2084B0040X", "Behavioral Neurology", "Mental Health", "Behavioral Neurology & Neuropsychiatry"),
    ("2084F0202X", "Consultation-Liaison Psychiatry", "Mental Health", "Consultation-Liaison Psychiatry"),

    # Psychology
    ("103T00000X", "Psychologist", "Mental Health", "Psychologist"),
    ("103TA0400X", "Addiction Psychology", "Mental Health", "Addiction (Substance Use Disorder)"),
    ("103TA0700X", "Adult Development & Aging", "Mental Health", "Adult Development & Aging"),
    ("103TB0200X", "Cognitive & Behavioral Psychology", "Mental Health", "Cognitive & Behavioral"),
    ("103TC0700X", "Clinical Psychology", "Mental Health", "Clinical"),
    ("103TC2200X", "Clinical Child & Adolescent", "Mental Health", "Clinical Child & Adolescent"),
    ("103TF0000X", "Family Psychology", "Mental Health", "Family"),
    ("103TH0004X", "Health Psychology", "Mental Health", "Health"),
    ("103TM1800X", "Mental Retardation & Developmental Disabilities", "Mental Health", "Intellectual & Developmental Disabilities"),
    ("103TN0001X", "Neuropsychology", "Mental Health", "Neuropsychology"),
    ("103TP2701X", "Group Psychotherapy", "Mental Health", "Group Psychotherapy"),
    ("103TR0400X", "Rehabilitation Psychology", "Mental Health", "Rehabilitation"),
    ("103TS0200X", "School Psychology", "Mental Health", "School"),

    # Pulmonology
    ("207RP1001X", "Pulmonology", "Specialist", "Pulmonary Disease"),
    ("207RC0200X", "Critical Care Medicine", "Specialist", "Critical Care Medicine"),

    # Rheumatology
    ("207RR0500X", "Rheumatology", "Specialist", "Rheumatology"),

    # Urology
    ("208800000X", "Urology", "Specialist", "Urology"),
    ("2088P0231X", "Pediatric Urology", "Specialist", "Pediatric Urology"),
    ("2088F0040X", "Female Pelvic Medicine - Urology", "Specialist", "Female Pelvic Medicine and Reconstructive Surgery"),

    # Allergy & Immunology
    ("207K00000X", "Allergy & Immunology", "Specialist", "Allergy & Immunology"),
    ("207KA0200X", "Allergy", "Specialist", "Allergy"),
    ("207KI0005X", "Clinical Immunology", "Specialist", "Clinical & Laboratory Immunology"),

    # Anesthesiology
    ("207L00000X", "Anesthesiology", "Surgical", "Anesthesiology"),
    ("207LA0401X", "Addiction Medicine - Anesthesiology", "Surgical", "Addiction Medicine"),
    ("207LC0200X", "Critical Care Anesthesiology", "Surgical", "Critical Care Medicine"),
    ("207LH0002X", "Hospice & Palliative Medicine", "Surgical", "Hospice and Palliative Medicine"),
    ("207LP2900X", "Pain Medicine - Anesthesiology", "Surgical", "Pain Medicine"),
    ("207LP3000X", "Pediatric Anesthesiology", "Surgical", "Pediatric Anesthesiology"),

    # Emergency Medicine
    ("207P00000X", "Emergency Medicine", "Emergency", "Emergency Medicine"),
    ("207PE0004X", "Emergency Medical Services", "Emergency", "Emergency Medical Services"),
    ("207PE0005X", "Undersea & Hyperbaric Medicine", "Emergency", "Undersea and Hyperbaric Medicine"),
    ("207PH0002X", "Hospice - Emergency", "Emergency", "Hospice and Palliative Medicine"),
    ("207PP0204X", "Pediatric Emergency Medicine", "Emergency", "Pediatric Emergency Medicine"),
    ("207PS0010X", "Sports Medicine - Emergency", "Emergency", "Sports Medicine"),
    ("207PT0002X", "Toxicology - Emergency", "Emergency", "Medical Toxicology"),

    # Surgery
    ("208600000X", "General Surgery", "Surgical", "Surgery"),
    ("2086S0102X", "Surgical Critical Care", "Surgical", "Surgical Critical Care"),
    ("2086S0105X", "Trauma Surgery", "Surgical", "Surgery of the Hand"),
    ("2086S0120X", "Pediatric Surgery", "Surgical", "Pediatric Surgery"),
    ("2086S0122X", "Plastic Surgery - General", "Surgical", "Plastic Surgery Within the Head and Neck"),
    ("2086S0127X", "Vascular Surgery", "Surgical", "Vascular Surgery"),
    ("2086S0129X", "Surgical Oncology", "Surgical", "Surgical Oncology"),

    # Plastic Surgery
    ("208200000X", "Plastic Surgery", "Surgical", "Plastic Surgery"),
    ("2082S0099X", "Plastic Surgery - Cosmetic", "Surgical", "Plastic Surgery Within the Head and Neck"),
    ("2082S0105X", "Plastic Surgery - Hand", "Surgical", "Surgery of the Hand"),

    # Radiology
    ("2085R0202X", "Diagnostic Radiology", "Diagnostic", "Diagnostic Radiology"),
    ("2085D0003X", "Diagnostic Neuroimaging", "Diagnostic", "Diagnostic Neuroimaging"),
    ("2085H0002X", "Hospice - Radiology", "Diagnostic", "Hospice and Palliative Medicine"),
    ("2085N0700X", "Neuroradiology", "Diagnostic", "Neuroradiology"),
    ("2085N0904X", "Nuclear Radiology", "Diagnostic", "Nuclear Radiology"),
    ("2085P0229X", "Pediatric Radiology", "Diagnostic", "Pediatric Radiology"),
    ("2085R0001X", "Radiation Oncology", "Diagnostic", "Radiation Oncology"),
    ("2085R0205X", "Radiological Physics", "Diagnostic", "Radiological Physics"),
    ("2085U0001X", "Diagnostic Ultrasound", "Diagnostic", "Diagnostic Ultrasound"),

    # Pathology
    ("207ZP0102X", "Anatomic Pathology", "Diagnostic", "Anatomic Pathology"),
    ("207ZP0104X", "Anatomic & Clinical Pathology", "Diagnostic", "Anatomic Pathology & Clinical Pathology"),
    ("207ZB0001X", "Blood Banking", "Diagnostic", "Blood Banking & Transfusion Medicine"),
    ("207ZC0006X", "Clinical Pathology", "Diagnostic", "Clinical Pathology"),
    ("207ZC0500X", "Cytopathology", "Diagnostic", "Cytopathology"),
    ("207ZD0900X", "Dermatopathology - Pathology", "Diagnostic", "Dermatopathology"),
    ("207ZF0201X", "Forensic Pathology", "Diagnostic", "Forensic Pathology"),
    ("207ZH0000X", "Hematopathology", "Diagnostic", "Hematology"),
    ("207ZI0100X", "Immunopathology", "Diagnostic", "Immunopathology"),
    ("207ZM0300X", "Medical Microbiology", "Diagnostic", "Medical Microbiology"),
    ("207ZN0500X", "Neuropathology", "Diagnostic", "Neuropathology"),
    ("207ZP0007X", "Molecular Genetic Pathology", "Diagnostic", "Molecular Genetic Pathology"),
    ("207ZP0213X", "Pediatric Pathology", "Diagnostic", "Pediatric Pathology"),

    # Infectious Disease
    ("207RI0200X", "Infectious Disease", "Specialist", "Infectious Disease"),

    # Nephrology
    ("207RN0300X", "Nephrology", "Specialist", "Nephrology"),

    # Physical Medicine
    ("208100000X", "Physical Medicine & Rehabilitation", "Specialist", "Physical Medicine & Rehabilitation"),
    ("2081H0002X", "Hospice - PM&R", "Specialist", "Hospice and Palliative Medicine"),
    ("2081N0001X", "Neuromuscular Medicine - PM&R", "Specialist", "Neuromuscular Medicine"),
    ("2081P0004X", "Spinal Cord Injury Medicine", "Specialist", "Spinal Cord Injury Medicine"),
    ("2081P0010X", "Pediatric Rehabilitation Medicine", "Specialist", "Pediatric Rehabilitation Medicine"),
    ("2081P0301X", "Brain Injury Medicine", "Specialist", "Brain Injury Medicine"),
    ("2081P2900X", "Pain Medicine - PM&R", "Specialist", "Pain Medicine"),
    ("2081S0010X", "Sports Medicine - PM&R", "Specialist", "Sports Medicine"),

    # Preventive Medicine
    ("208200000X", "Preventive Medicine", "Specialist", "Preventive Medicine"),
    ("2083A0100X", "Aerospace Medicine", "Specialist", "Aerospace Medicine"),
    ("2083P0011X", "Occupational Medicine", "Specialist", "Occupational Medicine"),
    ("2083P0500X", "Preventive Medicine/Occupational Environmental", "Specialist", "Preventive Medicine/Occupational Environmental Medicine"),
    ("2083P0901X", "Public Health", "Specialist", "Public Health & General Preventive Medicine"),
    ("2083T0002X", "Medical Toxicology", "Specialist", "Medical Toxicology"),
    ("2083X0100X", "Occupational Environmental Medicine", "Specialist", "Occupational Medicine"),
]

# Search term mappings for common queries
SEARCH_TERMS: Dict[str, List[str]] = {
    "heart doctor": ["Cardiology", "Cardiovascular Disease", "Interventional Cardiology"],
    "heart specialist": ["Cardiology", "Cardiovascular Disease"],
    "skin doctor": ["Dermatology"],
    "stomach doctor": ["Gastroenterology"],
    "gi doctor": ["Gastroenterology"],
    "brain doctor": ["Neurology"],
    "nerve doctor": ["Neurology"],
    "baby doctor": ["Pediatrics"],
    "children doctor": ["Pediatrics"],
    "kids doctor": ["Pediatrics"],
    "women doctor": ["Obstetrics & Gynecology"],
    "pregnancy doctor": ["Obstetrics & Gynecology", "Maternal-Fetal Medicine"],
    "eye doctor": ["Ophthalmology"],
    "bone doctor": ["Orthopedic Surgery", "Orthopedics"],
    "joint doctor": ["Orthopedic Surgery", "Rheumatology"],
    "ear doctor": ["Otolaryngology"],
    "ent": ["Otolaryngology"],
    "ear nose throat": ["Otolaryngology"],
    "mental health": ["Psychiatry", "Psychology", "Psychologist"],
    "therapist": ["Psychology", "Psychologist"],
    "psychiatrist": ["Psychiatry"],
    "psychologist": ["Psychology", "Psychologist"],
    "lung doctor": ["Pulmonology"],
    "breathing doctor": ["Pulmonology"],
    "arthritis doctor": ["Rheumatology"],
    "bladder doctor": ["Urology"],
    "kidney doctor": ["Nephrology", "Urology"],
    "allergy doctor": ["Allergy & Immunology"],
    "diabetes doctor": ["Endocrinology"],
    "hormone doctor": ["Endocrinology"],
    "thyroid doctor": ["Endocrinology"],
    "cancer doctor": ["Medical Oncology", "Hematology-Oncology"],
    "oncologist": ["Medical Oncology", "Hematology-Oncology", "Surgical Oncology", "Radiation Oncology"],
    "blood doctor": ["Hematology-Oncology"],
    "pain doctor": ["Pain Medicine"],
    "pain specialist": ["Pain Medicine"],
    "sleep doctor": ["Sleep Medicine"],
    "infection doctor": ["Infectious Disease"],
    "primary care": ["Family Medicine", "Internal Medicine"],
    "family doctor": ["Family Medicine"],
    "general doctor": ["Family Medicine", "Internal Medicine"],
    "surgeon": ["General Surgery"],
    "plastic surgeon": ["Plastic Surgery"],
    "cosmetic surgeon": ["Plastic Surgery"],
    "sports medicine": ["Orthopedic Sports Medicine", "Sports Medicine"],
    "emergency doctor": ["Emergency Medicine"],
    "er doctor": ["Emergency Medicine"],
    "radiologist": ["Diagnostic Radiology"],
    "pathologist": ["Anatomic Pathology", "Clinical Pathology"],
}


def get_specialty_for_search(search_term: str) -> List[str]:
    """
    Get specialty names for a search term.

    Args:
        search_term: User's search query

    Returns:
        List of matching specialty names
    """
    search_lower = search_term.lower().strip()

    # Check direct mappings first
    if search_lower in SEARCH_TERMS:
        return SEARCH_TERMS[search_lower]

    # Check if any key contains the search term
    for key, specialties in SEARCH_TERMS.items():
        if search_lower in key or key in search_lower:
            return specialties

    # Check taxonomy codes for partial matches
    matches = []
    for code, name, category, desc in TAXONOMY_CODES:
        if (
            search_lower in name.lower()
            or search_lower in desc.lower()
            or search_lower in category.lower()
        ):
            matches.append(name)

    return list(set(matches))  # Remove duplicates


def get_taxonomy_code(specialty_name: str) -> str | None:
    """
    Get taxonomy code for a specialty name.

    Args:
        specialty_name: Specialty name

    Returns:
        Taxonomy code or None if not found
    """
    specialty_lower = specialty_name.lower()

    for code, name, _, _ in TAXONOMY_CODES:
        if specialty_lower == name.lower():
            return code

    # Partial match
    for code, name, _, _ in TAXONOMY_CODES:
        if specialty_lower in name.lower():
            return code

    return None


def generate_sql_inserts() -> str:
    """Generate SQL INSERT statements for taxonomy_codes table."""
    sql_lines = ["-- Taxonomy codes insert statements", ""]
    sql_lines.append("INSERT INTO taxonomy_codes (code, specialty_name, category, description) VALUES")

    values = []
    for code, name, category, desc in TAXONOMY_CODES:
        # Escape single quotes
        name_escaped = name.replace("'", "''")
        category_escaped = category.replace("'", "''")
        desc_escaped = desc.replace("'", "''")
        values.append(f"    ('{code}', '{name_escaped}', '{category_escaped}', '{desc_escaped}')")

    sql_lines.append(",\n".join(values))
    sql_lines.append("ON CONFLICT (code) DO UPDATE SET")
    sql_lines.append("    specialty_name = EXCLUDED.specialty_name,")
    sql_lines.append("    category = EXCLUDED.category,")
    sql_lines.append("    description = EXCLUDED.description;")

    return "\n".join(sql_lines)


if __name__ == "__main__":
    # Print SQL for updating the database
    print(generate_sql_inserts())
