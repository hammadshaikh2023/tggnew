import React, { useState } from 'react';
import {
  Briefcase,
  Search,
  Plus,
  DollarSign,
  Users,
  CheckCircle2,
  Download,
  Calendar,
  CreditCard,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface PayrollStaffRecord {
  id: string;
  code: string;
  name: string;
  department: string;
  role: string;
  baseSalary: number;
  allowances: number;
  deductions: number;
  netPay: number;
  status: 'processed' | 'pending';
}

const INITIAL_PAYROLL: PayrollStaffRecord[] = [
  {
    id: 'pr_1',
    code: 'EMP-2021-084',
    name: 'Sarah Jenkins, M.Sc.',
    department: 'Science & STEM',
    role: 'Lead Faculty',
    baseSalary: 6800,
    allowances: 650,
    deductions: 450,
    netPay: 7000,
    status: 'processed',
  },
  {
    id: 'pr_2',
    code: 'EMP-2018-012',
    name: 'Dr. Marcus Vance, Ph.D.',
    department: 'Mathematics',
    role: 'Senior Professor',
    baseSalary: 7400,
    allowances: 800,
    deductions: 500,
    netPay: 7700,
    status: 'processed',
  },
  {
    id: 'pr_3',
    code: 'EMP-2020-045',
    name: 'Claire Montgomery, M.A.',
    department: 'Humanities & Languages',
    role: 'Department Chair',
    baseSalary: 6500,
    allowances: 500,
    deductions: 400,
    netPay: 6600,
    status: 'processed',
  },
  {
    id: 'pr_4',
    code: 'EMP-2022-099',
    name: 'David Alvarez, M.Eng.',
    department: 'Science & STEM',
    role: 'Robotics Lead',
    baseSalary: 6700,
    allowances: 600,
    deductions: 420,
    netPay: 6880,
    status: 'processed',
  },
];

export const HrPayrollView: React.FC = () => {
  const [payrollList, setPayrollList] = useState<PayrollStaffRecord[]>(INITIAL_PAYROLL);
  const [search, setSearch] = useState('');

  const filteredList = payrollList.filter((p) => {
    return (
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase()) ||
      p.department.toLowerCase().includes(search.toLowerCase())
    );
  });

  const totalMonthlyPayroll = payrollList.reduce((acc, p) => acc + p.netPay, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-emerald-600" />
            HR Directory & Monthly Payroll Processing
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Faculty salary disbursements, tax withholding, leave encashment, and direct bank remittances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Download className="w-4 h-4" />}>
            Export Payroll Ledger
          </Button>
          <Button variant="primary" size="sm" leftIcon={<CreditCard className="w-4 h-4" />}>
            Disburse Monthly Payroll
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Current Month Cycle</span>
          <p className="text-2xl font-black text-slate-900 mt-1">August 2026</p>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 block">Cycle Open</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Total Monthly Payroll</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            ${(totalMonthlyPayroll * 22).toLocaleString()}
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">88 Faculty & Staff</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Tax Withholding</span>
          <p className="text-2xl font-black text-blue-600 mt-1">$38,400</p>
          <span className="text-[10px] text-slate-400 mt-1 block">IRS / State Tax</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Direct Deposit Status</span>
          <p className="text-2xl font-black text-purple-600 mt-1">100% Ready</p>
          <span className="text-[10px] text-purple-600 font-bold mt-1 block">ACH Automated</span>
        </Card>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee payroll records by name, employee code, or department..."
            className="w-full text-xs bg-transparent outline-none text-slate-800"
          />
        </div>
      </Card>

      {/* Payroll Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department & Role</th>
                <th className="py-3 px-4">Base Salary</th>
                <th className="py-3 px-4">Allowances</th>
                <th className="py-3 px-4">Deductions</th>
                <th className="py-3 px-4 font-bold text-slate-900">Net Salary</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{p.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">{p.code}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-800">{p.department}</span>
                    <div className="text-[11px] text-slate-500">{p.role}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">${p.baseSalary.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono text-emerald-600">+${p.allowances}</td>
                  <td className="py-3 px-4 font-mono text-rose-600">-${p.deductions}</td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                    ${p.netPay.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="emerald" size="xs" dot>
                      PROCESSED
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer">
                      Download PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
