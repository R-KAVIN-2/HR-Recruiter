const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Get all patients
router.get('/', async (req, res) => {
  try {
    const [patients] = await db.query(
      'SELECT p.*, u.name AS doctor_name FROM patients p LEFT JOIN doctors d ON d.id = p.doctor_id LEFT JOIN users u ON u.id = d.user_id'
    );
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get patient by id
router.get('/:id', async (req, res) => {
  try {
    const [patient] = await db.query(
      'SELECT p.*, u.name AS doctor_name FROM patients p LEFT JOIN doctors d ON d.id = p.doctor_id LEFT JOIN users u ON u.id = d.user_id WHERE p.id = ?',
      [req.params.id]
    );
    if (patient.length === 0) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create patient
router.post('/', async (req, res) => {
  const { user_id, doctor_id, name, contact, dob, gender, address, medical_history } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO patients (user_id, doctor_id, name, contact, dob, gender, address, medical_history) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [user_id || null, doctor_id || null, name, contact, dob, gender, address, medical_history]
    );
    res.status(201).json({ id: result.insertId, name });
  } catch (error) {
    res.status(500).json({ message: 'Error creating patient', error: error.message });
  }
});

// Update patient
router.put('/:id', async (req, res) => {
  const { name, contact, address, medical_history } = req.body;
  try {
    await db.query(
      'UPDATE patients SET name = ?, contact = ?, address = ?, medical_history = ? WHERE id = ?',
      [name, contact, address, medical_history, req.params.id]
    );
    res.json({ message: 'Patient updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
