function getActiveUser() {
  if (!AppState.activeUserId) return null;
  return AppState.users.find((u) => u.id === AppState.activeUserId) || null;
}

function can(permissionKey) {
  const user = getActiveUser();
  if (!user) return false;
  if (user.isAdmin) return true;
  return Boolean(user.permissions[permissionKey]);
}

function loginUser(loginId, password) {
  const cleanId = loginId.trim().toLowerCase();
  const user = AppState.users.find(
    (u) => u.loginId.toLowerCase() === cleanId && u.password === password
  );

  if (!user) {
    return { success: false, message: "Invalid User ID or password." };
  }

  AppState.activeUserId = user.id;
  addAuditLog(`${user.name} (@${user.loginId}) logged in.`);
  saveState();
  return { success: true, user };
}

function logoutUser() {
  const user = getActiveUser();
  if (user) {
    addAuditLog(`${user.name} (@${user.loginId}) logged out.`);
  }
  AppState.activeUserId = null;
  saveState();
  renderApp();
}

function createUser(name, loginId, password) {
  if (!can("manageUsers")) {
    return showToast("Access denied: You cannot create users.");
  }

  const cleanName = name.trim();
  const cleanLoginId = loginId.trim().toLowerCase();
  if (!cleanName || !cleanLoginId || !password) {
    return showToast("Name, Login ID, and password are required.");
  }

  const exists = AppState.users.some((u) => u.loginId.toLowerCase() === cleanLoginId);
  if (exists) {
    return showToast(`Login ID "${cleanLoginId}" is already taken.`);
  }

  const newUser = {
    id: `USR-${Date.now()}`,
    loginId: cleanLoginId,
    password,
    name: cleanName,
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
  };

  AppState.users.push(newUser);
  addAuditLog(
    `${getActiveUser().name} created new user "${cleanName}" (@${cleanLoginId}).`
  );
  saveState();
  showToast(`User "${cleanName}" created.`);
  renderApp();
}

function togglePermission(userId, permKey, isChecked) {
  if (!can("manageUsers")) {
    return showToast("Access denied: Cannot modify permissions.");
  }
  const user = AppState.users.find((u) => u.id === userId);
  if (!user || user.isAdmin) return;

  const previous = user.permissions[permKey];
  user.permissions[permKey] = isChecked;
  const label = PERMISSION_DEFINITIONS.find((p) => p.key === permKey)?.label || permKey;

  addAuditLog(
    `${getActiveUser().name} changed ${user.name}'s "${label}" access: ${previous ? "ON" : "OFF"} → ${isChecked ? "ON" : "OFF"}.`
  );
  saveState();
  renderApp();
}

function renderRBACPanel() {
  const container = document.getElementById("rbacContainer");
  if (!can("manageUsers")) {
    container.innerHTML = `<div class="empty-state">You do not have permission to manage user access.</div>`;
    return;
  }

  container.innerHTML = AppState.users
    .map(
      (user) => `
      <div class="rbac-card">
        <div class="rbac-header">
          <div>
            <strong>${user.name}</strong>
            <span class="txn-meta" style="margin-left:6px;">@${user.loginId}</span>
          </div>
          <span class="badge ${user.isAdmin ? "badge-admin" : ""}">
            ${user.isAdmin ? "Admin (Locked All Access)" : "Custom Checkbox Access"}
          </span>
        </div>
        <div class="perm-grid">
          ${PERMISSION_DEFINITIONS.map((perm) => {
            const checked = user.isAdmin || user.permissions[perm.key];
            const disabled = user.isAdmin ? "disabled" : "";
            return `
              <label class="perm-toggle">
                <input
                  type="checkbox"
                  ${checked ? "checked" : ""}
                  ${disabled}
                  onchange="togglePermission('${user.id}', '${perm.key}', this.checked)"
                />
                <span>${perm.label}</span>
              </label>
            `;
          }).join("")}
        </div>
      </div>
    `
    )
    .join("");
}
function changeUserPassword(userId, newPassword) {
  if (!can("manageUsers")) {
    return showToast("Access denied: Only Admin can change passwords.");
  }
  const user = AppState.users.find((u) => u.id === userId);
  if (!user) return;
  if (!newPassword.trim()) {
    return showToast("Password cannot be empty.");
  }

  user.password = newPassword;
  addAuditLog(`${getActiveUser().name} updated the password for "${user.name}" (@${user.loginId}).`);
  saveState();
  showToast(`Password updated for ${user.name}.`);
}
