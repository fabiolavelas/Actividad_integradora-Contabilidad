const ACCOUNT_TYPES = {
  ASSET: "Activo",
  LIABILITY: "Pasivo",
  EQUITY: "Capital",
};

const ACCOUNTS = [
  { id: "caja", name: "Caja", type: ACCOUNT_TYPES.ASSET },
  { id: "bancos", name: "Bancos", type: ACCOUNT_TYPES.ASSET },
  { id: "clientes", name: "Clientes", type: ACCOUNT_TYPES.ASSET },
  { id: "inventario", name: "Inventario", type: ACCOUNT_TYPES.ASSET },
  {
    id: "iva-acreditable",
    name: "IVA acreditable",
    type: ACCOUNT_TYPES.ASSET,
  },
  {
    id: "iva-por-acreditar",
    name: "IVA por acreditar",
    type: ACCOUNT_TYPES.ASSET,
  },
  { id: "terrenos", name: "Terrenos", type: ACCOUNT_TYPES.ASSET },
  { id: "edificios", name: "Edificios", type: ACCOUNT_TYPES.ASSET },
  {
    id: "mobiliario-equipo",
    name: "Mobiliario y equipo",
    type: ACCOUNT_TYPES.ASSET,
  },
  {
    id: "equipo-computo",
    name: "Equipo de computo",
    type: ACCOUNT_TYPES.ASSET,
  },
  {
    id: "equipo-transporte",
    name: "Equipo de transporte",
    type: ACCOUNT_TYPES.ASSET,
  },
  {
    id: "gastos-constitucion",
    name: "Gastos de constitucion",
    type: ACCOUNT_TYPES.ASSET,
  },
  {
    id: "gastos-instalacion",
    name: "Gastos de instalacion",
    type: ACCOUNT_TYPES.ASSET,
  },
  { id: "papeleria", name: "Papeleria", type: ACCOUNT_TYPES.ASSET },
  {
    id: "papeleria-utileria",
    name: "Papeleria y utileria",
    type: ACCOUNT_TYPES.ASSET,
  },
  {
    id: "rentas-anticipadas",
    name: "Rentas pagadas por anticipado",
    type: ACCOUNT_TYPES.ASSET,
  },
  { id: "proveedores", name: "Proveedores", type: ACCOUNT_TYPES.LIABILITY },
  {
    id: "anticipo-clientes",
    name: "Anticipos de clientes",
    type: ACCOUNT_TYPES.LIABILITY,
  },
  { id: "capital", name: "Capital social", type: ACCOUNT_TYPES.EQUITY },
];

class AccountingModel {
  constructor() {
    this.accounts = new Map(ACCOUNTS.map((account) => [account.id, account]));
    this.entries = [];
  }

  getAccounts() {
    return Array.from(this.accounts.values());
  }

  addEntry(entry) {
    this.entries.push(entry);
  }

  getEntries() {
    return [...this.entries];
  }

  getLedgerTotals() {
    const totals = {};
    for (const account of this.accounts.values()) {
      totals[account.id] = { debit: 0, credit: 0 };
    }

    for (const entry of this.entries) {
      for (const line of entry.lines) {
        if (!totals[line.accountId]) {
          continue;
        }
        if (line.type === "debit") {
          totals[line.accountId].debit += line.amount;
        } else {
          totals[line.accountId].credit += line.amount;
        }
      }
    }

    return totals;
  }

  buildBalance() {
    const totals = this.getLedgerTotals();
    const sections = {
      assets: [],
      liabilities: [],
      equity: [],
    };

    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;

    for (const account of this.accounts.values()) {
      const sums = totals[account.id];
      const balance =
        account.type === ACCOUNT_TYPES.ASSET
          ? sums.debit - sums.credit
          : sums.credit - sums.debit;

      if (Math.abs(balance) < 0.0001) {
        continue;
      }

      const item = { name: account.name, balance };
      if (account.type === ACCOUNT_TYPES.ASSET) {
        sections.assets.push(item);
        totalAssets += balance;
      } else if (account.type === ACCOUNT_TYPES.LIABILITY) {
        sections.liabilities.push(item);
        totalLiabilities += balance;
      } else {
        sections.equity.push(item);
        totalEquity += balance;
      }
    }

    return {
      sections,
      totals: {
        assets: totalAssets,
        liabilities: totalLiabilities,
        equity: totalEquity,
      },
    };
  }
}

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

    const totalBalance =
      balance.totals.assets - (balance.totals.liabilities + balance.totals.equity);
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

