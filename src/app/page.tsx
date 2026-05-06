"use client";

import { useEffect, useMemo, useState } from "react";

type Priority = "high" | "medium" | "low";
type Status = "todo" | "doing" | "done";
type Context = "work" | "personal";

type Task = {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  context: Context;
  label: string;
  color: string;
  reminder: string;
  createdAt: string;
};

type Preferences = {
  workStart: string;
  workEnd: string;
  usageWindow: string;
  reminderTone: "focused" | "balanced" | "gentle";
};

const initialTasks: Task[] = [
  {
    id: "task-1",
    title: "Prepare weekly stakeholder update",
    description: "Summarize delivery status, risks, and next decisions.",
    priority: "high",
    status: "doing",
    context: "work",
    label: "Reporting",
    color: "amber",
    reminder: "Today 15:30",
    createdAt: "2026-05-06T09:00:00.000Z",
  },
  {
    id: "task-2",
    title: "Book annual health appointment",
    description: "Find an available morning slot this month.",
    priority: "medium",
    status: "todo",
    context: "personal",
    label: "Life admin",
    color: "teal",
    reminder: "Tomorrow 09:00",
    createdAt: "2026-05-06T09:10:00.000Z",
  },
  {
    id: "task-3",
    title: "Review reminder personalization rules",
    description: "Check which task types are completed fastest.",
    priority: "low",
    status: "done",
    context: "work",
    label: "Product",
    color: "rose",
    reminder: "None",
    createdAt: "2026-05-06T09:20:00.000Z",
  },
];

const initialPreferences: Preferences = {
  workStart: "09:00",
  workEnd: "18:00",
  usageWindow: "Morning and late afternoon",
  reminderTone: "balanced",
};

const colorClasses: Record<string, string> = {
  amber: "border-amber-300 bg-amber-100 text-amber-950",
  teal: "border-teal-300 bg-teal-100 text-teal-950",
  rose: "border-rose-300 bg-rose-100 text-rose-950",
  indigo: "border-indigo-300 bg-indigo-100 text-indigo-950",
};

