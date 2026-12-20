let activeView = "dashboard";

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
}

function setView(viewName) {
  activeView = viewName;
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));

  document.getElementById(`view-${viewName}`)?.classList.add("active");
  document.querySelector(`.nav-btn[data-view="${viewName}"]`)?.classList.add("active");

  const titles = {
    dashboard: "Smart Dashboard",
    credit: "Credit Area (Income)",
    debit: "Debit Area (Expenses)",
    logs: "Access & Audit Logs",
    admin: "User Access Control"
  };
  document.getElementById("pageTitle").textContent = titles[viewName] || "FamilyFund";
}

function startEditTransaction(id) {
  const txn = AppState.transactions.find((t) => t.id === id);
  if (!txn) return;

  if (txn.type === "credit") {
    document.getElementById("creditEditId").value = txn.id;
    document.getElementById("creditTitle").value = txn.title;
    document.getElementById("creditCategory").value = txn.category;
    document.getElementById("creditAmount").value = txn.amount;
    document.getElementById("creditSubmitBtn").textContent = "Update Credit";
    document.getElementById("creditCancelEdit").classList.remove("hidden");
    setView("credit");
  } else {
    document.getElementById("debitEditId").value = txn.id;
    document.getElementById("debitTitle").value = txn.title;
    document.getElementById("debitCategory").value = txn.category;
    document.getElementById("debitAmount").value = txn.amount;
    document.getElementById("debitSubmitBtn").textContent = "Update Debit";
    document.getElementById("debitCancelEdit").classList.remove("hidden");
    setView("debit");
  }
}

function resetForm(type) {
  document.getElementById(`${type}Form`).reset();
  document.getElementById(`${type}EditId`).value = "";
  document.getElementById(`${type}SubmitBtn`).textContent =
    type === "credit" ? "Add Credit" : "Record Expense";
  document.getElementById(`${type}CancelEdit`).classList.add("hidden");
}

function renderApp() {
  const user = getActiveUser();
  const loginScreen = document.getElementById("loginScreen");
  const appShell = document.getElementById("appShell");

  const cpSelect = document.getElementById("cpUserSelect");
        if (cpSelect) {
  cpSelect.innerHTML = AppState.users
    .map((u) => `<option value="${u.id}">${u.name} (@${u.loginId})</option>`)
    .join("");
                    }


  // Gate the entire app behind login
  if (!user) {
    loginScreen.classList.remove("hidden");
    appShell.classList.add("hidden");
    return;
  }

  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");

  // Header info
  document.getElementById("currentDateText").textContent = getTimestamp().readable;
  document.getElementById("loggedUserName").textContent = user.name;
  document.getElementById("loggedUserId").textContent = `@${user.loginId}`;

  // Show/hide forms based on checkbox permissions
  document.getElementById("creditFormPanel").classList.toggle("hidden", !can("addCredit") && !can("editCredit"));
  document.getElementById("debitFormPanel").classList.toggle("hidden", !can("addDebit") && !can("editDebit"));
  document.getElementById("adminNavBtn").classList.toggle("hidden", !can("manageUsers"));

  // Re-render all views
  renderDashboard();
  renderTransactionList("credit");
  renderTransactionList("debit");
  renderLogs();
  renderRBACPanel();
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  // Login Form

    document.getElementById("changePasswordForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const userId = document.getElementById("cpUserSelect").value;
  const passEl = document.getElementById("cpNewPassword");
  changeUserPassword(userId, passEl.value);
  passEl.value = "";
});


  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const idInput = document.getElementById("loginUserId");
    const passInput = document.getElementById("loginPassword");
    const errorEl = document.getElementById("loginError");

    const result = loginUser(idInput.value, passInput.value);
    if (!result.success) {
      errorEl.textContent = result.message;
      errorEl.classList.remove("hidden");
      return;
    }

    errorEl.classList.add("hidden");
    idInput.value = "";
    passInput.value = "";
    setView("dashboard");
    renderApp();
  });

  // Logout Button
  document.getElementById("logoutBtn").addEventListener("click", logoutUser);

  // Navigation
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });

  // Credit Form
  document.getElementById("creditForm").addEventListener("submit", (e) => {
    e.preventDefault();
    saveTransaction("credit", {
      editId: document.getElementById("creditEditId").value,
      title: document.getElementById("creditTitle").value,
      category: document.getElementById("creditCategory").value,
      amount: document.getElementById("creditAmount").value
    });
    resetForm("credit");
  });

  // Debit Form
  document.getElementById("debitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    saveTransaction("debit", {
      editId: document.getElementById("debitEditId").value,
      title: document.getElementById("debitTitle").value,
      category: document.getElementById("debitCategory").value,
      amount: document.getElementById("debitAmount").value
    });
    resetForm("debit");
  });

  document.getElementById("creditCancelEdit").addEventListener("click", () => resetForm("credit"));
  document.getElementById("debitCancelEdit").addEventListener("click", () => resetForm("debit"));

  // Create User Form (Admin)
  document.getElementById("addUserForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const nameEl = document.getElementById("newUserName");
    const idEl = document.getElementById("newUserLoginId");
    const passEl = document.getElementById("newUserPassword");

    createUser(nameEl.value, idEl.value, passEl.value);
    nameEl.value = "";
    idEl.value = "";
    passEl.value = "";
  });

  renderApp();
});
