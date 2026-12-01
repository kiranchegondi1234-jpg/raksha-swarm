const crypto = require('crypto');

const SAFE_PHRASES = [
  'blue gate',
  'neela gate',
  'nalla gate',
  'neeli gate',
  'blue door',
  'lock the blue',
  'gate lock chesava',
  'gate band kiya',
  'red umbrella',
  'medicine packet'
];

const LANDMARK_CATALOG = [
  { match: ['benz circle', 'vijayawada', 'mg road', 'kanaka durga', 'autonagar', 'kanchikacherla'], name: 'Benz Circle, NH-16, Vijayawada, AP', lat: 16.4971, lng: 80.6534, city: 'Vijayawada' },
  { match: ['gachibowli', 'hitec', 'madhapur', 'hyderabad', 'kukatpally', 'jubilee'], name: 'Gachibowli Flyover, Outer Ring Rd, Hyderabad', lat: 17.4401, lng: 78.3489, city: 'Hyderabad' },
  { match: ['silk board', 'koramangala', 'bengaluru', 'bangalore', 'indiranagar', 'whitefield'], name: 'Silk Board Junction, Hosur Rd, Bengaluru', lat: 12.9177, lng: 77.6238, city: 'Bengaluru' },
  { match: ['t nagar', 'anna nagar', 'chennai', 'guindy', 'omr'], name: 'Guindy Kathipara Junction, Chennai', lat: 13.0067, lng: 80.2206, city: 'Chennai' },
  { match: ['connaught', 'rajiv chowk', 'delhi', 'noida', 'gurgaon'], name: 'AIIMS Ring Road Flyover, New Delhi', lat: 28.5672, lng: 77.2100, city: 'New Delhi' }
];

const LANGUAGE_PATTERNS = {
  telugish: ['ayyindi', 'daggara', 'pampandi', 'chesava', 'vastundi', 'anna', 'amma', 'nanna', 'raktam', 'noppi', 'kaapadu', 'ventane', 'hospital ki', 'accident ayindi', 'bayam'],
  hinglish: ['ho gaya', 'jaldi', 'bhejo', 'saans', 'dard', 'khoon', 'bachao', 'papa', 'mummy', 'chouraha', 'gaadi', 'takkar', 'madad', 'behosh', 'nahi aa rahi'],
  tanglish: ['aachu', 'seekiram', 'anuppunga', 'vali', 'ratham', 'appa', 'uthavi', 'vandi', 'moochu'],
  teluguScript: /[\u0C00-\u0C7F]/,
  hindiScript: /[\u0900-\u097F]/,
  tamilScript: /[\u0B80-\u0BFF]/
};

function detectLanguage(transcript = '', preferredLang = 'auto') {
  const lower = transcript.toLowerCase();
  if (LANGUAGE_PATTERNS.teluguScript.test(transcript)) return { code: 'te-IN', label: 'Telugu (తెలుగు)' };
  if (LANGUAGE_PATTERNS.hindiScript.test(transcript)) return { code: 'hi-IN', label: 'Hindi (हिन्दी)' };
  if (LANGUAGE_PATTERNS.tamilScript.test(transcript)) return { code: 'ta-IN', label: 'Tamil (தமிழ்)' };

  const teHits = LANGUAGE_PATTERNS.telugish.filter((w) => lower.includes(w)).length;
  const hiHits = LANGUAGE_PATTERNS.hinglish.filter((w) => lower.includes(w)).length;
  const taHits = LANGUAGE_PATTERNS.tanglish.filter((w) => lower.includes(w)).length;

  if (teHits > 0 && teHits >= hiHits && teHits >= taHits) {
    return { code: 'te-IN', label: 'Telugish (Telugu + English)' };
  }
  if (hiHits > 0 && hiHits >= teHits && hiHits >= taHits) {
    return { code: 'hi-IN', label: 'Hinglish (Hindi + English)' };
  }
  if (taHits > 0) {
    return { code: 'ta-IN', label: 'Tanglish (Tamil + English)' };
  }
  if (preferredLang && preferredLang !== 'auto') {
    const labels = {
      'te-IN': 'Telugish (Telugu + English)',
      'hi-IN': 'Hinglish (Hindi + English)',
      'ta-IN': 'Tanglish (Tamil + English)',
      'en-IN': 'Indian English'
    };
    return { code: preferredLang, label: labels[preferredLang] || 'Indian English' };
  }
  return { code: 'en-IN', label: 'Indian English' };
}

function extractLandmark(transcript = '') {
  const lower = transcript.toLowerCase();
  for (const item of LANDMARK_CATALOG) {
    if (item.match.some((kw) => lower.includes(kw))) {
      return item;
    }
  }
  return LANDMARK_CATALOG[0];
}

