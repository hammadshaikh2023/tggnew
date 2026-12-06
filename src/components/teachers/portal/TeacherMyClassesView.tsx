import React from 'react';
import { Users, BookOpen, Clock, CalendarCheck, MapPin, ArrowRight } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface TeacherMyClassesViewProps {
  session: UserSession | null;
  onNavigate: (tab: any) => void;
}

export const TeacherMyClassesView: React.FC<TeacherMyClassesViewProps> = ({
  session,
  onNavigate,
}) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const classes = teacher?.assignedClasses || [];

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Assigned Classes & Homerooms</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Active class section cohorts, primary homeroom duties, and student rosters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {classes.map((cls) => (
          <div
            key={cls.id}
            className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <Badge variant={cls.isPrimaryClassTeacher ? 'emerald' : 'blue'} size="sm">
                  {cls.role}
                </Badge>
                <span className="text-[11px] font-bold text-slate-400 font-mono">AY 2026-27</span>
              </div>

              <h3 className="font-bold text-base text-slate-900">{cls.classSectionName}</h3>
              <p className="text-xs text-slate-500 font-medium">{cls.gradeLevel} • Homeroom: {cls.roomNumber || 'BioLab-301'}</p>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Enrolled</span>
                  <span className="font-black text-slate-800 text-sm">32 Students</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Attendance</span>
                  <span className="font-black text-emerald-600 text-sm">98.2%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={() => onNavigate('attendance')}
                leftIcon={<CalendarCheck className="w-4 h-4" />}
              >
                Mark Attendance
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => onNavigate('students')}
                leftIcon={<Users className="w-4 h-4" />}
              >
                View Roster
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
