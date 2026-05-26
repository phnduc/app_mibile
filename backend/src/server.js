require('dotenv').config();

const cors = require('cors');
const express = require('express');
const { getPool } = require('./db');
const authRouter = require('./routes/auth');
const ordersRouter = require('./routes/orders');
const vouchersRouter = require('./routes/vouchers');

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', async (_req, res) => {
  try {
    await getPool();
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: error.message });
  }
});

app.use('/api/orders', ordersRouter);
app.use('/api/vouchers', vouchersRouter);
app.use('/api/auth', authRouter);

app.listen(port, () => {
  console.log(`CoffeeApp backend listening on port ${port}`);
});
