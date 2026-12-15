// src/pdfReportExport.tsx
// Branded PocketPilot PDF Generator (Complete & Module Reports, Custom Date Range, Page Numbers & Watermark)

import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { FileDown, FileText } from 'lucide-react';
import {
  CurrencyCode,
  formatCurrency,
  formatDisplayDate,
  getTodayISO,
  UserFinancialStore
} from './typesAndData';
import { Badge, Button, Card } from './uiPrimitives';

export type ReportScopeType = 'complete' | 'transactions' | 'budgets' | 'savings' | 'analytics';

const getDefaultStartDate = (): string => {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().split('T')[0];
};

export const generatePocketPilotPdf = (params: {
  reportType: ReportScopeType;
  startDate: string;
  endDate: string;
  userName: string;
  store: UserFinancialStore;
}): string => {
  const { reportType, startDate, endDate, userName, store } = params;
  const currency = store.preferences.currency;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 16;

  const filteredTx = store.transactions.filter(
    (t) => (!startDate || t.date >= startDate) && (!endDate || t.date <= endDate)
  );
  const totalIncome = filteredTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = filteredTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const netSavings = totalIncome - totalExpenses;

  const titleMap: Record<ReportScopeType, string> = {
    complete: 'Complete Financial Report',
    transactions: 'Transactions Statement Report',
    budgets: 'Budgets Performance Report',
    savings: 'Savings Goals Progress Report',
    analytics: 'Financial Analytics Summary Report'
  };

  const drawHeader = () => {
    doc.setFillColor(5, 150, 105);
    doc.roundedRect(margin, 10, 8, 8, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('P', margin + 2.7, 15.2);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.text('PocketPilot', margin + 10.5, 15.5);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(titleMap[reportType], pageWidth - margin, 14.5, { align: 'right' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Period: ${formatDisplayDate(startDate)} to ${formatDisplayDate(endDate)}  |  Generated: ${formatDisplayDate(getTodayISO())}  |  Account: ${userName}`,
      margin,
      23
    );
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, 26, pageWidth - margin, 26);
    y = 33;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 22) {
      doc.addPage();
      drawHeader();
    }
  };

  const addSectionHeading = (heading: string) => {
    ensureSpace(12);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(heading, margin, y);
    y += 6;
  };

  drawHeader();

  // Overview KPI block for complete & analytics reports
  if (reportType === 'complete' || reportType === 'analytics' || reportType === 'transactions') {
    addSectionHeading('Financial Overview');
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(`Total Income: ${formatCurrency(totalIncome, currency)}`, margin, y);
    doc.text(`Total Expenses: ${formatCurrency(totalExpenses, currency)}`, margin + 62, y);
    doc.text(`Net Savings: ${formatCurrency(netSavings, currency)}`, margin + 124, y);
    y += 8;
  }

  // Category spending breakdown
  if (reportType === 'complete' || reportType === 'analytics') {
    addSectionHeading('Spending Breakdown by Category');
    const byCat = new Map<string, number>();
    filteredTx
      .filter((t) => t.type === 'expense')
      .forEach((t) => byCat.set(t.category, (byCat.get(t.category) || 0) + t.amount));

    if (byCat.size === 0) {
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('No expenses recorded in this date range.', margin, y);
      y += 7;
    } else {
      Array.from(byCat.entries())
        .sort((a, b) => b[1] - a[1])
        .forEach(([cat, amt]) => {
          ensureSpace(7);
          doc.setFontSize(9);
          doc.setTextColor(30, 41, 59);
          doc.text(`• ${cat}: ${formatCurrency(amt, currency)}`, margin + 2, y);
          y += 5.5;
        });
      y += 3;
    }
  }

  // Budgets section
  if (reportType === 'complete' || reportType === 'budgets') {
    addSectionHeading('Budget Performance');
    if (store.budgets.length === 0) {
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('No monthly budgets configured.', margin, y);
      y += 7;
    } else {
      store.budgets.forEach((b) => {
        ensureSpace(7);
        const spent = filteredTx
          .filter((t) => t.type === 'expense' && t.category === b.category)
          .reduce((s, t) => s + t.amount, 0);
        const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(
          `• ${b.category} (${b.month}): Spent ${formatCurrency(spent, currency)} of ${formatCurrency(b.limitAmount, currency)} (${pct}%)`,
          margin + 2,
          y
        );
        y += 5.5;
      });
      y += 3;
    }
  }

  // Savings section
  if (reportType === 'complete' || reportType === 'savings') {
    addSectionHeading('Savings Goals');
    if (store.savingsGoals.length === 0) {
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('No savings goals recorded.', margin, y);
      y += 7;
    } else {
      store.savingsGoals.forEach((g) => {
        ensureSpace(7);
        const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(
          `• ${g.name}: ${formatCurrency(g.currentAmount, currency)} / ${formatCurrency(g.targetAmount, currency)} (${pct}%) — Target ${formatDisplayDate(g.targetDate)}`,
          margin + 2,
          y
        );
        y += 5.5;
      });
      y += 3;
    }
  }

  // Transactions table/list
  if (reportType === 'complete' || reportType === 'transactions') {
    addSectionHeading(`Transactions (${filteredTx.length})`);
    if (filteredTx.length === 0) {
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('No transactions found for the selected reporting period.', margin, y);
      y += 7;
    } else {
      filteredTx.slice(0, 60).forEach((tx) => {
        ensureSpace(6.5);
        const sign = tx.type === 'income' ? '+' : '-';
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text(
          `${formatDisplayDate(tx.date)} | ${tx.category} | ${tx.title.slice(0, 32)} | ${sign}${formatCurrency(tx.amount, currency)}`,
          margin + 2,
          y
        );
        y += 5.2;
      });
    }
  }

  // Stamp exact watermark and page numbers on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 116, 139);
    doc.text('Generated by PocketPilot', margin, pageHeight - 9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 9, { align: 'right' });
  }

  const fileName = `PocketPilot_${reportType}_Report_${startDate}_to_${endDate}.pdf`;
  doc.save(fileName);
  return fileName;
};

export const PdfReportExportCard: React.FC<{
  userName: string;
  store: UserFinancialStore;
  onExported?: (fileName: string) => void;
}> = ({ userName, store, onExported }) => {
  const [reportType, setReportType] = useState<ReportScopeType>('complete');
  const [startDate, setStartDate] = useState<string>(getDefaultStartDate);
  const [endDate, setEndDate] = useState<string>(getTodayISO);
  const [downloading, setDownloading] = useState(false);

  const previewStats = useMemo(() => {
    const txs = store.transactions.filter(
      (t) => (!startDate || t.date >= startDate) && (!endDate || t.date <= endDate)
    );
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { count: txs.length, income, expenses, net: income - expenses };
  }, [store.transactions, startDate, endDate]);

  const handleDownload = () => {
    setDownloading(true);
    try {
      const fileName = generatePocketPilotPdf({
        reportType,
        startDate,
        endDate,
        userName,
        store
      });
      onExported?.(fileName);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600" />
            Branded PDF Reports
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Download a complete report or individual module PDFs with date range, page numbers, and PocketPilot branding.
          </p>
        </div>
        <Badge tone="emerald">PDF Export</Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Report Type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportScopeType)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="complete">Complete Financial Report</option>
            <option value="transactions">Transactions Report</option>
            <option value="budgets">Budgets Report</option>
            <option value="savings">Savings Report</option>
            <option value="analytics">Analytics Report</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Live Preview Summary */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Period Preview ({previewStats.count} transactions in range)
          </p>
          <p className="text-slate-500">
            Income: <strong className="text-emerald-600">{formatCurrency(previewStats.income, store.preferences.currency)}</strong> • Expenses:{' '}
            <strong className="text-rose-600">{formatCurrency(previewStats.expenses, store.preferences.currency)}</strong> • Net:{' '}
            <strong>{formatCurrency(previewStats.net, store.preferences.currency)}</strong>
          </p>
        </div>
        <Button size="sm" onClick={handleDownload} loading={downloading}>
          <FileDown className="w-3.5 h-3.5" />
          Download PDF
        </Button>
      </div>
    </Card>
  );
};
  
