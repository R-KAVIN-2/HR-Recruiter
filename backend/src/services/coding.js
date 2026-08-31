const { DISCLAIMER } = require('./ai');

const CODEBOOK = [
  { code: '4A40', label: 'Type 2 diabetes mellitus', rx: /type 2 diabetes|t2dm|niddm|non.?insulin.?dependent/i },
  { code: '5A10', label: 'Type 1 diabetes mellitus', rx: /type 1 diabetes|t1dm|insulin.?dependent/i },
  { code: '5A11', label: 'Diabetes mellitus, type unspecified', rx: /(?<![12])\bdiabetes|hyperglycemia/i },
  { code: 'BA00.Z', label: 'Essential hypertension', rx: /essential hypertension|hypertension|raised\s+bp/i },
  { code: 'BA40', label: 'Unstable angina', rx: /unstable angina/i },
  { code: 'BA41.Z', label: 'Acute myocardial infarction', rx: /myocardial infarction|st.?elevation|nstemi|heart attack|anteroseptal\s+mi/i },
  { code: 'BA60.Z', label: 'Heart failure', rx: /heart failure|congestive cardiac failure|cchf|hfref|hfpef|acutely\s+decompensated|pulmonary\s+edema/i },
  { code: 'BA81', label: 'Atrial fibrillation', rx: /atrial fibrillation|afib|a\.\s?fib/i },
  { code: 'BA82', label: 'Atrial flutter', rx: /atrial flutter/i },
  { code: 'MD85', label: 'Chest pain, unspecified', rx: /chest pain|chest discomfort|retrosternal/i },
  { code: 'CA40', label: 'Pneumonia', rx: /pneumonia|community.?acquired pneumonia|lung infection/i },
  { code: 'CA20', label: 'Acute bronchitis', rx: /acute bronchitis/i },
  { code: 'CA23', label: 'Asthma', rx: /asthma|acute asthma exacerbation|bronchospasm/i },
  { code: 'CA22', label: 'Chronic obstructive pulmonary disease', rx: /copd|chronic obstructive pulmonary/i },
  { code: 'CA60', label: 'Respiratory distress', rx: /respiratory distress|acute respiratory|dyspnea|shortness of breath|breathlessness/i },
  { code: '1B70', label: 'Dengue', rx: /dengue|breakbone/i },
  { code: '1M02', label: 'COVID-19', rx: /covid|covid-19|sars-cov-2/i },
  { code: '8B60', label: 'Influenza', rx: /\binfluenza\b|influenza a|flu\s+/i },
  { code: 'MD11', label: 'Fever of unknown origin', rx: /\bfever\b|pyrexia|high.?grade fever|continuous fever/i },
  { code: 'MH25', label: 'Acute gastroenteritis', rx: /gastroenteritis|food.?borne|acute\s+diarrhea/i },
  { code: 'ME05', label: 'Diarrhoea', rx: /\bdiarrhoea\b|\bdiarrhea\b|watery stools/i },
  { code: 'ME07', label: 'Nausea and vomiting', rx: /vomiting|nausea|emesis|non.?bilious vomiting/i },
  { code: 'ME60', label: 'Abdominal pain, unspecified', rx: /abdominal pain|stomach pain|belly pain|acute abdomen|colicky\s+pain/i },
  { code: 'MB50', label: 'Headache', rx: /\bheadache\b|cephalalgia|migraine/i },
  { code: 'MB22', label: 'Dizziness and giddiness', rx: /\bdizziness\b|giddiness|vertigo/i },
  { code: 'MB48', label: 'Syncope', rx: /\bsyncope\b|fainting|vasovagal/i },
  { code: 'ME24', label: 'Dehydration', rx: /dehydrat/i },
  { code: 'MG29', label: 'Osteoarthritis', rx: /osteoarthritis|degenerative joint/i },
  { code: 'FB82', label: 'Osteoporosis', rx: /osteoporosis/i },
  { code: 'DA00', label: 'Dental caries', rx: /dental caries|tooth decay|dental abscess/i },
  { code: '8B20', label: 'Upper respiratory infection', rx: /upper respiratory|uri\b|common cold|rhinitis|sore throat|pharyngitis/i },
  { code: 'CA10', label: 'Upper respiratory disorders, unspecified', rx: /laryngitis|tonsillitis|stridor/i },
  { code: 'L40', label: 'Psoriasis', rx: /psoriasis/i },
  { code: 'EK02', label: 'Eczema / dermatitis', rx: /\beczema\b|atopic dermatitis|contact dermatitis/i },
  { code: 'DC70', label: 'Abscess', rx: /abscess|collection\s+pus/i },
  { code: 'FH51', label: 'Fracture of femur', rx: /femur fracture|fractured\s+neck\s+of\s+femur|hip\s+fracture/i },
  { code: 'ND56', label: 'Anxiety disorders', rx: /anxiety|panic\s+attack|generalized\s+anxiety/i },
  { code: '6A80', label: 'Depressive disorders', rx: /depression|major depressive|dysthymia/i },
  { code: '6C40', label: 'Primary insomnia', rx: /insomnia|sleep\s+disturbance/i },
  { code: 'PB21', label: 'Urinary tract infection', rx: /urinary tract infection|uti\b|cystitis|pyuria/i },
  { code: 'GB60', label: 'Renal failure / CKD', rx: /chronic kidney disease|ckd\b|renal failure|rising creatinine/i },
  { code: 'GB42', label: 'Acute urinary retention', rx: /urinary retention/i },
  { code: 'BC70', label: 'Anemia, unspecified', rx: /\banemia\b|low hemoglobin|low\s+hb/i },
  { code: '3B72', label: 'Iron deficiency anemia', rx: /iron deficiency/i },
  { code: '4B24', label: 'Hypothyroidism', rx: /hypothyroidism|low\s+t4/i },
  { code: 'CA40.0', label: 'Viral pneumonia', rx: /viral pneumonia/i },
  { code: '1A04', label: 'Cholera', rx: /cholera/i },
  { code: '1C80', label: 'Syphilis', rx: /syphilis/i },
  { code: 'SA00', label: 'Fracture of bone, not otherwise specified', rx: /fracture(?![a-z])/i }
];

