/**
 * The Great Garden School OS - Teacher Digital Library & Curricular Resources (Phase 14C)
 * Dedicated view for instructors to access teacher editions, syllabus materials,
 * assign digital readings, and review curriculum e-resources.
 */

import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  GraduationCap,
  Sparkles,
  Plus,
  Clock,
  Layers,
  CheckCircle2,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import {
  LibraryDigitalResource,
  SecureViewAuthorization,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';
import { DigitalResourceCard } from '../../library/digital/DigitalResourceCard';
import { DigitalReaderModal } from '../../library/digital/DigitalReaderModal';
import { DigitalResourceDetailModal } from '../../library/digital/DigitalResourceDetailModal';
import { DigitalResourceFormModal } from '../../library/digital/DigitalResourceFormModal';

interface TeacherDigitalLibraryViewProps {
  session?: UserSession | null;
}

export const TeacherDigitalLibraryView: React.FC<TeacherDigitalLibraryViewProps> = ({
  session,
}) => {
  const [activeTab, setActiveTab] = useState<'PEDAGOGY' | 'ALL_CATALOG' | 'SUBMIT'>('ALL_CATALOG');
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
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);

  const allResources = libraryDigitalService.getAllResources();

  // Pedagogy & Faculty Development
  const pedagogyResources = useMemo(() => {
    return allResources.filter(
      (r) => r.subjectId === 'subj_pedagogy' || r.targetGrades.includes('Faculty Only')
    );
  }, [allResources]);

  // General Filter
  const filteredResources = useMemo(() => {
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
    const userId = session?.userId || 'usr_teach_01';
    const userName = session?.fullName || 'Sarah Jenkins';
    const userRole = (session?.role as any) || 'teacher';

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
      alert(auth.error || 'Access to this digital resource is restricted.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Teacher Library Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Institutional Digital Repository & Teacher Resources
            </h2>
            <Badge variant="indigo" size="xs">
              Staff Academic Access
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Access certified curriculum textbooks, professional teacher guides, and submit internal course materials.
          </p>
        </div>

        <Button
          variant="emerald"
          size="sm"
          onClick={() => setIsSubmitModalOpen(true)}
          className="gap-1.5 shrink-0 font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Course Material</span>
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('ALL_CATALOG')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'ALL_CATALOG'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <span>School Digital Catalog ({allResources.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('PEDAGOGY')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'PEDAGOGY'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-indigo-600" />
          <span>Faculty Pedagogy & Development ({pedagogyResources.length})</span>
        </button>
      </div>

      {/* Filter bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search textbooks, syllabus guides, or faculty materials..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:outline-none"
        >
          <option value="ALL">All Subjects</option>
          <option value="subj_math">Mathematics</option>
          <option value="subj_phy">Physics</option>
          <option value="subj_chem">Chemistry</option>
          <option value="subj_bio">Biology</option>
          <option value="subj_eng">English</option>
          <option value="subj_urdu">Urdu</option>
          <option value="subj_comp">Computer Science</option>
          <option value="subj_pedagogy">Faculty Pedagogy</option>
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {(activeTab === 'PEDAGOGY' ? pedagogyResources : filteredResources).map((res) => (
          <DigitalResourceCard
            key={res.id}
            resource={res}
            session={session}
            onOpenReader={handleOpenReader}
            onOpenDetails={(r) => setActiveDetailResource(r)}
          />
        ))}
      </div>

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

      {/* Detail Modal */}
      {activeDetailResource && (
        <DigitalResourceDetailModal
          resource={activeDetailResource}
          session={session}
          onClose={() => setActiveDetailResource(null)}
          onOpenReader={handleOpenReader}
        />
      )}

      {/* Create/Upload Modal */}
      {isSubmitModalOpen && (
        <DigitalResourceFormModal
          session={session}
          onClose={() => setIsSubmitModalOpen(false)}
          onSaved={() => {
            setIsSubmitModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