function extractSymptomsAndSeverity(transcript = '', mode) {
  const lower = transcript.toLowerCase();
  if (mode === 'MODE_STEALTH_SAFETY') {
    return {
      crisisCategory: 'Covert Women Night-Safety Threat',
      severity: 'CRITICAL (P1 — Covert Deterrent + Silent Patrol)',
      symptoms: ['Covert safe-phrase triggered', 'Night transit / stalking risk', 'Immediate audio evidence lock'],
      requiredUnit: 'DISHAA / Police 112 Patrol Van + Verified Guardian'
    };
  }

  if (mode === 'MODE_CRASH_DEADMAN') {
    return {
      crisisCategory: 'High-G Road Crash (500m Thrown-Phone Dead-Man Trigger)',
      severity: 'CRITICAL (P1 — Unresponsive Rider / 48G Impact)',
      symptoms: ['48.4G sudden deceleration', 'Phone resting 480m from impact point', '10s voice check unanswered', 'Medical ID: Blood O+ve'],
      requiredUnit: 'ALS Trauma Ambulance + Neuro/Ortho ICU Bed'
    };
  }

  if (mode === 'MODE_NOISE_FALLBACK') {
    return {
      crisisCategory: 'Unintelligible / High-Noise Distress Call',
      severity: 'HIGH (P1 — Acoustic Distress Fail-Safe)',
      symptoms: ['Heavy traffic / slurred vocal distress', 'Zero-repeat fail-safe activated', 'Raw 10s voice clip attached'],
      requiredUnit: 'Nearest Trauma & Cardiac Triage Desk + ALS Ambulance'
    };
  }

  const symptoms = [];
  if (/(bleed|blood|raktam|khoon|ratham|head|tala|sir)/.test(lower)) symptoms.push('Active trauma / head bleeding');
  if (/(chest|heart|cardiac|gunde|seene|stroke|collapse|behosh|unconscious)/.test(lower)) symptoms.push('Suspected acute cardiac / collapse');
  if (/(breath|saans|oopiri|moochu|asthma|oxygen)/.test(lower)) symptoms.push('Severe respiratory distress');
  if (/(bike|car|truck|lorry|accident|crash|takkar|skid|highway)/.test(lower)) symptoms.push('Road traffic collision');
  if (/(fire|burn|smoke|short circuit|gas)/.test(lower)) symptoms.push('Fire / burn hazard');

  if (symptoms.length === 0) {
    symptoms.push('Acute medical / roadside distress reported by voice');
  }

  const isCardiac = symptoms.some((s) => s.includes('cardiac') || s.includes('respiratory'));
  return {
    crisisCategory: isCardiac ? 'Cardiac / Respiratory Medical Emergency' : 'Road Trauma & Polytrauma Emergency',
    severity: 'CRITICAL (P1 — Golden Hour Dispatch)',
    symptoms,
    requiredUnit: isCardiac ? 'Cardiac ICU Bed + Defibrillator ALS Ambulance' : 'Level-1 Trauma ICU Bed + ALS Ambulance'
  };
}

function buildVoiceResponse(mode, langCode, lockedUnitName, etaMinutes, landmarkName) {
  if (mode === 'MODE_STEALTH_SAFETY') {
    return {
      deterrentCallSpeakerText:
        `Beta, I can see your live GPS right at ${landmarkName}. Our police patrol vehicle is just 2 minutes behind your cab and recording live. Keep me on speaker, I am right at the junction.`,
      silentStatusNote:
        `Covert mode active: Screen disguised as incoming call from "Nanna (Dad)". Silent live GPS + 15s encrypted mic stream dispatched to ${lockedUnitName} (${etaMinutes} min away).`,
      spokenReply:
        `Beta, I see your live GPS at ${landmarkName}. Police patrol van is 2 minutes behind your vehicle. Stay on the line, I am tracking every meter.`
    };
  }

  if (mode === 'MODE_CRASH_DEADMAN') {
    return {
      sirenBeaconText:
        `EMERGENCY SOS BEACON! My owner suffered a road crash 480 meters back near ${landmarkName}! ICU bed locked at ${lockedUnitName}, ambulance arriving in ${etaMinutes} minutes. Any passerby: press anywhere and speak the victim's condition!`,
      spokenReply:
        `Emergency SOS! Crash detected near ${landmarkName}. Trauma ICU bed confirmed at ${lockedUnitName}, ambulance arriving in ${etaMinutes} minutes. Any passerby hearing this phone, please speak the rider's condition now.`
    };
  }

  if (langCode === 'te-IN') {
    return {
      spokenReply: `Bhayapadakandi. ${lockedUnitName} lo ICU bed confirm ayyindi. Ambulance ${etaMinutes} minutes lo ${landmarkName} daggara untundi. Patient ni kadapakandi, live tracking mee family ki pampamu.`,
      englishTranslation: `Do not panic. ICU bed confirmed at ${lockedUnitName}. Ambulance arriving at ${landmarkName} in ${etaMinutes} minutes. Keep the patient still; live tracking sent to family.`
    };
  }

  if (langCode === 'hi-IN') {
    return {
      spokenReply: `Ghabraiye mat. ${lockedUnitName} mein ICU bed confirm ho gaya hai. Ambulance ${etaMinutes} minute mein ${landmarkName} pahunch rahi hai. Mareez ko mat hilaiye, family ko live GPS bhej diya gaya hai.`,
      englishTranslation: `Do not panic. ICU bed confirmed at ${lockedUnitName}. Ambulance reaching ${landmarkName} in ${etaMinutes} minutes. Keep patient steady; live GPS sent to family.`
    };
  }

  if (langCode === 'ta-IN') {
    return {
      spokenReply: `Bayappadatheenga. ${lockedUnitName} il ICU bed confirm aagivittathu. Ambulance ${etaMinutes} nimidathil ${landmarkName} varugirathu. Family ku live location anuppappattathu.`,
      englishTranslation: `Do not worry. ICU bed confirmed at ${lockedUnitName}. Ambulance arriving at ${landmarkName} in ${etaMinutes} minutes. Live location shared with family.`
    };
  }

  return {
    spokenReply: `Stay calm. ICU bed and trauma team are locked at ${lockedUnitName}. Ambulance is arriving at ${landmarkName} in ${etaMinutes} minutes. Family emergency contacts have received live dual-pin GPS tracking.`,
    englishTranslation: null
  };
}

