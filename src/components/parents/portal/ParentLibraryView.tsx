/**
 * The Great Garden School OS - Parent Digital Library & Child Reading Oversight (Phase 14C)
 * Dedicated view for parents/guardians to supervise their child's academic reading progress,
 * view assigned curriculum reading packs, and access learning materials in read-only mode.
 */

import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Award,
  Bookmark,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Eye,
  Info,
} from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { useToast } from '../../ui/Toast';
import {
  LibraryDigitalResource,
  LibraryReadingHistory,
  SecureViewAuthorization,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { DigitalReaderModal } from '../../library/digital/DigitalReaderModal';
import { DigitalResourceDetailModal } from '../../library/digital/DigitalResourceDetailModal';

interface ParentLibraryViewProps {
  childId?: string;
  childName?: string;
  childGrade?: string;
}

export const ParentLibraryView: React.FC<ParentLibraryViewProps> = ({
  childId = 'std_001',
  childName = 'Lucas Lawrence',
  childGrade = 'Grade 10',
}) => {
  const toast = useToast();
  // Map child ID to digital library reading history user ID
  const studentUserId = 'usr_stud_lucas';

  const [readingHistory, setReadingHistory] = useState<LibraryReadingHistory[]>(() =>
    libraryDigitalService.getUserReadingHistory(studentUserId)
  );

  const [activeReaderResource, setActiveReaderResource] = useState<LibraryDigitalResource | null>(
    null
  );
  const [readerAuth, setReaderAuth] = useState<SecureViewAuthorization | null>(null);
  const [activeDetailResource, setActiveDetailResource] = useState<LibraryDigitalResource | null>(
    null
  );

  const allResources = libraryDigitalService.getAllResources();
  const resourceMap = new Map<string, LibraryDigitalResource>(
    allResources.map((r) => [r.id, r])
  );

  // Filter assigned curriculum resources for this grade
  const assignedGradeResources = allResources.filter((r) =>
    r.targetGrades.includes(childGrade)
  );

  const inProgressList = readingHistory.filter((h) => !h.completed);
  const completedList = readingHistory.filter((h) => h.completed);
  const totalMinutesRead = readingHistory.reduce((acc, h) => acc + h.durationMinutesRead, 0);

  const handleOpenReadOnlyViewer = (resource: LibraryDigitalResource) => {
    const auth = libraryDigitalService.authorizeSecureView(resource.id, {
      id: 'usr_parent_01',
      name: 'Eleanor Lawrence (Parent)',
      role: 'parent',
      parentOfStudentId: studentUserId,
    });

    if (auth.authorized) {
      setReaderAuth(auth);
      setActiveReaderResource(resource);
    } else {
      toast.error('Access Restricted', auth.error || 'Access not authorized.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-2xl shrink-0">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-white">Reading Progress & E-Resources</h2>
              <Badge variant="indigo" size="xs">
                {childName} ({childGrade})
              </Badge>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Supervise your child's curriculum textbook completion, homework reading packs, and digital literacy.
            </p>
          </div>
        </div>

        {/* Child Reading Stats */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/10">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Time Read
            </span>
            <span className="text-lg font-bold text-emerald-400">{totalMinutesRead} mins</span>
          </div>

          <div className="bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/10">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Completed
            </span>
            <span className="text-lg font-bold text-indigo-400">{completedList.length} books</span>
          </div>

          <div className="bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/10">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              In Progress
            </span>
            <span className="text-lg font-bold text-amber-400">{inProgressList.length} active</span>
          </div>
        </div>
      </div>

      {/* Section 1: Books Currently Being Read */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-base text-slate-900">
              Currently Reading & Recent Activity
            </h3>
          </div>
          <Badge variant="emerald" size="xs">
            {inProgressList.length} In Progress
          </Badge>
        </div>

        {inProgressList.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No active books currently in progress.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inProgressList.map((item) => {
              const res = resourceMap.get(item.resourceId);
              if (!res) return null;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={res.coverUrl}
                      alt={res.title}
                      className="w-16 h-22 object-cover rounded-lg border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{res.title}</h4>
                      <p className="text-xs text-slate-500 truncate">{res.author}</p>
                      <Badge variant="slate" size="xs" className="mt-1">
                        {res.resourceType}
                      </Badge>
                      <div className="mt-2 text-xs text-slate-600">
                        Last read: {new Date(item.lastAccessedAt).toLocaleDateString()} •{' '}
                        <strong className="text-emerald-700">{item.durationMinutesRead} mins logged</strong>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Completion</span>
                      <span className="font-bold text-emerald-700">{item.progressPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {item.lastPosition || `Page ${item.currentPage}`}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setActiveDetailResource(res)}
                      className="text-xs"
                    >
                      <Info className="w-3.5 h-3.5 mr-1" />
                      <span>Details & Objectives</span>
                    </Button>

                    <Button
                      variant="default"
                      size="xs"
                      onClick={() => handleOpenReadOnlyViewer(res)}
                      className="text-xs"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      <span>View Material</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Assigned Class Reading Packs */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-base text-slate-900">
              Assigned {childGrade} Curriculum Course Packs
            </h3>
          </div>
          <Badge variant="indigo" size="xs">
            {assignedGradeResources.length} Certified Titles
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignedGradeResources.map((res) => (
            <div
              key={res.id}
              className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all flex flex-col justify-between space-y-3"
            >
              <div>
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2">
                  {res.title}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{res.author}</p>
                <p className="text-xs text-slate-600 line-clamp-2 mt-2 leading-relaxed">
                  {res.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <Badge variant="slate" size="xs">
                  {res.resourceType}
                </Badge>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => handleOpenReadOnlyViewer(res)}
                  className="text-xs"
                >
                  <Eye className="w-3.5 h-3.5 mr-1" />
                  <span>Preview</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Completed Reading Badges */}
      {completedList.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-base text-slate-900">
              Completed Books & Academic Milestones
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {completedList.map((item) => {
              const res = resourceMap.get(item.resourceId);
              if (!res) return null;
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{res.title}</span>
                      <span className="text-slate-500 text-[11px]">
                        Finished on {new Date(item.lastAccessedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <Badge variant="emerald" size="xs">
                    Finished
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reader Modal */}
      {activeReaderResource && readerAuth && (
        <DigitalReaderModal
          resource={activeReaderResource}
          auth={readerAuth}
          session={null}
          onClose={() => {
            setActiveReaderResource(null);
            setReaderAuth(null);
          }}
        />
      )}

      {/* Detail Modal */}
      {activeDetailResource && (
        <DigitalResourceDetailModal
          resource={activeDetailResource}
          session={null}
          onClose={() => setActiveDetailResource(null)}
          onOpenReader={handleOpenReadOnlyViewer}
        />
      )}
    </div>
  );
};
