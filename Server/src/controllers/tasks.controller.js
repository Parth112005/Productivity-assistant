// Temporary in-memory storage.
// This will be replaced by PostgreSQL in the database session.
let tasks = [
  { id: 1, title: "Prepare for interview", priority: "high", done: false, project: "Career", due: "Today", estimate: "45m" },
  { id: 2, title: "Buy groceries", priority: "low", done: true, project: "Personal", due: "Today", estimate: "20m" },
  { id: 3, title: "Finish project report", priority: "high", done: false, project: "Productivity Assistant", due: "Tomorrow", estimate: "1h 30m" },
];
let nextId = 4;

function getTasks(req, res) {
  res.status(200).json({ success: true, data: tasks });
}

function createTask(req, res) {
  const { title, priority = "medium", project = "Inbox", due = "Today", estimate = "30m" } = req.body;

  if (!title || title.trim() === "") {
    return res.status(400).json({ success: false, message: "Title is required" });
  }
  if (!["low", "medium", "high"].includes(priority)) {
    return res.status(400).json({ success: false, message: "Priority must be low, medium or high" });
  }

  const task = { id: nextId++, title: title.trim(), priority, done: false, project, due, estimate };
  tasks.push(task);
  res.status(201).json({ success: true, data: task });
}

function updateTask(req, res) {
  const id = Number(req.params.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ success: false, message: "Task not found" });
  }
  const { title, priority, done, project, due, estimate } = req.body;
  if (title !== undefined) task.title = title;
  if (priority !== undefined) task.priority = priority;
  if (done !== undefined) task.done = done;
  if (project !== undefined) task.project = project;
  if (due !== undefined) task.due = due;
  if (estimate !== undefined) task.estimate = estimate;
  res.status(200).json({ success: true, data: task });
}

function deleteTask(req, res) {
  const id = Number(req.params.id);
  const exists = tasks.some((t) => t.id === id);
  if (!exists) {
    return res.status(404).json({ success: false, message: "Task not found" });
  }
  tasks = tasks.filter((t) => t.id !== id);
  res.status(200).json({ success: true, message: "Task deleted" });
}

module.exports = { getTasks, createTask, updateTask, deleteTask };