function renderDashboard() {
  const container = document.getElementById("view-dashboard");

  if (!can("viewDashboard")) {
    container.innerHTML = `<div class="panel"><div class="empty-state">Access denied: Dashboard view is unchecked for your account.</div></div>`;
    return;
  }

  const now = new Date();
  const currentDay = Math.max(1, now.getDate());
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  const totalCredit = AppState.transactions
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalDebit = AppState.transactions
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + t.amount, 0);

  const availableBalance = totalCredit - totalDebit;
  const dailyBurnRate = totalDebit / currentDay;
  const projectedMonthSpend = dailyBurnRate * daysInMonth;
  const projectedClosingBalance = totalCredit - projectedMonthSpend;

  let strengthLabel = "Strong";
  let strengthClass = "status-strong";
  let barColor = "#16a34a";

  if (totalCredit === 0 && totalDebit === 0) {
    strengthLabel = "No Data Yet";
    strengthClass = "status-moderate";
    barColor = "#64748b";
  } else if (projectedClosingBalance < 0) {
    strengthLabel = "At Risk (Overspending)";
    strengthClass = "status-risk";
    barColor = "#dc2626";
  } else if (projectedClosingBalance < totalCredit * 0.2) {
    strengthLabel = "Moderate (Watch Spend)";
    strengthClass = "status-moderate";
    barColor = "#d97706";
  }

  const spentPercent = totalCredit > 0 ? Math.min(100, (totalDebit / totalCredit) * 100) : 0;

  // Group Debits by Category
  const categoryTotals = {};
  AppState.transactions
    .filter((t) => t.type === "debit")
    .forEach((t) => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

  const categoryRows = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => {
      const pct = totalDebit > 0 ? ((amt / totalDebit) * 100).toFixed(1) : 0;
      return `
        <div class="cat-row">
          <div class="cat-row-header">
            <span><strong>${cat}</strong></span>
            <span>${formatBDT(amt)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%; background: var(--primary);"></div>
          </div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Available Pool</div>
        <div class="kpi-value">${formatBDT(availableBalance)}</div>
        <div class="kpi-sub">Credit minus Debit</div>
      </div>
      <div class="kpi-card credit">
        <div class="kpi-label">Total Credits</div>
        <div class="kpi-value">${formatBDT(totalCredit)}</div>
        <div class="kpi-sub">Added to family pool</div>
      </div>
      <div class="kpi-card debit">
        <div class="kpi-label">Total Debits</div>
        <div class="kpi-value">${formatBDT(totalDebit)}</div>
        <div class="kpi-sub">${spentPercent.toFixed(1)}% of pool spent</div>
      </div>
      <div class="kpi-card warning">
        <div class="kpi-label">Daily Burn Rate</div>
        <div class="kpi-value">${formatBDT(dailyBurnRate)}</div>
        <div class="kpi-sub">Day ${currentDay} of ${daysInMonth}</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h2>Monthly Financial Strength Forecast</h2>
        <span class="status-pill ${strengthClass}">${strengthLabel}</span>
      </div>
      <p class="hint">
        At your current daily spend, projected end-of-month expenses are <strong>${formatBDT(projectedMonthSpend)}</strong>,
        leaving a forecasted balance of <strong>${formatBDT(projectedClosingBalance)}</strong>.
      </p>
      <div class="progress-track">
        <div class="progress-fill" style="width:${spentPercent}%; background:${barColor};"></div>
      </div>
    </div>

    <div class="panel">
      <h2>Spending Breakdown by Category</h2>
      ${categoryRows || `<div class="empty-state">Add debit expenses to see category analytics.</div>`}
    </div>
  `;
}
