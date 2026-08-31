const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { buildAlerts, checkPrescription, evaluateItem, DISCLAIMER } = require('../services/inventory');
const { authenticateToken } = require('../middleware/authMiddleware');

router.use(authenticateToken);

// All inventory items with live status
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM inventory_items ORDER BY category, name');
    res.json(rows.map(evaluateItem));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Shortages + expiring-lot alerts
router.get('/alerts', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM inventory_items');
    const alerts = buildAlerts(rows);
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Check prescription against stock before order confirmation (Module F)
router.post('/check-prescription', async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'items array is required' });
  }
  try {
    const [rows] = await db.query('SELECT * FROM inventory_items');
    const result = checkPrescription(items, rows);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add inventory item
router.post('/', async (req, res) => {
  const { name, category = 'pharmacy', unit = 'unit', stock_quantity = 0, reorder_level = 10, expiry_date, batch_number, price = 0 } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  try {
    const [result] = await db.query(
      'INSERT INTO inventory_items (name, category, unit, stock_quantity, reorder_level, expiry_date, batch_number, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, category, unit, stock_quantity, reorder_level, expiry_date || null, batch_number || null, price]
    );
    res.status(201).json({ id: result.insertId, name });
  } catch (error) {
    res.status(500).json({ message: 'Error adding item', error: error.message });
  }
});

// Update stock / metadata
router.patch('/:id', async (req, res) => {
  const { stock_quantity, expiry_date, reorder_level, price } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM inventory_items WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    await db.query(
      'UPDATE inventory_items SET stock_quantity = COALESCE(?, stock_quantity), expiry_date = COALESCE(?, expiry_date), reorder_level = COALESCE(?, reorder_level), price = COALESCE(?, price) WHERE id = ?',
      [stock_quantity ?? null, expiry_date ?? null, reorder_level ?? null, price ?? null, req.params.id]
    );
    const [updated] = await db.query('SELECT * FROM inventory_items WHERE id = ?', [req.params.id]);
    res.json(evaluateItem(updated[0]));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create auto re-order for an item
router.post('/reorder', async (req, res) => {
  const { item_id, quantity } = req.body;
  if (!item_id) return res.status(400).json({ message: 'item_id is required' });
  try {
    const [rows] = await db.query('SELECT * FROM inventory_items WHERE id = ?', [item_id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    const qty = Math.max(Number(quantity) || require('../services/inventory').suggestReorderQty(rows[0]), 1);
    const [result] = await db.query(
      'INSERT INTO reorder_orders (item_id, quantity) VALUES (?, ?)',
      [item_id, qty]
    );
    res.status(201).json({ id: result.insertId, item_id, quantity: qty, status: 'pending' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// List reorder orders
router.get('/reorders', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.item_id, i.name, i.category, r.quantity, r.status, r.created_at
       FROM reorder_orders r JOIN inventory_items i ON i.id = r.item_id
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
module.exports.DISCLAIMER = DISCLAIMER;