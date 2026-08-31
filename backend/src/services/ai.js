const crypto = require('crypto');

const DISCLAIMER =
  'AI-generated output for clinical decision support. Requires licensed provider verification prior to clinical execution or billing submission.';

const MEDICATIONS = [
  { name: 'Metformin', rx: /metformin|glucophage/i },
  { name: 'Amlodipine', rx: /amlodipine|norvasc/i },
  { name: 'Metoprolol', rx: /metoprolol|lopressor/i },
  { name: 'Lisinopril', rx: /lisinopril|prinivil/i },
  { name: 'Atorvastatin', rx: /atorvastatin|lipitor/i },
  { name: 'Warfarin', rx: /warfarin|coumadin/i },
  { name: 'Insulin', rx: /insulin(\s+\w*)?/i },
  { name: 'Aspirin', rx: /aspirin|ecotrin/i },
  { name: 'Clopidogrel', rx: /clopidogrel|plavix/i },
  { name: 'Paracetamol', rx: /paracetamol|acetaminophen|tylenol/i },
  { name: 'Amoxicillin', rx: /amoxicillin|amoxil/i },
  { name: 'Azithromycin', rx: /azithromycin|zithromax/i },
  { name: 'Prednisone', rx: /prednisone|deltasone/i },
  { name: 'Salbutamol', rx: /salbutamol|albuterol|ventolin/i },
  { name: 'Furosemide', rx: /furosemide|lasix/i },
  { name: 'Omeprazole', rx: /omeprazole|prilosec/i },
  { name: 'Sertraline', rx: /sertraline|zoloft/i },
  { name: 'Levothyroxine', rx: /levothyroxine|synthroid/i },
  { name: 'Ciprofloxacin', rx: /ciprofloxacin|cipro/i }
];

const CHRONIC_CONDITIONS = [
  'diabetes',
  'hypertension',
  'asthma',
  'copd',
  'chronic obstructive',
  'hypothyroidism',
  'epilepsy',
  'hiv',
  't.b.',
  'tuberculosis',
  'ischemic heart disease',
  'coronary',
  'heart failure',
  'renal failure',
  'cirrhosis',
  'cancer',
  'anemia',
  'arthritis',
  'depression'
];

const ALLERGY_MARKERS = [
  'allergic',
  'allergy',
  'anaphylaxis',
  'hypersensitivity',
  'penicillin allergy',
  'drug allergy'
];

const ACTIONS = [
  { keyword: /admit\b/i, action: 'Inpatient admission' },
  { keyword: /monitor\b/i, action: 'Serial monitoring of vitals/labs' },
  { keyword: /icu|intensive care/i, action: 'Consider ICU-level care' },
  { keyword: /telemetry/i, action: 'Cardiac telemetry monitoring' },
  { keyword: /consult\b/i, action: 'Specialist consultation' },
  { keyword: /refer\b/i, action: 'Specialist referral' },
  { keyword: /ct scan|c.t.\s*scan|ct\b/i, action: 'Cross-sectional imaging (CT)' },
  { keyword: /mri\b/i, action: 'MRI study' },
  { keyword: /antibiotic/i, action: 'Antibiotic therapy' },
  { keyword: /iv fluids/i, action: 'IV fluid resuscitation' },
  { keyword: /surgery|operative/i, action: 'Surgical evaluation' },
  { keyword: /discharge/i, action: 'Discharge planning' },
  { keyword: /follow.?up/i, action: 'Outpatient follow-up' },
  { keyword: /oxygen/i, action: 'Oxygen supplementation' },
  { keyword: /biopsy/i, action: 'Tissue biopsy' }
];

const ABNORMAL_LAB = [
  /elevated\s+(wbc|white|crp|cot|troponin|creatinine|b\.glucose|glucose|lactate|bilirubin|lfts?)/i,
  /low\s+(hb|hemoglobin|platelets?|sodium|potassium|glucose)/i,
  /raised\s+(lactate|troponin|d-dimer|crp)/i,
  /positive\s+(blood\s+culture|culture)/i,
  /k\+\s*\d+\.\d+.*(high|low)/i,
  /creatinine\s*\d+\.\d+/i,
  /bnp\s*\d+/i,
  /troponin\s*(positive|elevated|0\.\d+)/i
];

