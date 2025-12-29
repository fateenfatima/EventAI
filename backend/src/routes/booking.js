import express from "express";
import { pool } from "../db.js";

const router = express.Router();

// ---------------- BOOK EVENT ----------------
router.post("/", async (req, res) => {
  try {
    const { user_id, event_id, quantity } = req.body;

    if (!user_id || !event_id || !quantity) {
      return res.status(400).json({ success: false, error: "Missing fields" });
    }

    // Check event availability
    const eventResult = await pool.query(
      "SELECT available_slots, ticket_price FROM events WHERE id=$1",
      [event_id]
    );

    if (eventResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Event not found" });
    }

    const { available_slots, ticket_price } = eventResult.rows[0];

    if (quantity > available_slots) {
      return res.status(400).json({ success: false, error: "Not enough slots" });
    }

    const total_price = quantity * ticket_price;

    // Insert booking
    const booking = await pool.query(
      `INSERT INTO booked_events (user_id, event_id, quantity, total_price)
       VALUES ($1,$2,$3,$4)
       RETURNING *`,
      [user_id, event_id, quantity, total_price]
    );

    // Update slots
    await pool.query(
      "UPDATE events SET available_slots = available_slots - $1 WHERE id=$2",
      [quantity, event_id]
    );

    res.json({ success: true, booking: booking.rows[0] });
  } catch (err) {
    console.error("BOOK EVENT ERROR:", err);
    res.status(500).json({ success: false, error: "Failed to book event" });
  }
});

export default router;
