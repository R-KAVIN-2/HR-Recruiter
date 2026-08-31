const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Get all doctors
router.get('/', async (req, res) => {
  try {
    const [doctors] = await db.query(`
      SELECT d.*, u.name, u.email, dep.name as department_name 
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      JOIN departments dep ON d.department_id = dep.id
    `);
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create doctor (Admin only)
router.post('/', requireRole(['admin']), async (req, res) => {
  const { user_id, department_id, qualification = '', specialization = '', experience = 0, contact = '', consultation_fee = 0, availability } = req.body;
  if (!user_id || !department_id || !contact) {
    return res.status(400).json({ message: 'Department, user account and contact are required' });
  }
  try {
    const [result] = await db.query(
      'INSERT INTO doctors (user_id, department_id, qualification, specialization, experience, contact, consultation_fee, availability) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [user_id, department_id, qualification, specialization, experience, contact, consultation_fee, JSON.stringify(availability)]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    res.status(500).json({ message: 'Error creating doctor', error: error.message });
  }
});

module.exports = router;
