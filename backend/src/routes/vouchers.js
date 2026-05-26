const express = require('express');
const { getPool } = require('../db');

const router = express.Router();
const fallbackVouchers = [
  { id: 1, code: 'COFFEE20', type: 'percent', value: 20, active: true, usedCount: 45 },
  { id: 2, code: 'NEWUSER', type: 'fixed', value: 50000, active: true, usedCount: 32 },
  { id: 3, code: 'FREESHIP', type: 'fixed', value: 15000, active: true, usedCount: 67 },
];

router.get('/', async (_req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT Id, Code, Type, Value, Active, UsedCount, CreatedAt
      FROM Vouchers
      ORDER BY Id DESC
    `);

    const vouchers = result.recordset.map((voucher) => ({
      id: voucher.Id,
      code: voucher.Code,
      type: voucher.Type,
      value: voucher.Value,
      active: voucher.Active,
      usedCount: voucher.UsedCount,
      createdAt: voucher.CreatedAt,
    }));

    res.json(vouchers);
  } catch (error) {
    res.json(fallbackVouchers);
  }
});

module.exports = router;
