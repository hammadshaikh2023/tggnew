import React from 'react';
import { Award, Star, CheckCircle, Target, Sparkles } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { teacherService } from '../../../services/teachers/teacherService';
import { Badge } from '../../ui/Badge';

interface TeacherPerformanceViewProps {
  session: UserSession | null;
}

export const TeacherPerformanceView: React.FC<TeacherPerformanceViewProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const reviews = teacher ? teacherService.getTeacherPerformance(teacher.id) : [];

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Faculty Evaluations & Pedagogical Reviews</h2>
        <p className="text-slate-500 text-xs mt-0.5">
          Annual instructional evaluations, classroom observations, and career development milestones.
        </p>
      </div>

      <div className="space-y-6">
        {reviews.map((rev) => (
          <div key={rev.id} className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900">{rev.period} Evaluation</h3>
                  <Badge variant="emerald" size="sm">{rev.academicYear}</Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Reviewed by {rev.reviewerName} • Date: {rev.reviewedAt}</p>
              </div>

              <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-2xl border border-amber-200">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                <span className="font-black text-slate-900 text-sm">{rev.overallRating} / 5.0 Rating</span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-700 italic">
              "{rev.observationNotes}"
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2">
                <h4 className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-700" />
                  Demonstrated Strengths
                </h4>
                <ul className="list-disc list-inside space-y-1 text-emerald-900 text-[11px]">
                  {rev.strengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200 space-y-2">
                <h4 className="font-bold text-blue-950 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-blue-700" />
                  Development & Innovation Goals
                </h4>
                <ul className="list-disc list-inside space-y-1 text-blue-900 text-[11px]">
                  {rev.goals.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
