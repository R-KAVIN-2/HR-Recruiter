function daysUntilExpiry(expiryDate) {
  if (!expiryDate) return null;
  const ms = new Date(expiryDate) - new Date();
  return Math.ceil(ms / 86400000);
}

function stockStatus(item) {
  if (item.stock_quantity <= 0) return 'out';
  if (item.stock_quantity <= item.reorder_level) return 'low';
  return 'in stock';
}

function expiryStatus(item) {
  const d = daysUntilExpiry(item.expiry_date);
  if (d === null) return { label: 'No expiry', urgent: false };
  if (d < 0) return { label: 'Expired', urgent: true };
  if (d <= 30) return { label: `Expires in ${d}d`, urgent: true };
  if (d <= 90) return { label: `Expires in ${d}d`, urgent: false };
  return { label: 'OK', urgent: false };
}

function suggestReorderQty(item) {
  return Math.max(item.reorder_level * 2 - item.stock_quantity, 0);
}

function evaluateItem(item) {
  const stock = stockStatus(item);
  const exp = expiryStatus(item);
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    unit: item.unit,
    stock_quantity: item.stock_quantity,
    reorder_level: item.reorder_level,
    expiry_date: item.expiry_date,
    batch_number: item.batch_number,
    price: item.price,
    status: stock,
    expiring: exp.urgent,
    days_until_expiry: daysUntilExpiry(item.expiry_date),
    suggested_reorder_qty: stock === 'out' || stock === 'low' ? suggestReorderQty(item) : 0
  };
}

function buildAlerts(items) {
  const lowOrOut = [];
  const expiring = [];
  for (const it of items) {
    const ev = evaluateItem(it);
    if (ev.status === 'low' || ev.status === 'out') {
      lowOrOut.push({ ...ev, reason: ev.status === 'out' ? 'Out of stock' : 'Below reorder threshold' });
    }
    if (ev.expiring) {
      expiring.push({ ...ev, reason: ev.days_until_expiry < 0 ? 'Expired lot' : 'Lot expiring soon' });
    }
  }
  return { shortages: lowOrOut, expiringLots: expiring };
}

function checkPrescription(entries, items) {
  const inventory = {};
  items.forEach((it) => {
    inventory[it.name.toLowerCase()] = it;
  });
  const result = [];
  for (const entry of entries || []) {
    const name = String(entry.name || '').trim();
    const qty = Number(entry.quantity) || 1;
    const found = inventory[name.toLowerCase()] || items.find((it) => name.toLowerCase().includes(it.name.toLowerCase()) || it.name.toLowerCase().includes(name.toLowerCase()));
    if (!found) {
      result.push({ name, quantity: qty, status: 'not_found', message: 'Medication not present in inventory.' });
      continue;
    }
    if (found.stock_quantity >= qty) {
      result.push({ name: found.name, quantity: qty, status: 'available', message: 'Sufficient stock for order confirmation.' });
    } else if (found.stock_quantity > 0) {
      result.push({ name: found.name, quantity: qty, available: found.stock_quantity, status: 'low', message: `Only ${found.stock_quantity} in stock. Block order confirmation until restocked.` });
    } else {
      result.push({ name: found.name, quantity: qty, status: 'out', message: 'Out of stock. Order cannot be confirmed.' });
    }
  }
  const allAvailable = result.every((r) => r.status === 'available');
  return { items: result, confirmable: allAvailable };
}

module.exports = { evaluateItem, buildAlerts, checkPrescription, daysUntilExpiry, suggestReorderQty };