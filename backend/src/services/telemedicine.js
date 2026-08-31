const crypto = require('crypto');
const { DISCLAIMER, summarize } = require('./ai');

const JOIN_BASE_URL = 'https://tele.aegishealth.example/join';

function generateToken() {
  return crypto.randomBytes(18).toString('hex');
}

function buildMeetingUrl(token) {
  const id = `aegis-${crypto.randomBytes(4).toString('hex')}`;
  return `${JOIN_BASE_URL}?room=${id}&token=${token}`;
}

function draftNoteFromTranscript(transcript) {
  const summary = summarize(transcript || '');
  const findings = summary['Key Findings'] || [];
  const actions = summary['Suggested Next Actions'] || [];
  const note = {
    subjective: `Patient reported: ${summary['Chief Complaint']}`,
    assessment: findings.slice(0, 3).join(' '),
    plan: actions.slice(0, 3).join('; ') || 'Awaits physician plan.',
    medicationsDiscussed: summary['Active Medications'] || [],
    alerts: summary['Critical Alerts'] || [],
    meta: {
      autoDrafted: true,
      disclaimer: DISCLAIMER,
      generatedAt: new Date().toISOString()
    }
  };
  return note;
}

module.exports = { generateToken, buildMeetingUrl, draftNoteFromTranscript, JOIN_BASE_URL, DISCLAIMER };