function splitSentences(text) {
  return (text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function unique(list) {
  return [...new Set(list.map((x) => String(x).toLowerCase()))];
}

function findMedications(text) {
  return MEDICATIONS.filter((m) => m.rx.test(text)).map((m) => m.name);
}

function findCriticalAlerts(text) {
  const alerts = [];
  if (ALLERGY_MARKERS.some((m) => text.toLowerCase().includes(m))) {
    const mobs = findMedications(text);
    alerts.push(
      mobs.length > 0
        ? `Documented allergy/hypersensitivity (relevant meds in note: ${mobs.join(', ')})`
        : 'Documented allergy/hypersensitivity reaction'
    );
  }
  for (const lab of ABNORMAL_LAB) {
    if (lab.test(text)) alerts.push(`Abnormal laboratory result flagged: ${lab.source}`);
  }
  if (/septic|sepsis|shock|hemorrhage|bleeding|stroke|cerebral\s+event|cardiac\s+arrest/i.test(text)) {
    alerts.push('High-acuity clinical condition mentioned');
  }
  if (/stop|discontinue|contraindicated|cancel/i.test(text)) {
    alerts.push('Medication hold/discontinuation directive present');
  }
  return unique(alerts);
}

function findSuggestedActions(text, alerts) {
  const actions = [];
  for (const a of ACTIONS) {
    if (a.keyword.test(text) && !actions.includes(a.action)) actions.push(a.action);
  }
  if (alerts.some((a) => /allergy/i.test(a))) actions.unshift('Verify allergy status before prescribing');
  if (alerts.some((a) => /abnormal/i.test(a))) actions.unshift('Repeat/review flagged laboratory values');
  if (/respiratory|breathless|dyspnea|spo2/i.test(text)) actions.push('Assess respiratory status and oxygenation');
  return unique(actions);
}

function summarize(text) {
  if (!text || !text.trim()) {
    throw new Error('clinical_text is required');
  }
  const sentences = splitSentences(text);
  const lower = text.toLowerCase();

  let chiefComplaint = '';
  const ccMatch = text.match(
    /(?:chief|presenting|primary)\s+(?:complaint|concern)\s*[:=-]?\s*([^.\n]+)/i
  );
  if (ccMatch) {
    chiefComplaint = ccMatch[1].trim();
  } else {
    chiefComplaint =
      sentences.find((s) =>
        /(complains? of|presented? with|c\/o|pain|dyspnea|fever|vomiting|diarrhea|bleeding|syncope|dizziness)/i.test(s)
      ) || sentences[0] || 'Not stated';
  }

  const relevantHistory = sentences.filter((s) =>
    /(history|h\/o|previously|past\s+|prior\s+|diagnosed\s+with|suffers\s+from|has\s|known\s+case|on\s+medication)/i.test(s) ||
    CHRONIC_CONDITIONS.some((c) => s.toLowerCase().includes(c))
  );
  const chrons = CHRONIC_CONDITIONS.filter((c) => lower.includes(c));
  if (chrons.length && !relevantHistory.length) {
    relevantHistory.push(`Comorbidities noted: ${chrons.join(', ')}.`);
  }

  const keyFindings = sentences.filter((s) =>
    /(reveal(ed|s)?|noted|shows?\b|demonstrat|exam|auscult|palpat|cxr|imaging|ecg|lab(?:s)?\b|result|vitals|vs[:=]|elevated|within\s+normal|normal limits|abnormal|positive\s+for|negative\s+for|wbc|hb\b|hemoglobin|platelets|b\.glucose|bp\s*\d|hr\s*\d|rr\s*\d|spo2|temperature|temp\s*\d)/i.test(s)
  );
  if (!keyFindings.length) {
    keyFindings.push('No explicit objective findings documented in the provided text.');
  }

  const activeMedications = findMedications(text);
  const criticalAlerts = findCriticalAlerts(text);
  const suggestedNextActions = findSuggestedActions(text, criticalAlerts);

  const summaryLines = [];
  summaryLines.push(`Chief complaint: ${chiefComplaint}.`);
  if (relevantHistory.length) {
    summaryLines.push(`History: ${relevantHistory.slice(0, 3).join(' ')}`);
  }
  if (keyFindings.length) {
    summaryLines.push(`Findings: ${keyFindings.slice(0, 3).join(' ')}`);
  }
  if (activeMedications.length) {
    summaryLines.push(`Medications: ${activeMedications.join(', ')}.`);
  }
  if (criticalAlerts.length) {
    summaryLines.push(`CRITICAL: ${criticalAlerts.slice(0, 3).join(' | ')}.`);
  }
  if (suggestedNextActions.length) {
    summaryLines.push(`Suggested next: ${suggestedNextActions.slice(0, 3).join('; ')}.`);
  }

  const trimmed = [];
  let wordCount = 0;
  for (const line of summaryLines) {
    const words = line.split(/\s+/).length;
    if (wordCount + words > 150) break;
    trimmed.push(line);
    wordCount += words;
  }
  if (trimmed.length === 0) trimmed.push('Insufficient clinical detail to generate a summary.');

  return {
    'Chief Complaint': chiefComplaint,
    'Relevant History': relevantHistory.slice(0, 5),
    'Key Findings': keyFindings.slice(0, 5),
    'Active Medications': activeMedications,
    'Critical Alerts': criticalAlerts,
    'Suggested Next Actions': suggestedNextActions.slice(0, 5),
    Summary: trimmed,
    wordCount,
    metadata: {
      disclaimer: DISCLAIMER,
      engine: 'aegishealth-summarizer',
      generatedAt: new Date().toISOString()
    }
  };
}

function randomHex(len) {
  return crypto.randomBytes(len).toString('hex');
}

module.exports = { summarize, DISCLAIMER, findMedications, randomHex };