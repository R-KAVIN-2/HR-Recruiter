const { DISCLAIMER } = require('./ai');

const ESI_1_TRIGGERS = [
  /cardiac arrest|unresponsive|unconscious|apneic|agonal/i,
  /severe anaphylaxis|anaphylactic shock/i,
  /active.?crying.?hemorrhage/i,
  /major.?blunt.?trauma|multi.?organ|code\s+blue/i,
  /ongoing.?seizure|status\s+epilepticus/i,
  /severe.?respiratory.?distress|respiratory.?failure/i
];

const ESI_2_TRIGGERS = [
  /chest pain|retrosternal|angina/i,
  /difficulty breathing|severe.?dyspnea|breathless/i,
  /stroke|facial droop|hemiparesis|difficulty speaking|afasia/i,
  /active.?bleeding|hematemesis|melena|hemoptysis/i,
  /poisoning|overdose|ingestion/i,
  /altered.?mental.?status|confused|lethargy/i,
  /severe.?abdominal.?pain|acute.?abdomen/i,
  /severe.?pain|worst.?pain|10\/10|9\/10|8\/10/i,
  /trauma|fall\s+from|motor.?vehicle|pelvic.?fracture/i
];

const VITALS_RULES = [
  { test: (v) => v.hr >= 130 || v.hr <= 40, add: 22, esi: 1 },
  { test: (v) => v.rr >= 30 || v.rr <= 8, add: 20, esi: 1 },
  { test: (v) => v.spo2 <= 88, add: 25, esi: 1 },
  { test: (v) => v.sbp <= 85, add: 22, esi: 1 },
  { test: (v) => v.temp >= 41 || v.temp <= 35, add: 14, esi: 2 },
  { test: (v) => v.hr >= 100 && v.hr < 130, add: 7 },
  { test: (v) => v.rr >= 21 && v.rr < 30, add: 6 },
  { test: (v) => v.spo2 >= 89 && v.spo2 <= 93, add: 12, esi: 2 },
  { test: (v) => v.sbp > 85 && v.sbp <= 100, add: 8 },
  { test: (v) => v.temp >= 39.5 || v.temp <= 36, add: 6 },
  { test: (v) => v.dbp <= 55, add: 5 }
];

const CONDITION_WEIGHTS = {
  diabetes: 6,
  hypertension: 5,
  asthma: 5,
  copd: 7,
  'chronic obstructive': 7,
  'heart failure': 8,
  'ischemic heart disease': 7,
  'coronary': 5,
  renal: 7,
  cirrhosis: 7,
  cancer: 8,
  hiv: 6,
  pregnancy: 6,
  immunocompromised: 7,
  epilepsy: 4,
  anemia: 3
};

const BED_MAP = {
  1: 'ICU',
  2: 'ICU or Telemetry',
  3: 'Telemetry or Med-Surg',
  4: 'Med-Surg or Observation',
  5: 'Observation / ED discharge'
};

function ageBand(age) {
  if (age == null) return 0;
  if (age < 1) return 9;
  if (age <= 12) return 2;
  if (age >= 70) return 8;
  if (age >= 55) return 3;
  return 0;
}

function bandLabel(score, esi) {
  if (esi === 1) return 'Resuscitation';
  if (esi === 2) return 'Emergent';
  if (esi === 3) return 'Urgent';
  if (esi === 4) return 'Less urgent';
  return 'Non-urgent';
}

function evaluate({ chiefComplaint = '', vitals = {}, age, conditions = '', arrivalTime }) {
  const v = {
    hr: Number(vitals.hr) || 0,
    rr: Number(vitals.rr) || 0,
    spo2: Number(vitals.spo2) || 0,
    sbp: Number(vitals.sbp) || 0,
    dbp: Number(vitals.dbp) || 0,
    temp: Number(vitals.temp) || 0
  };
  const complaint = chiefComplaint || '';
  const lower = complaint.toLowerCase();

  let esi = 3;
  let score = 55;

  if (ESI_1_TRIGGERS.some((r) => r.test(lower)) || VITALS_RULES.some((r) => r.test(v) && r.esi === 1)) {
    esi = 1;
    score = 98;
  } else if (ESI_2_TRIGGERS.some((r) => r.test(lower)) || VITALS_RULES.some((r) => r.test(v) && r.esi === 2)) {
    esi = 2;
    score = 90;
  } else {
    let added = 0;
    for (const rule of VITALS_RULES) {
      if (rule.test(v)) added += rule.add;
    }
    added += ageBand(age);
    const condLower = (conditions || '').toLowerCase();
    for (const [cond, w] of Object.entries(CONDITION_WEIGHTS)) {
      if (condLower.includes(cond)) added += w;
    }
    const painMatch = lower.match(/(\d{1,2})\s*\/\s*10/);
    if (painMatch) {
      const p = Number(painMatch[1]);
      added += p >= 7 ? 10 : p >= 4 ? 6 : 2;
    }
    // mild complaint adjustments
    if (/minor|rash|sore throat|cough|mild|refill|vaccination/.test(lower)) added -= 18;
    if (/follow.?up|review|dressing|routine|prescription refill/.test(lower)) added -= 25;

    score = 55 + added;
    score = Math.max(10, Math.min(89, score));
    if (score >= 75) esi = 3;
    if (score > 60 && score < 75) esi = 3;
    if (score <= 45) esi = 4;
    if (score <= 28) esi = 5;
  }

  // bed recommendation refinement
  let bedRecommendation = BED_MAP[esi];
  if (esi === 2) {
    if (/chest|angina|breath|respira|heart|dyspnea|palpitation/i.test(lower)) {
      bedRecommendation = 'ICU';
    } else if (/stroke|facial|hemiparesis|speech|neuro|seizure/i.test(lower)) {
      bedRecommendation = 'ICU';
    } else {
      bedRecommendation = 'Telemetry';
    }
  }

  return {
    priorityScore: Math.round(score),
    esiLevel: esi,
    band: bandLabel(score, esi),
    bedRecommendation,
    markers: {
      ageBand: ageBand(age),
      vitalAbnormalities: VITALS_RULES.filter((r) => r.test(v)).length,
      majorRiskFactors: ESI_2_TRIGGERS.some((r) => r.test(lower)),
      lifeThreatening: esi === 1
    }
  };
}

function orderQueue(encounters) {
  return [...encounters].sort((a, b) => {
    if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
  });
}

function waitingMinutes(createdAt) {
  const diff = (new Date() - new Date(createdAt)) / 60000;
  return Math.max(0, Math.round(diff));
}

module.exports = { evaluate, orderQueue, waitingMinutes, DISCLAIMER };