const AMBIGUITY_FLAGS = [
  { rx: /suspected|possible|probable|likely|rule out|r\/o|question of|\?[a-z]/i, reason: 'Diagnosis is presumptive (suspected/possible). Requires physician confirmation before submission.' },
  { rx: /differential|work.?up|to\s+rule\s+out|question\s+of|d\d{2}\s+rule\s+out/i, reason: 'Document contains a differential or working diagnosis lacking a definitive code.' },
  { rx: /(chest pain).*(angina|mi)|(angina).*(chest pain)/i, reason: 'Conflicting symptom/diagnosis terms detected; requires physician clarification.' }
];

const QUALIFIER_BOOST = [
  /confirmed|diagnosed|documented|established|history of|known case/i,
  /on\s+investigation.*confirmed/i
];

function analyze(document) {
  if (!document || !document.trim()) {
    throw new Error('document is required');
  }
  const matches = [];
  CODEBOOK.forEach((entry) => {
    const exec = entry.rx.exec(document);
    if (!exec) return;
    let confidence = exec[0].length >= 12 ? 0.85 : exec[0].length >= 6 ? 0.78 : 0.7;
    if (QUALIFIER_BOOST.some((q) => q.test(document))) {
      const near = document.slice(Math.max(0, exec.index - 40), exec.index + exec[0].length + 40);
      if (QUALIFIER_BOOST.some((q) => q.test(near))) confidence += 0.1;
    }
    if (/suspected|possible|probable|likely|rule out|r\/o/i.test(exec[0])) confidence -= 0.2;
    confidence = Math.round(Math.min(0.97, Math.max(0.45, confidence)) * 100) / 100;
    matches.push({
      code: entry.code,
      label: entry.label,
      confidence,
      evidence: exec[0],
      status: confidence >= 0.8 ? 'high' : confidence >= 0.65 ? 'medium' : 'low'
    });
  });

  const dedupe = [];
  const seen = new Set();
  matches
    .sort((a, b) => b.confidence - a.confidence)
    .forEach((m) => {
      if (seen.has(m.code)) return;
      seen.add(m.code);
      dedupe.push(m);
    });

  const flags = AMBIGUITY_FLAGS.filter((f) => f.rx.test(document)).map((f) => f.reason);
  if (dedupe.length === 0) {
    flags.push('No ICD-11 candidate codes identified. Documentation may be too vague for automated coding.');
  }

  return {
    codes: dedupe,
    flags: [...new Set(flags)],
    requiresClarification: flags.length > 0,
    totalConfidence:
      dedupe.length > 0
        ? Math.round((dedupe.reduce((s, c) => s + c.confidence, 0) / dedupe.length) * 100) / 100
        : 0,
    metadata: {
      disclaimer: DISCLAIMER,
      engine: 'aegishealth-icd11-coder',
      reasonForTranslation: 'Reference coding only. Submitted codes require credentialed coder/physician review.',
      generatedAt: new Date().toISOString()
    }
  };
}

module.exports = { analyze, CODEBOOK, DISCLAIMER };