const express = require('express');
const cors = require('cors');
require('dotenv').config();

const venueRoutes = require('./routes/venues');
const slotRoutes = require('./routes/slots');
const bookingRoutes = require('./routes/bookings');
const userRoutes = require('./routes/users');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'QuickSlot API Running'
  });
});

app.use('/venues', venueRoutes);
app.use('/', slotRoutes);
app.use('/bookings', bookingRoutes);
app.use('/users', userRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
});