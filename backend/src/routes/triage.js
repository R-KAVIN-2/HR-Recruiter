const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { evaluate, orderQueue, waitingMinutes, DISCLAIMER } = require('../services/triage');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Evaluate a patient and add to queue (Module C)
router.post('/evaluate', async (req, res) => {
  const { patient_id, chiefComplaint, vitals, age, conditions } = req.body;
  if (!chiefComplaint || !chiefComplaint.trim()) {
    return res.status(400).json({ message: 'chiefComplaint is required' });
  }
  try {
    const result = evaluate({ chiefComplaint, vitals, age, conditions });
    const [dbResult] = await db.query(
      'INSERT INTO triage_encounters (patient_id, chief_complaint, vitals, age, conditions, priority_score, esi_level, bed_recommendation, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        patient_id || null,
        chiefComplaint,
        JSON.stringify(vitals || {}),
        age || null,
        conditions || '',
        result.priorityScore,
        result.esiLevel,
        result.bedRecommendation,
        'waiting'
      ]
    );
    res.status(201).json({ id: dbResult.insertId, ...result, disclaimer: DISCLAIMER });
  } catch (error) {
    res.status(500).json({ message: 'Triage evaluation failed', error: error.message });
  }
});

// Live queue automatically re-ordered by priority
router.get('/queue', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT t.id, t.patient_id, p.name AS patient_name, p.gender, t.chief_complaint, t.priority_score,
              t.esi_level, t.bed_recommendation, t.status, t.created_at
       FROM triage_encounters t LEFT JOIN patients p ON p.id = t.patient_id
       WHERE t.status = 'waiting'`
    );
    const ordered = orderQueue(rows);
    const queue = ordered.map((r, idx) => ({
      ...r,
      position: idx + 1,
      waiting_minutes: waitingMinutes(r.created_at),
      priority_score: Number(r.priority_score),
      esi_level: Number(r.esi_level)
    }));
    res.json(queue);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark encounter resolved (seen/discharged/left)
router.patch('/:id/status', async (req, res) => {
  const { status } = req.body;
  const allowed = ['waiting', 'in_progress', 'seen', 'discharged', 'left'];
  if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  try {
    await db.query('UPDATE triage_encounters SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Triage status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;