const fs = require("fs");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "../../.env"),
});

const pool = require("../config/db");

async function initDatabase() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  await pool.query(schema);

  await pool.query(`
    INSERT INTO tasks (
      title,
      description,
      priority,
      done,
      project,
      due_at,
      estimate_minutes,
      completed_at
    )
    SELECT
      seed.title,
      seed.description,
      seed.priority,
      seed.done,
      seed.project,
      seed.due_at,
      seed.estimate_minutes,
      seed.completed_at
    FROM (
      VALUES
        (
          'Prepare for interview',
          '',
          'high',
          FALSE,
          'Career',
          NOW(),
          45,
          NULL::TIMESTAMPTZ
        ),
        (
          'Buy groceries',
          '',
          'low',
          TRUE,
          'Personal',
          NOW(),
          20,
          NOW()
        ),
        (
          'Finish project report',
          '',
          'high',
          FALSE,
          'Productivity Assistant',
          NOW() + INTERVAL '1 day',
          90,
          NULL::TIMESTAMPTZ
        )
    ) AS seed (
      title,
      description,
      priority,
      done,
      project,
      due_at,
      estimate_minutes,
      completed_at
    )
    WHERE NOT EXISTS (
      SELECT 1 FROM tasks
    );
  `);

  console.log("Database setup complete: tasks table is ready.");
}

initDatabase()
  .catch((error) => {
    console.error("Database setup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });