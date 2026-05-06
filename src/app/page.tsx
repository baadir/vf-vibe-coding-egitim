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

type Category = {
  id: string;
  name: string;
  color: string;
  context: Context;
};

type Preferences = {
  id?: string;
  workStart: string;
  workEnd: string;
  usageWindow: string;
  reminderTone: "focused" | "balanced" | "gentle";
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  status: string;
  role: string;
  permissions: string;
};

const initialPreferences: Preferences = {
  workStart: "09:00",
  workEnd: "18:00",
  usageWindow: "Morning and late afternoon",
  reminderTone: "balanced",
};

const initialCategories: Category[] = [
  { id: "cat-work", name: "Work", color: "amber", context: "work" },
  { id: "cat-personal", name: "Personal", color: "teal", context: "personal" },
  { id: "cat-product", name: "Product", color: "rose", context: "work" },
  { id: "cat-deep-work", name: "Deep work", color: "indigo", context: "work" },
  { id: "cat-life-admin", name: "Life admin", color: "emerald", context: "personal" },
];

const emptyTaskForm = {
  title: "",
  description: "",
  priority: "medium" as Priority,
  status: "todo" as Status,
  context: "work" as Context,
  label: "Work",
  color: "amber",
  reminder: "",
};

const emptyCategoryForm = {
  name: "",
  context: "work" as Context,
  color: "amber",
};

const colorClasses: Record<string, string> = {
  amber: "border-amber-300 bg-amber-100 text-amber-950",
  teal: "border-teal-300 bg-teal-100 text-teal-950",
  rose: "border-rose-300 bg-rose-100 text-rose-950",
  indigo: "border-indigo-300 bg-indigo-100 text-indigo-950",
  emerald: "border-emerald-300 bg-emerald-100 text-emerald-950",
  sky: "border-sky-300 bg-sky-100 text-sky-950",
  violet: "border-violet-300 bg-violet-100 text-violet-950",
  slate: "border-slate-300 bg-slate-100 text-slate-950",
  lime: "border-lime-300 bg-lime-100 text-lime-950",
  orange: "border-orange-300 bg-orange-100 text-orange-950",
};

const colorSwatches: Record<string, string> = {
  amber: "bg-amber-400",
  teal: "bg-teal-400",
  rose: "bg-rose-400",
  indigo: "bg-indigo-400",
  emerald: "bg-emerald-400",
  sky: "bg-sky-400",
  violet: "bg-violet-400",
  slate: "bg-slate-400",
  lime: "bg-lime-400",
  orange: "bg-orange-400",
};

