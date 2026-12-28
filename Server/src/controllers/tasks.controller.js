const pool = require("../config/db");

const PRIORITIES = ["low", "medium", "high"];

const TASK_COLUMNS = `
  id,
  title,
  description,
  priority,
  done,
  project,
  due_at,
  estimate_minutes,
  created_at,
  updated_at,
  completed_at
`;

function dateKey(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDueLabel(value) {
  if (!value) return "No date";

  const dueDate = new Date(value);
  if (Number.isNaN(dueDate.getTime())) return "No date";

  const today = new Date();
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

  if (dateKey(dueDate) === dateKey(today)) return "Today";
  if (dateKey(dueDate) === dateKey(tomorrow)) return "Tomorrow";
  if (dateKey(dueDate) === dateKey(yesterday)) return "Yesterday";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  }).format(dueDate);
}

function formatEstimate(minutes) {
  const totalMinutes = Number(minutes) || 30;
  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (hours > 0 && remainingMinutes > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  if (hours > 0) return `${hours}h`;
  return `${remainingMinutes}m`;
}

function mapTask(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    done: row.done,
    project: row.project,
    due: formatDueLabel(row.due_at),
    dueAt: row.due_at ? new Date(row.due_at).toISOString() : null,
    estimate: formatEstimate(row.estimate_minutes),
    estimateMinutes: row.estimate_minutes,
    createdAt: row.created_at
      ? new Date(row.created_at).toISOString()
      : null,
    updatedAt: row.updated_at
      ? new Date(row.updated_at).toISOString()
      : null,
    completedAt: row.completed_at
      ? new Date(row.completed_at).toISOString()
      : null,
  };
}

function parseDueAt({ dueAt, due }) {
  if (dueAt !== undefined && dueAt !== null && dueAt !== "") {
    const parsedDueAt = new Date(dueAt);
    return Number.isNaN(parsedDueAt.getTime()) ? null : parsedDueAt;
  }

  if (typeof due === "string" && due.trim() !== "") {
    const normalizedDue = due.trim().toLowerCase();

    if (normalizedDue === "today") return new Date();
    if (normalizedDue === "tomorrow") {
      return new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
    if (normalizedDue === "yesterday") {
      return new Date(Date.now() - 24 * 60 * 60 * 1000);
    }

    const parsedDue = new Date(due);
    return Number.isNaN(parsedDue.getTime()) ? null : parsedDue;
  }

  return new Date();
}

function parseEstimateMinutes({ estimateMinutes, estimate }) {
  if (estimateMinutes !== undefined) {
    const value = Number(estimateMinutes);
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  if (typeof estimate === "number") {
    return Number.isInteger(estimate) && estimate > 0 ? estimate : null;
  }

  if (typeof estimate === "string" && estimate.trim() !== "") {
    const normalizedEstimate = estimate.trim().toLowerCase();

    if (/^\d+$/.test(normalizedEstimate)) {
      const value = Number(normalizedEstimate);
      return value > 0 ? value : null;
    }

    const match = normalizedEstimate.match(
      /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?$/
    );

    if (match && (match[1] || match[2])) {
      const hours = Number(match[1] || 0);
      const minutes = Number(match[2] || 0);
      const totalMinutes = hours * 60 + minutes;
      return totalMinutes > 0 ? totalMinutes : null;
    }

    return null;
  }

  return 30;
}

function validateTaskFields({ title, description, priority, project }) {
  if (typeof title !== "string" || title.trim() === "") {
    return "Title is required";
  }
  if (title.trim().length > 255) {
    return "Title must be 255 characters or fewer";
  }
  if (!PRIORITIES.includes(priority)) {
    return "Priority must be low, medium or high";
  }
  if (typeof description !== "string") {
    return "Description must be text";
  }
  if (
    typeof project !== "string" ||
    project.trim() === "" ||
    project.trim().length > 100
  ) {
    return "Project must be between 1 and 100 characters";
  }
  return null;
}

async function getTasks(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT ${TASK_COLUMNS} FROM tasks ORDER BY id ASC`
    );

    res.status(200).json({
      success: true,
      data: result.rows.map(mapTask),
    });
  } catch (error) {
    next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const body = req.body || {};
    const {
      title,
      description = "",
      priority = "medium",
      project = "Inbox",
    } = body;

    const validationError = validateTaskFields({
      title,
      description,
      priority,
      project,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const dueAt = parseDueAt(body);
    if (!dueAt) {
      return res.status(400).json({
        success: false,
        message: "Due date is invalid",
      });
    }

    const estimateMinutes = parseEstimateMinutes(body);
    if (!estimateMinutes || estimateMinutes > 10080) {
      return res.status(400).json({
        success: false,
        message: "Estimate must be between 1 minute and 7 days",
      });
    }

    const result = await pool.query(
      `
        INSERT INTO tasks (
          title,
          description,
          priority,
          project,
          due_at,
          estimate_minutes
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING ${TASK_COLUMNS}
      `,
      [
        title.trim(),
        description,
        priority,
        project.trim(),
        dueAt,
        estimateMinutes,
      ]
    );

    res.status(201).json({
      success: true,
      data: mapTask(result.rows[0]),
    });
  } catch (error) {
    next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const existingResult = await pool.query(
      `SELECT ${TASK_COLUMNS} FROM tasks WHERE id = $1`,
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const existing = existingResult.rows[0];
    const body = req.body || {};

    const title = body.title === undefined ? existing.title : body.title;
    const description =
      body.description === undefined
        ? existing.description
        : body.description;
    const priority =
      body.priority === undefined ? existing.priority : body.priority;
    const project =
      body.project === undefined ? existing.project : body.project;
    const done = body.done === undefined ? existing.done : body.done;

    const validationError = validateTaskFields({
      title,
      description,
      priority,
      project,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    if (typeof done !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Done must be true or false",
      });
    }

    let dueAt = existing.due_at;
    if (body.dueAt === null) {
      dueAt = null;
    } else if (body.dueAt !== undefined || body.due !== undefined) {
      dueAt = parseDueAt(body);
      if (!dueAt) {
        return res.status(400).json({
          success: false,
          message: "Due date is invalid",
        });
      }
    }

    let estimateMinutes = existing.estimate_minutes;
    if (
      body.estimateMinutes !== undefined ||
      body.estimate !== undefined
    ) {
      estimateMinutes = parseEstimateMinutes(body);
      if (!estimateMinutes || estimateMinutes > 10080) {
        return res.status(400).json({
          success: false,
          message: "Estimate must be between 1 minute and 7 days",
        });
      }
    }

    const completedAt = done
      ? existing.done && existing.completed_at
        ? existing.completed_at
        : new Date()
      : null;

    const result = await pool.query(
      `
        UPDATE tasks
        SET
          title = $1,
          description = $2,
          priority = $3,
          done = $4,
          project = $5,
          due_at = $6,
          estimate_minutes = $7,
          completed_at = $8,
          updated_at = NOW()
        WHERE id = $9
        RETURNING ${TASK_COLUMNS}
      `,
      [
        title.trim(),
        description,
        priority,
        done,
        project.trim(),
        dueAt,
        estimateMinutes,
        completedAt,
        id,
      ]
    );

    res.status(200).json({
      success: true,
      data: mapTask(result.rows[0]),
    });
  } catch (error) {
    next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const result = await pool.query(
      "DELETE FROM tasks WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Task deleted",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
};