import { useEffect, useState } from "react";
import { getTasks, createTask as createTaskApi, updateTask as updateTaskApi, deleteTask as deleteTaskApi } from "./services/api";

const priorityMeta = {
  high: { label: "High", dot: "bg-red-500", badge: "bg-red-50 text-red-700 ring-red-200" },
  medium: { label: "Medium", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  low: { label: "Low", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
};

const weekData = [
  { day: "Mon", done: 4 }, { day: "Tue", done: 6 }, { day: "Wed", done: 3 },
  { day: "Thu", done: 7 }, { day: "Fri", done: 5 }, { day: "Sat", done: 8 }, { day: "Sun", done: 2 },
];

const timeline = [
  { time: "09:00", title: "Deep work — project build", tag: "Focus", color: "bg-lime-400" },
  { time: "11:30", title: "Review task priorities", tag: "Planning", color: "bg-sky-400" },
  { time: "14:00", title: "Interview preparation", tag: "Career", color: "bg-amber-400" },
  { time: "17:30", title: "Notes review & wrap-up", tag: "Review", color: "bg-violet-400" },
];

function TaskRow({ task, onToggle, onDelete }) {
  const meta = priorityMeta[task.priority];
  return (
    <div className="group flex items-center gap-3 border-b border-zinc-100 px-4 py-3 transition last:border-0 hover:bg-zinc-50">
      <button
        onClick={() => onToggle(task.id)}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold transition ${
          task.done ? "border-zinc-900 bg-zinc-900 text-lime-300" : "border-zinc-300 text-transparent hover:border-zinc-900"
        }`}
      >
        ✓
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-medium ${task.done ? "text-zinc-400 line-through" : "text-zinc-900"}`}>{task.title}</p>
        <p className="mt-0.5 text-xs text-zinc-400">{task.project} · Due {task.due} · {task.estimate}</p>
      </div>
      <span className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 sm:inline-flex ${meta.badge}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} /> {meta.label}
      </span>
      <button onClick={() => onDelete(task.id)} className="rounded-md px-2 py-1 text-xs font-medium text-zinc-300 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100">
        Delete
      </button>
    </div>
  );
}

function PageHeader({ eyebrow, title, subtitle }) {
  return (
    <div>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-500">{subtitle}</p>
    </div>
  );
}

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}function App() {
  const [view, setView] = useState("overview");
 const [tasks, setTasks] = useState([]);
const [tasksLoading, setTasksLoading] = useState(true);
const [tasksError, setTasksError] = useState("");
  const [notes, setNotes] = useState(() => load("notes", [
    { id: 1, title: "React concepts", body: "Components, props, state. map renders lists, filter selects from lists.", tag: "Learning", pinned: true },
    { id: 2, title: "Project roadmap", body: "Auth → tasks API → notes → calendar → AI layer → deployment.", tag: "Product", pinned: false },
    { id: 3, title: "Interview prep", body: "Explain state vs props, REST methods, and why PostgreSQL over MongoDB here.", tag: "Career", pinned: false },
  ]));
  const [events, setEvents] = useState(() => load("events", [
    { id: 1, title: "Deep work — project build", date: new Date().toISOString().slice(0, 10), time: "09:00" },
    { id: 2, title: "Interview preparation", date: new Date().toISOString().slice(0, 10), time: "14:00" },
  ]));

  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [eventTime, setEventTime] = useState("10:00");
  const [planGenerated, setPlanGenerated] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);
  useEffect(() => {
  async function loadTasks() {
    try {
      const data = await getTasks();
      setTasks(data);
    } catch (error) {
      setTasksError("Could not load tasks. Is the backend running on port 5000?");
    } finally {
      setTasksLoading(false);
    }
  }
  loadTasks();
}, []);
useEffect(() => { localStorage.setItem("notes", JSON.stringify(notes)); }, [notes]);
useEffect(() => { localStorage.setItem("events", JSON.stringify(events)); }, [events]);

  const pending = tasks.filter((t) => !t.done);
  const doneCount = tasks.length - pending.length;
  const completion = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100);
  const highPending = pending.filter((t) => t.priority === "high");
  const nextAction = highPending[0] || pending[0];
  const todayLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const timerLabel = String(Math.floor(secondsLeft / 60)).padStart(2, "0") + ":" + String(secondsLeft % 60).padStart(2, "0");
  const ring = 2 * Math.PI * 34;

  const visibleTasks = tasks.filter((t) => {
    if (!t.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "pending") return !t.done;
    if (filter === "done") return t.done;
    if (filter === "high") return t.priority === "high";
    return true;
  });

  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const planOrder = [...pending].sort((a, b) => {
    const rank = { high: 0, medium: 1, low: 2 };
    return rank[a.priority] - rank[b.priority];
  });