const TEMPLATE_DEFINITIONS = {
  apertura: {
    label: "Asiento de apertura",
    fields: [
      { id: "caja", label: "Caja", placeholder: "0.00" },
      { id: "bancos", label: "Bancos", placeholder: "0.00" },
      { id: "inventario", label: "Inventario", placeholder: "0.00" },
      { id: "terrenos", label: "Terrenos", placeholder: "0.00" },
      { id: "edificios", label: "Edificios", placeholder: "0.00" },
      { id: "mobiliario-equipo", label: "Mobiliario y equipo", placeholder: "0.00" },
      { id: "equipo-computo", label: "Equipo de computo", placeholder: "0.00" },
      { id: "equipo-transporte", label: "Equipo de transporte", placeholder: "0.00" },
      { id: "gastos-constitucion", label: "Gastos de constitucion", placeholder: "0.00" },
      { id: "gastos-instalacion", label: "Gastos de instalacion", placeholder: "0.00" },
      { id: "papeleria-utileria", label: "Papeleria y utileria", placeholder: "0.00" },
      { id: "rentas-anticipadas", label: "Rentas pagadas por anticipado", placeholder: "0.00" },
    ],
  },
  "compra-efectivo": {
    label: "Compra en efectivo",
    fields: [{ id: "monto", label: "Monto de compra", placeholder: "0.00" }],
  },
  "compra-credito": {
    label: "Compra a credito",
    fields: [{ id: "monto", label: "Monto de compra", placeholder: "0.00" }],
  },
  "compra-combinada": {
    label: "Compra combinada",
    fields: [
      { id: "total", label: "Monto total", placeholder: "0.00" },
      { id: "efectivo", label: "Pago en efectivo", placeholder: "0.00" },
      { id: "credito", label: "Pago a credito", placeholder: "0.00" },
    ],
  },
  "anticipo-clientes": {
    label: "Anticipo de clientes",
    fields: [
      { id: "subtotal", label: "Subtotal de la venta", placeholder: "0.00" },
      {
        id: "porcentaje",
        label: "Anticipo (%)",
        placeholder: "60",
        min: 0,
        max: 100,
        step: 1,
      },
    ],
  },
  papeleria: {
    label: "Compra de papeleria",
    fields: [{ id: "monto", label: "Monto de compra", placeholder: "0.00" }],
  },
  "rentas-anticipadas": {
    label: "Rentas pagadas por anticipado",
    fields: [{ id: "monto", label: "Subtotal de renta", placeholder: "0.00" }],
  },
};

class AccountingController {
  constructor() {
    this.model = new AccountingModel();
    this.view = new AccountingView();

    this.companyNameInput = document.getElementById("companyName");
    this.reportDateInput = document.getElementById("reportDate");
    this.templateForm = document.getElementById("templateForm");
    this.templateFields = document.getElementById("templateFields");
    this.templateError = document.getElementById("templateError");
    this.transactionType = document.getElementById("transactionType");
    this.invoicePreview = document.getElementById("invoicePreview");

    this.manualForm = document.getElementById("manualForm");
    this.manualLines = document.getElementById("manualLines");
    this.manualError = document.getElementById("manualError");
    this.debitTotal = document.getElementById("debitTotal");
    this.creditTotal = document.getElementById("creditTotal");
    this.addLineButton = document.getElementById("addLine");

    this.currentLines = [];

    this.init();
  }

