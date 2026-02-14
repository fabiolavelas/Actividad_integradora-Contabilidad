import { ACCOUNTS, AccountingModel } from "./model.js";
import { AccountingView } from "./view.js";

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
      const iva = total - subtotal;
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

export { AccountingController };
