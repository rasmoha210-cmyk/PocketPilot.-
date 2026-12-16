// src/pdfExport.tsx
// Self-contained Branded PDF Financial Report Generator (Zero external PDF dependency issues)

import React, { useState } from 'react';
import { FileDown, Printer, CheckCircle2 } from 'lucide-react';
import { BudgetItem, FinancialItem, SavingsItem } from './pocketAi';

interface PdfExportProps {
  userName: string;
  currency: string;
  transactions: FinancialItem[];
  budgets: BudgetItem[];
  savings: SavingsItem[];
}

export const PdfReportCard: React.FC<PdfExportProps> = ({
  userName,
  currency,
  transactions,
  budgets,
  savings
}) => {
  const [range, setRange] = useState<'all' | 'month'>('all');
  const [exported, setExported] = useState(false);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const filteredTx =
    range === 'month'
      ? transactions.filter((t) => t.date.startsWith(currentMonth))
      : transactions;

  const handlePrintPdf = () => {
    const income = filteredTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = filteredTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const net = income - expenses;

    const txRows = filteredTx
      .map(
        (t) => `
        <tr>
          <td>${t.date}</td>
          <td>${t.title}</td>
          <td>${t.category}</td>
          <td style="text-transform:capitalize">${t.type}</td>
          <td style="text-align:right;font-weight:600;color:${
            t.type === 'income' ? '#059669' : '#e11d48'
          }">
            ${t.type === 'income' ? '+' : '-'}${currency} ${t.amount.toLocaleString()}
          </td>
        </tr>`
      )
      .join('');

    const budgetRows = budgets
      .map((b) => {
        const spent = filteredTx
          .filter((t) => t.type === 'expense' && t.category === b.category)
          .reduce((s, t) => s + t.amount, 0);
        const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
        return `
        <tr>
          <td>${b.category}</td>
          <td style="text-align:right">${currency} ${b.limit.toLocaleString()}</td>
          <td style="text-align:right">${currency} ${spent.toLocaleString()}</td>
          <td style="text-align:right">${pct}%</td>
        </tr>`;
      })
      .join('');

    const savingsRows = savings
      .map((g) => {
        const pct = g.target > 0 ? Math.round((g.current / g.target) * 100) : 0;
        return `
        <tr>
          <td>${g.name}</td>
          <td style="text-align:right">${currency} ${g.current.toLocaleString()}</td>
          <td style="text-align:right">${currency} ${g.target.toLocaleString()}</td>
          <td style="text-align:right">${pct}%</td>
        </tr>`;
      })
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>PocketPilot Financial Report - ${userName}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; padding: 32px; max-width: 820px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 800; color: #059669; }
    .meta { font-size: 12px; color: #64748b; text-align: right; }
    .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
    .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; background: #f8fafc; }
    .card-label { font-size: 11px; color: #64748b; text-transform: uppercase; }
    .card-val { font-size: 18px; font-weight: 700; margin-top: 4px; }
    h2 { font-size: 14px; margin: 22px 0 8px; color: #1e293b; text-transform: uppercase; letter-spacing: 0.04em; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; color: #334155; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">PocketPilot</div>
      <div style="font-size:12px;color:#475569;">Personal Financial Statement</div>
    </div>
    <div class="meta">
      <div><strong>Account:</strong> ${userName}</div>
      <div><strong>Period:</strong> ${range === 'month' ? currentMonth : 'All Recorded History'}</div>
      <div><strong>Generated:</strong> ${new Date().toLocaleDateString()}</div>
    </div>
  </div>

  <div class="cards">
    <div class="card">
      <div class="card-label">Total Income</div>
      <div class="card-val" style="color:#059669">${currency} ${income.toLocaleString()}</div>
    </div>
    <div class="card">
      <div class="card-label">Total Expenses</div>
      <div class="card-val" style="color:#e11d48">${currency} ${expenses.toLocaleString()}</div>
    </div>
    <div class="card">
      <div class="card-label">Net Cashflow</div>
      <div class="card-val">${currency} ${net.toLocaleString()}</div>
    </div>
  </div>

  <h2>Transactions (${filteredTx.length})</h2>
  <table>
    <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Type</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${txRows || '<tr><td colspan="5">No transactions in selected period.</td></tr>'}</tbody>
  </table>

  <h2>Budgets (${budgets.length})</h2>
  <table>
    <thead><tr><th>Category</th><th style="text-align:right">Limit</th><th style="text-align:right">Spent</th><th style="text-align:right">Usage</th></tr></thead>
    <tbody>${budgetRows || '<tr><td colspan="4">No budgets configured.</td></tr>'}</tbody>
  </table>

  <h2>Savings Goals (${savings.length})</h2>
  <table>
    <thead><tr><th>Goal</th><th style="text-align:right">Saved</th><th style="text-align:right">Target</th><th style="text-align:right">Progress</th></tr></thead>
    <tbody>${savingsRows || '<tr><td colspan="4">No savings goals configured.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => {
        win.print();
      }, 250);
    }

    setExported(true);
    setTimeout(() => setExported(false), 3000);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <FileDown className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Branded PDF Financial Statement
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Generate a clean, printable PDF summary of your cashflow, budgets, and savings goals.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={range}
          onChange={(e) => setRange(e.target.value as 'all' | 'month')}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
        >
          <option value="all">All Time</option>
          <option value="month">Current Month ({currentMonth})</option>
        </select>

        <button
          type="button"
          onClick={handlePrintPdf}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
        >
          {exported ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Opened Print / Save PDF
            </>
          ) : (
            <>
              <Printer className="w-3.5 h-3.5" />
              Export PDF
            </>
          )}
        </button>
      </div>
    </div>
  );
};
      