async function addTask() {
  if (newTitle.trim() === "") return;
  try {
    const created = await createTaskApi({
      title: newTitle,
      priority: newPriority,
      project: "Inbox",
      due: "Today",
      estimate: "30m",
    });
    setTasks([...tasks, created]);
    setNewTitle("");
    setTasksError("");
  } catch (error) {
    setTasksError("Could not add the task. Is the backend running?");
  }
}

async function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  try {
    const updated = await updateTaskApi(id, { done: !task.done });
    setTasks(tasks.map((t) => (t.id === id ? updated : t)));
  } catch (error) {
    setTasksError("Could not update the task. Is the backend running?");
  }
}

async function deleteTask(id) {
  try {
    await deleteTaskApi(id);
    setTasks(tasks.filter((t) => t.id !== id));
  } catch (error) {
    setTasksError("Could not delete the task. Is the backend running?");
  }
}
  function addNote() {
    if (noteTitle.trim() === "") return;
    setNotes([{ id: Date.now(), title: noteTitle, body: noteBody || "No details yet.", tag: "Inbox", pinned: false }, ...notes]);
    setNoteTitle("");
    setNoteBody("");
  }
  function addEvent() {
    if (eventTitle.trim() === "") return;
    setEvents([...events, { id: Date.now(), title: eventTitle, date: eventDate, time: eventTime }].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
    setEventTitle("");
  }

  const navItems = [
    ["overview", "Overview"],
    ["tasks", "Tasks"],
    ["notes", "Notes"],
    ["calendar", "Calendar"],
    ["analytics", "Analytics"],
    ["ai", "AI Brief"],
  ];

  const taskList = (list) => (
    <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      {list.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-zinc-400">No tasks match this view.</p>
      ) : (
        list.map((task) => <TaskRow key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />)
      )}
    </section>
  );

  const addBar = (
    <div className="flex flex-col gap-2 rounded-2xl border border-zinc-900 bg-zinc-950 p-2 shadow-lg shadow-zinc-950/10 sm:flex-row">
      <input
        value={newTitle}
        onChange={(e) => setNewTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && addTask()}
        placeholder="Capture a task — e.g. Remind me to prepare for my interview Friday"
        className="flex-1 rounded-xl bg-transparent px-4 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500"
      />
      <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} className="rounded-xl bg-white/10 px-3 py-2.5 text-sm capitalize text-white outline-none [&>option]:text-zinc-900">
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>
      <button onClick={addTask} className="rounded-xl bg-lime-300 px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-lime-200 active:scale-95">
        Add task
      </button>
    </div>
  );

  const filterTabs = (
    <div className="flex gap-1 rounded-lg bg-zinc-100 p-1">
      {["all", "pending", "done", "high"].map((f) => (
        <button
          key={f}
          onClick={() => setFilter(f)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${filter === f ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"}`}
        >
          {f}
        </button>
      ))}
    </div>
  );

  // Calendar maths for the current month
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const monthLabel = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f4f2] font-sans text-zinc-900">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-zinc-950 text-zinc-300 lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lime-300 text-sm font-extrabold text-zinc-950">P</div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">Parth's Workspace</p>
            <p className="text-[11px] text-zinc-500">Personal · Free plan</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Workspace</p>
          <nav className="mt-2 space-y-0.5 text-sm">
            {navItems.map(([key, label]) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition ${
                  view === key ? "bg-white/10 font-medium text-white" : "hover:bg-white/5"
                }`}
              >
                {label}
                {key === "overview" && <span className="rounded bg-lime-300 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950">{pending.length}</span>}
                {key === "notes" && <span className="font-mono text-[11px] text-zinc-500">{notes.length}</span>}
              </button>
            ))}
          </nav>
          <p className="mt-7 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Projects</p>
          <div className="mt-2 space-y-0.5 text-sm">
            {[["Productivity Assistant", "bg-lime-400"], ["Learning", "bg-sky-400"], ["Career", "bg-amber-400"], ["Personal", "bg-rose-400"]].map(([name, color]) => (
              <p key={name} className="flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-white/5">
                <span className={`h-2 w-2 rounded-sm ${color}`} /> {name}
              </p>
            ))}
          </div>
        </div>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-white">P</div>
            <div>
              <p className="text-sm font-medium text-white">Parth</p>
              <p className="text-[11px] text-zinc-500">Building in public</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Centre */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-zinc-200 bg-[#f4f4f2]/85 px-4 py-3 backdrop-blur md:px-8">
          <p className="hidden text-sm capitalize text-zinc-400 sm:block">
            Workspace <span className="mx-1">/</span> <span className="font-medium text-zinc-900">{view === "ai" ? "AI Brief" : view}</span>
          </p>
          {/* Mobile nav */}
          <div className="flex gap-1 overflow-x-auto lg:hidden">
            {navItems.map(([key, label]) => (
              <button key={key} onClick={() => setView(key)} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${view === key ? "bg-zinc-900 text-white" : "bg-white text-zinc-600"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-3">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks…" className="hidden w-44 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none transition focus:w-56 focus:border-zinc-400 md:block" />
            <span className="hidden rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-500 xl:block">{todayLabel}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">
          <div key={view} className="rise mx-auto max-w-4xl">
            {tasksLoading && (
  <p className="mb-4 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-500">
    Loading tasks from the server…
  </p>
)}
{tasksError && (
  <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
    {tasksError}
  </p>
)}
            {view === "overview" && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">{todayLabel}</p>
                    <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Good day, Parth.</h1>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-500">
                      {pending.length} tasks open, {highPending.length} of them high priority.
                      {nextAction ? <> Start with <span className="font-semibold text-zinc-900">{nextAction.title}</span>.</> : " Everything is complete."}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-4">
                    <div className="relative h-20 w-20">
                      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                        <circle cx="40" cy="40" r="34" fill="none" stroke="#e4e4e7" strokeWidth="7" />
                        <circle cx="40" cy="40" r="34" fill="none" stroke="#84cc16" strokeWidth="7" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring - (ring * completion) / 100} className="transition-all duration-700" />
                      </svg>
                      <p className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold">{completion}%</p>
                    </div>
                    <div className="text-sm">
                      <p className="font-semibold">Daily completion</p>
                      <p className="mt-1 text-zinc-500">{doneCount} of {tasks.length} tasks done</p>
                      <p className="text-zinc-500">{pending.length} remaining</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-zinc-200 bg-white md:grid-cols-4">
                  {[["Open tasks", pending.length], ["High priority", highPending.length], ["Completed", doneCount], ["Focus today", "2h 15m"]].map(([label, value], i) => (
                    <div key={label} className={`p-5 ${i > 0 ? "border-l border-zinc-100" : ""}`}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">{label}</p>
                      <p className="mt-2 font-mono text-2xl font-bold">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6">{addBar}</div>

                <section className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
                    <div>
                      <h2 className="text-sm font-bold">Priority queue</h2>
                      <p className="text-xs text-zinc-400">Ordered for execution, not just storage</p>
                    </div>
                    {filterTabs}
                  </div>
                  {visibleTasks.length === 0 ? (
                    <p className="px-4 py-12 text-center text-sm text-zinc-400">No tasks match this view.</p>
                  ) : (
                    visibleTasks.map((task) => <TaskRow key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />)
                  )}
                </section>

                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-sm font-bold">Weekly throughput</h2>
                        <p className="text-xs text-zinc-400">Tasks completed per day</p>
                      </div>
                      <button onClick={() => setView("analytics")} className="text-xs font-semibold text-zinc-500 hover:text-zinc-900">View analytics →</button>
                    </div>
                    <div className="mt-6 flex h-36 items-end gap-3">
                      {weekData.map((d) => (
                        <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-zinc-500">{d.done}</span>
                          <div className={`w-full rounded-t-md transition-all duration-500 ${d.day === "Sun" ? "bg-zinc-900" : "bg-zinc-200 hover:bg-lime-300"}`} style={{ height: d.done * 13 + "px" }} />
                          <span className="text-[11px] font-medium text-zinc-400">{d.day}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-sm font-bold">Recent notes</h2>
                        <p className="text-xs text-zinc-400">Knowledge, connected to your work</p>
                      </div>
                      <button onClick={() => setView("notes")} className="text-xs font-semibold text-zinc-500 hover:text-zinc-900">All notes →</button>
                    </div>
                    <div className="mt-4 space-y-3">
                      {sortedNotes.slice(0, 3).map((note) => (
                        <article key={note.id} className="rounded-xl border border-zinc-100 p-3.5 transition hover:border-zinc-300 hover:bg-zinc-50">
                          <h3 className="truncate text-sm font-semibold">{note.pinned ? "📌 " : ""}{note.title}</h3>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">{note.body}</p>
                        </article>
                      ))}
                    </div>
                  </section>
                </div>
              </>
            )}

            {view === "tasks" && (
              <>
                <PageHeader eyebrow="Tasks" title="All tasks" subtitle="Every commitment in one place. Add, complete, filter, and search — this list will soon sync with your database." />
                <div className="mt-8">{addBar}</div>
                <div className="mt-6 flex items-center justify-between">
                  <p className="text-sm text-zinc-500">{pending.length} open · {doneCount} completed</p>
                  {filterTabs}
                </div>
                <div className="mt-4">{taskList(visibleTasks)}</div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  {["high", "medium", "low"].map((p) => (
                    <div key={p} className="rounded-2xl border border-zinc-200 bg-white p-5">
                      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                        <span className={`h-2 w-2 rounded-full ${priorityMeta[p].dot}`} /> {p} priority
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold">{tasks.filter((t) => t.priority === p && !t.done).length} open</p>
                    </div>
                  ))}
                </div>
              </>
            )}

            {view === "notes" && (
              <>
                <PageHeader eyebrow="Notes" title="Notes" subtitle="Capture knowledge next to your tasks. Later, AI will summarise these and search them by meaning." />
                <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-4">
                  <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title…" className="w-full rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium outline-none focus:border-zinc-400" />
                  <textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Write your note…" rows={3} className="mt-3 w-full resize-none rounded-xl border border-zinc-200 px-4 py-2.5 text-sm outline-none focus:border-zinc-400" />
                  <button onClick={addNote} className="mt-3 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-700 active:scale-95">Save note</button>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {sortedNotes.map((note) => (
                    <article key={note.id} className="group rounded-2xl border border-zinc-200 bg-white p-5 transition hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold leading-snug">{note.title}</h3>
                        <button
                          onClick={() => setNotes(notes.map((n) => (n.id === note.id ? { ...n, pinned: !n.pinned } : n)))}
                          className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold ${note.pinned ? "bg-lime-100 text-lime-800" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"}`}
                        >
                          {note.pinned ? "Pinned" : "Pin"}
                        </button>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-500">{note.body}</p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">{note.tag}</span>
                        <button onClick={() => setNotes(notes.filter((n) => n.id !== note.id))} className="text-xs font-medium text-zinc-300 opacity-0 transition hover:text-red-600 group-hover:opacity-100">Delete</button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {view === "calendar" && (
              <>
                <PageHeader eyebrow="Calendar" title={monthLabel} subtitle="Your schedule at a glance. Add events below; reminders will arrive with the backend." />
                <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                  <div className="grid grid-cols-7 border-b border-zinc-100 bg-zinc-50">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <p key={d} className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-zinc-400">{d}</p>
                    ))}
                  </div>
                  <div className="grid grid-cols-7">
                    {calendarCells.map((day, i) => {
                      const dateStr = day ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
                      const dayEvents = events.filter((e) => e.date === dateStr);
                      const isToday = day === now.getDate();
                      return (
                        <div key={i} className={`min-h-20 border-b border-r border-zinc-100 p-2 ${day ? "" : "bg-zinc-50/60"}`}>
                          {day && (
                            <>
                              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold ${isToday ? "bg-zinc-900 text-lime-300" : "text-zinc-500"}`}>{day}</span>
                              {dayEvents.map((e) => (
                                <p key={e.id} className="mt-1 truncate rounded bg-lime-100 px-1.5 py-0.5 text-[10px] font-semibold text-lime-900">{e.time} {e.title}</p>
                              ))}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row">
                  <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Event title…" className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm outline-none focus:border-zinc-400" />
                  <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="rounded-xl border border-zinc-200 px-3 py-2.5 text-sm outline-none focus:border-zinc-400" />
                  <input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} className="rounded-xl border border-zinc-200 px-3 py-2.5 text-sm outline-none focus:border-zinc-400" />
                  <button onClick={addEvent} className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-700 active:scale-95">Add event</button>
                </div>
                <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                  {events.map((e) => (
                    <div key={e.id} className="group flex items-center gap-4 border-b border-zinc-100 px-4 py-3 last:border-0 hover:bg-zinc-50">
                      <span className="font-mono text-xs font-bold text-zinc-400">{e.date} · {e.time}</span>
                      <span className="flex-1 truncate text-sm font-medium">{e.title}</span>
                      <button onClick={() => setEvents(events.filter((x) => x.id !== e.id))} className="text-xs font-medium text-zinc-300 opacity-0 transition hover:text-red-600 group-hover:opacity-100">Delete</button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {view === "analytics" && (
              <>
                <PageHeader eyebrow="Analytics" title="Productivity analytics" subtitle="Patterns from your work — completion, throughput, and where your effort goes." />
                <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                  {[["Completion", completion + "%"], ["Tasks done", doneCount], ["Open", pending.length], ["Day streak", "6 days"]].map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-zinc-200 bg-white p-5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">{label}</p>
                      <p className="mt-2 font-mono text-2xl font-bold">{value}</p>
                    </div>
                  ))}
                </div>
                <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
                  <h2 className="text-sm font-bold">Weekly throughput</h2>
                  <p className="text-xs text-zinc-400">Tasks completed per day this week</p>
                  <div className="mt-6 flex h-44 items-end gap-3">
                    {weekData.map((d) => (
                      <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-zinc-500">{d.done}</span>
                        <div className={`w-full rounded-t-md transition-all duration-500 ${d.day === "Sun" ? "bg-zinc-900" : "bg-zinc-200 hover:bg-lime-300"}`} style={{ height: d.done * 16 + "px" }} />
                        <span className="text-[11px] font-medium text-zinc-400">{d.day}</span>
                      </div>
                    ))}
                  </div>
                </section>
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                    <h2 className="text-sm font-bold">Open work by priority</h2>
                    <div className="mt-4 space-y-4">
                      {["high", "medium", "low"].map((p) => {
                        const count = pending.filter((t) => t.priority === p).length;
                        const pct = pending.length === 0 ? 0 : Math.round((count / pending.length) * 100);
                        return (
                          <div key={p}>
                            <div className="flex justify-between text-xs font-medium capitalize text-zinc-500"><span>{p}</span><span className="font-mono">{count} · {pct}%</span></div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-100">
                              <div className={`h-full rounded-full transition-all duration-500 ${priorityMeta[p].dot}`} style={{ width: pct + "%" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                  <section className="rounded-2xl border border-zinc-200 bg-white p-5">
                    <h2 className="text-sm font-bold">Insights</h2>
                    <ul className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-600">
                      <li>• You complete the most tasks on <span className="font-semibold text-zinc-900">Saturdays</span> — protect that deep-work block.</li>
                      <li>• <span className="font-semibold text-zinc-900">{highPending.length} high-priority</span> tasks are open right now.</li>
                      <li>• Current completion is <span className="font-semibold text-zinc-900">{completion}%</span> of today's list.</li>
                    </ul>
                  </section>
                </div>
              </>
            )}

            {view === "ai" && (
              <>
                <PageHeader eyebrow="AI Brief" title="Your intelligent brief" subtitle="Structured intelligence from your own data — next actions, workload, and a generated plan. The Gemini-powered version arrives with the backend." />
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl bg-zinc-950 p-5 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Next best action</p>
                    <p className="mt-3 font-semibold leading-snug">{nextAction ? nextAction.title : "Plan tomorrow"}</p>
                    <p className="mt-1 text-xs text-zinc-400">{nextAction ? `${nextAction.project} · ${nextAction.estimate}` : "All clear"}</p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Workload</p>
                    <p className="mt-3 font-mono text-2xl font-bold">{pending.length} open</p>
                    <p className="mt-1 text-xs text-zinc-500">{highPending.length} high priority{highPending.length > 1 ? " — consider deferring one" : ""}</p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Momentum</p>
                    <p className="mt-3 font-mono text-2xl font-bold">{completion}%</p>
                    <p className="mt-1 text-xs text-zinc-500">of today's list complete</p>
                  </div>
                </div>
                <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold">Plan my day</h2>
                      <p className="text-xs text-zinc-400">Your open tasks, ordered by priority</p>
                    </div>
                    <button onClick={() => setPlanGenerated(true)} className="rounded-xl bg-lime-300 px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-lime-200 active:scale-95">
                      Generate plan
                    </button>
                  </div>
                  {planGenerated ? (
                    <ol className="mt-5 space-y-3">
                      {planOrder.map((t, i) => (
                        <li key={t.id} className="flex items-center gap-4 rounded-xl border border-zinc-100 px-4 py-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 font-mono text-xs font-bold text-lime-300">{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{t.title}</p>
                            <p className="text-xs text-zinc-400">{t.project} · {t.estimate} · {t.priority} priority</p>
                          </div>
                        </li>
                      ))}
                      {planOrder.length === 0 && <p className="text-sm text-zinc-400">Nothing open — enjoy the clear day.</p>}
                    </ol>
                  ) : (
                    <p className="mt-5 rounded-xl border-2 border-dashed border-zinc-200 px-4 py-10 text-center text-sm text-zinc-400">
                      Click Generate plan and I'll order your day.
                    </p>
                  )}
                </section>
              </>
            )}

            <p className="py-8 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300">
              Productivity Assistant · Built by Parth
            </p>
          </div>
        </main>
      </div>

      {/* Right rail */}
      <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-zinc-200 bg-white xl:block">
        <div className="space-y-6 p-5">
          <section className="rounded-2xl bg-zinc-950 p-5 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Focus session</p>
            <p className="mt-3 font-mono text-5xl font-bold tracking-tight">{timerLabel}</p>
            <p className="mt-2 truncate text-sm text-zinc-400">{nextAction ? nextAction.title : "No pending task"}</p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setTimerRunning(!timerRunning)} className="flex-1 rounded-lg bg-lime-300 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-lime-200 active:scale-95">
                {timerRunning ? "Pause" : "Start focus"}
              </button>
              <button onClick={() => { setTimerRunning(false); setSecondsLeft(25 * 60); }} className="rounded-lg bg-white/10 px-4 py-2.5 text-sm font-medium transition hover:bg-white/20">
                Reset
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Daily brief</h2>
              <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime-300">AI</span>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-600">
              <p><span className="font-semibold text-zinc-900">Next best action:</span> {nextAction ? nextAction.title : "Plan tomorrow"}.</p>
              <p><span className="font-semibold text-zinc-900">Workload:</span> {pending.length} open tasks, {highPending.length} high priority.</p>
              <p><span className="font-semibold text-zinc-900">Momentum:</span> {completion}% of today's list is complete.</p>
            </div>
            <button onClick={() => setView("ai")} className="mt-4 text-xs font-semibold text-zinc-500 hover:text-zinc-900">Open AI Brief →</button>
          </section>

          <section>
            <h2 className="text-sm font-bold">Today's timeline</h2>
            <div className="mt-4">
              {timeline.map((item, i) => (
                <div key={item.time} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < timeline.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-zinc-200" />}
                  <span className={`relative mt-1 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-white ${item.color}`} />
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold text-zinc-400">{item.time} · {item.tag}</p>
                    <p className="mt-0.5 text-sm font-medium leading-snug">{item.title}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 p-5">
            <h2 className="text-sm font-bold">Upcoming deadlines</h2>
            <div className="mt-3 space-y-3">
              {pending.slice(0, 4).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-zinc-600">{t.title}</span>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-zinc-400">{t.due}</span>
                </div>
              ))}
              {pending.length === 0 && <p className="text-sm text-zinc-400">All clear.</p>}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

export default App;