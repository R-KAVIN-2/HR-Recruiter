const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { analyze, DISCLAIMER } = require('../services/coding');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Analyze clinical documentation into ICD-11 candidates (Module E)
router.post('/analyze', async (req, res) => {
  const { document, patient_id } = req.body;
  if (!document || !document.trim()) {
    return res.status(400).json({ message: 'document is required' });
  }
  try {
    const result = analyze(document);
    const [dbResult] = await db.query(
      'INSERT INTO coding_jobs (patient_id, document, result) VALUES (?, ?, ?)',
      [patient_id || null, document, JSON.stringify(result)]
    );
    res.status(201).json({ id: dbResult.insertId, ...result });
  } catch (error) {
    res.status(500).json({ message: 'Coding analysis failed', error: error.message });
  }
});

// List coding jobs
router.get('/jobs', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.patient_id, p.name AS patient_name, c.document, c.created_at,
              json_extract(c.result, '$.totalConfidence') AS total_confidence,
              json_extract(c.result, '$.requiresClarification') AS requires_clarification,
              json_array_length(json_extract(c.result, '$.codes')) AS code_count
       FROM coding_jobs c LEFT JOIN patients p ON p.id = c.patient_id
       ORDER BY c.created_at DESC LIMIT 50`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Retrieve stored coding result
router.get('/jobs/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM coding_jobs WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Coding job not found' });
    res.json({ id: rows[0].id, ...JSON.parse(rows[0].result || '{}'), created_at: rows[0].created_at });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;