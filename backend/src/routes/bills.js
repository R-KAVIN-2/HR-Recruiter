const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

async function nextBillNumber() {
  const [rows] = await db.query('SELECT bill_number FROM bills ORDER BY id DESC LIMIT 1');
  if (!rows.length) return 'BILL-0001';
  const num = parseInt(rows[0].bill_number.replace(/\D/g, ''), 10) + 1;
  return `BILL-${String(num).padStart(4, '0')}`;
}

// List bills (optional ?status filter) with patient name
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT b.*, p.name as patient_name, a.appointment_date, a.time_slot
      FROM bills b
      JOIN patients p ON b.patient_id = p.id
      LEFT JOIN appointments a ON b.appointment_id = a.id
    `;
    const params = [];
    if (status) {
      query += ' WHERE b.status = ?';
      params.push(status);
    }
    query += ' ORDER BY b.created_at DESC, b.id DESC';
    const [bills] = await db.query(query, params);
    res.json(bills);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Bill by id
router.get('/:id', async (req, res) => {
  try {
    const [bills] = await db.query(
      `SELECT b.*, p.name as patient_name FROM bills b
       JOIN patients p ON b.patient_id = p.id
       WHERE b.id = ?`, [req.params.id]
    );
    if (bills.length === 0) return res.status(404).json({ message: 'Bill not found' });
    res.json(bills[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create bill from itemized lines
router.post('/', async (req, res) => {
  const { patient_id, appointment_id, description, lines, total_amount } = req.body;
  if (!patient_id) return res.status(400).json({ message: 'patient_id is required' });
  try {
    const [patient] = await db.query('SELECT id FROM patients WHERE id = ?', [patient_id]);
    if (patient.length === 0) return res.status(404).json({ message: 'Patient not found' });

    let total = Number(total_amount) || 0;
    if (Array.isArray(lines) && lines.length) {
      total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0), 0);
    }

    const billNumber = await nextBillNumber();
    const [result] = await db.query(
      'INSERT INTO bills (bill_number, patient_id, appointment_id, description, total_amount) VALUES (?, ?, ?, ?, ?)',
      [billNumber, patient_id, appointment_id || null, description || 'Hospital charges', total]
    );

    res.status(201).json({
      id: result.insertId,
      bill_number: billNumber,
      patient_id,
      appointment_id: appointment_id || null,
      description: description || 'Hospital charges',
      total_amount: total,
      status: 'unpaid'
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating bill', error: error.message });
  }
});

// Mark a bill as paid
router.put('/:id/pay', async (req, res) => {
  const { payment_method = 'Cash' } = req.body;
  try {
    const [bills] = await db.query('SELECT * FROM bills WHERE id = ?', [req.params.id]);
    if (bills.length === 0) return res.status(404).json({ message: 'Bill not found' });
    await db.query(
      'UPDATE bills SET status = ?, payment_method = ? WHERE id = ?',
      ['paid', payment_method, req.params.id]
    );
    const [updated] = await db.query('SELECT * FROM bills WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.nextBillNumber = nextBillNumber;