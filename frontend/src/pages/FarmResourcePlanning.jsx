
import { useEffect, useMemo, useState } from "react";
import {
  Sprout,
  Users,
  ClipboardList,
  Tractor,
  Wallet,
  CalendarDays,
  Search,
  Plus,
  Trash2,
  Droplets,
  Wrench,
} from "lucide-react";

import "../styles/resourcePlanning.css";

import { listFarms } from "../services/farmService";
import {
  getFarmWorkers,
  getAvailableFarmWorkers,
  assignFarmWorker,
  removeFarmWorker,
} from "../services/farmWorkerService";
import {
  getFarmTasks,
  createFarmTask,
  updateFarmTaskStatus,
} from "../services/farmTaskService";
import {
  getFarmBudgets,
  createFarmBudget,
  addBudgetAllocation,
} from "../services/seasonBudgetService";
import { getFarmPlots } from "../services/plotService";
import { getPlotCropCycles } from "../services/cropCycleService";

const BUDGET_CATEGORIES = [
  "SEEDS",
  "FERTILIZERS",
  "PESTICIDES",
  "LABOUR",
  "MACHINERY",
  "CROP_ACTIVITY",
  "IRRIGATION",
  "OTHER",
];

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

function formatDate(value) {
  if (!value) return "Not set";

  const date = new Date(
    String(value).length === 10 ? `${value}T00:00:00` : value
  );

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

function taskStatusLabel(status) {
  const value = String(status || "").toUpperCase();

  if (value === "DONE" || value === "COMPLETED") return "Completed";
  if (value === "IN_PROGRESS") return "In Progress";
  if (value === "TODO" || value === "PENDING") return "Pending";

  return status || "Pending";
}

function taskStatusClass(status) {
  return taskStatusLabel(status).toLowerCase().replaceAll(" ", "-");
}

function taskIcon(title) {
  const value = String(title || "").toLowerCase();

  if (value.includes("water") || value.includes("irrigat")) return "💧";
  if (value.includes("harvest") || value.includes("equipment")) return "🚜";

  return "🌱";
}

function categoryIcon(category) {
  const value = String(category || "").toUpperCase();

  if (value === "IRRIGATION") return <Droplets size={22} />;
  if (value === "MACHINERY") return <Wrench size={22} />;
  if (value === "SEEDS") return <Sprout size={22} />;
  if (value === "LABOUR") return <Users size={22} />;

  return <Wallet size={22} />;
}

export default function FarmResourcePlanning() {
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState("");

  const [workers, setWorkers] = useState([]);
  const [availableWorkers, setAvailableWorkers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [cropCycles, setCropCycles] = useState([]);

  const [loadingFarms, setLoadingFarms] = useState(true);
  const [loadingFarmData, setLoadingFarmData] = useState(false);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [cropCycleLoading, setCropCycleLoading] = useState(false);

  const [savingWorker, setSavingWorker] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [savingBudget, setSavingBudget] = useState(false);

  const [pageError, setPageError] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const [cropCycleError, setCropCycleError] = useState("");
  const [workerMessage, setWorkerMessage] = useState("");
  const [taskMessage, setTaskMessage] = useState("");
  const [budgetMessage, setBudgetMessage] = useState("");

  const [workerId, setWorkerId] = useState("");
  const [workerRole, setWorkerRole] = useState("");
  const [workerNotes, setWorkerNotes] = useState("");
  const [search, setSearch] = useState("");

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskAssignmentId, setTaskAssignmentId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");

  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [budgetCropCycleId, setBudgetCropCycleId] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetNotes, setBudgetNotes] = useState("");

  const [allocationRows, setAllocationRows] = useState([
    { category: "SEEDS", allocatedAmount: "", notes: "" },
  ]);

  const selectedFarm = farms.find(
    (farm) => String(farm.id) === String(selectedFarmId)
  );

  // Load farms from backend
  useEffect(() => {
    let active = true;

    async function loadFarms() {
      setLoadingFarms(true);
      setPageError("");

      try {
        const result = await listFarms();
        const farmList = asArray(result);

        if (!active) return;

        setFarms(farmList);

        if (farmList.length > 0) {
          setSelectedFarmId(String(farmList[0].id));
        }
      } catch (error) {
        if (active) {
          setPageError(
            error?.message || "Unable to load farms. Please log in again."
          );
        }
      } finally {
        if (active) setLoadingFarms(false);
      }
    }

    loadFarms();

    return () => {
      active = false;
    };
  }, []);

  // Load workers and tasks for selected farm
  async function loadSelectedFarmData(farmId) {
    if (!farmId) {
      setWorkers([]);
      setAvailableWorkers([]);
      setTasks([]);
      return;
    }

    setLoadingFarmData(true);
    setWorkerMessage("");
    setTaskMessage("");

    try {
      const results = await Promise.allSettled([
        getFarmWorkers(farmId),
        getAvailableFarmWorkers(farmId),
        getFarmTasks(farmId),
      ]);

      const [workerResult, availableResult, taskResult] = results;

      if (workerResult.status === "fulfilled") {
        setWorkers(
          asArray(workerResult.value).map((item) => ({
            id: item.id,
            workerId: item.workerId,
            name: item.workerName || "Unnamed worker",
            role: item.assignmentRole || "Field Worker",
            farm: item.farmName || selectedFarm?.name || "Selected farm",
            status: item.status || "ACTIVE",
            attendance: "Not tracked",
            avatar: "👩🏽‍🌾",
            notes: item.notes || "",
          }))
        );
      } else {
        setWorkers([]);
        setWorkerMessage(
          workerResult.reason?.message || "Unable to load assigned workers."
        );
      }

      if (availableResult.status === "fulfilled") {
        setAvailableWorkers(asArray(availableResult.value));
      } else {
        setAvailableWorkers([]);
      }

      if (taskResult.status === "fulfilled") {
        setTasks(
          asArray(taskResult.value).map((item) => ({
            id: item.id,
            title: item.title,
            name: item.title,
            description: item.description || "",
            farm: selectedFarm?.name || "Selected farm",
            assignmentId: item.assignmentId,
            workerName: item.workerName || "Not assigned",
            status: taskStatusLabel(item.status),
            rawStatus: item.status,
            due: formatDate(item.dueDate),
            dueDate: item.dueDate || "",
            priority: item.priority || "MEDIUM",
            icon: taskIcon(item.title),
          }))
        );
      } else {
        setTasks([]);
        setTaskMessage(
          taskResult.reason?.message || "Unable to load farm tasks."
        );
      }
    } finally {
      setLoadingFarmData(false);
    }
  }

  // Load season budgets
  async function loadFarmBudget(farmId) {
    if (!farmId) {
      setBudgets([]);
      return;
    }

    setBudgetLoading(true);
    setBudgetError("");

    try {
      const result = await getFarmBudgets(farmId);
      setBudgets(asArray(result));
    } catch (error) {
      setBudgets([]);
      setBudgetError(
        error?.message || "Unable to load budget information."
      );
    } finally {
      setBudgetLoading(false);
    }
  }

  // Load plots and their crop cycles
  async function loadFarmCropCycles(farmId) {
    if (!farmId) {
      setCropCycles([]);
      return;
    }

    setCropCycleLoading(true);
    setCropCycleError("");
    setCropCycles([]);

    try {
      const plotResult = await getFarmPlots(farmId);
      const plots = asArray(plotResult);

      if (plots.length === 0) {
        setCropCycleError(
          "No plots found. Add a plot and create its crop cycle first."
        );
        return;
      }

      const results = await Promise.allSettled(
        plots.map((plot) => getPlotCropCycles(farmId, plot.id))
      );

      const cycles = [];
      let failedRequests = 0;

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          asArray(result.value).forEach((cycle) => {
            cycles.push({
              ...cycle,
              plotName: cycle.plotName || plots[index].name || "Plot",
            });
          });
        } else {
          failedRequests++;
        }
      });

      setCropCycles(cycles);

      if (cycles.length === 0) {
        setCropCycleError(
          failedRequests > 0
            ? "Unable to load crop cycles. Check access permissions and backend logs."
            : "No crop cycles found. Create a crop cycle first."
        );
      } else if (failedRequests > 0) {
        setCropCycleError(
          "Some plots could not be loaded. Available crop cycles are shown."
        );
      }
    } catch (error) {
      setCropCycleError(
        error?.message || "Unable to load plots and crop cycles."
      );
    } finally {
      setCropCycleLoading(false);
    }
  }

  // Reload data whenever selected farm changes
  useEffect(() => {
    if (!selectedFarmId) {
      setWorkers([]);
      setAvailableWorkers([]);
      setTasks([]);
      setBudgets([]);
      setCropCycles([]);
      return;
    }

    loadSelectedFarmData(selectedFarmId);
    loadFarmBudget(selectedFarmId);
    loadFarmCropCycles(selectedFarmId);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFarmId]);

  // Budget calculations
  const totalBudget = budgets.reduce(
    (sum, budget) => sum + Number(budget.totalBudget || 0),
    0
  );

  const totalSpent = budgets.reduce(
    (sum, budget) => sum + Number(budget.actualExpense || 0),
    0
  );

  const remainingBudget = budgets.reduce(
    (sum, budget) => sum + Number(budget.remainingBudget || 0),
    0
  );

  const budgetUsage =
    totalBudget > 0
      ? Math.min(100, Math.max(0, (totalSpent / totalBudget) * 100))
      : 0;

  const budgetAllocations = budgets.flatMap((budget) =>
    (budget.allocations || []).map((allocation) => ({
      ...allocation,
      cropName: budget.cropName,
      season: budget.season,
    }))
  );

  const filteredWorkers = useMemo(() => {
    const term = search.toLowerCase();

    return workers.filter((worker) =>
      `${worker.name} ${worker.role} ${worker.farm}`
        .toLowerCase()
        .includes(term)
    );
  }, [workers, search]);

  const pendingTasks = tasks.filter(
    (task) =>
      !["DONE", "COMPLETED"].includes(
        String(task.rawStatus || "").toUpperCase()
      )
  ).length;

  const allocationTotal = allocationRows.reduce(
    (sum, row) => sum + Number(row.allocatedAmount || 0),
    0
  );

  function updateAllocationRow(index, field, value) {
    setAllocationRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      )
    );
  }

  function addAllocationRow() {
    setAllocationRows((current) => [
      ...current,
      { category: "OTHER", allocatedAmount: "", notes: "" },
    ]);
  }

  function removeAllocationRow(index) {
    setAllocationRows((current) =>
      current.filter((_, rowIndex) => rowIndex !== index)
    );
  }

  function resetBudgetForm() {
    setBudgetCropCycleId("");
    setBudgetAmount("");
    setBudgetNotes("");
    setAllocationRows([
      { category: "SEEDS", allocatedAmount: "", notes: "" },
    ]);
  }

  // Create season budget and category allocations
  async function handleCreateBudget(event) {
    event.preventDefault();
    setBudgetMessage("");

    const total = Number(budgetAmount);

    if (!selectedFarmId) {
      setBudgetMessage("Please select a farm.");
      return;
    }

    if (!budgetCropCycleId) {
      setBudgetMessage("Please select a crop cycle.");
      return;
    }

    if (!Number.isFinite(total) || total <= 0) {
      setBudgetMessage("Enter a valid total budget greater than zero.");
      return;
    }

    const invalidAllocation = allocationRows.some(
      (row) =>
        row.allocatedAmount !== "" &&
        (!Number.isFinite(Number(row.allocatedAmount)) ||
          Number(row.allocatedAmount) <= 0)
    );

    if (invalidAllocation) {
      setBudgetMessage("Each entered allocation must be greater than zero.");
      return;
    }

    const validAllocations = allocationRows.filter(
      (row) => row.allocatedAmount !== "" && Number(row.allocatedAmount) > 0
    );

    const allocationSum = validAllocations.reduce(
      (sum, row) => sum + Number(row.allocatedAmount),
      0
    );

    if (allocationSum > total) {
      setBudgetMessage(
        "Category allocations cannot exceed the total season budget."
      );
      return;
    }

    setSavingBudget(true);

    try {
      const createdBudget = await createFarmBudget(selectedFarmId, {
        cropCycleId: Number(budgetCropCycleId),
        totalBudget: total,
        notes: budgetNotes.trim(),
      });

      const budgetId = createdBudget?.id ?? createdBudget?.data?.id;

      if (!budgetId && validAllocations.length > 0) {
        throw new Error(
          "Budget created, but response did not include its ID. Refresh before adding allocations."
        );
      }

      let allocationFailures = 0;

      for (const allocation of validAllocations) {
        try {
          await addBudgetAllocation(selectedFarmId, budgetId, {
            category: allocation.category,
            allocatedAmount: Number(allocation.allocatedAmount),
            notes: allocation.notes.trim(),
          });
        } catch {
          allocationFailures++;
        }
      }

      await loadFarmBudget(selectedFarmId);

      if (allocationFailures > 0) {
        setBudgetMessage(
          `Budget created. ${allocationFailures} allocation(s) could not be saved.`
        );
      } else {
        setBudgetMessage("Season budget created successfully.");
        setShowBudgetForm(false);
        resetBudgetForm();
      }
    } catch (error) {
      setBudgetMessage(
        error?.message || "Unable to create season budget."
      );
      await loadFarmBudget(selectedFarmId);
    } finally {
      setSavingBudget(false);
    }
  }

  // Assign an existing field worker
  async function addWorker(event) {
    event.preventDefault();

    if (!selectedFarmId || !workerId || !workerRole.trim()) {
      setWorkerMessage("Select a worker and enter the assignment role.");
      return;
    }

    setSavingWorker(true);
    setWorkerMessage("");

    try {
      await assignFarmWorker(selectedFarmId, {
        workerId: Number(workerId),
        assignmentRole: workerRole.trim(),
        status: "ACTIVE",
        notes: workerNotes.trim(),
      });

      setWorkerId("");
      setWorkerRole("");
      setWorkerNotes("");
      setWorkerMessage("Worker assigned successfully.");

      await loadSelectedFarmData(selectedFarmId);
    } catch (error) {
      setWorkerMessage(error?.message || "Unable to assign worker.");
    } finally {
      setSavingWorker(false);
    }
  }

  // Remove worker assignment
  async function deleteWorker(assignmentId) {
    if (!selectedFarmId) return;

    const confirmed = window.confirm(
      "Remove this worker from the selected farm?"
    );

    if (!confirmed) return;

    setWorkerMessage("");

    try {
      await removeFarmWorker(selectedFarmId, assignmentId);
      setWorkerMessage("Worker removed from this farm.");

      await loadSelectedFarmData(selectedFarmId);
    } catch (error) {
      setWorkerMessage(error?.message || "Unable to remove worker.");
    }
  }

  // Create farm task
  async function addTask(event) {
    event.preventDefault();

    if (!selectedFarmId || !taskTitle.trim() || !taskAssignmentId) {
      setTaskMessage("Enter a task title and select an assigned worker.");
      return;
    }

    setSavingTask(true);
    setTaskMessage("");

    try {
      await createFarmTask(selectedFarmId, {
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        assignmentId: Number(taskAssignmentId),
        dueDate: taskDueDate || null,
        priority: taskPriority,
      });

      setTaskTitle("");
      setTaskDescription("");
      setTaskAssignmentId("");
      setTaskDueDate("");
      setTaskPriority("MEDIUM");
      setShowTaskForm(false);

      setTaskMessage("Task created successfully.");

      await loadSelectedFarmData(selectedFarmId);
    } catch (error) {
      setTaskMessage(error?.message || "Unable to create task.");
    } finally {
      setSavingTask(false);
    }
  }

  // Update task status
  async function changeTaskStatus(taskId, status) {
    if (!selectedFarmId) return;

    setTaskMessage("");

    try {
      await updateFarmTaskStatus(selectedFarmId, taskId, status);
      setTaskMessage("Task status updated.");

      await loadSelectedFarmData(selectedFarmId);
    } catch (error) {
      setTaskMessage(error?.message || "Unable to update task status.");
    }
  }

  return (
    <main className="farm-resource-page">
      <header className="farm-page-heading">
        <div className="farm-heading-mark">
          <Sprout size={34} />
        </div>

        <div className="farm-heading-copy">
          <h1>Farm Resource Planning</h1>
          <p>Plan people, tasks, and farm resources in one place</p>
        </div>

        <div className="farm-page-date">
          <CalendarDays size={17} />
          <span>
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </header>

      {/* Farm selection */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          margin: "0 0 18px",
        }}
      >
        <label htmlFor="resource-farm-select" style={{ fontWeight: 600 }}>
          Select Farm
        </label>

        <select
          id="resource-farm-select"
          value={selectedFarmId}
          onChange={(event) => setSelectedFarmId(event.target.value)}
          disabled={loadingFarms || farms.length === 0}
          style={{ minWidth: 220, padding: "10px 12px", borderRadius: 8 }}
        >
          {loadingFarms && <option value="">Loading farms...</option>}

          {!loadingFarms && farms.length === 0 && (
            <option value="">No farms available</option>
          )}

          {farms.map((farm) => (
            <option key={farm.id} value={farm.id}>
              {farm.name}
            </option>
          ))}
        </select>

        {loadingFarmData && <span>Loading farm data...</span>}
      </div>

      {pageError && (
        <div
          role="alert"
          style={{
            padding: 12,
            marginBottom: 16,
            borderRadius: 8,
            background: "#fff1f0",
            color: "#a12622",
          }}
        >
          {pageError}
        </div>
      )}

      {/* Summary cards */}
      <section className="farm-stat-grid">
        <article className="farm-stat-card workers-stat">
          <div className="farm-stat-icon">👩🏽‍🌾</div>
          <div>
            <p>Workers</p>
            <strong>{workers.length.toString().padStart(2, "0")}</strong>
            <span>Assigned to selected farm</span>
          </div>
        </article>

        <article className="farm-stat-card tasks-stat">
          <div className="farm-stat-icon">
            <ClipboardList size={32} />
          </div>
          <div>
            <p>Tasks</p>
            <strong>{tasks.length.toString().padStart(2, "0")}</strong>
            <span>{pendingTasks} pending</span>
          </div>
        </article>

        <article className="farm-stat-card resources-stat">
          <div className="farm-stat-icon">
            <Tractor size={36} />
          </div>
          <div>
            <p>Budget Used</p>
            <strong>
              {budgetLoading ? "..." : `${budgetUsage.toFixed(0)}%`}
            </strong>
            <span>
              {budgets.length > 0
                ? "Actual budget utilization"
                : "No budget data"}
            </span>
          </div>
        </article>

        <article className="farm-stat-card budget-stat">
          <div className="farm-stat-icon">
            <Wallet size={34} />
          </div>
          <div>
            <p>Budget</p>
            <strong>
              {budgetLoading
                ? "Loading..."
                : budgets.length > 0
                  ? `₹${formatCurrency(totalBudget)}`
                  : "Not set"}
            </strong>
            <span>
              {budgets.length > 0
                ? `₹${formatCurrency(remainingBudget)} remaining`
                : "No budget created"}
            </span>
          </div>
        </article>
      </section>

      <section className="farm-dashboard-grid">
        {/* Field Activity */}
        <article className="farm-card field-card">
          <div className="farm-card-heading">
            <div>
              <h2>
                <Sprout size={23} /> Field Activity
              </h2>
              <p>Current tasks for the selected farm</p>
            </div>

            <button
              className="farm-soft-button"
              type="button"
              onClick={() => setShowTaskForm((show) => !show)}
            >
              {showTaskForm ? "Close" : "Add Task"} <Plus size={16} />
            </button>
          </div>

          {showTaskForm && (
            <form
              onSubmit={addTask}
              style={{ display: "grid", gap: 10, padding: 14 }}
            >
              <input
                value={taskTitle}
                onChange={(event) => setTaskTitle(event.target.value)}
                placeholder="Task title"
                required
              />

              <textarea
                value={taskDescription}
                onChange={(event) => setTaskDescription(event.target.value)}
                placeholder="Task description (optional)"
                rows="2"
              />

              <select
                value={taskAssignmentId}
                onChange={(event) => setTaskAssignmentId(event.target.value)}
                required
              >
                <option value="">Assign to worker</option>

                {workers
                  .filter((worker) => worker.status === "ACTIVE")
                  .map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {worker.name} — {worker.role}
                    </option>
                  ))}
              </select>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(event) => setTaskDueDate(event.target.value)}
                />

                <select
                  value={taskPriority}
                  onChange={(event) => setTaskPriority(event.target.value)}
                >
                  <option value="LOW">Low priority</option>
                  <option value="MEDIUM">Medium priority</option>
                  <option value="HIGH">High priority</option>
                </select>

                <button
                  type="submit"
                  disabled={savingTask || workers.length === 0}
                >
                  {savingTask ? "Saving..." : "Save Task"}
                </button>
              </div>

              {workers.length === 0 && (
                <small>
                  Assign an active worker to this farm before creating a task.
                </small>
              )}
            </form>
          )}

          {taskMessage && (
            <p role="status" style={{ padding: "0 14px" }}>
              {taskMessage}
            </p>
          )}

          <div className="field-activity-content">
            <img
              className="field-activity-image"
              src="/equipment/tractor.jpg"
              alt="Tractor working in a farm field"
            />

            <div className="field-table-wrap">
              <table className="field-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Farm</th>
                    <th>Status</th>
                    <th>Due Date</th>
                  </tr>
                </thead>

                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.id}>
                      <td>
                        <span className="task-emoji">{task.icon}</span>
                        {task.name}
                      </td>
                      <td>{task.farm}</td>
                      <td>
                        <span
                          className={`task-status ${taskStatusClass(
                            task.status
                          )}`}
                        >
                          {task.status}
                        </span>
                      </td>
                      <td>{task.due}</td>
                    </tr>
                  ))}

                  {!loadingFarmData && tasks.length === 0 && (
                    <tr>
                      <td colSpan="4">No tasks found for this farm.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {tasks.length > 0 && (
            <div
              style={{
                padding: "12px 16px",
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <strong>Update task status:</strong>

              {tasks.map((task) => (
                <label
                  key={task.id}
                  style={{ display: "flex", gap: 6, alignItems: "center" }}
                >
                  <span>{task.name}</span>

                  <select
                    value={String(task.rawStatus || "TODO").toUpperCase()}
                    onChange={(event) =>
                      changeTaskStatus(task.id, event.target.value)
                    }
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </label>
              ))}
            </div>
          )}
        </article>

        {/* Workforce */}
        <article className="farm-card workforce-card">
          <div className="farm-card-heading">
            <div>
              <h2>
                <Users size={24} /> Today’s Workforce
              </h2>
              <p>Assigned workers · attendance is not connected yet</p>
            </div>
          </div>

          <div className="workforce-people">
            {workers.slice(0, 3).map((worker) => (
              <div className="workforce-person" key={worker.id}>
                <div className="workforce-avatar">{worker.avatar}</div>
                <strong>{worker.name}</strong>
                <span>{worker.role}</span>
                <span className="attendance-badge">Assigned</span>
              </div>
            ))}

            {!loadingFarmData && workers.length === 0 && (
              <p>No workers assigned to this farm.</p>
            )}
          </div>

          <div className="attendance-rate">
            <div className="attendance-rate-label">
              <Users size={22} />
              <span>Attendance Rate</span>
              <strong>Not tracked</strong>
            </div>

            <div className="farm-progress-track">
              <span style={{ width: "0%" }} />
            </div>
          </div>
        </article>

        {/* Resource Allocation */}
        <article className="farm-card resource-allocation-card">
          <div className="farm-card-heading">
            <div>
              <h2>
                <Sprout size={23} /> Resource Allocation
              </h2>
              <p>Actual budget category allocations</p>
            </div>
          </div>

          <div className="allocation-content">
            <img
              src="/equipment/irrigation.jpg"
              alt="Farm irrigation"
              className="allocation-image"
            />

            <div className="allocation-list">
              {budgetAllocations.map((allocation) => (
                <div className="allocation-item" key={allocation.id}>
                  {categoryIcon(allocation.category)}

                  <div className="allocation-item-content">
                    <div>
                      <span>
                        {String(allocation.category || "").replaceAll(
                          "_",
                          " "
                        )}
                      </span>
                      <strong>
                        {Number(
                          allocation.utilizationPercentage || 0
                        ).toFixed(0)}
                        %
                      </strong>
                    </div>

                    <div className="farm-progress-track">
                      <span
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              Number(
                                allocation.utilizationPercentage || 0
                              )
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <small>
                      Spent ₹{formatCurrency(allocation.actualExpense)} /
                      Allocated ₹{formatCurrency(allocation.allocatedAmount)}
                    </small>
                  </div>
                </div>
              ))}

              {!budgetLoading && budgetAllocations.length === 0 && (
                <p>
                  No budget allocations found. Create a season budget and add
                  category allocations to see actual resource usage here.
                </p>
              )}

              {budgetLoading && <p>Loading budget allocations...</p>}
            </div>
          </div>
        </article>

        {/* Farm Budget */}
        <article className="farm-card farm-budget-card">
          <div className="farm-card-heading">
            <div>
              <h2>
                <Wallet size={22} /> Farm Budget
              </h2>
              <p>Create and monitor crop-cycle season budgets</p>
            </div>

            <button
              className="farm-soft-button"
              type="button"
              onClick={() => {
                setBudgetMessage("");
                setShowBudgetForm((show) => !show);
              }}
              disabled={!selectedFarmId}
            >
              {showBudgetForm ? "Close" : "Create Budget"} <Plus size={16} />
            </button>
          </div>

          {budgetError && (
            <p
              role="alert"
              style={{
                padding: 12,
                color: "#a12622",
                background: "#fff1f0",
                borderRadius: 8,
              }}
            >
              {budgetError}
            </p>
          )}

          {budgetMessage && (
            <p role="status" style={{ padding: "8px 16px" }}>
              {budgetMessage}
            </p>
          )}

          {showBudgetForm && (
            <form
              onSubmit={handleCreateBudget}
              style={{
                display: "grid",
                gap: 12,
                padding: 16,
                borderBottom: "1px solid #e8e8e8",
              }}
            >
              <h3 style={{ margin: 0 }}>Create Season Budget</h3>

              <label style={{ display: "grid", gap: 6 }}>
                <span>Crop cycle</span>

                <select
                  value={budgetCropCycleId}
                  onChange={(event) =>
                    setBudgetCropCycleId(event.target.value)
                  }
                  required
                  disabled={cropCycleLoading || cropCycles.length === 0}
                >
                  <option value="">
                    {cropCycleLoading
                      ? "Loading crop cycles..."
                      : "Select crop cycle"}
                  </option>

                  {cropCycles.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                      {cycle.cropName || "Crop"} — {cycle.season || "Season"} (
                      {cycle.plotName || "Plot"})
                    </option>
                  ))}
                </select>
              </label>

              {cropCycleError && (
                <small role="status" style={{ color: "#a12622" }}>
                  {cropCycleError}
                </small>
              )}

              <label style={{ display: "grid", gap: 6 }}>
                <span>Total season budget (₹)</span>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={budgetAmount}
                  onChange={(event) => setBudgetAmount(event.target.value)}
                  placeholder="Enter total budget"
                  required
                />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span>Budget notes (optional)</span>

                <textarea
                  value={budgetNotes}
                  onChange={(event) => setBudgetNotes(event.target.value)}
                  maxLength={500}
                  rows={2}
                  placeholder="Notes for this crop season"
                />
              </label>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <strong>Category allocations</strong>

                <button type="button" onClick={addAllocationRow}>
                  <Plus size={15} /> Add Category
                </button>
              </div>

              {allocationRows.map((row, index) => (
                <div
                  key={index}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "minmax(120px, 1fr) minmax(110px, 1fr) minmax(120px, 1fr) auto",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <select
                    value={row.category}
                    onChange={(event) =>
                      updateAllocationRow(
                        index,
                        "category",
                        event.target.value
                      )
                    }
                    aria-label={`Allocation category ${index + 1}`}
                  >
                    {BUDGET_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={row.allocatedAmount}
                    onChange={(event) =>
                      updateAllocationRow(
                        index,
                        "allocatedAmount",
                        event.target.value
                      )
                    }
                    placeholder="Amount ₹"
                    aria-label={`Allocation amount ${index + 1}`}
                  />

                  <input
                    value={row.notes}
                    onChange={(event) =>
                      updateAllocationRow(index, "notes", event.target.value)
                    }
                    maxLength={300}
                    placeholder="Notes (optional)"
                    aria-label={`Allocation notes ${index + 1}`}
                  />

                  <button
                    type="button"
                    onClick={() => removeAllocationRow(index)}
                    disabled={allocationRows.length === 1}
                    aria-label={`Remove allocation row ${index + 1}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <span>
                  Allocated: <strong>₹{formatCurrency(allocationTotal)}</strong>
                </span>

                <span>
                  Unallocated:{" "}
                  <strong>
                    ₹
                    {formatCurrency(
                      Math.max(0, Number(budgetAmount || 0) - allocationTotal)
                    )}
                  </strong>
                </span>
              </div>

              <button
                type="submit"
                disabled={
                  savingBudget ||
                  cropCycleLoading ||
                  cropCycles.length === 0 ||
                  !selectedFarmId
                }
              >
                {savingBudget ? "Saving Budget..." : "Save Season Budget"}
              </button>
            </form>
          )}

          {budgetLoading ? (
            <p style={{ padding: 16 }}>Loading budget information...</p>
          ) : budgets.length === 0 ? (
            <div style={{ padding: 20 }}>
              <h3>No budget created</h3>
              <p>
                Create a season budget for a crop cycle. You can divide the
                amount into categories such as seeds, labour and irrigation.
              </p>
            </div>
          ) : (
            <>
              <div className="budget-content">
                <div
                  className="budget-donut"
                  style={{
                    background: `conic-gradient(#f8bc35 0 ${budgetUsage}%, #398c4b ${budgetUsage}% 100%)`,
                  }}
                >
                  <div>
                    <strong>₹{formatCurrency(totalSpent)}</strong>
                    <span>Spent</span>
                  </div>
                </div>

                <div className="expense-list">
                  {budgetAllocations.map((allocation) => (
                    <div className="expense-row" key={allocation.id}>
                      <span className="expense-dot others" />
                      <span>
                        {String(allocation.category || "").replaceAll(
                          "_",
                          " "
                        )}
                      </span>
                      <strong>
                        ₹{formatCurrency(allocation.actualExpense)}
                      </strong>
                    </div>
                  ))}

                  {budgetAllocations.length === 0 && (
                    <p>No category allocations available.</p>
                  )}
                </div>

                <div className="budget-total">
                  <span>Total Budget</span>
                  <strong>₹{formatCurrency(totalBudget)}</strong>

                  <div className="budget-remaining">
                    <span>Remaining</span>
                    <strong>₹{formatCurrency(remainingBudget)}</strong>
                  </div>
                </div>
              </div>

              <div style={{ padding: "12px 16px" }}>
                {budgets.map((budget) => (
                  <div
                    key={budget.id}
                    style={{
                      padding: "8px 0",
                      borderBottom: "1px solid #eee",
                    }}
                  >
                    <strong>{budget.cropName || "Crop cycle budget"}</strong>

                    <span style={{ display: "block", fontSize: 13 }}>
                      {budget.season || "Season not specified"} · Total ₹
                      {formatCurrency(budget.totalBudget)} · Allocated ₹
                      {formatCurrency(budget.totalAllocated)} · Unallocated ₹
                      {formatCurrency(budget.unallocatedBudget)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </article>
      </section>

      {/* Worker Management */}
      <section className="farm-card worker-management-card">
        <div className="farm-card-heading">
          <div>
            <h2>
              <Users size={23} /> Worker Management
            </h2>
            <p>Assign active field workers to the selected farm.</p>
          </div>

          <span className="worker-count">{workers.length} workers</span>
        </div>

        <form className="worker-add-form" onSubmit={addWorker}>
          <select
            value={workerId}
            onChange={(event) => setWorkerId(event.target.value)}
            required
          >
            <option value="">Select available Field Worker</option>

            {availableWorkers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {worker.name} ({worker.email})
              </option>
            ))}
          </select>

          <input
            value={workerRole}
            onChange={(event) => setWorkerRole(event.target.value)}
            placeholder="Assignment role"
            required
          />

          <input
            value={workerNotes}
            onChange={(event) => setWorkerNotes(event.target.value)}
            placeholder="Notes (optional)"
          />

          <button
            type="submit"
            disabled={savingWorker || !selectedFarmId}
          >
            <Plus size={17} />
            {savingWorker ? "Assigning..." : "Add Worker"}
          </button>
        </form>

        {workerMessage && (
          <p role="status" style={{ padding: "0 4px" }}>
            {workerMessage}
          </p>
        )}

        {availableWorkers.length === 0 && !loadingFarmData && (
          <p style={{ padding: "0 4px" }}>
            No available active Field Workers for this farm.
          </p>
        )}

        <label className="worker-search">
          <Search size={17} />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search workers..."
          />
        </label>

        <div className="worker-table-wrap">
          <table className="worker-table">
            <thead>
              <tr>
                <th>Worker</th>
                <th>Role</th>
                <th>Assigned Farm</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredWorkers.map((worker) => (
                <tr key={worker.id}>
                  <td>
                    <strong>{worker.name}</strong>
                  </td>

                  <td>{worker.role}</td>
                  <td>{worker.farm}</td>

                  <td>
                    <span className="attendance-badge">
                      {worker.status}
                    </span>
                  </td>

                  <td>
                    <div className="worker-row-actions">
                      <button
                        className="worker-delete-button"
                        type="button"
                        onClick={() => deleteWorker(worker.id)}
                        aria-label={`Remove ${worker.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loadingFarmData && filteredWorkers.length === 0 && (
                <tr>
                  <td colSpan="5" className="no-workers">
                    No workers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
