import React from 'react';
import { BarChart3, Download, TrendingUp, Calendar, DollarSign, Users, Building2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { subscriptionService } from '../../../services/saas/subscriptionService';
import { schoolService } from '../../../services/saas/schoolService';

export const ReportsView: React.FC = () => {
  const rev = subscriptionService.getRevenueMetrics();
  const schools = schoolService.getMetrics();

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,Month,ARR,MRR,ActiveSchools,EnrolledSeats\n' +
      '2026-03,222000,18500,4,3200\n' +
      '2026-04,252000,21000,5,3800\n' +
      '2026-05,294000,24500,5,4400\n' +
      '2026-06,336000,28000,6,5100\n' +
      '2026-07,388800,32400,6,5800\n' +
      '2026-08,450948,37579,7,6660\n';

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'TGG_SaaS_Financial_Metrics_2026.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            Executive SaaS Reports & Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Monthly Recurring Revenue (MRR), Annual Run Rate (ARR), churn metrics, and seat expansion
          </p>
        </div>
        <Button variant="primary" onClick={handleExportCSV} leftIcon={<Download className="w-4 h-4" />}>
          Export Financial Report (CSV)
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Total ARR Run-Rate</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">${rev.arr.toLocaleString()}</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">+34.2% Year-to-Date</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Monthly Recurring (MRR)</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">${rev.mrr.toLocaleString()}</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">+12.8% vs last month</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Net Seat Churn Rate</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">0.0%</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">100% renewal retention</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Average Revenue / School</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            ${Math.round(rev.mrr / Math.max(schools.active, 1)).toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 font-medium mt-1">Tier distribution healthy</p>
        </Card>
      </div>
    </div>
  );
};