const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState(
    "Send revised proposal today; book doctor appointment; review product roadmap notes before Friday"
  );
  const [candidates, setCandidates] = useState<Task[]>([]);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [activeRole, setActiveRole] = useState<"user" | "admin">("user");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStructuring, setIsStructuring] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const response = await fetch("/api/bootstrap", { cache: "no-store" });
        if (!response.ok) throw new Error("Workspace data could not be loaded.");
        const data = await response.json();
        setTasks(data.tasks);
        setCategories(data.categories);
        setPreferences(data.preferences);
        setUsers(data.users);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Workspace data could not be loaded.");
      } finally {
        setIsLoading(false);
      }
    }

    loadWorkspace();
  }, []);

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

  async function runAiStructuring() {
    if (!draft.trim() || isStructuring) return;
    setErrorMessage("");
    setIsStructuring(true);
    try {
      const response = await fetch("/api/ai/structure-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: draft }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI structuring failed.");
      setCandidates(data as Task[]);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "AI structuring failed.");
    } finally {
      setIsStructuring(false);
    }
  }

  async function saveCandidates() {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(candidates),
    });
    if (!response.ok) return;
    const savedTasks = (await response.json()) as Task[];
    setTasks((current) => [...savedTasks, ...current]);
    setCandidates([]);
    setDraft("");
  }

  function updateCandidate(id: string, patch: Partial<Task>) {
    setCandidates((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
  }

  async function updateTask(id: string, patch: Partial<Task>) {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));
    const response = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!response.ok) {
      const tasksResponse = await fetch("/api/tasks", { cache: "no-store" });
      if (tasksResponse.ok) setTasks(await tasksResponse.json());
    }
  }

  async function removeTask(id: string) {
    const previousTasks = tasks;
    setTasks((current) => current.filter((task) => task.id !== id));
    const response = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!response.ok) setTasks(previousTasks);
  }

  async function createManualTask() {
    if (!taskForm.title.trim()) return;
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...taskForm,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        reminder: taskForm.reminder.trim() || "None",
      }),
    });
    if (!response.ok) return;
    const savedTask = (await response.json()) as Task;
    setTasks((current) => [savedTask, ...current]);
    setTaskForm(emptyTaskForm);
    setIsTaskModalOpen(false);
  }

  function openTaskEditor(task: Task) {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      context: task.context,
      label: task.label,
      color: task.color,
      reminder: task.reminder === "None" ? "" : task.reminder,
    });
    setIsTaskModalOpen(true);
  }

  async function saveTaskForm() {
    if (editingTask) {
      await updateTask(editingTask.id, {
        ...taskForm,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        reminder: taskForm.reminder.trim() || "None",
      });
      setEditingTask(null);
      setTaskForm(emptyTaskForm);
      setIsTaskModalOpen(false);
      return;
    }

    await createManualTask();
  }

  function closeTaskModal() {
    setEditingTask(null);
    setTaskForm(emptyTaskForm);
    setIsTaskModalOpen(false);
  }

  async function createCategory() {
    const name = categoryForm.name.trim();
    if (!name) return;
    const response = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...categoryForm, name }),
    });
    if (!response.ok) return;
    const category = (await response.json()) as Category;
    setCategories((current) => [...current, category]);
    setTaskForm({
      ...taskForm,
      context: category.context,
      label: category.name,
      color: category.color,
    });
    setCategoryForm(emptyCategoryForm);
  }

  async function updatePreferences(nextPreferences: Preferences) {
    setPreferences(nextPreferences);
    await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextPreferences),
    });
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
            setPreferences={updatePreferences}
            setView={setView}
            setIsTaskModalOpen={setIsTaskModalOpen}
            sortedTasks={sortedTasks}
            stats={stats}
            tasks={tasks}
            updateCandidate={updateCandidate}
            updateTask={updateTask}
            removeTask={removeTask}
            openTaskEditor={openTaskEditor}
            view={view}
            runAiStructuring={runAiStructuring}
            isStructuring={isStructuring}
          />
        ) : (
          <AdminWorkspace tasks={tasks} users={users} />
        )}
        {isTaskModalOpen && (
          <TaskCreateModal
            close={closeTaskModal}
            categories={categories}
            categoryForm={categoryForm}
            isEditing={Boolean(editingTask)}
            createManualTask={saveTaskForm}
            createCategory={createCategory}
            setCategoryForm={setCategoryForm}
            setTaskForm={setTaskForm}
            taskForm={taskForm}
          />
        )}
        {isLoading && (
          <div className="fixed bottom-4 right-4 rounded-md border border-[#d8d1c3] bg-white px-3 py-2 text-sm shadow-sm">
            Loading database workspace...
          </div>
        )}
        {errorMessage && (
          <div className="fixed bottom-4 right-4 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-950 shadow-sm">
            {errorMessage}
          </div>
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
  setIsTaskModalOpen: (value: boolean) => void;
  sortedTasks: Task[];
  stats: { total: number; high: number; reminders: number; done: number };
  tasks: Task[];
  updateCandidate: (id: string, patch: Partial<Task>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  openTaskEditor: (task: Task) => void;
  view: "table" | "kanban";
  runAiStructuring: () => void;
  isStructuring: boolean;
}) {
  const {
    candidates,
    draft,
    preferences,
    saveCandidates,
    setDraft,
    setPreferences,
    setView,
    setIsTaskModalOpen,
    sortedTasks,
    stats,
    tasks,
    updateCandidate,
    updateTask,
    removeTask,
    openTaskEditor,
    view,
    runAiStructuring,
    isStructuring,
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
            className="mt-3 h-11 w-full rounded-md bg-[#21695b] px-4 text-sm font-semibold text-white hover:bg-[#185246] disabled:cursor-not-allowed disabled:bg-[#8fb5ad]"
            onClick={runAiStructuring}
            disabled={isStructuring || !draft.trim()}
          >
            {isStructuring ? "Structuring with OpenAI..." : "Structure with AI"}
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
            <div className="flex flex-wrap gap-2">
              <button
                className="h-10 rounded-md bg-[#21695b] px-4 text-sm font-semibold text-white hover:bg-[#185246]"
                onClick={() => setIsTaskModalOpen(true)}
              >
                New task
              </button>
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
              <TaskTable
                tasks={sortedTasks}
                updateTask={updateTask}
                removeTask={removeTask}
                openTaskEditor={openTaskEditor}
              />
            ) : (
              <Kanban tasks={tasks} updateTask={updateTask} openTaskEditor={openTaskEditor} />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function TaskCreateModal({
  categories,
  categoryForm,
  close,
  createCategory,
  createManualTask,
  isEditing,
  setCategoryForm,
  setTaskForm,
  taskForm,
}: {
  categories: Category[];
  categoryForm: typeof emptyCategoryForm;
  close: () => void;
  createCategory: () => void;
  createManualTask: () => void;
  isEditing: boolean;
  setCategoryForm: (value: typeof emptyCategoryForm) => void;
  setTaskForm: (value: typeof emptyTaskForm) => void;
  taskForm: typeof emptyTaskForm;
}) {
  function updateContext(context: Context) {
    setTaskForm({
      ...taskForm,
      context,
      label: context === "work" ? "Work" : "Personal",
      color: context === "work" ? "amber" : "teal",
    });
  }

  function selectCategory(categoryName: string) {
    const category = categories.find((item) => item.name === categoryName);
    if (!category) return;
    setTaskForm({
      ...taskForm,
      context: category.context,
      label: category.name,
      color: category.color,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl rounded-lg border border-[#d8d1c3] bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">{isEditing ? "Edit task" : "Create task"}</h2>
            <p className="mt-1 text-sm text-[#6d5d41]">
              {isEditing ? "Update the selected task fields." : "Add a task manually without AI structuring."}
            </p>
          </div>
          <button className="h-9 rounded-md border border-[#c9bfac] px-3 text-sm" onClick={close}>
            Close
          </button>
        </div>

        <div className="mt-5 grid gap-4">
          <label className="grid gap-1 text-sm font-medium">
            Title
            <input
              className="h-11 rounded-md border border-[#c9bfac] px-3"
              value={taskForm.title}
              onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
              autoFocus
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Description
            <textarea
              className="min-h-24 resize-none rounded-md border border-[#c9bfac] p-3"
              value={taskForm.description}
              onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">
              Context
              <select
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                value={taskForm.context}
                onChange={(event) => updateContext(event.target.value as Context)}
              >
                <option value="work">Work</option>
                <option value="personal">Personal</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Category
              <select
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                value={taskForm.label}
                onChange={(event) => selectCategory(event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Priority
              <select
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                value={taskForm.priority}
                onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value as Priority })}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Status
              <select
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                value={taskForm.status}
                onChange={(event) => setTaskForm({ ...taskForm, status: event.target.value as Status })}
              >
                <option value="todo">Todo</option>
                <option value="doing">Doing</option>
                <option value="done">Done</option>
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Label
              <input
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                value={taskForm.label}
                onChange={(event) => setTaskForm({ ...taskForm, label: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Reminder
              <input
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                placeholder="Today 16:00"
                value={taskForm.reminder}
                onChange={(event) => setTaskForm({ ...taskForm, reminder: event.target.value })}
              />
            </label>
          </div>
          <div className="rounded-lg border border-[#d8d1c3] bg-[#fffdf8] p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Task color</p>
              <Badge color={taskForm.color}>{taskForm.label || "Selected category"}</Badge>
            </div>
            <ColorPicker
              selectedColor={taskForm.color}
              setSelectedColor={(color) => setTaskForm({ ...taskForm, color })}
            />
          </div>
          <div className="rounded-lg border border-[#d8d1c3] bg-[#fffdf8] p-3">
            <p className="text-sm font-semibold">Add category</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_150px]">
              <input
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                placeholder="Category name"
                value={categoryForm.name}
                onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })}
              />
              <select
                className="h-11 rounded-md border border-[#c9bfac] px-3"
                value={categoryForm.context}
                onChange={(event) => setCategoryForm({ ...categoryForm, context: event.target.value as Context })}
              >
                <option value="work">Work</option>
                <option value="personal">Personal</option>
              </select>
            </div>
            <ColorPicker
              selectedColor={categoryForm.color}
              setSelectedColor={(color) => setCategoryForm({ ...categoryForm, color })}
            />
            <button className="mt-3 h-10 rounded-md border border-[#c9bfac] px-4 text-sm font-semibold" onClick={createCategory}>
              Add category with color
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button className="h-11 rounded-md border border-[#c9bfac] px-4 text-sm font-semibold" onClick={close}>
            Cancel
          </button>
          <button className="h-11 rounded-md bg-[#171512] px-4 text-sm font-semibold text-white" onClick={createManualTask}>
            {isEditing ? "Save changes" : "Create task"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ColorPicker({
  selectedColor,
  setSelectedColor,
}: {
  selectedColor: string;
  setSelectedColor: (color: string) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {Object.entries(colorSwatches).map(([color, swatchClass]) => (
        <button
          key={color}
          className={`h-9 w-9 rounded-full border-2 ${swatchClass} ${
            selectedColor === color ? "border-[#171512] ring-2 ring-[#171512]/20" : "border-white"
          }`}
          onClick={() => setSelectedColor(color)}
          title={color}
          aria-label={`Select ${color} color`}
        />
      ))}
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
  openTaskEditor,
}: {
  tasks: Task[];
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  openTaskEditor: (task: Task) => void;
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
                <div className="flex gap-2">
                <button className="h-9 rounded-md border border-[#c9bfac] px-3 text-sm" onClick={() => openTaskEditor(task)}>
                  Edit
                </button>
                <button className="h-9 rounded-md border border-[#c9bfac] px-3 text-sm" onClick={() => removeTask(task.id)}>
                  Delete
                </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Kanban({
  tasks,
  updateTask,
  openTaskEditor,
}: {
  tasks: Task[];
  updateTask: (id: string, patch: Partial<Task>) => void;
  openTaskEditor: (task: Task) => void;
}) {
  const columns: Status[] = ["todo", "doing", "done"];
  const [dragOverStatus, setDragOverStatus] = useState<Status | null>(null);

  function handleDrop(event: React.DragEvent<HTMLDivElement>, status: Status) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/task-id");
    setDragOverStatus(null);
    if (!taskId) return;
    const task = tasks.find((item) => item.id === taskId);
    if (!task || task.status === status) return;
    updateTask(task.id, { status });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {columns.map((status) => (
        <div
          key={status}
          className={`min-h-72 rounded-lg border p-3 transition-colors ${
            dragOverStatus === status ? "border-[#21695b] bg-[#e8f3ef]" : "border-[#d8d1c3] bg-[#fffdf8]"
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setDragOverStatus(status);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setDragOverStatus(null);
            }
          }}
          onDrop={(event) => handleDrop(event, status)}
        >
          <h3 className="text-sm font-semibold uppercase text-[#6d5d41]">{status}</h3>
          <div className="mt-3 grid gap-3">
            {tasks
              .filter((task) => task.status === status)
              .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority])
              .map((task) => (
                <div
                  key={task.id}
                  className="cursor-grab rounded-md border border-[#d8d1c3] bg-white p-3 active:cursor-grabbing"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/task-id", task.id);
                  }}
                  onDragEnd={() => setDragOverStatus(null)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{task.title}</p>
                    <Badge color={task.color}>{task.context}</Badge>
                  </div>
                  <p className="mt-2 text-xs text-[#6d5d41]">{task.description}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold capitalize">{task.priority}</span>
                    <div className="flex gap-2">
                      <button className="h-9 rounded-md border border-[#c9bfac] px-3 text-sm" onClick={() => openTaskEditor(task)}>
                        Edit
                      </button>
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
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminWorkspace({ tasks, users }: { tasks: Task[]; users: UserRow[] }) {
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
              {users.map((user) => (
                <tr key={user.id} className="border-b border-[#eee7da]">
                  <td className="py-3 pr-3 font-semibold">{user.email}</td>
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
