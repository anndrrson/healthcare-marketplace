/**
 * Symptom to Specialty Mappings
 *
 * This is a curated database mapping symptoms to appropriate medical specialties.
 * Used for helping patients find the right type of doctor.
 *
 * DISCLAIMER: This is for informational purposes only and not medical advice.
 * Always consult a healthcare professional for medical concerns.
 */

export interface SymptomMapping {
  id: string;
  keywords: string[]; // Words/phrases that trigger this mapping
  symptoms: string[]; // Human-readable symptom descriptions
  primarySpecialty: string;
  secondarySpecialties: string[];
  urgency: 'emergency' | 'urgent' | 'soon' | 'routine';
  description: string;
  redFlags: string[]; // Symptoms that indicate emergency
  selfCareAdvice?: string;
  commonCauses: string[];
}

export const symptomMappings: SymptomMapping[] = [
  // THROAT/SWALLOWING ISSUES
  {
    id: 'swallowing-difficulty',
    keywords: [
      'cant swallow', "can't swallow", 'cannot swallow', 'hard to swallow',
      'difficulty swallowing', 'trouble swallowing', 'painful swallow',
      'food stuck', 'throat stuck', 'dysphagia', 'swallowing problems'
    ],
    symptoms: ['Difficulty swallowing', 'Pain when swallowing', 'Food getting stuck'],
    primarySpecialty: 'Gastroenterology',
    secondarySpecialties: ['Otolaryngology', 'Internal Medicine', 'Emergency Medicine'],
    urgency: 'urgent',
    description: 'Difficulty swallowing (dysphagia) can be caused by throat or esophageal issues. A gastroenterologist can perform an endoscopy to examine your throat and esophagus.',
    redFlags: [
      'Cannot swallow saliva',
      'Severe throat swelling',
      'Difficulty breathing',
      'Choking',
      'Sudden onset after injury'
    ],
    commonCauses: ['Acid reflux (GERD)', 'Esophageal stricture', 'Throat injury', 'Muscle disorders', 'Anxiety'],
  },
  {
    id: 'speech-difficulty',
    keywords: [
      'cant speak', "can't speak", 'cannot speak', 'hard to speak',
      'difficulty speaking', 'trouble speaking', 'voice problems',
      'lost voice', 'hoarse', 'hoarseness', 'slurred speech', 'speech problems'
    ],
    symptoms: ['Difficulty speaking', 'Hoarseness', 'Voice changes', 'Slurred speech'],
    primarySpecialty: 'Otolaryngology',
    secondarySpecialties: ['Neurology', 'Speech Therapy', 'Emergency Medicine'],
    urgency: 'urgent',
    description: 'Speech and voice problems can stem from vocal cord issues, neurological conditions, or throat problems. An ENT specialist can examine your vocal cords.',
    redFlags: [
      'Sudden slurred speech (possible stroke)',
      'Facial drooping',
      'Arm weakness',
      'Sudden onset',
      'Difficulty breathing'
    ],
    commonCauses: ['Laryngitis', 'Vocal cord strain', 'Throat injury', 'Neurological conditions', 'Acid reflux'],
  },
  {
    id: 'throat-pain',
    keywords: [
      'sore throat', 'throat pain', 'throat hurts', 'painful throat',
      'scratchy throat', 'burning throat', 'throat infection'
    ],
    symptoms: ['Sore throat', 'Throat pain', 'Scratchy throat'],
    primarySpecialty: 'Family Medicine',
    secondarySpecialties: ['Otolaryngology', 'Internal Medicine', 'Urgent Care'],
    urgency: 'soon',
    description: 'Sore throats are common and often caused by viral infections. If persistent or severe, see a doctor to rule out strep throat or other conditions.',
    redFlags: [
      'Severe swelling',
      'Difficulty breathing',
      'Cannot swallow',
      'High fever over 103°F',
      'Pus or white patches'
    ],
    selfCareAdvice: 'Rest your voice, stay hydrated, gargle with warm salt water, use throat lozenges.',
    commonCauses: ['Viral infection', 'Strep throat', 'Allergies', 'Dry air', 'Acid reflux'],
  },

  // BREATHING ISSUES
  {
    id: 'breathing-difficulty',
    keywords: [
      'cant breathe', "can't breathe", 'cannot breathe', 'hard to breathe',
      'difficulty breathing', 'shortness of breath', 'short of breath',
      'breathless', 'wheezing', 'chest tight'
    ],
    symptoms: ['Shortness of breath', 'Difficulty breathing', 'Wheezing'],
    primarySpecialty: 'Pulmonology',
    secondarySpecialties: ['Emergency Medicine', 'Cardiology', 'Allergy & Immunology'],
    urgency: 'emergency',
    description: 'Breathing difficulties can indicate serious heart or lung conditions. Seek immediate care if severe.',
    redFlags: [
      'Severe shortness of breath',
      'Blue lips or fingertips',
      'Chest pain',
      'Confusion',
      'Gasping for air'
    ],
    commonCauses: ['Asthma', 'COPD', 'Pneumonia', 'Heart conditions', 'Anxiety', 'Allergic reaction'],
  },

  // CHEST ISSUES
  {
    id: 'chest-pain',
    keywords: [
      'chest pain', 'chest hurts', 'chest pressure', 'chest tight',
      'chest tightness', 'heart pain', 'heart hurts'
    ],
    symptoms: ['Chest pain', 'Chest pressure', 'Chest tightness'],
    primarySpecialty: 'Cardiology',
    secondarySpecialties: ['Emergency Medicine', 'Internal Medicine', 'Gastroenterology'],
    urgency: 'emergency',
    description: 'Chest pain can indicate heart problems and should be evaluated immediately. Call 911 if severe or accompanied by other symptoms.',
    redFlags: [
      'Crushing or squeezing pain',
      'Pain radiating to arm, jaw, or back',
      'Shortness of breath',
      'Sweating',
      'Nausea',
      'Dizziness'
    ],
    commonCauses: ['Heart attack', 'Angina', 'Acid reflux', 'Muscle strain', 'Anxiety', 'Pulmonary embolism'],
  },

  // STOMACH/DIGESTIVE ISSUES
  {
    id: 'stomach-pain',
    keywords: [
      'stomach pain', 'stomach ache', 'stomach hurts', 'abdominal pain',
      'belly pain', 'tummy ache', 'gut pain'
    ],
    symptoms: ['Stomach pain', 'Abdominal pain', 'Belly ache'],
    primarySpecialty: 'Gastroenterology',
    secondarySpecialties: ['Family Medicine', 'Internal Medicine', 'Emergency Medicine'],
    urgency: 'soon',
    description: 'Stomach pain has many causes from minor to serious. Persistent or severe pain should be evaluated.',
    redFlags: [
      'Severe sudden pain',
      'Blood in stool or vomit',
      'Fever over 101°F',
      'Cannot keep food down',
      'Rigid abdomen'
    ],
    selfCareAdvice: 'Avoid spicy and fatty foods, eat smaller meals, stay hydrated.',
    commonCauses: ['Gastritis', 'Acid reflux', 'Food poisoning', 'IBS', 'Ulcers', 'Gallstones'],
  },
  {
    id: 'nausea-vomiting',
    keywords: [
      'nausea', 'nauseous', 'vomiting', 'throwing up', 'puking',
      'feel sick', 'queasy', 'upset stomach'
    ],
    symptoms: ['Nausea', 'Vomiting', 'Upset stomach'],
    primarySpecialty: 'Gastroenterology',
    secondarySpecialties: ['Family Medicine', 'Internal Medicine', 'Emergency Medicine'],
    urgency: 'soon',
    description: 'Nausea and vomiting can be caused by many conditions. Seek care if persistent or severe.',
    redFlags: [
      'Blood in vomit',
      'Severe dehydration',
      'Vomiting for more than 24 hours',
      'Severe abdominal pain',
      'Head injury before symptoms'
    ],
    selfCareAdvice: 'Sip clear fluids, avoid solid food until better, rest.',
    commonCauses: ['Food poisoning', 'Viral infection', 'Pregnancy', 'Medication side effects', 'Motion sickness'],
  },

  // HEAD/NEUROLOGICAL
  {
    id: 'headache',
    keywords: [
      'headache', 'head hurts', 'head pain', 'migraine', 'head ache',
      'pounding head', 'throbbing head'
    ],
    symptoms: ['Headache', 'Head pain', 'Migraine'],
    primarySpecialty: 'Neurology',
    secondarySpecialties: ['Family Medicine', 'Internal Medicine', 'Emergency Medicine'],
    urgency: 'soon',
    description: 'Most headaches are not serious, but severe or unusual headaches should be evaluated.',
    redFlags: [
      'Worst headache of your life',
      'Sudden severe onset',
      'Fever and stiff neck',
      'Confusion or vision changes',
      'After head injury'
    ],
    selfCareAdvice: 'Rest in a dark room, stay hydrated, over-the-counter pain relievers.',
    commonCauses: ['Tension headache', 'Migraine', 'Dehydration', 'Stress', 'Sinus infection'],
  },
  {
    id: 'dizziness',
    keywords: [
      'dizzy', 'dizziness', 'lightheaded', 'vertigo', 'room spinning',
      'off balance', 'unsteady', 'faint', 'feeling faint'
    ],
    symptoms: ['Dizziness', 'Lightheadedness', 'Vertigo'],
    primarySpecialty: 'Neurology',
    secondarySpecialties: ['Otolaryngology', 'Cardiology', 'Family Medicine'],
    urgency: 'soon',
    description: 'Dizziness can stem from inner ear, neurological, or cardiovascular issues.',
    redFlags: [
      'Fainting',
      'Chest pain',
      'Slurred speech',
      'Weakness on one side',
      'Severe headache'
    ],
    commonCauses: ['Inner ear problems', 'Low blood pressure', 'Dehydration', 'Medication side effects', 'Anxiety'],
  },

  // SKIN ISSUES
  {
    id: 'skin-rash',
    keywords: [
      'rash', 'skin rash', 'hives', 'itchy skin', 'skin irritation',
      'skin bumps', 'red skin', 'skin problem'
    ],
    symptoms: ['Skin rash', 'Hives', 'Itchy skin', 'Skin irritation'],
    primarySpecialty: 'Dermatology',
    secondarySpecialties: ['Allergy & Immunology', 'Family Medicine', 'Emergency Medicine'],
    urgency: 'soon',
    description: 'Skin rashes have many causes from allergies to infections. A dermatologist can diagnose and treat skin conditions.',
    redFlags: [
      'Rash spreading rapidly',
      'Difficulty breathing',
      'Swelling of face/throat',
      'Fever',
      'Blistering'
    ],
    selfCareAdvice: 'Avoid scratching, use cool compresses, try over-the-counter antihistamines.',
    commonCauses: ['Allergic reaction', 'Eczema', 'Psoriasis', 'Contact dermatitis', 'Infection'],
  },
  {
    id: 'acne',
    keywords: [
      'acne', 'pimples', 'zits', 'breakout', 'skin breakout',
      'cystic acne', 'blackheads', 'whiteheads'
    ],
    symptoms: ['Acne', 'Pimples', 'Skin breakouts'],
    primarySpecialty: 'Dermatology',
    secondarySpecialties: ['Family Medicine'],
    urgency: 'routine',
    description: 'Acne is common and treatable. A dermatologist can provide prescription treatments if over-the-counter products don\'t help.',
    redFlags: [
      'Severe cystic acne',
      'Scarring',
      'Acne not responding to treatment'
    ],
    selfCareAdvice: 'Wash face twice daily, avoid touching face, use non-comedogenic products.',
    commonCauses: ['Hormonal changes', 'Genetics', 'Stress', 'Diet', 'Skincare products'],
  },

  // MENTAL HEALTH
  {
    id: 'anxiety',
    keywords: [
      'anxiety', 'anxious', 'panic', 'panic attack', 'worried',
      'nervous', 'stressed', 'stress', 'overwhelmed'
    ],
    symptoms: ['Anxiety', 'Panic attacks', 'Excessive worry', 'Stress'],
    primarySpecialty: 'Psychiatry',
    secondarySpecialties: ['Psychology', 'Family Medicine', 'Internal Medicine'],
    urgency: 'soon',
    description: 'Anxiety is treatable with therapy and/or medication. A mental health professional can help develop coping strategies.',
    redFlags: [
      'Thoughts of self-harm',
      'Thoughts of harming others',
      'Unable to function daily',
      'Substance abuse'
    ],
    selfCareAdvice: 'Practice deep breathing, exercise regularly, limit caffeine, maintain sleep schedule.',
    commonCauses: ['Stress', 'Genetics', 'Trauma', 'Medical conditions', 'Caffeine'],
  },
  {
    id: 'depression',
    keywords: [
      'depression', 'depressed', 'sad', 'hopeless', 'no motivation',
      'cant get out of bed', 'dont want to do anything', 'feeling empty'
    ],
    symptoms: ['Depression', 'Persistent sadness', 'Loss of interest', 'Hopelessness'],
    primarySpecialty: 'Psychiatry',
    secondarySpecialties: ['Psychology', 'Family Medicine'],
    urgency: 'soon',
    description: 'Depression is a treatable medical condition. Professional help can make a significant difference.',
    redFlags: [
      'Thoughts of suicide or self-harm',
      'Plan to hurt yourself',
      'Giving away possessions',
      'Saying goodbye to people'
    ],
    selfCareAdvice: 'Stay connected with others, maintain routine, exercise, avoid alcohol.',
    commonCauses: ['Chemical imbalance', 'Life events', 'Genetics', 'Medical conditions', 'Trauma'],
  },

  // EYE ISSUES
  {
    id: 'vision-problems',
    keywords: [
      'blurry vision', 'cant see', "can't see", 'vision problems',
      'eye pain', 'eye hurts', 'seeing spots', 'double vision'
    ],
    symptoms: ['Blurry vision', 'Vision changes', 'Eye pain'],
    primarySpecialty: 'Ophthalmology',
    secondarySpecialties: ['Optometry', 'Emergency Medicine', 'Neurology'],
    urgency: 'urgent',
    description: 'Vision changes should be evaluated promptly as they can indicate serious conditions.',
    redFlags: [
      'Sudden vision loss',
      'Flashes of light',
      'Curtain over vision',
      'Eye injury',
      'Severe eye pain'
    ],
    commonCauses: ['Refractive errors', 'Cataracts', 'Glaucoma', 'Retinal problems', 'Dry eyes'],
  },

  // JOINT/MUSCLE ISSUES
  {
    id: 'joint-pain',
    keywords: [
      'joint pain', 'arthritis', 'knee pain', 'hip pain', 'shoulder pain',
      'elbow pain', 'wrist pain', 'stiff joints', 'swollen joints'
    ],
    symptoms: ['Joint pain', 'Joint stiffness', 'Joint swelling'],
    primarySpecialty: 'Rheumatology',
    secondarySpecialties: ['Orthopedic Surgery', 'Family Medicine', 'Physical Medicine'],
    urgency: 'soon',
    description: 'Joint pain can be caused by arthritis, injury, or other conditions. A rheumatologist specializes in joint diseases.',
    redFlags: [
      'Joint looks deformed',
      'Cannot move joint',
      'Severe swelling',
      'Fever with joint pain',
      'Recent injury'
    ],
    selfCareAdvice: 'Rest the joint, apply ice, gentle stretching, over-the-counter anti-inflammatories.',
    commonCauses: ['Osteoarthritis', 'Rheumatoid arthritis', 'Injury', 'Gout', 'Bursitis'],
  },
  {
    id: 'back-pain',
    keywords: [
      'back pain', 'back hurts', 'lower back pain', 'upper back pain',
      'spine pain', 'backache', 'back ache'
    ],
    symptoms: ['Back pain', 'Lower back pain', 'Spine pain'],
    primarySpecialty: 'Orthopedic Surgery',
    secondarySpecialties: ['Physical Medicine', 'Neurology', 'Family Medicine', 'Pain Management'],
    urgency: 'soon',
    description: 'Most back pain improves with self-care. Persistent or severe pain should be evaluated.',
    redFlags: [
      'Numbness in legs',
      'Loss of bladder/bowel control',
      'Weakness in legs',
      'Pain after trauma',
      'Fever with back pain'
    ],
    selfCareAdvice: 'Stay active with gentle movement, apply ice or heat, over-the-counter pain relievers.',
    commonCauses: ['Muscle strain', 'Herniated disc', 'Arthritis', 'Poor posture', 'Sciatica'],
  },

  // WOMEN'S HEALTH
  {
    id: 'womens-health',
    keywords: [
      'period problems', 'irregular period', 'heavy period', 'pelvic pain',
      'pregnancy', 'pregnant', 'fertility', 'menopause', 'vaginal'
    ],
    symptoms: ['Menstrual issues', 'Pelvic pain', 'Pregnancy concerns'],
    primarySpecialty: 'Obstetrics & Gynecology',
    secondarySpecialties: ['Family Medicine', 'Endocrinology'],
    urgency: 'soon',
    description: 'An OB/GYN specializes in women\'s reproductive health and can address menstrual, fertility, and pregnancy concerns.',
    redFlags: [
      'Severe pelvic pain',
      'Heavy bleeding soaking pad/hour',
      'Bleeding during pregnancy',
      'Fever with pelvic symptoms'
    ],
    commonCauses: ['Hormonal imbalance', 'PCOS', 'Endometriosis', 'Fibroids', 'Pregnancy'],
  },

  // CHILDREN
  {
    id: 'child-health',
    keywords: [
      'child sick', 'kid sick', 'baby sick', 'toddler sick',
      'child fever', 'kid fever', 'baby fever', 'pediatric'
    ],
    symptoms: ['Child illness', 'Pediatric concerns'],
    primarySpecialty: 'Pediatrics',
    secondarySpecialties: ['Family Medicine', 'Emergency Medicine'],
    urgency: 'soon',
    description: 'Pediatricians specialize in children\'s health from infancy through adolescence.',
    redFlags: [
      'High fever in infant under 3 months',
      'Difficulty breathing',
      'Not waking up/very drowsy',
      'Rash that doesn\'t fade with pressure',
      'Refusing to drink'
    ],
    commonCauses: ['Viral infections', 'Ear infections', 'Colds', 'Stomach bugs'],
  },

  // ALLERGIES
  {
    id: 'allergies',
    keywords: [
      'allergies', 'allergic', 'allergy', 'sneezing', 'runny nose',
      'itchy eyes', 'hay fever', 'food allergy', 'allergic reaction'
    ],
    symptoms: ['Allergies', 'Sneezing', 'Runny nose', 'Itchy eyes'],
    primarySpecialty: 'Allergy & Immunology',
    secondarySpecialties: ['Family Medicine', 'Otolaryngology', 'Emergency Medicine'],
    urgency: 'soon',
    description: 'An allergist can identify your allergy triggers and develop a treatment plan.',
    redFlags: [
      'Difficulty breathing',
      'Swelling of throat/tongue',
      'Severe hives',
      'Dizziness/fainting',
      'Anaphylaxis'
    ],
    selfCareAdvice: 'Avoid known triggers, use over-the-counter antihistamines, keep windows closed during high pollen.',
    commonCauses: ['Pollen', 'Dust mites', 'Pet dander', 'Food allergies', 'Medications'],
  },

  // SLEEP ISSUES
  {
    id: 'sleep-problems',
    keywords: [
      'cant sleep', "can't sleep", 'insomnia', 'sleep problems',
      'snoring', 'sleep apnea', 'tired all the time', 'fatigue'
    ],
    symptoms: ['Insomnia', 'Sleep problems', 'Snoring', 'Fatigue'],
    primarySpecialty: 'Sleep Medicine',
    secondarySpecialties: ['Pulmonology', 'Neurology', 'Psychiatry', 'Family Medicine'],
    urgency: 'routine',
    description: 'Sleep disorders are treatable. A sleep specialist can conduct tests to diagnose conditions like sleep apnea.',
    redFlags: [
      'Gasping during sleep',
      'Stopping breathing during sleep',
      'Excessive daytime sleepiness affecting safety',
      'Falling asleep while driving'
    ],
    selfCareAdvice: 'Maintain consistent sleep schedule, avoid screens before bed, limit caffeine, create dark sleep environment.',
    commonCauses: ['Sleep apnea', 'Insomnia', 'Restless leg syndrome', 'Stress', 'Poor sleep habits'],
  },

  // DIABETES/ENDOCRINE
  {
    id: 'diabetes-symptoms',
    keywords: [
      'diabetes', 'blood sugar', 'high blood sugar', 'thirsty all the time',
      'frequent urination', 'blurry vision tired', 'diabetic'
    ],
    symptoms: ['Excessive thirst', 'Frequent urination', 'Fatigue', 'Blurry vision'],
    primarySpecialty: 'Endocrinology',
    secondarySpecialties: ['Family Medicine', 'Internal Medicine'],
    urgency: 'soon',
    description: 'These symptoms may indicate diabetes. An endocrinologist specializes in hormone-related conditions including diabetes.',
    redFlags: [
      'Very high blood sugar',
      'Confusion',
      'Fruity breath odor',
      'Nausea and vomiting',
      'Rapid breathing'
    ],
    commonCauses: ['Type 1 diabetes', 'Type 2 diabetes', 'Prediabetes'],
  },

  // EAR ISSUES
  {
    id: 'ear-problems',
    keywords: [
      'ear pain', 'ear ache', 'earache', 'cant hear', "can't hear",
      'hearing loss', 'ringing ears', 'tinnitus', 'ear infection'
    ],
    symptoms: ['Ear pain', 'Hearing loss', 'Ringing in ears'],
    primarySpecialty: 'Otolaryngology',
    secondarySpecialties: ['Family Medicine', 'Audiology'],
    urgency: 'soon',
    description: 'An ENT specialist (otolaryngologist) treats ear, nose, and throat conditions.',
    redFlags: [
      'Sudden hearing loss',
      'Drainage from ear',
      'Severe pain',
      'Dizziness with ear symptoms',
      'Hearing loss after injury'
    ],
    selfCareAdvice: 'Don\'t insert objects in ear, keep ear dry, over-the-counter pain relievers.',
    commonCauses: ['Ear infection', 'Earwax buildup', 'Swimmer\'s ear', 'Age-related hearing loss', 'Noise exposure'],
  },

  // URINARY ISSUES
  {
    id: 'urinary-problems',
    keywords: [
      'painful urination', 'burning pee', 'uti', 'urinary tract infection',
      'blood in urine', 'frequent urination', 'bladder problems', 'kidney pain'
    ],
    symptoms: ['Painful urination', 'Frequent urination', 'Blood in urine'],
    primarySpecialty: 'Urology',
    secondarySpecialties: ['Family Medicine', 'Internal Medicine', 'Nephrology'],
    urgency: 'soon',
    description: 'A urologist specializes in urinary tract conditions. UTIs need prompt treatment to prevent complications.',
    redFlags: [
      'Fever with urinary symptoms',
      'Severe back/side pain',
      'Blood in urine',
      'Unable to urinate',
      'Nausea and vomiting'
    ],
    selfCareAdvice: 'Drink plenty of water, urinate frequently, avoid irritants like caffeine.',
    commonCauses: ['UTI', 'Kidney stones', 'Enlarged prostate', 'Bladder infection', 'Interstitial cystitis'],
  },
];

