const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /users/:id/bookings
router.get('/:id/bookings', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, s.date, s.start_time, s.end_time, v.name as venue_name
       FROM bookings b
       JOIN slots s ON b.slot_id = s.id
       JOIN venues v ON s.venue_id = v.id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;