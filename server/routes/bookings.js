const express = require('express');
const router = express.Router();
const pool = require('../db');

// POST /bookings — Concurrency Safe
router.post('/', async (req, res) => {
  const { slot_id } = req.body;
  const user_id = req.headers['x-user-id'];

  if (!slot_id || !user_id) {
    return res.status(400).json({ error: 'slot_id and X-User-Id required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // FOR UPDATE locks the row — concurrency safe!
    const slot = await client.query(
      'SELECT * FROM slots WHERE id = $1 AND status = $2 FOR UPDATE',
      [slot_id, 'available']
    );

    if (slot.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Slot already booked' });
    }

    await client.query(
      'UPDATE slots SET status = $1 WHERE id = $2',
      ['booked', slot_id]
    );

    const booking = await client.query(
      'INSERT INTO bookings (slot_id, user_id) VALUES ($1, $2) RETURNING *',
      [slot_id, user_id]
    );

    await client.query('COMMIT');
    res.status(201).json(booking.rows[0]);

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// GET /users/:id/bookings
router.get('/users/:id', async (req, res) => {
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

// DELETE /bookings/:id
router.delete('/:id', async (req, res) => {
  const user_id = req.headers['x-user-id'];
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const booking = await client.query(
      'SELECT * FROM bookings WHERE id = $1 AND user_id = $2',
      [req.params.id, user_id]
    );

    if (booking.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Booking not found' });
    }

    await client.query(
      'UPDATE slots SET status = $1 WHERE id = $2',
      ['available', booking.rows[0].slot_id]
    );

    await client.query(
      'DELETE FROM bookings WHERE id = $1',
      [req.params.id]
    );

    await client.query('COMMIT');
    res.json({ message: 'Booking cancelled successfully' });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;