const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
app.use(express.json());

const dbPath = path.join(__dirname, "wadsongs.db");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Failed to open database:", err.message);
  } else {
    console.log("Connected to database:", dbPath);
  }
});

// Create orders table if it does not exist
db.run(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    song_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    order_date TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// -------------------- GET routes --------------------

// Search all songs by artist
app.get("/artist/:artist", (req, res) => {
  db.all(
    "SELECT * FROM wadsongs WHERE artist = ?",
    [req.params.artist],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Search all songs by title
app.get("/title/:title", (req, res) => {
  db.all(
    "SELECT * FROM wadsongs WHERE title = ?",
    [req.params.title],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Search by artist AND title
app.get("/artist/:artist/title/:title", (req, res) => {
  const { artist, title } = req.params;

  db.all(
    "SELECT * FROM wadsongs WHERE artist = ? AND title = ?",
    [artist, title],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Find one song by ID
app.get("/song/:id", (req, res) => {
  db.get(
    "SELECT * FROM wadsongs WHERE id = ?",
    [req.params.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(404).json({ error: "Song not found" });
      res.json(row);
    }
  );
});

// -------------------- POST / PUT / DELETE --------------------

// Add a song
app.post("/song", (req, res) => {
  const { title, artist, year, downloads, price, quantity } = req.body;

  if (!title || !artist || price == null || quantity == null) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  db.run(
    `INSERT INTO wadsongs (title, artist, year, downloads, price, quantity)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [title, artist, year ?? 0, downloads ?? 0, price, quantity],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.status(201).json({
        message: "Song added",
        id: this.lastID
      });
    }
  );
});

// Update price and quantity
app.put("/song/:id", (req, res) => {
  const { price, quantity } = req.body;

  if (price == null || quantity == null) {
    return res.status(400).json({ error: "price and quantity are required" });
  }

  db.run(
    "UPDATE wadsongs SET price = ?, quantity = ? WHERE id = ?",
    [price, quantity, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) {
        return res.status(404).json({ error: "Song not found" });
      }

      res.json({ message: "Song updated" });
    }
  );
});

// Delete a song
app.delete("/song/:id", (req, res) => {
  db.run(
    "DELETE FROM wadsongs WHERE id = ?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) {
        return res.status(404).json({ error: "Song not found" });
      }

      res.json({ message: "Song deleted" });
    }
  );
});

// Buy a physical copy
app.post("/song/:id/buy", (req, res) => {
  const songId = req.params.id;

  db.get(
    "SELECT * FROM wadsongs WHERE id = ?",
    [songId],
    (err, song) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!song) return res.status(404).json({ error: "Song not found" });

      if (song.quantity <= 0) {
        return res.status(400).json({ error: "Out of stock" });
      }

      db.run(
        "UPDATE wadsongs SET quantity = quantity - 1 WHERE id = ?",
        [songId],
        function (err2) {
          if (err2) return res.status(500).json({ error: err2.message });

          db.run(
            "INSERT INTO orders (song_id, quantity) VALUES (?, 1)",
            [songId],
            function (err3) {
              if (err3) return res.status(500).json({ error: err3.message });

              db.get(
                "SELECT * FROM wadsongs WHERE id = ?",
                [songId],
                (err4, updatedSong) => {
                  if (err4) return res.status(500).json({ error: err4.message });

                  res.status(200).json({
                    message: "Purchase successful",
                    orderId: this.lastID,
                    song: updatedSong
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});