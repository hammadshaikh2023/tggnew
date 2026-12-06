import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  Filter,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
  GraduationCap,
  DollarSign,
  CheckSquare,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';

interface ReportTemplate {
  id: string;
  title: string;
  category: 'Academic' | 'Financial' | 'Attendance' | 'Staff';
  description: string;
  lastGenerated: string;
  format: 'PDF / XLSX' | 'CSV' | 'PDF';
}

const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'rep_1',
    title: 'Term 1 GPA Distribution & Honor Roll Cohort Analysis',
    category: 'Academic',
    description: 'Comprehensive academic performance analytics across all high school grades and sections.',
    lastGenerated: 'Today, 08:30 AM',
    format: 'PDF / XLSX',
  },
  {
    id: 'rep_2',
    title: 'Institutional Fee Collection & Arrears Aging Report',
    category: 'Financial',
    description: 'Outstanding tuition balances broken down by 30/60/90-day aging buckets.',
    lastGenerated: 'Yesterday',
    format: 'PDF / XLSX',
  },
  {
    id: 'rep_3',
    title: 'Monthly Chronic Absenteeism & Attendance Reconciliations',
    category: 'Attendance',
    description: 'Turnstile biometric logs and students exceeding unexcused absence thresholds.',
    lastGenerated: '3 days ago',
    format: 'CSV',
  },
  {
    id: 'rep_4',
    title: 'Faculty Workload, Class Allocation & Subject Contact Hours',
    category: 'Staff',
    description: 'Teacher period allocations, substitute frequencies, and department contact ratios.',
    lastGenerated: '1 week ago',
    format: 'PDF',
  },
];

export const SchoolReportsView: React.FC = () => {
  const toast = useToast();
  const [reports] = useState<ReportTemplate[]>(REPORT_TEMPLATES);
  const [generatingId, setGeneratingId] = useState<string | null>(null);

  const handleDownload = (id: string) => {
    setGeneratingId(id);
    setTimeout(() => {
      setGeneratingId(null);
      toast.success('Report Compiled', 'Export ready: XLSX & PDF report bundle generated.');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            Institutional Reports & Analytics Engine
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate certified transcripts, grade summaries, financial reconciliation audits, and attendance manifests.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => toast.info('Annual Package Queued', 'Compiling annual institutional data package (XLSX/PDF)...')}
          leftIcon={<Download className="w-4 h-4" />}
        >
          Export Annual Data Package
        </Button>
      </div>

      {/* Analytics Highlights */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Campus Pass Rate</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">98.4%</p>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 block">+1.2% vs Prior Year</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Average Attendance</span>
          <p className="text-2xl font-black text-slate-900 mt-1">96.8%</p>
          <span className="text-[10px] text-slate-400 mt-1 block">Full Cohort Average</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Tuition Collection</span>
          <p className="text-2xl font-black text-blue-600 mt-1">94.6%</p>
          <span className="text-[10px] text-slate-400 mt-1 block">On-Time Clearance</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Honor Roll Students</span>
          <p className="text-2xl font-black text-purple-600 mt-1">482</p>
          <span className="text-[10px] text-purple-600 font-bold mt-1 block">GPA 3.8+ Achievers</span>
        </Card>
      </div>

      {/* Reports Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 2xl:gap-6">
        {reports.map((rep) => (
          <Card key={rep.id} className="hover:border-emerald-300 transition-all">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="blue" size="xs">
                    {rep.category}
                  </Badge>
                  <h3 className="font-bold text-sm text-slate-900 mt-1">{rep.title}</h3>
                </div>
                <Badge variant="slate" size="xs">
                  {rep.format}
                </Badge>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{rep.description}</p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-400 text-[11px]">Last run: {rep.lastGenerated}</span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleDownload(rep.id)}
                  disabled={generatingId === rep.id}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  {generatingId === rep.id ? 'Compiling Report...' : 'Generate & Download'}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