const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function makeId() {
  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function inferContext(text: string): Context {
  const personalSignals = ["doctor", "appointment", "home", "family", "gym", "bank", "health"];
  return personalSignals.some((signal) => text.toLowerCase().includes(signal)) ? "personal" : "work";
}

function inferPriority(text: string): Priority {
  const lower = text.toLowerCase();
  if (["urgent", "today", "critical", "asap", "deadline"].some((signal) => lower.includes(signal))) {
    return "high";
  }
  if (["next week", "later", "someday", "optional"].some((signal) => lower.includes(signal))) {
    return "low";
  }
  return "medium";
}

function structureInput(input: string, preferences: Preferences): Task[] {
  return input
    .split(/\n|;|\./)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const context = inferContext(line);
      const priority = inferPriority(line);
      return {
        id: makeId(),
        title: line.length > 64 ? `${line.slice(0, 61)}...` : line,
        description: `Structured from capture. Suggested because it matches ${context} context and ${priority} priority.`,
        priority,
        status: "todo" as Status,
        context,
        label: context === "work" ? "Work" : "Personal",
        color: context === "work" ? "amber" : "teal",
        reminder:
          priority === "high"
            ? `Next focus window (${preferences.workStart})`
            : preferences.reminderTone === "gentle"
              ? "Tomorrow"
              : "Next available work block",
        createdAt: new Date().toISOString(),
      };
    });
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [draft, setDraft] = useState(
    "Send revised proposal today; book doctor appointment; review product roadmap notes before Friday"
  );
  const [candidates, setCandidates] = useState<Task[]>([]);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [activeRole, setActiveRole] = useState<"user" | "admin">("user");
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const storedTasks = window.localStorage.getItem("todo-ai.tasks");
    const storedPrefs = window.localStorage.getItem("todo-ai.preferences");
    if (storedTasks) setTasks(JSON.parse(storedTasks) as Task[]);
    if (storedPrefs) setPreferences(JSON.parse(storedPrefs) as Preferences);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    window.localStorage.setItem("todo-ai.tasks", JSON.stringify(tasks));
  }, [tasks, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    window.localStorage.setItem("todo-ai.preferences", JSON.stringify(preferences));
  }, [preferences, isLoaded]);

  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]),
    [tasks]
  );

  const stats = useMemo(
    () => ({
      total: tasks.length,
      high: tasks.filter((task) => task.priority === "high").length,
      reminders: tasks.filter((task) => task.reminder !== "None").length,
      done: tasks.filter((task) => task.status === "done").length,
    }),
    [tasks]
  );

  function runAiStructuring() {
    setCandidates(structureInput(draft, preferences));
  }

  function saveCandidates() {
    setTasks((current) => [...candidates, ...current]);
    setCandidates([]);
    setDraft("");
  }

  function updateCandidate(id: string, patch: Partial<Task>) {
    setCandidates((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
  }

  function updateTask(id: string, patch: Partial<Task>) {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
  }

  function removeTask(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  return (
    <main className="min-h-screen bg-[#f6f4ef] text-[#171512]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-[#d8d1c3] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-[#6d5d41]">Personal AI task workspace</p>
            <h1 className="mt-1 text-3xl font-semibold text-[#171512]">Vibecode Todo</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={`h-10 rounded-md border px-4 text-sm font-medium ${
                activeRole === "user" ? "border-[#171512] bg-[#171512] text-white" : "border-[#c9bfac] bg-white"
              }`}
              onClick={() => setActiveRole("user")}
            >
              User workspace
            </button>
            <button
              className={`h-10 rounded-md border px-4 text-sm font-medium ${
                activeRole === "admin" ? "border-[#171512] bg-[#171512] text-white" : "border-[#c9bfac] bg-white"
              }`}
              onClick={() => setActiveRole("admin")}
            >
              Admin
            </button>
          </div>
        </header>

        {activeRole === "user" ? (
          <UserWorkspace
            candidates={candidates}
            draft={draft}
            preferences={preferences}
            saveCandidates={saveCandidates}
            setDraft={setDraft}
            setPreferences={setPreferences}
            setView={setView}
            sortedTasks={sortedTasks}
            stats={stats}
            tasks={tasks}
            updateCandidate={updateCandidate}
            updateTask={updateTask}
            removeTask={removeTask}
            view={view}
            runAiStructuring={runAiStructuring}
          />
        ) : (
          <AdminWorkspace tasks={tasks} />
        )}
      </div>
    </main>
  );
}

function UserWorkspace(props: {
  candidates: Task[];
  draft: string;
  preferences: Preferences;
  saveCandidates: () => void;
  setDraft: (value: string) => void;
  setPreferences: (value: Preferences) => void;
  setView: (value: "table" | "kanban") => void;
  sortedTasks: Task[];
  stats: { total: number; high: number; reminders: number; done: number };
  tasks: Task[];
  updateCandidate: (id: string, patch: Partial<Task>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  view: "table" | "kanban";
  runAiStructuring: () => void;
}) {
  const {
    candidates,
    draft,
    preferences,
    saveCandidates,
    setDraft,
    setPreferences,
    setView,
    sortedTasks,
    stats,
    tasks,
    updateCandidate,
    updateTask,
    removeTask,
    view,
    runAiStructuring,
  } = props;

  return (
    <div className="grid gap-5 xl:grid-cols-[390px_1fr]">
      <section className="flex flex-col gap-5">
        <div className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Fast capture</h2>
            <span className="rounded-md bg-[#e8f3ef] px-2 py-1 text-xs font-semibold text-[#11483c]">
              AI review
            </span>
          </div>
          <textarea
            className="mt-4 min-h-36 w-full resize-none rounded-md border border-[#c9bfac] bg-[#fffdf8] p-3 text-sm outline-none focus:border-[#21695b]"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Unstructured task input"
          />
          <button
            className="mt-3 h-11 w-full rounded-md bg-[#21695b] px-4 text-sm font-semibold text-white hover:bg-[#185246]"
            onClick={runAiStructuring}
          >
            Structure with AI
          </button>
        </div>

        <div className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Personalization</h2>
          <div className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium">
              Work starts
              <input
                className="h-10 rounded-md border border-[#c9bfac] px-3"
                value={preferences.workStart}
                onChange={(event) => setPreferences({ ...preferences, workStart: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Work ends
              <input
                className="h-10 rounded-md border border-[#c9bfac] px-3"
                value={preferences.workEnd}
                onChange={(event) => setPreferences({ ...preferences, workEnd: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Usage pattern
              <input
                className="h-10 rounded-md border border-[#c9bfac] px-3"
                value={preferences.usageWindow}
                onChange={(event) => setPreferences({ ...preferences, usageWindow: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Reminder behavior
              <select
                className="h-10 rounded-md border border-[#c9bfac] px-3"
                value={preferences.reminderTone}
                onChange={(event) =>
                  setPreferences({ ...preferences, reminderTone: event.target.value as Preferences["reminderTone"] })
                }
              >
                <option value="focused">Focused</option>
                <option value="balanced">Balanced</option>
                <option value="gentle">Gentle</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Tasks" value={stats.total} />
          <Stat label="High priority" value={stats.high} />
          <Stat label="Reminders" value={stats.reminders} />
          <Stat label="Done" value={stats.done} />
        </div>

        {candidates.length > 0 && (
          <div className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-semibold">AI task candidates</h2>
              <button
                className="h-10 rounded-md bg-[#171512] px-4 text-sm font-semibold text-white"
                onClick={saveCandidates}
              >
                Save approved tasks
              </button>
            </div>
            <div className="mt-4 grid gap-3">
              {candidates.map((task) => (
                <TaskEditor key={task.id} task={task} updateTask={updateCandidate} />
              ))}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold">Task workspace</h2>
            <div className="flex gap-2">
              <button
                className={`h-10 rounded-md border px-4 text-sm font-medium ${
                  view === "table" ? "border-[#171512] bg-[#171512] text-white" : "border-[#c9bfac]"
                }`}
                onClick={() => setView("table")}
              >
                Table
              </button>
              <button
                className={`h-10 rounded-md border px-4 text-sm font-medium ${
                  view === "kanban" ? "border-[#171512] bg-[#171512] text-white" : "border-[#c9bfac]"
                }`}
                onClick={() => setView("kanban")}
              >
                Kanban
              </button>
            </div>
          </div>
          <div className="mt-4">
            {view === "table" ? (
              <TaskTable tasks={sortedTasks} updateTask={updateTask} removeTask={removeTask} />
            ) : (
              <Kanban tasks={tasks} updateTask={updateTask} />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-[#6d5d41]">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

function Badge({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold ${colorClasses[color]}`}>
      {children}
    </span>
  );
}

function TaskEditor({ task, updateTask }: { task: Task; updateTask: (id: string, patch: Partial<Task>) => void }) {
  return (
    <div className="grid gap-3 rounded-lg border border-[#d8d1c3] bg-[#fffdf8] p-3 lg:grid-cols-[1fr_150px_150px]">
      <label className="grid gap-1 text-sm font-medium">
        Title
        <input
          className="h-10 rounded-md border border-[#c9bfac] px-3"
          value={task.title}
          onChange={(event) => updateTask(task.id, { title: event.target.value })}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Priority
        <select
          className="h-10 rounded-md border border-[#c9bfac] px-3"
          value={task.priority}
          onChange={(event) => updateTask(task.id, { priority: event.target.value as Priority })}
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Context
        <select
          className="h-10 rounded-md border border-[#c9bfac] px-3"
          value={task.context}
          onChange={(event) =>
            updateTask(task.id, {
              context: event.target.value as Context,
              label: event.target.value === "work" ? "Work" : "Personal",
              color: event.target.value === "work" ? "amber" : "teal",
            })
          }
        >
          <option value="work">Work</option>
          <option value="personal">Personal</option>
        </select>
      </label>
    </div>
  );
}

function TaskTable({
  tasks,
  updateTask,
  removeTask,
}: {
  tasks: Task[];
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#d8d1c3] text-[#6d5d41]">
            <th className="py-3 pr-3 font-semibold">Task</th>
            <th className="py-3 pr-3 font-semibold">Context</th>
            <th className="py-3 pr-3 font-semibold">Priority</th>
            <th className="py-3 pr-3 font-semibold">Status</th>
            <th className="py-3 pr-3 font-semibold">Reminder</th>
            <th className="py-3 pr-3 font-semibold">Action</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id} className="border-b border-[#eee7da]">
              <td className="py-3 pr-3">
                <p className="font-semibold">{task.title}</p>
                <p className="mt-1 max-w-md text-xs text-[#6d5d41]">{task.description}</p>
              </td>
              <td className="py-3 pr-3">
                <Badge color={task.color}>{task.label}</Badge>
              </td>
              <td className="py-3 pr-3 capitalize">{task.priority}</td>
              <td className="py-3 pr-3">
                <select
                  className="h-9 rounded-md border border-[#c9bfac] bg-white px-2"
                  value={task.status}
                  onChange={(event) => updateTask(task.id, { status: event.target.value as Status })}
                >
                  <option value="todo">Todo</option>
                  <option value="doing">Doing</option>
                  <option value="done">Done</option>
                </select>
              </td>
              <td className="py-3 pr-3">{task.reminder}</td>
              <td className="py-3 pr-3">
                <button className="h-9 rounded-md border border-[#c9bfac] px-3 text-sm" onClick={() => removeTask(task.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Kanban({ tasks, updateTask }: { tasks: Task[]; updateTask: (id: string, patch: Partial<Task>) => void }) {
  const columns: Status[] = ["todo", "doing", "done"];
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {columns.map((status) => (
        <div key={status} className="min-h-72 rounded-lg border border-[#d8d1c3] bg-[#fffdf8] p-3">
          <h3 className="text-sm font-semibold uppercase text-[#6d5d41]">{status}</h3>
          <div className="mt-3 grid gap-3">
            {tasks
              .filter((task) => task.status === status)
              .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority])
              .map((task) => (
                <div key={task.id} className="rounded-md border border-[#d8d1c3] bg-white p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{task.title}</p>
                    <Badge color={task.color}>{task.context}</Badge>
                  </div>
                  <p className="mt-2 text-xs text-[#6d5d41]">{task.description}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold capitalize">{task.priority}</span>
                    <select
                      className="h-9 rounded-md border border-[#c9bfac] bg-white px-2 text-sm"
                      value={task.status}
                      onChange={(event) => updateTask(task.id, { status: event.target.value as Status })}
                    >
                      <option value="todo">Todo</option>
                      <option value="doing">Doing</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminWorkspace({ tasks }: { tasks: Task[] }) {
  const userRows = [
    { name: "demo.user@vibecode.local", status: "Active", role: "End user", permissions: "Task workspace" },
    { name: "admin@vibecode.local", status: "Active", role: "System admin", permissions: "Users, config" },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <section className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">User and permission management</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#d8d1c3] text-[#6d5d41]">
                <th className="py-3 pr-3">User</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">Role</th>
                <th className="py-3 pr-3">Permissions</th>
              </tr>
            </thead>
            <tbody>
              {userRows.map((user) => (
                <tr key={user.name} className="border-b border-[#eee7da]">
                  <td className="py-3 pr-3 font-semibold">{user.name}</td>
                  <td className="py-3 pr-3">{user.status}</td>
                  <td className="py-3 pr-3">{user.role}</td>
                  <td className="py-3 pr-3">{user.permissions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="rounded-lg border border-[#d8d1c3] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Privacy-safe diagnostics</h2>
        <div className="mt-4 grid gap-3 text-sm">
          <Diagnostic label="Saved tasks" value={tasks.length.toString()} />
          <Diagnostic label="AI structuring" value="Available" />
          <Diagnostic label="Reminder processing" value="Nominal" />
          <Diagnostic label="Private task text" value="Hidden from admin" />
        </div>
      </aside>
    </div>
  );
}

function Diagnostic({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-[#d8d1c3] bg-[#fffdf8] px-3 py-2">
      <span className="text-[#6d5d41]">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
