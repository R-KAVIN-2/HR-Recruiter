const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { DISCLAIMER } = require('../services/ai');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

const VALID_STATUSES = ['Occupied', 'Cleaning In Progress', 'Reserved', 'Available'];

// Bed board with current patient assignment info
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM beds ORDER BY bed_type, room, bed_number');
    const [assignments] = await db.query(
      `SELECT ba.bed_id, ba.patient_id, p.name AS patient_name, ba.assigned_at
       FROM bed_assignments ba LEFT JOIN patients p ON p.id = ba.patient_id
       WHERE ba.released_at IS NULL`
    );
    const byBed = {};
    assignments.forEach((a) => { byBed[a.bed_id] = a; });
    res.json(rows.map((b) => ({
      ...b,
      patient: byBed[b.id] || null
    })));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Capacity statistics
router.get('/statistics', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM beds');
    const counts = { 'Occupied': 0, 'Cleaning In Progress': 0, 'Reserved': 0, 'Available': 0 };
    rows.forEach((b) => { counts[b.status] = (counts[b.status] || 0) + 1; });
    const byType = {};
    rows.forEach((b) => {
      byType[b.bed_type] = byType[b.bed_type] || { total: 0, available: 0, occupied: 0, cleaning: 0, reserved: 0 };
      byType[b.bed_type].total += 1;
      byType[b.bed_type][b.status === 'Occupied' ? 'occupied' : b.status === 'Cleaning In Progress' ? 'cleaning' : b.status === 'Reserved' ? 'reserved' : 'available'] += 1;
    });
    res.json({ total: rows.length, available: counts.Available, occupied: counts.Occupied, cleaning: counts['Cleaning In Progress'], reserved: counts.Reserved, byType, occupancyRate: rows.length ? Math.round((counts.Occupied / rows.length) * 100) : 0 });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a bed
router.post('/', async (req, res) => {
  const { room, bed_number, bed_type, isolation = 'None', status = 'Available', unit } = req.body;
  if (!room || !bed_number || !bed_type) {
    return res.status(400).json({ message: 'room, bed_number and bed_type are required' });
  }
  if (!VALID_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  try {
    const [result] = await db.query(
      'INSERT INTO beds (room, bed_number, bed_type, isolation, status, unit) VALUES (?, ?, ?, ?, ?, ?)',
      [room, bed_number, bed_type, isolation, status, unit || null]
    );
    res.status(201).json({ id: result.insertId, room, bed_number, bed_type });
  } catch (error) {
    res.status(500).json({ message: 'Error creating bed', error: error.message });
  }
});

// Update bed status
router.patch('/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  try {
    await db.query('UPDATE beds SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Bed status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Assign a patient to a bed (releases any previous assignment)
router.post('/assign', async (req, res) => {
  const { patient_id, bed_id } = req.body;
  if (!patient_id || !bed_id) return res.status(400).json({ message: 'patient_id and bed_id are required' });
  try {
    const [beds] = await db.query('SELECT * FROM beds WHERE id = ?', [bed_id]);
    if (beds.length === 0) return res.status(404).json({ message: 'Bed not found' });
    const bed = beds[0];
    if (bed.status === 'Occupied') return res.status(409).json({ message: 'Bed is already occupied' });
    if (bed.status === 'Cleaning In Progress') {
      return res.status(409).json({ message: 'Bed is being cleaned. Set to Available before assignment.' });
    }
    // release any previous open assignment for this patient
    await db.query('UPDATE bed_assignments SET released_at = CURRENT_TIMESTAMP WHERE patient_id = ? AND released_at IS NULL', [patient_id]);
    await db.query(
      'INSERT INTO bed_assignments (patient_id, bed_id) VALUES (?, ?)',
      [patient_id, bed_id]
    );
    await db.query('UPDATE beds SET status = ? WHERE id = ?', ['Occupied', bed_id]);
    res.status(201).json({ message: `Patient assigned to ${bed.room} · ${bed.bed_number}`, bed });
  } catch (error) {
    res.status(500).json({ message: 'Assignment failed', error: error.message });
  }
});

// Release a bed
router.patch('/:id/release', async (req, res) => {
  try {
    await db.query('UPDATE bed_assignments SET released_at = CURRENT_TIMESTAMP WHERE bed_id = ? AND released_at IS NULL', [req.params.id]);
    await db.query('UPDATE beds SET status = ? WHERE id = ?', ['Cleaning In Progress', req.params.id]);
    res.json({ message: 'Bed released and queued for cleaning' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;