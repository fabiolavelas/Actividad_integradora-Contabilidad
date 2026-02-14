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

export { ACCOUNT_TYPES, ACCOUNTS, AccountingModel };
