const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');
const { nextBillNumber } = require('./bills');

router.use(authenticateToken);

// ---------- Test catalog ----------

// List lab tests
router.get('/tests', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM laboratory_tests ORDER BY name');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add lab test
router.post('/tests', async (req, res) => {
  const { name, description, cost = 0 } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  try {
    const [result] = await db.query(
      'INSERT INTO laboratory_tests (name, description, cost) VALUES (?, ?, ?)',
      [name, description || null, cost]
    );
    res.status(201).json({ id: result.insertId, name });
  } catch (error) {
    res.status(500).json({ message: 'Error adding test', error: error.message });
  }
});

// ---------- Lab orders ----------

// List orders with patient/doctor/test names
router.get('/orders', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT lo.*, p.name as patient_name, u.name as doctor_name, t.name as test_name, t.cost
      FROM laboratory_orders lo
      JOIN patients p ON lo.patient_id = p.id
      LEFT JOIN doctors d ON lo.doctor_id = d.id
      LEFT JOIN users u ON d.user_id = u.id
      JOIN laboratory_tests t ON lo.test_id = t.id
      ORDER BY lo.created_at DESC, lo.id DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create lab order (auto-generates a bill line)
router.post('/orders', async (req, res) => {
  const { patient_id, doctor_id, test_id, sample_type } = req.body;
  if (!patient_id || !test_id) return res.status(400).json({ message: 'patient_id and test_id are required' });
  try {
    const [tests] = await db.query('SELECT * FROM laboratory_tests WHERE id = ?', [test_id]);
    if (tests.length === 0) return res.status(404).json({ message: 'Test not found' });
    const test = tests[0];

    const billNumber = await nextBillNumber();
    await db.query(
      'INSERT INTO bills (bill_number, patient_id, description, total_amount) VALUES (?, ?, ?, ?)',
      [billNumber, patient_id, `Laboratory test - ${test.name}`, test.cost]
    );

    const [result] = await db.query(
      'INSERT INTO laboratory_orders (patient_id, doctor_id, test_id, bill_number, sample_type) VALUES (?, ?, ?, ?, ?)',
      [patient_id, doctor_id || null, test_id, billNumber, sample_type || 'Blood']
    );
    res.status(201).json({ id: result.insertId, bill_number: billNumber, test_name: test.name });
  } catch (error) {
    res.status(500).json({ message: 'Error creating lab order', error: error.message });
  }
});

// Attach result and mark completed
router.put('/orders/:id/complete', async (req, res) => {
  const { result_text } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM laboratory_orders WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Order not found' });
    await db.query(
      'UPDATE laboratory_orders SET status = ?, result_text = ? WHERE id = ?',
      ['completed', result_text || null, req.params.id]
    );
    const [updated] = await db.query('SELECT * FROM laboratory_orders WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;