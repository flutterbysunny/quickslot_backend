const express = require("express");
const router = express.Router();
const pool = require("../db");

// GET /venues/:id/slots?date=YYYY-MM-DD
router.get("/venues/:id/slots", async (req, res) => {
  const { date } = req.query;
  const { id } = req.params;

  if (!date) {
    return res.status(400).json({ error: "Date is required" });
  }

  try {
    // Auto generate slots if not exist
    const existing = await pool.query(
      "SELECT * FROM slots WHERE venue_id = $1 AND date = $2",
      [id, date],
    );

    if (existing.rows.length === 0) {
      // Generate 6AM to 10PM slots
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (let hour = 6; hour < 22; hour++) {
          const start = `${hour.toString().padStart(2, "0")}:00`;
          const end = `${(hour + 1).toString().padStart(2, "0")}:00`;
          await client.query(
            "INSERT INTO slots (venue_id, date, start_time, end_time, status) VALUES ($1, $2::date, $3, $4, $5)",
            [id, date, start, end, "available"],
          );
        }
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    }

    const slots = await pool.query(
      "SELECT * FROM slots WHERE venue_id = $1 AND date = $2 ORDER BY start_time",
      [id, date],
    );
    res.json(slots.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
