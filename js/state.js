const STORAGE_KEY = "family_expense_manager_bdt_v2";

const PERMISSION_DEFINITIONS = [
  { key: "viewDashboard", label: "View Dashboard & Forecast" },
  { key: "viewLogs", label: "View Access Logs" },
  { key: "addCredit", label: "Add Credit Items" },
  { key: "editCredit", label: "Edit Credit Items" },
  { key: "deleteCredit", label: "Delete Credit Items" },
  { key: "addDebit", label: "Add Debit Items" },
  { key: "editDebit", label: "Edit Debit Items" },
  { key: "deleteDebit", label: "Delete Debit Items" },
  { key: "manageUsers", label: "Manage Users & Access" }
];

function getTimestamp() {
  const now = new Date();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const date = now.toISOString().split("T")[0];
  const day = days[now.getDay()];
  const time = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  return { date, day, time, readable: `${day}, ${date} - ${time}` };
}

function formatBDT(amount) {
  const num = Number(amount) || 0;
  return `৳ ${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function getDefaultState() {
  return {
    activeUserId: null, // null = logged out
    users: [
      {
        id: "USR-ADMIN",
        loginId: "admin",
        password: "Admin@123!",
        name: "Super Admin",
        isAdmin: true,
        permissions: {
          viewDashboard: true,
          viewLogs: true,
          addCredit: true,
          editCredit: true,
          deleteCredit: true,
          addDebit: true,
          editDebit: true,
          deleteDebit: true,
          manageUsers: true
        }
      },
      {
        id: "USR-BASIC-1",
        loginId: "member",
        password: "@1234!",
        name: "Family Member",
        isAdmin: false,
        permissions: {
          viewDashboard: true,
          viewLogs: true,
          addCredit: true,
          editCredit: false,
          deleteCredit: false,
          addDebit: true,
          editDebit: true,
          deleteDebit: false,
          manageUsers: false
        }
      }
    ],
    transactions: [],
    auditLogs: [
      {
        id: "LOG-INIT",
        timestamp: getTimestamp(),
        message: "System initialized with ID/Password login, BDT (৳) currency, and checkbox RBAC."
      }
    ]
  };
}

let AppState = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : getDefaultState();
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
}

function addAuditLog(message) {
  AppState.auditLogs.unshift({
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: getTimestamp(),
    message
  });
  saveState();
}