  init() {
    this.reportDateInput.valueAsDate = new Date();

    this.view.renderCatalog(this.model.getAccounts());
    this.setCompanyMeta();
    this.renderTemplateFields();
    this.updateInvoicePreview();
    this.renderManualLine();
    this.refresh();

    this.companyNameInput.addEventListener("input", () => this.setCompanyMeta());
    this.reportDateInput.addEventListener("input", () => this.setCompanyMeta());
    this.transactionType.addEventListener("change", () => this.renderTemplateFields());

    this.templateForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleTemplateSubmit();
    });

    this.manualForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleManualSubmit();
    });

    this.addLineButton.addEventListener("click", () => this.renderManualLine());

    document.querySelectorAll(".tab").forEach((button) => {
      button.addEventListener("click", () => this.switchTab(button));
    });
  }

  setCompanyMeta() {
    this.view.setCompanyMeta({
      companyName: this.companyNameInput.value.trim(),
      reportDate: this.reportDateInput.value,
    });
  }

  switchTab(button) {
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.classList.toggle("active", tab === button);
      const panelId = tab.dataset.tab;
      document.getElementById(panelId).classList.toggle("active", tab === button);
    });
  }

  renderTemplateFields() {
    const definition = TEMPLATE_DEFINITIONS[this.transactionType.value];
    this.templateFields.innerHTML = definition.fields
      .map(
        (field) => {
          const type = field.type || "number";
          const min = field.min ?? 0;
          const max = field.max ?? "";
          const step = field.step ?? 0.01;
          const value = field.value ?? "";
          return `
        <label>
          ${field.label}
          <input
            type="${type}"
            min="${min}"
            ${max !== "" ? `max="${max}"` : ""}
            step="${step}"
            value="${value}"
            name="${field.id}"
            placeholder="${field.placeholder}"
            required
          />
        </label>
      `;
        }
      )
      .join("");

    this.templateFields.querySelectorAll("input").forEach((input) => {
      input.addEventListener("input", () => this.updateInvoicePreview());
    });

    this.updateInvoicePreview();
  }

  getTemplateValues() {
    const formData = new FormData(this.templateForm);
    const values = {};
    for (const [key, value] of formData.entries()) {
      if (key === "transactionType") {
        continue;
      }
      values[key] = Number(value);
    }
    return values;
  }

  updateInvoicePreview() {
    if (!this.invoicePreview) {
      return;
    }
    const type = this.transactionType.value;
    const values = this.getTemplateValues();
    const invoiceHtml = this.buildInvoice(type, values);
    if (!invoiceHtml) {
      this.invoicePreview.classList.add("hidden");
      this.invoicePreview.innerHTML = "";
      return;
    }
    this.invoicePreview.classList.remove("hidden");
    this.invoicePreview.innerHTML = invoiceHtml;
  }

  buildInvoice(type, values) {
    const toAmount = (amount) => (Number.isFinite(amount) ? amount : 0);
    const ivaRate = 0.16;

    if (type === "compra-efectivo" || type === "compra-credito") {
      const subtotal = toAmount(values.monto);
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;
      const subtitle =
        type === "compra-efectivo"
          ? "Compra al contado de mercancia"
          : "Compra a credito de mercancia";

      return `
        <div class="invoice-header">Factura</div>
        <div class="invoice-subheader">${subtitle}</div>
        <div class="invoice-table">
          <div class="invoice-row">
            <span>Subtotal</span>
            <span>${this.formatCurrency(subtotal)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>IVA 16%</span>
            <span>${this.formatCurrency(iva)}</span>
          </div>
          <div class="invoice-row">
            <span>Total</span>
            <span>${this.formatCurrency(total)}</span>
          </div>
        </div>
      `;
    }

    if (type === "compra-combinada") {
      const total = toAmount(values.total);
      const efectivo = toAmount(values.efectivo);
      const credito = toAmount(values.credito);
      const subtotal = total > 0 ? total / (1 + ivaRate) : 0;
      const iva = total - subtotal;

      const baseCredito = credito > 0 ? credito / (1 + ivaRate) : 0;
      const ivaCredito = credito - baseCredito;
      const baseEfectivo = efectivo > 0 ? efectivo / (1 + ivaRate) : 0;
      const ivaEfectivo = efectivo - baseEfectivo;

      return `
        <div class="invoice-header">Factura</div>
        <div class="invoice-subheader">Compra combinada de mobiliario</div>
        <div class="invoice-table">
          <div class="invoice-row">
            <span>Subtotal</span>
            <span>${this.formatCurrency(subtotal)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>IVA 16%</span>
            <span>${this.formatCurrency(iva)}</span>
          </div>
          <div class="invoice-row">
            <span>Total</span>
            <span>${this.formatCurrency(total)}</span>
          </div>
        </div>
        <div class="invoice-table four-cols">
          <div class="invoice-row header">
            <span></span>
            <span>Monto base</span>
            <span>IVA acreditable</span>
            <span>IVA por acreditar</span>
          </div>
          <div class="invoice-row">
            <span>Credito</span>
            <span>${this.formatCurrency(baseCredito)}</span>
            <span>${this.formatCurrency(0)}</span>
            <span>${this.formatCurrency(ivaCredito)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>Contado</span>
            <span>${this.formatCurrency(baseEfectivo)}</span>
            <span>${this.formatCurrency(ivaEfectivo)}</span>
            <span>${this.formatCurrency(0)}</span>
          </div>
        </div>
      `;
    }

    if (type === "anticipo-clientes") {
      const subtotal = toAmount(values.subtotal);
      const porcentaje = toAmount(values.porcentaje);
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;
      const anticipo = total * (porcentaje / 100);

      return `
        <div class="invoice-header">Factura</div>
        <div class="invoice-subheader">Venta con ${porcentaje || 0}% de anticipo</div>
        <div class="invoice-table">
          <div class="invoice-row">
            <span>Subtotal</span>
            <span>${this.formatCurrency(subtotal)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>IVA 16%</span>
            <span>${this.formatCurrency(iva)}</span>
          </div>
          <div class="invoice-row">
            <span>Total</span>
            <span>${this.formatCurrency(total)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>Anticipo</span>
            <span>${this.formatCurrency(anticipo)}</span>
          </div>
        </div>
      `;
    }

    if (type === "rentas-anticipadas") {
      const subtotal = toAmount(values.monto);
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;

      return `
        <div class="invoice-header">Factura</div>
        <div class="invoice-subheader">Rentas pagadas por anticipado</div>
        <div class="invoice-table">
          <div class="invoice-row">
            <span>Subtotal</span>
            <span>${this.formatCurrency(subtotal)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>IVA 16%</span>
            <span>${this.formatCurrency(iva)}</span>
          </div>
          <div class="invoice-row">
            <span>Total</span>
            <span>${this.formatCurrency(total)}</span>
          </div>
        </div>
      `;
    }

    if (type === "papeleria") {
      const subtotal = toAmount(values.monto);
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;

      return `
        <div class="invoice-header">Factura</div>
        <div class="invoice-subheader">Compra de papeleria</div>
        <div class="invoice-table">
          <div class="invoice-row">
            <span>Subtotal</span>
            <span>${this.formatCurrency(subtotal)}</span>
          </div>
          <div class="invoice-row highlight">
            <span>IVA 16%</span>
            <span>${this.formatCurrency(iva)}</span>
          </div>
          <div class="invoice-row">
            <span>Total</span>
            <span>${this.formatCurrency(total)}</span>
          </div>
        </div>
      `;
    }

    return "";
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
    }).format(amount || 0);
  }

  handleTemplateSubmit() {
    this.templateError.textContent = "";
    const formData = new FormData(this.templateForm);
    const type = this.transactionType.value;

    const values = {};
    for (const [key, value] of formData.entries()) {
      if (key === "transactionType") {
        continue;
      }
      values[key] = Number(value);
    }

    const { entry, error } = this.buildTemplateEntry(type, values);
    if (error) {
      this.templateError.textContent = error;
      return;
    }

    this.model.addEntry(entry);
    this.templateForm.reset();
    this.renderTemplateFields();
    this.refresh();
  }

  buildTemplateEntry(type, values) {
    const toAmount = (amount) => (Number.isFinite(amount) ? amount : 0);
    const ivaRate = 0.16;
    if (type === "apertura") {
      const openingAccounts = TEMPLATE_DEFINITIONS.apertura.fields.map(
        (field) => field.id
      );
      const lines = openingAccounts
        .map((accountId) => ({
          accountId,
          type: "debit",
          amount: toAmount(values[accountId]),
        }))
        .filter((line) => line.amount > 0);

      const total = lines.reduce((sum, line) => sum + line.amount, 0);
      if (total <= 0) {
        return { error: "Ingresa montos mayores a cero." };
      }

      lines.push({ accountId: "capital", type: "credit", amount: total });

      return {
        entry: this.createEntry("Asiento de apertura", lines),
      };
    }

    if (type === "compra-efectivo") {
      const subtotal = toAmount(values.monto);
      if (subtotal <= 0) {
        return { error: "Ingresa un monto valido." };
      }
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;
      return {
        entry: this.createEntry("Compra en efectivo", [
          { accountId: "inventario", type: "debit", amount: subtotal },
          { accountId: "iva-acreditable", type: "debit", amount: iva },
          { accountId: "caja", type: "credit", amount: total },
        ]),
      };
    }

    if (type === "compra-credito") {
      const subtotal = toAmount(values.monto);
      if (subtotal <= 0) {
        return { error: "Ingresa un monto valido." };
      }
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;
      return {
        entry: this.createEntry("Compra a credito", [
          { accountId: "inventario", type: "debit", amount: subtotal },
          { accountId: "iva-por-acreditar", type: "debit", amount: iva },
          { accountId: "proveedores", type: "credit", amount: total },
        ]),
      };
    }

    if (type === "compra-combinada") {
      const total = toAmount(values.total);
      const efectivo = toAmount(values.efectivo);
      const credito = toAmount(values.credito);
      if (total <= 0 || efectivo < 0 || credito < 0) {
        return { error: "Revisa los montos ingresados." };
      }
      if (Math.abs(total - (efectivo + credito)) > 0.01) {
        return { error: "El total debe coincidir con efectivo + credito." };
      }

      const subtotal = total / (1 + ivaRate);
      const baseCredito = credito > 0 ? credito / (1 + ivaRate) : 0;
      const ivaCredito = credito - baseCredito;
      const baseEfectivo = efectivo > 0 ? efectivo / (1 + ivaRate) : 0;
      const ivaEfectivo = efectivo - baseEfectivo;

      return {
        entry: this.createEntry("Compra combinada", [
          { accountId: "inventario", type: "debit", amount: subtotal },
          { accountId: "iva-acreditable", type: "debit", amount: ivaEfectivo },
          { accountId: "iva-por-acreditar", type: "debit", amount: ivaCredito },
          { accountId: "caja", type: "credit", amount: efectivo },
          { accountId: "proveedores", type: "credit", amount: credito },
        ]),
      };
    }

    if (type === "anticipo-clientes") {
      const subtotal = toAmount(values.subtotal);
      const porcentaje = toAmount(values.porcentaje);
      if (subtotal <= 0) {
        return { error: "Ingresa un subtotal valido." };
      }
      if (porcentaje < 0 || porcentaje > 100) {
        return { error: "El porcentaje debe estar entre 0 y 100." };
      }
      const total = subtotal * (1 + ivaRate);
      const anticipo = total * (porcentaje / 100);
      if (anticipo <= 0) {
        return { error: "El anticipo debe ser mayor a cero." };
      }
      return {
        entry: this.createEntry("Anticipo de clientes", [
          { accountId: "caja", type: "debit", amount: anticipo },
          { accountId: "anticipo-clientes", type: "credit", amount: anticipo },
        ]),
      };
    }

    if (type === "papeleria") {
      const monto = toAmount(values.monto);
      if (monto <= 0) {
        return { error: "Ingresa un monto valido." };
      }
      return {
        entry: this.createEntry("Compra de papeleria", [
          { accountId: "papeleria", type: "debit", amount: monto },
          { accountId: "caja", type: "credit", amount: monto },
        ]),
      };
    }

    if (type === "rentas-anticipadas") {
      const subtotal = toAmount(values.monto);
      if (subtotal <= 0) {
        return { error: "Ingresa un monto valido." };
      }
      const iva = subtotal * ivaRate;
      const total = subtotal + iva;
      return {
        entry: this.createEntry("Rentas pagadas por anticipado", [
          { accountId: "rentas-anticipadas", type: "debit", amount: subtotal },
          { accountId: "iva-acreditable", type: "debit", amount: iva },
          { accountId: "caja", type: "credit", amount: total },
        ]),
      };
    }

    return { error: "Tipo de transaccion no reconocido." };
  }

  createEntry(description, lines) {
    const enrichedLines = lines.map((line) => {
      const account = ACCOUNTS.find((item) => item.id === line.accountId);
      return {
        ...line,
        accountName: account ? account.name : line.accountId,
      };
    });

    return {
      description,
      lines: enrichedLines,
      createdAt: new Date(),
    };
  }

  renderManualLine() {
    const lineId = `line-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    this.currentLines.push(lineId);

    const accountOptions = ACCOUNTS.map(
      (account) => `<option value="${account.id}">${account.name}</option>`
    ).join("");

    const line = document.createElement("div");
    line.className = "manual-line";
    line.dataset.lineId = lineId;
    line.innerHTML = `
      <select name="account-${lineId}">${accountOptions}</select>
      <select name="type-${lineId}">
        <option value="debit">Cargo</option>
        <option value="credit">Abono</option>
      </select>
      <input name="amount-${lineId}" type="number" min="0" step="0.01" value="0" />
      <button type="button" data-remove="${lineId}">Quitar</button>
    `;

    line.querySelector("button").addEventListener("click", () => {
      this.currentLines = this.currentLines.filter((id) => id !== lineId);
      line.remove();
      this.updateManualTotals();
    });

    line.querySelectorAll("select, input").forEach((input) => {
      input.addEventListener("input", () => this.updateManualTotals());
    });

    this.manualLines.appendChild(line);
    this.updateManualTotals();
  }

  updateManualTotals() {
    const { debit, credit } = this.getManualTotals();
    this.debitTotal.textContent = debit.toFixed(2);
    this.creditTotal.textContent = credit.toFixed(2);
  }

  getManualTotals() {
    let debit = 0;
    let credit = 0;

    this.currentLines.forEach((lineId) => {
      const amountInput = this.manualLines.querySelector(
        `[name=\"amount-${lineId}\"]`
      );
      const typeSelect = this.manualLines.querySelector(
        `[name=\"type-${lineId}\"]`
      );
      const amount = Number(amountInput?.value || 0);
      if (typeSelect?.value === "debit") {
        debit += amount;
      } else {
        credit += amount;
      }
    });

    return { debit, credit };
  }

  handleManualSubmit() {
    this.manualError.textContent = "";
    const description = document
      .getElementById("manualDescription")
      .value.trim();

    if (!description) {
      this.manualError.textContent = "Agrega una descripcion.";
      return;
    }

    const lines = [];
    this.currentLines.forEach((lineId) => {
      const accountSelect = this.manualLines.querySelector(
        `[name=\"account-${lineId}\"]`
      );
      const typeSelect = this.manualLines.querySelector(
        `[name=\"type-${lineId}\"]`
      );
      const amountInput = this.manualLines.querySelector(
        `[name=\"amount-${lineId}\"]`
      );

      const amount = Number(amountInput?.value || 0);
      if (amount > 0) {
        lines.push({
          accountId: accountSelect?.value,
          type: typeSelect?.value,
          amount,
        });
      }
    });

    if (lines.length < 2) {
      this.manualError.textContent = "Ingresa al menos dos lineas.";
      return;
    }

    const totals = this.getManualTotals();
    if (Math.abs(totals.debit - totals.credit) > 0.01) {
      this.manualError.textContent =
        "Los cargos y abonos deben ser iguales.";
      return;
    }

    this.model.addEntry(this.createEntry(description, lines));
    this.manualForm.reset();
    this.manualLines.innerHTML = "";
    this.currentLines = [];
    this.renderManualLine();
    this.refresh();
  }

  refresh() {
    this.view.renderEntries(this.model.getEntries());
    this.view.renderBalance(this.model.buildBalance());
  }
}

new AccountingController();
