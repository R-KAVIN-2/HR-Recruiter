const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// Get appointments based on role
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT a.*, p.name as patient_name, d.specialization, u.name as doctor_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users u ON d.user_id = u.id
    `;
    let params = [];

    if (req.user.role === 'doctor') {
      const [doctor] = await db.query('SELECT id FROM doctors WHERE user_id = ?', [req.user.id]);
      if (doctor.length) {
        query += ' WHERE a.doctor_id = ?';
        params.push(doctor[0].id);
      }
    } else if (req.user.role === 'patient') {
      const [patient] = await db.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
      if (patient.length) {
        query += ' WHERE a.patient_id = ?';
        params.push(patient[0].id);
      }
    }

    query += ' ORDER BY a.appointment_date DESC, a.time_slot ASC';
    const [appointments] = await db.query(query, params);
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Book appointment
router.post('/', async (req, res) => {
  const { patient_id, doctor_id, department_id, appointment_date, time_slot } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO appointments (patient_id, doctor_id, department_id, appointment_date, time_slot) VALUES (?, ?, ?, ?, ?)',
      [patient_id, doctor_id, department_id, appointment_date, time_slot]
    );

    // Emit socket event
    if (req.io) {
      req.io.emit('new_appointment', { id: result.insertId, patient_id, doctor_id, appointment_date, time_slot });
    }

    res.status(201).json({ id: result.insertId, message: 'Appointment booked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error booking appointment', error: error.message });
  }
});

// Update appointment status
router.put('/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    await db.query('UPDATE appointments SET status = ? WHERE id = ?', [status, req.params.id]);
    
    if (req.io) {
      req.io.emit('appointment_status_changed', { id: req.params.id, status });
    }

    res.json({ message: 'Appointment status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
