
const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

// DB CONFIG (from Kubernetes secrets / env)
const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: 5432,
});

// DB check
pool.connect()
  .then(() => console.log("PostgreSQL Connected"))
  .catch(err => {
    console.error("DB Connection Failed", err);
    process.exit(1);
  });

// Create table safely
pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL
  );
`);

// Health check (VERY IMPORTANT for Kubernetes)
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

// Root
app.get("/", (req, res) => {
  res.send("User Service Running");
});

// Create user
app.post("/users", async (req, res) => {
  try {
    const { name } = req.body;
    const result = await pool.query(
      "INSERT INTO users(name) VALUES($1) RETURNING *",
      [name]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).send("Error creating user");
  }
});

// Get users
app.get("/users", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users");
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching users");
  }
});

app.listen(3000, () => {
  console.log("User Service running on port 3000");
});
