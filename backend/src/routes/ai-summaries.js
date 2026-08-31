const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { summarize, DISCLAIMER } = require('../services/ai');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Summarize a clinical note (Module A)
router.post('/summarize', async (req, res) => {
  const { clinical_text, patient_id } = req.body;
  if (!clinical_text || !clinical_text.trim()) {
    return res.status(400).json({ message: 'clinical_text is required' });
  }
  try {
    const result = summarize(clinical_text);
    const [dbResult] = await db.query(
      'INSERT INTO summary_jobs (patient_id, clinical_text, result) VALUES (?, ?, ?)',
      [patient_id || null, clinical_text, JSON.stringify(result)]
    );
    res.status(201).json({ id: dbResult.insertId, ...result });
  } catch (error) {
    res.status(500).json({ message: 'Summarization failed', error: error.message });
  }
});

// List prior summaries
router.get('/summaries', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.patient_id, p.name AS patient_name, s.created_at,
              json_extract(s.result, '$.Chief Complaint') AS chief_complaint,
              s.clinical_text
       FROM summary_jobs s LEFT JOIN patients p ON p.id = s.patient_id
       ORDER BY s.created_at DESC LIMIT 50`
    );
    res.json(rows.map((r) => ({ ...r, result: r.clinical_text ? null : null })));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Retrieve a stored summary
router.get('/summaries/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM summary_jobs WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Summary not found' });
    res.json({ id: rows[0].id, ...JSON.parse(rows[0].result || '{}'), created_at: rows[0].created_at });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;