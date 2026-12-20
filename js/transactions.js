function saveTransaction(type, data) {
  const activeUser = getActiveUser();
  const isEdit = Boolean(data.editId);

  if (type === "credit") {
    if (isEdit && !can("editCredit")) return showToast("Access denied: Cannot edit credit.");
    if (!isEdit && !can("addCredit")) return showToast("Access denied: Cannot add credit.");
  } else {
    if (isEdit && !can("editDebit")) return showToast("Access denied: Cannot edit debit.");
    if (!isEdit && !can("addDebit")) return showToast("Access denied: Cannot add debit.");
  }

  const amount = parseFloat(data.amount);
  if (isNaN(amount) || amount <= 0) return showToast("Enter a valid BDT amount.");

  const stamp = getTimestamp();

  if (isEdit) {
    const txn = AppState.transactions.find((t) => t.id === data.editId);
    if (!txn) return;
    const oldAmount = txn.amount;
    const oldTitle = txn.title;

    txn.title = data.title.trim();
    txn.category = data.category;
    txn.amount = amount;
    txn.lastEditedBy = activeUser.name;
    txn.lastEditedAt = stamp;

    addAuditLog(
      `${activeUser.name} edited ${type.toUpperCase()} "${oldTitle}" → "${txn.title}" (${formatBDT(oldAmount)} → ${formatBDT(amount)}).`
    );
    showToast(`${type.toUpperCase()} updated.`);
  } else {
    const newTxn = {
      id: `TXN-${Date.now()}`,
      type,
      title: data.title.trim(),
      category: data.category,
      amount,
      createdBy: activeUser.name,
      timestamp: stamp,
      lastEditedBy: null,
      lastEditedAt: null
    };

    AppState.transactions.unshift(newTxn);
    addAuditLog(
      `${activeUser.name} added ${type.toUpperCase()} "${newTxn.title}" (${newTxn.category}) of ${formatBDT(amount)}.`
    );
    showToast(`${type.toUpperCase()} recorded.`);
  }

  saveState();
  renderApp();
}

function deleteTransaction(id) {
  const txn = AppState.transactions.find((t) => t.id === id);
  if (!txn) return;

  if (txn.type === "credit" && !can("deleteCredit")) {
    return showToast("Access denied: Cannot delete credit.");
  }
  if (txn.type === "debit" && !can("deleteDebit")) {
    return showToast("Access denied: Cannot delete debit.");
  }

  if (!confirm(`Delete ${txn.type} "${txn.title}" (${formatBDT(txn.amount)})?`)) return;

  AppState.transactions = AppState.transactions.filter((t) => t.id !== id);
  addAuditLog(
    `${getActiveUser().name} DELETED ${txn.type.toUpperCase()} "${txn.title}" of ${formatBDT(txn.amount)}.`
  );
  saveState();
  showToast("Entry deleted.");
  renderApp();
}

function renderTransactionList(type) {
  const container = document.getElementById(type === "credit" ? "creditList" : "debitList");
  const canEdit = type === "credit" ? can("editCredit") : can("editDebit");
  const canDelete = type === "credit" ? can("deleteCredit") : can("deleteDebit");
  const items = AppState.transactions.filter((t) => t.type === type);

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-state">No ${type} entries yet.</div>`;
    return;
  }

  container.innerHTML = items
    .map(
      (txn) => `
      <div class="txn-card">
        <div>
          <strong>${txn.title}</strong>
          <span class="badge">${txn.category}</span>
          <div class="txn-meta">
            Added by <b>${txn.createdBy}</b> on ${txn.timestamp.readable}
            ${txn.lastEditedBy ? `<br/>Edited by <b>${txn.lastEditedBy}</b> on ${txn.lastEditedAt.readable}` : ""}
          </div>
        </div>
        <div class="txn-right">
          <span class="txn-amount ${type}">${type === "credit" ? "+" : "-"} ${formatBDT(txn.amount)}</span>
          ${
            canEdit
              ? `<button class="btn btn-ghost btn-sm" onclick="startEditTransaction('${txn.id}')">Edit</button>`
              : ""
          }
          ${
            canDelete
              ? `<button class="btn btn-danger btn-sm" onclick="deleteTransaction('${txn.id}')">Delete</button>`
              : ""
          }
        </div>
      </div>
    `
    )
    .join("");
}

function renderLogs() {
  const container = document.getElementById("logsList");
  const badge = document.getElementById("logCountBadge");
  badge.textContent = `${AppState.auditLogs.length} entries`;

  if (!can("viewLogs")) {
    container.innerHTML = `<div class="empty-state">Access denied: You do not have permission to view logs.</div>`;
    return;
  }

  container.innerHTML = AppState.auditLogs
    .map(
      (log) => `
      <div class="log-item">
        <span class="log-time">[${log.timestamp.readable}]</span>
        ${log.message}
      </div>
    `
    )
    .join("");
}