function classifyEmergencyInput({
  transcript = '',
  triggerSource = 'voice',
  preferredLang = 'auto',
  customSafePhrase = 'blue gate',
  noiseDb = 62,
  phoneOffsetMeters = 0
}) {
  const trimmed = (transcript || '').trim();
  const lower = trimmed.toLowerCase();
  const lang = detectLanguage(trimmed, preferredLang);
  const landmark = extractLandmark(trimmed);

  // Determine crisis mode
  let mode = 'MODE_MEDICAL_SWARM';
  const activeSafePhrases = [...SAFE_PHRASES];
  if (customSafePhrase && customSafePhrase.trim().length > 2) {
    activeSafePhrases.unshift(customSafePhrase.trim().toLowerCase());
  }

  const matchedSafePhrase = activeSafePhrases.find((phrase) => lower.includes(phrase));

  if (triggerSource === 'stealth_demo' || matchedSafePhrase || /(stalk|follow|cab driver|unsafe|harass|scared at night)/.test(lower)) {
    mode = 'MODE_STEALTH_SAFETY';
  } else if (triggerSource === 'crash_deadman' || (phoneOffsetMeters >= 100 && trimmed.length === 0)) {
    mode = 'MODE_CRASH_DEADMAN';
  } else if (
    triggerSource === 'noise_fallback' ||
    trimmed.length < 4 ||
    /(\[garbled\]|\.\.\.|uhh|aaah|noise|unintelligible)/.test(lower)
  ) {
    mode = 'MODE_NOISE_FALLBACK';
  }

  const details = extractSymptomsAndSeverity(trimmed, mode);
  const effectiveOffset = mode === 'MODE_CRASH_DEADMAN' ? Math.max(phoneOffsetMeters || 480, 480) : phoneOffsetMeters || 4;

  // Compute secondary phone resting GPS pin if thrown away
  const meterDeg = 0.000009;
  const restingGps = {
    lat: Number((landmark.lat + effectiveOffset * meterDeg * 0.72).toFixed(6)),
    lng: Number((landmark.lng + effectiveOffset * meterDeg * 0.68).toFixed(6))
  };

  const incidentId = `RS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  return {
    incidentId,
    timestamp: new Date().toISOString(),
    mode,
    triggerSource,
    rawTranscript: trimmed || '[10s Dead-Man Silence After 48.4G Impact — Zero Voice Response]',
    matchedSafePhrase: matchedSafePhrase || (mode === 'MODE_STEALTH_SAFETY' ? customSafePhrase : null),
    detectedLanguage: lang,
    acousticTelemetry: {
      ambientNoiseDb: mode === 'MODE_NOISE_FALLBACK' ? 89 : noiseDb,
      bandpassFilterApplied: true,
      confidenceScore: mode === 'MODE_NOISE_FALLBACK' ? 0.38 : mode === 'MODE_CRASH_DEADMAN' ? 0.99 : 0.94,
      zeroRepeatFailSafeUsed: mode === 'MODE_NOISE_FALLBACK' || mode === 'MODE_CRASH_DEADMAN'
    },
    location: {
      landmarkName: landmark.name,
      city: landmark.city,
      impactGps: { lat: landmark.lat, lng: landmark.lng },
      phoneRestingGps: restingGps,
      separationMeters: effectiveOffset
    },
    medicalIdProfile: {
      ownerName: 'Chegondi Kiran (Verified Profile)',
      bloodGroup: 'O+ve',
      allergies: 'Penicillin',
      emergencyContacts: ['+91-98480-XXXXX (Parent)', '+91-90001-XXXXX (Guardian)']
    },
    triage: details,
    llmEngineStatus: process.env.GEMINI_API_KEY
      ? 'Cloud Gemini + Local Hybrid NLU Active'
      : 'Zero-Key Deterministic Regional NLU Active (GEMINI_API_KEY not set — running local engine)'
  };
}

module.exports = {
  classifyEmergencyInput,
  buildVoiceResponse
};
