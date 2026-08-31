const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { preScreen } = require('../services/imaging');
const { DISCLAIMER } = require('../services/ai');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Pre-screen imaging report / DICOM metadata (Module B)
router.post('/pre-screen', async (req, res) => {
  const { reportText, modality, bodyPart, metadata, patient_id } = req.body;
  if (!reportText || !reportText.trim()) {
    return res.status(400).json({ message: 'reportText is required' });
  }
  try {
    const screening = preScreen({ reportText, modality, bodyPart, metadata });
    const [dbResult] = await db.query(
      'INSERT INTO imaging_screenings (patient_id, modality, body_part, report_text, findings, severity, escalated) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        patient_id || null,
        screening.metadata.modality === 'Unknown' ? modality || null : modality || null,
        screening.metadata.bodyPart === 'Unknown' ? bodyPart || null : bodyPart || null,
        reportText,
        JSON.stringify(screening.findings),
        screening.overall.severity,
        screening.overall.escalated ? 1 : 0
      ]
    );
    res.status(201).json({ id: dbResult.insertId, ...screening });
  } catch (error) {
    res.status(500).json({ message: 'Pre-screening failed', error: error.message });
  }
});

// List prior screenings
router.get('/screenings', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT i.id, i.patient_id, p.name AS patient_name, i.modality, i.body_part, i.severity, i.escalated, i.created_at
       FROM imaging_screenings i LEFT JOIN patients p ON p.id = i.patient_id
       ORDER BY i.created_at DESC LIMIT 50`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Retrieve stored screening with parsed findings + heatmap
router.get('/screenings/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM imaging_screenings WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Screening not found' });
    const row = rows[0];
    const findings = JSON.parse(row.findings || '[]');
    res.json({
      id: row.id,
      patient_id: row.patient_id,
      modality: row.modality,
      body_part: row.body_part,
      severity: row.severity,
      escalated: !!row.escalated,
      created_at: row.created_at,
      findings,
      heatmap: findings.filter((f) => f.boundingBox)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;