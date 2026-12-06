/**
 * The Great Garden School OS - Student Digital Library & Reading Experience (Phase 14C)
 * Dedicated student view for browsing curriculum-aligned e-books, assigned reading packs,
 * tracking reading progress, and launching the secure in-app reader.
 */

import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Bookmark,
  Clock,
  Award,
  Sparkles,
  Layers,
  GraduationCap,
  Filter,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { useToast } from '../../ui/Toast';
import {
  LibraryDigitalResource,
  SecureViewAuthorization,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';
import { DigitalResourceCard } from '../../library/digital/DigitalResourceCard';
import { DigitalReaderModal } from '../../library/digital/DigitalReaderModal';
import { DigitalResourceDetailModal } from '../../library/digital/DigitalResourceDetailModal';
import { MyLibraryView } from '../../library/digital/MyLibraryView';

interface StudentDigitalLibraryViewProps {
  session?: UserSession | null;
  studentGrade?: string;
}

export const StudentDigitalLibraryView: React.FC<StudentDigitalLibraryViewProps> = ({
  session,
  studentGrade = 'Grade 10',
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'MY_DESK' | 'COURSE_PACKS' | 'EXPLORE'>('MY_DESK');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  // Modals
  const [activeReaderResource, setActiveReaderResource] = useState<LibraryDigitalResource | null>(
    null
  );
  const [readerAuth, setReaderAuth] = useState<SecureViewAuthorization | null>(null);
  const [activeDetailResource, setActiveDetailResource] = useState<LibraryDigitalResource | null>(
    null
  );

  const allResources = libraryDigitalService.getAllResources();

  // Filter for Grade Course Packs
  const gradeResources = useMemo(() => {
    return allResources.filter((r) => r.targetGrades.includes(studentGrade));
  }, [allResources, studentGrade]);

  // Explore search
  const filteredExploreResources = useMemo(() => {
    return allResources.filter((r) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = r.title.toLowerCase().includes(q);
        const matchAuthor = r.author.toLowerCase().includes(q);
        const matchDesc = r.description.toLowerCase().includes(q);
        if (!matchTitle && !matchAuthor && !matchDesc) return false;
      }
      if (subjectFilter !== 'ALL' && r.subjectId !== subjectFilter) {
        return false;
      }
      return true;
    });
  }, [allResources, searchQuery, subjectFilter]);

  const handleOpenReader = (res: LibraryDigitalResource) => {
    const userId = session?.userId || 'usr_stud_lucas';
    const userName = session?.fullName || 'Lucas Lawrence';
    const userRole = (session?.role as any) || 'student';

    const auth = libraryDigitalService.authorizeSecureView(res.id, {
      id: userId,
      name: userName,
      role: userRole,
      campusId: session?.campusId,
    });

    if (auth.authorized) {
      setReaderAuth(auth);
      setActiveReaderResource(res);
    } else {
      toast.error('Access Restricted', auth.error || 'Access to this digital resource is restricted.');
    }
  };

  const handleOpenDetails = (res: LibraryDigitalResource) => {
    setActiveDetailResource(res);
  };

  return (
    <div className="space-y-6">
      {/* Student Library Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-slate-950 text-white p-6 rounded-3xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl shrink-0">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-white">Student Digital Library</h2>
              <Badge variant="emerald" size="xs">
                {studentGrade} Curriculum
              </Badge>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Your institutional academic repository: digital textbooks, Cambridge review guides, and multimedia.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 gap-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('MY_DESK')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'MY_DESK'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4 text-emerald-600" />
          <span>My Reading Desk</span>
        </button>

        <button
          onClick={() => setActiveTab('COURSE_PACKS')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'COURSE_PACKS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-indigo-600" />
          <span>My Class Reading Packs ({gradeResources.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('EXPLORE')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'EXPLORE'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>All School Digital Catalog</span>
        </button>
      </div>

      {/* Tab Panels */}
      {/* 1. My Reading Desk */}
      {activeTab === 'MY_DESK' && (
        <MyLibraryView
          session={session}
          onOpenReader={handleOpenReader}
          onOpenDetails={handleOpenDetails}
        />
      )}

      {/* 2. My Grade Course Packs */}
      {activeTab === 'COURSE_PACKS' && (
        <div className="space-y-4">
          <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-indigo-900 font-medium">
              <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                These e-books and reading packs are mapped to your {studentGrade} academic curriculum subjects and syllabi.
              </span>
            </div>
            <Badge variant="indigo" size="xs">
              Curriculum Aligned
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {gradeResources.map((res) => {
              const history = libraryDigitalService
                .getUserReadingHistory(session?.userId || 'usr_stud_lucas')
                .find((h) => h.resourceId === res.id);

              return (
                <DigitalResourceCard
                  key={res.id}
                  resource={res}
                  readingProgress={history}
                  session={session}
                  onOpenReader={handleOpenReader}
                  onOpenDetails={handleOpenDetails}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Explore All Resources */}
      {activeTab === 'EXPLORE' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all institutional books, guides, and media..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:outline-none"
            >
              <option value="ALL">All Academic Subjects</option>
              <option value="subj_math">Mathematics</option>
              <option value="subj_phy">Physics</option>
              <option value="subj_chem">Chemistry</option>
              <option value="subj_bio">Biology</option>
              <option value="subj_eng">English</option>
              <option value="subj_urdu">Urdu</option>
              <option value="subj_comp">Computer Science</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredExploreResources.map((res) => {
              const history = libraryDigitalService
                .getUserReadingHistory(session?.userId || 'usr_stud_lucas')
                .find((h) => h.resourceId === res.id);

              return (
                <DigitalResourceCard
                  key={res.id}
                  resource={res}
                  readingProgress={history}
                  session={session}
                  onOpenReader={handleOpenReader}
                  onOpenDetails={handleOpenDetails}
                />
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
          session={session}
          onClose={() => {
            setActiveReaderResource(null);
            setReaderAuth(null);
          }}
        />
      )}

      {/* Resource Detail Modal */}
      {activeDetailResource && (
        <DigitalResourceDetailModal
          resource={activeDetailResource}
          session={session}
          onClose={() => setActiveDetailResource(null)}
          onOpenReader={handleOpenReader}
        />
      )}
    </div>
  );
};
