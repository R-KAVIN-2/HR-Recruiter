const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { generateToken, buildMeetingUrl, draftNoteFromTranscript, DISCLAIMER } = require('../services/telemedicine');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

const VALID_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled'];

// Create a secure telemedicine session (Module G)
router.post('/sessions', async (req, res) => {
  const { patient_id, doctor_id } = req.body;
  if (!patient_id) return res.status(400).json({ message: 'patient_id is required' });
  try {
    const token = generateToken();
    const meeting_url = buildMeetingUrl(token);
    const [result] = await db.query(
      'INSERT INTO telemedicine_sessions (patient_id, doctor_id, token, meeting_url, status) VALUES (?, ?, ?, ?, ?)',
      [patient_id, doctor_id || null, token, meeting_url, 'scheduled']
    );
    res.status(201).json({
      id: result.insertId,
      patient_id,
      doctor_id: doctor_id || null,
      token,
      meeting_url,
      status: 'scheduled',
      disclaimer: DISCLAIMER
    });
  } catch (error) {
    res.status(500).json({ message: 'Session creation failed', error: error.message });
  }
});

// List sessions with patient/doctor context
router.get('/sessions', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.patient_id, p.name AS patient_name, s.doctor_id, d.specialization AS doctor_specialization,
              s.token, s.meeting_url, s.status, s.created_at, s.transcript, s.note
       FROM telemedicine_sessions s
       LEFT JOIN patients p ON p.id = s.patient_id
       LEFT JOIN doctors d ON d.id = s.doctor_id
       ORDER BY s.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update session status
router.patch('/sessions/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  try {
    await db.query('UPDATE telemedicine_sessions SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Session status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Save live transcription and auto-draft clinical note
router.post('/sessions/:id/transcript', async (req, res) => {
  const { transcript } = req.body;
  if (!transcript || !transcript.trim()) {
    return res.status(400).json({ message: 'transcript is required' });
  }
  try {
    const note = draftNoteFromTranscript(transcript);
    await db.query(
      'UPDATE telemedicine_sessions SET transcript = ?, note = ? WHERE id = ?',
      [transcript, JSON.stringify(note), req.params.id]
    );
    res.json(note);
  } catch (error) {
    res.status(500).json({ message: 'Transcript processing failed', error: error.message });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;