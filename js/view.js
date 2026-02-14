import { ACCOUNT_TYPES } from "./model.js";

class AccountingView {
  constructor() {
    this.entryList = document.getElementById("entryList");
    this.balanceHeader = document.getElementById("balanceHeader");
    this.balanceBody = document.getElementById("balanceBody");
    this.balanceFooter = document.getElementById("balanceFooter");
    this.accountCatalog = document.getElementById("accountCatalog");
  }

  setCompanyMeta({ companyName, reportDate }) {
    const dateText = reportDate
      ? new Date(reportDate).toLocaleDateString("es-MX")
      : "";
    this.balanceHeader.innerHTML = `
      <div>
        <strong>${companyName || "Empresa"}</strong>
        <div>Estado de situacion financiera</div>
      </div>
      <div>${dateText}</div>
    `;
  }

  renderEntries(entries) {
    if (entries.length === 0) {
      this.entryList.innerHTML = "<p>No hay movimientos registrados.</p>";
      return;
    }

    this.entryList.innerHTML = entries
      .map((entry, index) => {
        const lines = entry.lines
          .map(
            (line) =>
              `<div>${line.accountName} - ${
                line.type === "debit" ? "Cargo" : "Abono"
              }: ${this.formatCurrency(line.amount)}</div>`
          )
          .join("");

        return `
          <article class="entry-card">
            <h3>${index + 1}. ${entry.description}</h3>
            <div class="entry-lines">${lines}</div>
          </article>
        `;
      })
      .join("");
  }

  renderBalance(balance) {
    const sections = [
      { key: "assets", title: "Activos" },
      { key: "liabilities", title: "Pasivos" },
      { key: "equity", title: "Capital" },
    ];

    this.balanceBody.innerHTML = sections
      .map((section) => {
        const items = balance.sections[section.key];
        const rows = items.length
          ? items
              .map(
                (item) =>
                  `<div class="balance-row"><span>${item.name}</span><span>${this.formatCurrency(
                    item.balance
                  )}</span></div>`
              )
              .join("")
          : "<div class=\"balance-row\">Sin movimientos</div>";

        const total = balance.totals[section.key];
        return `
          <div class="balance-section">
            <h3>${section.title}</h3>
            ${rows}
            <div class="balance-row balance-total">
              <span>Total ${section.title}</span>
              <span>${this.formatCurrency(total)}</span>
            </div>
          </div>
        `;
      })
      .join("");

    const totalBalance = balance.totals.assets - (balance.totals.liabilities + balance.totals.equity);
    this.balanceFooter.innerHTML = `
      <div>Activo = Pasivo + Capital</div>
      <div>Diferencia: ${this.formatCurrency(totalBalance)}</div>
    `;
  }

  renderCatalog(accounts) {
    const groups = {
      [ACCOUNT_TYPES.ASSET]: [],
      [ACCOUNT_TYPES.LIABILITY]: [],
      [ACCOUNT_TYPES.EQUITY]: [],
    };

    accounts.forEach((account) => {
      groups[account.type].push(account);
    });

    this.accountCatalog.innerHTML = Object.entries(groups)
      .map(([type, accountsList]) => {
        const items = accountsList
          .map((account) => `<li>${account.name}</li>`)
          .join("");
        return `
          <div class="catalog-group">
            <h4>${type}</h4>
            <ul>${items}</ul>
          </div>
        `;
      })
      .join("");
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
    }).format(amount || 0);
  }
}

export { AccountingView };