/**
 * Search for matching symptoms
 * Returns matches sorted by relevance
 */
export function findMatchingSymptoms(query: string): SymptomMapping[] {
  const normalizedQuery = query.toLowerCase().trim();
  const queryWords = normalizedQuery.split(/\s+/);

  const scored = symptomMappings.map(mapping => {
    let score = 0;

    // Check exact keyword matches
    for (const keyword of mapping.keywords) {
      if (normalizedQuery.includes(keyword)) {
        score += 10; // High score for keyword match
      }
    }

    // Check individual word matches
    for (const word of queryWords) {
      if (word.length < 3) continue; // Skip short words

      for (const keyword of mapping.keywords) {
        if (keyword.includes(word)) {
          score += 3;
        }
      }

      for (const symptom of mapping.symptoms) {
        if (symptom.toLowerCase().includes(word)) {
          score += 2;
        }
      }

      // Check in description and causes
      if (mapping.description.toLowerCase().includes(word)) {
        score += 1;
      }

      for (const cause of mapping.commonCauses) {
        if (cause.toLowerCase().includes(word)) {
          score += 1;
        }
      }
    }

    return { mapping, score };
  });

  // Filter and sort by score
  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(s => s.mapping);
}

/**
 * Get specialty recommendations for a symptom query
 */
