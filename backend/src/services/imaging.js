const { DISCLAIMER } = require('./ai');

const FINDING_RULES = [
  {
    id: 'TENSION_PTX',
    name: 'Tension pneumothorax',
    keywords: ['tension pneumothorax', 'mediastinal shift', 'tension ptx'],
    severity: 'critical',
    base: 0.97,
    body: ['Chest', 'Thorax'],
    modality: ['CT', 'XRAY']
  },
  {
    id: 'PTX',
    name: 'Pneumothorax',
    keywords: ['pneumothorax', 'ptx', 'lung collapse', 'air in the pleural', 'pleural air', 'pneumothoraces'],
    severity: 'critical',
    base: 0.93,
    body: ['Chest', 'Thorax'],
    modality: ['CT', 'XRAY']
  },
  {
    id: 'ICH',
    name: 'Intracranial hemorrhage',
    keywords: ['intracranial hemorrhage', 'subarachnoid hemorrhage', 'intraparenchymal hemorrhage', 'epidural hematoma', 'subdural hematoma', 'ich ', 'cerebral bleed', 'intracerebral'],
    severity: 'critical',
    base: 0.95,
    body: ['Head', 'Brain'],
    modality: ['CT', 'MRI']
  },
  {
    id: 'AORTIC_DISSECTION',
    name: 'Aortic dissection',
    keywords: ['aortic dissection', 'intimal flap', 'aortic flap', 'dissection of the aorta'],
    severity: 'critical',
    base: 0.96,
    body: ['Chest', 'Thorax', 'Abdomen'],
    modality: ['CT', 'MRI']
  },
  {
    id: 'PE',
    name: 'Pulmonary embolism',
    keywords: ['pulmonary embolism', 'filling defect', 'intraluminal thrombus', 'embolus', 'pe in', 'saddle embolus'],
    severity: 'high',
    base: 0.9,
    body: ['Chest', 'Thorax'],
    modality: ['CT']
  },
  {
    id: 'ACUTE_FRACTURE',
    name: 'Acute fracture',
    keywords: ['acute fracture', 'displaced fracture', 'comminuted fracture', 'fracture of', 'fractured', 'complete fracture', 'nonunion', 'pathologic fracture'],
    severity: 'high',
    base: 0.88,
    body: ['*'],
    modality: ['XRAY', 'CT', 'MRI']
  },
  {
    id: 'BOWEL_OBSTRUCTION',
    name: 'Bowel obstruction',
    keywords: ['bowel obstruction', 'intestinal obstruction', 'small bowel obstruction', 'dilated bowel', 'air-fluid levels', 'air fluid levels', 'transition point'],
    severity: 'high',
    base: 0.86,
    body: ['Abdomen'],
    modality: ['CT', 'XRAY']
  },
  {
    id: 'PNEUMONIA',
    name: 'Pneumonia / consolidation',
    keywords: ['consolidation', 'air bronchogram', 'patchy opacity', 'pneumonic', 'lobar opacity'],
    severity: 'moderate',
    base: 0.84,
    body: ['Chest', 'Thorax'],
    modality: ['CT', 'XRAY']
  },
  {
    id: 'PLEURAL_EFFUSION',
    name: 'Pleural effusion',
    keywords: ['pleural effusion', 'blunted costophrenic angle', 'fluid in the pleural', 'lamellar effusion'],
    severity: 'moderate',
    base: 0.81,
    body: ['Chest', 'Thorax'],
    modality: ['CT', 'XRAY', 'US']
  },
  {
    id: 'PNEUMOPERITONEUM',
    name: 'Pneumoperitoneum',
    keywords: ['pneumoperitoneum', 'free air', 'free intraperitoneal', 'intraperitoneal air'],
    severity: 'high',
    base: 0.87,
    body: ['Abdomen'],
    modality: ['CT', 'XRAY']
  },
  {
    id: 'SUBCUTANEOUS_EMPHYSEMA',
    name: 'Subcutaneous emphysema',
    keywords: ['subcutaneous emphysema', 'gas in the soft tissue', 'crepitus'],
    severity: 'moderate',
    base: 0.78,
    body: ['Chest', 'Neck', 'Thorax'],
    modality: ['CT', 'XRAY']
  },
  {
    id: 'ACUTE_CHOLECYSTITIS',
    name: 'Acute cholecystitis',
    keywords: ['cholecystitis', 'thickened gallbladder wall', 'pericholecystic fluid', 'gallstones', 'gb wall'],
    severity: 'moderate',
    base: 0.79,
    body: ['Abdomen'],
    modality: ['US', 'CT']
  },
  {
    id: 'PERFORATION',
    name: 'Perforated viscus',
    keywords: ['perforation', 'perforated'],
    severity: 'high',
    base: 0.83,
    body: ['Abdomen', 'Chest'],
    modality: ['CT']
  }
];

