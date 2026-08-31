const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');
const { nextBillNumber } = require('./bills');

router.use(authenticateToken);

// ---------- Medicines ----------

// List medicines
router.get('/medicines', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM medicines ORDER BY name');
    res.json(rows.map((m) => ({
      ...m,
      status: m.stock_quantity <= 0 ? 'out' : m.stock_quantity <= m.reorder_level ? 'low' : 'in stock'
    })));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add medicine
router.post('/medicines', async (req, res) => {
  const { name, stock_quantity = 0, reorder_level = 10, expiry_date, batch_number, price = 0 } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  try {
    const [result] = await db.query(
      'INSERT INTO medicines (name, stock_quantity, reorder_level, expiry_date, batch_number, price) VALUES (?, ?, ?, ?, ?, ?)',
      [name, stock_quantity, reorder_level, expiry_date || null, batch_number || null, price]
    );
    res.status(201).json({ id: result.insertId, name });
  } catch (error) {
    res.status(500).json({ message: 'Error adding medicine', error: error.message });
  }
});

// Update medicine stock / metadata
router.patch('/medicines/:id', async (req, res) => {
  const { stock_quantity, price } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Medicine not found' });
    await db.query(
      'UPDATE medicines SET stock_quantity = COALESCE(?, stock_quantity), price = COALESCE(?, price) WHERE id = ?',
      [stock_quantity ?? null, price ?? null, req.params.id]
    );
    const [updated] = await db.query('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ---------- Prescriptions ----------

// List prescriptions with patient/doctor names and line items
router.get('/prescriptions', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT pr.id, pr.bill_number, pr.notes, pr.created_at,
             p.name as patient_name, u.name as doctor_name
      FROM prescriptions pr
      JOIN patients p ON pr.patient_id = p.id
      JOIN doctors d ON pr.doctor_id = d.id
      JOIN users u ON d.user_id = u.id
      ORDER BY pr.created_at DESC, pr.id DESC
    `);
    const items = await db.query(`
      SELECT pi.prescription_id, pi.quantity, pi.dosage, pi.frequency, pi.duration,
             m.name as medicine_name, m.price
      FROM prescription_items pi
      JOIN medicines m ON pi.medicine_id = m.id
      ORDER BY pi.id
    `);
    const byRx = items[0].reduce((acc, it) => {
      (acc[it.prescription_id] = acc[it.prescription_id] || []).push(it);
      return acc;
    }, {});
    res.json(rows.map((r) => ({ ...r, items: byRx[r.id] || [] })));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create prescription (+ items) with stock validation and auto-bill
router.post('/prescriptions', async (req, res) => {
  const { patient_id, doctor_id, notes, items } = req.body;
  if (!patient_id || !doctor_id) return res.status(400).json({ message: 'patient_id and doctor_id are required' });
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'items array is required' });
  try {
    const shortages = [];
    let total = 0;
    for (const it of items) {
      const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [it.medicine_id]);
      if (rows.length === 0) return res.status(404).json({ message: `Medicine id ${it.medicine_id} not found` });
      const med = rows[0];
      total += med.price * (Number(it.quantity) || 1);
      if (Number(it.quantity) > med.stock_quantity) {
        shortages.push({ medicine: med.name, available: med.stock_quantity, requested: Number(it.quantity) });
      }
    }
    if (shortages.length) {
      return res.status(400).json({ message: 'Prescription blocked - insufficient stock', shortages });
    }

    const billNumber = await nextBillNumber();
    await db.query(
      'INSERT INTO bills (bill_number, patient_id, description, total_amount) VALUES (?, ?, ?, ?)',
      [billNumber, patient_id, 'Medication prescription', total]
    );

    const [result] = await db.query(
      'INSERT INTO prescriptions (doctor_id, patient_id, bill_number, notes) VALUES (?, ?, ?, ?)',
      [doctor_id, patient_id, billNumber, notes || null]
    );
    const rxId = result.insertId;

    for (const it of items) {
      await db.query(
        'INSERT INTO prescription_items (prescription_id, medicine_id, quantity, dosage, frequency, duration) VALUES (?, ?, ?, ?, ?, ?)',
        [rxId, it.medicine_id, Number(it.quantity) || 1, it.dosage || null, it.frequency || null, it.duration || null]
      );
      await db.query(
        'UPDATE medicines SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [Number(it.quantity) || 1, it.medicine_id]
      );
    }

    res.status(201).json({ id: rxId, bill_number: billNumber, total_amount: total });
  } catch (error) {
    res.status(500).json({ message: 'Error creating prescription', error: error.message });
  }
});

module.exports = router;