export function getSpecialtyRecommendations(query: string): {
  matches: SymptomMapping[];
  primarySpecialties: string[];
  urgencyLevel: 'emergency' | 'urgent' | 'soon' | 'routine';
  disclaimer: string;
} {
  const matches = findMatchingSymptoms(query);

  if (matches.length === 0) {
    return {
      matches: [],
      primarySpecialties: ['Family Medicine', 'Internal Medicine'],
      urgencyLevel: 'routine',
      disclaimer: 'We couldn\'t find a specific match. A Family Medicine or Internal Medicine doctor can help evaluate your symptoms.',
    };
  }

  // Get unique primary specialties from top matches
  const primarySpecialties = [...new Set(matches.slice(0, 3).map(m => m.primarySpecialty))];

  // Determine overall urgency (use most urgent from matches)
  const urgencyOrder = ['emergency', 'urgent', 'soon', 'routine'] as const;
  const urgencyLevel = matches.reduce((highest, m) => {
    const currentIndex = urgencyOrder.indexOf(m.urgency);
    const highestIndex = urgencyOrder.indexOf(highest);
    return currentIndex < highestIndex ? m.urgency : highest;
  }, 'routine' as typeof urgencyOrder[number]);

  const disclaimer = urgencyLevel === 'emergency'
    ? '⚠️ These symptoms may require immediate medical attention. If severe, call 911 or go to the nearest emergency room.'
    : 'This is for informational purposes only and not medical advice. Always consult a healthcare professional.';

  return {
    matches,
    primarySpecialties,
    urgencyLevel,
    disclaimer,
  };
}