const MODALITIES = ['CT', 'XRAY', 'MRI', 'US', 'PET', 'NUCLEAR'];

// Deterministic pseudo-random box from a seed so the same input yields stable output
function boxFor(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = (min, max) => min + ((h = Math.imul(h ^ (h >>> 13), 1376312589) >>> 0) % 1) * (max - min);
  const x = Math.round(rand(0.08, 0.5) * 100) / 100;
  const y = Math.round(rand(0.08, 0.5) * 100) / 100;
  const w = Math.round(rand(0.13, 0.42) * 100) / 100;
  const hB = Math.round(rand(0.13, 0.42) * 100) / 100;
  return { x: Math.min(x, 1 - w), y: Math.min(y, 1 - hB), w, h: hB };
}

function preScreen({ reportText, modality = '', bodyPart = '', metadata = {} }) {
  if (!reportText || !reportText.trim()) {
    throw new Error('reportText is required');
  }
  const text = reportText;
  const lower = text.toLowerCase();
  const modalityNorm = (modality || '').toUpperCase();
  const bodyNorm = (bodyPart || '').toLowerCase();

  const matched = [];
  FINDING_RULES.forEach((rule, idx) => {
    let hits = 0;
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) hits += 1;
    }
    if (hits === 0) return;

    // Negation guard: skip keyword if negated within 8 words before it
    const contexts = rule.keywords.filter((kw) => lower.includes(kw));
    const negated = contexts.some((kw) => {
      const idxPos = lower.indexOf(kw);
      const before = lower.slice(Math.max(0, idxPos - 48), idxPos);
      return /(no|not|without|absent|no evidence of|no sign of|negative for|clears? of|unremarkable)\s+\w{0,6}\s*$/.test(before);
    });
    if (negated) return;

    let probability = rule.base + (hits - 1) * 0.02;
    if (rule.body.includes('*') || rule.body.includes(bodyPart) || rule.body.some((b) => bodyNorm.includes(b.toLowerCase()))) {
      probability += 0.02;
    }
    if (rule.modality.includes(modalityNorm)) probability += 0.02;
    probability = Math.min(probability, 0.99);
    probability = Math.max(probability, 0.55);

    matched.push({
      findingId: rule.id,
      name: rule.name,
      severity: rule.severity,
      probability: Math.round(probability * 100) / 100,
      boundingBox: boxFor(rule.id + text.slice(0, 24)),
      evidence: rule.keywords.filter((kw) => lower.includes(kw)).slice(0, 3)
    });
  });

  const severityRank = { low: 0, moderate: 1, high: 2, critical: 3 };
  let overall = 'low';
  matched.forEach((m) => {
    if (severityRank[m.severity] > severityRank[overall]) overall = m.severity;
  });

  const escalated = overall === 'critical' || overall === 'high';
  let priorityEscalation = null;
  if (overall === 'critical') {
    priorityEscalation = 'IMMEDIATE physician review required. Rapid response triggered.';
  } else if (overall === 'high') {
    priorityEscalation = 'Prioritized physician review. Escalation advised within 30 minutes.';
  }

  if (matched.length === 0) {
    matched.push({
      findingId: 'NO_FINDING',
      name: 'No urgent abnormality detected',
      severity: 'low',
      probability: 0.21,
      boundingBox: null,
      evidence: ['No keywords for critical imaging findings matched in report text.']
    });
  }

  return {
    findings: matched.sort((a, b) => severityRank[b.severity] - severityRank[a.severity] || b.probability - a.probability),
    overall: {
      severity: overall,
      escalated,
      priorityEscalation
    },
    heatmap: matched.filter((m) => m.boundingBox),
    metadata: {
      modality: modalityNorm || 'Unknown',
      bodyPart: bodyPart || 'Unknown',
      examinedAt: new Date().toISOString(),
      triageAssistant: true,
      diagnosticAuthority: 'Requires licensed radiologist confirmation.',
      disclaimer: DISCLAIMER
    }
  };
}

module.exports = { preScreen, MODALITIES, FINDING_RULES };