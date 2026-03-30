const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// GET /sheds - All sheds
app.get('/api/sheds', async (req, res) => {
  try {
    const sheds = await prisma.shed.findMany({
      include: { batches: true }
    });
    res.json(sheds);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/eggs - Record daily eggs
app.post('/api/eggs', async (req, res) => {
  try {
    const { shedId, date, total, gradeA, mortality } = req.body;
    const eggRecord = await prisma.dailyEgg.create({
      data: { shedId: +shedId, date, total, gradeA, mortality }
    });
    // Auto create stock
    await prisma.eggStock.create({
      data: {
        shedId: +shedId,
        date,
        qty: total,
        status: 'available',
        expiry: new Date(date).toISOString().split('T')[0].replace(/-/g, '/') + 'T23:59:59.000Z'
      }
    });
    res.json(eggRecord);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/stock/:shedId - Shed stock
app.get('/api/stock/:shedId', async (req, res) => {
  try {
    const stock = await prisma.eggStock.findMany({
      where: {
        shedId: +req.params.shedId,
        status: 'available'
      }
    });
    res.json(stock);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/deliveries - Dispatch eggs
app.post('/api/deliveries', async (req, res) => {
  try {
    const { stockId, customerType, qty } = req.body;
    
    // Update stock
    const stock = await prisma.eggStock.update({
      where: { id: +stockId },
      data: { qty: { decrement: qty } }
    });
    
    // Create delivery
    const delivery = await prisma.delivery.create({
      data: {
        stockId: +stockId,
        customerType,
        qty,
        date: new Date().toISOString().split('T')[0]
      }
    });
    
    res.json({ stock, delivery });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/manure - All manure
app.get('/api/manure', async (req, res) => {
  try {
    const manure = await prisma.manure.findMany({
      include: { shed: true }
    });
    res.json(manure);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/manure
app.post('/api/manure', async (req, res) => {
  try {
    const manure = await prisma.manure.create({
      data: req.body
    });
    res.json(manure);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Varsha Agro Backend running on port ${PORT}`);
  console.log('DB URL:', process.env.DATABASE_URL || 'file:./dev.db');
});
