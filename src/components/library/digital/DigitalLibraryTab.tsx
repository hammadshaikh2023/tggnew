/**
 * The Great Garden School OS - Master Digital Library Management Tab (Phase 14C)
 * Unifies e-resource catalog, curated thematic collections, compliance monitoring,
 * personal reading shelves, and full reader modal interactions.
 */

import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Filter,
  Plus,
  Layers,
  FolderArchive,
  BarChart3,
  UserCheck,
  ShieldCheck,
  Headphones,
  FileText,
  Video,
  Globe,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import {
  LibraryDigitalResource,
  DigitalResourceType,
  DigitalResourceStatus,
  SecureViewAuthorization,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';
import { DigitalResourceCard } from './DigitalResourceCard';
import { DigitalReaderModal } from './DigitalReaderModal';
import { DigitalResourceDetailModal } from './DigitalResourceDetailModal';
import { DigitalResourceFormModal } from './DigitalResourceFormModal';
import { DigitalCollectionsView } from './DigitalCollectionsView';
import { DigitalAnalyticsView } from './DigitalAnalyticsView';
import { MyLibraryView } from './MyLibraryView';

interface DigitalLibraryTabProps {
  session?: UserSession | null;
  selectedBranchId?: string;
}

type DigitalSubTab = 'CATALOG' | 'COLLECTIONS' | 'COMPLIANCE' | 'MY_SHELF';

export const DigitalLibraryTab: React.FC<DigitalLibraryTabProps> = ({
  session,
  selectedBranchId,
}) => {
  const [subTab, setSubTab] = useState<DigitalSubTab>('CATALOG');
  const [resources, setResources] = useState<LibraryDigitalResource[]>(() =>
    libraryDigitalService.getAllResources()
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [activeReaderResource, setActiveReaderResource] = useState<LibraryDigitalResource | null>(
    null
  );
  const [readerAuth, setReaderAuth] = useState<SecureViewAuthorization | null>(null);
  const [activeDetailResource, setActiveDetailResource] = useState<LibraryDigitalResource | null>(
    null
  );
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [editingResource, setEditingResource] = useState<LibraryDigitalResource | null>(null);

  // Refresh helper
  const reloadResources = () => {
    setResources(libraryDigitalService.getAllResources());
  };

  // Filtered resources
  const filteredResources = useMemo(() => {
    return resources.filter((res) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = res.title.toLowerCase().includes(q);
        const matchAuthor = res.author.toLowerCase().includes(q);
        const matchKeywords = res.keywords?.some((k) => k.toLowerCase().includes(q));
        const matchDesc = res.description.toLowerCase().includes(q);
        if (!matchTitle && !matchAuthor && !matchKeywords && !matchDesc) return false;
      }

      // Type
      if (typeFilter !== 'ALL' && res.resourceType !== typeFilter) {
        return false;
      }

      // Subject
      if (subjectFilter !== 'ALL' && res.subjectId !== subjectFilter) {
        return false;
      }

      // Grade
      if (gradeFilter !== 'ALL' && !res.targetGrades.includes(gradeFilter)) {
        return false;
      }

      // Status
      if (statusFilter !== 'ALL' && res.status !== statusFilter) {
        return false;
      }

      return true;
    });
  }, [resources, searchQuery, typeFilter, subjectFilter, gradeFilter, statusFilter]);

  // Launch Reader handler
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
      alert(auth.error || 'Access to this digital resource is restricted.');
    }
  };

  const handleOpenDetails = (res: LibraryDigitalResource) => {
    setActiveDetailResource(res);
  };

  const handleSaveResource = (saved: LibraryDigitalResource) => {
    reloadResources();
    setIsFormModalOpen(false);
    setEditingResource(null);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setSubTab('CATALOG')}
            className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'CATALOG'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Digital Catalog</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/20">
              {resources.length}
            </span>
          </button>

          <button
            onClick={() => setSubTab('COLLECTIONS')}
            className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'COLLECTIONS'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FolderArchive className="w-3.5 h-3.5 text-indigo-400" />
            <span>Curated Collections</span>
          </button>

          <button
            onClick={() => setSubTab('COMPLIANCE')}
            className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'COMPLIANCE'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>License Compliance & Audits</span>
          </button>

          <button
            onClick={() => setSubTab('MY_SHELF')}
            className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === 'MY_SHELF'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>My Reading Desk</span>
          </button>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2">
          <Button
            variant="emerald"
            size="sm"
            onClick={() => {
              setEditingResource(null);
              setIsFormModalOpen(true);
            }}
            className="gap-1.5 text-xs font-semibold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Digital Resource</span>
          </Button>
        </div>
      </div>

      {/* 1. Main Catalog Subtab */}
      {subTab === 'CATALOG' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search digital textbooks, e-books, Cambridge past papers, author, or keyword..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Reset Filters */}
              {(searchQuery || typeFilter !== 'ALL' || subjectFilter !== 'ALL' || gradeFilter !== 'ALL') && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setSearchQuery('');
                    setTypeFilter('ALL');
                    setSubjectFilter('ALL');
                    setGradeFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-2 flex-wrap text-xs pt-1 border-t border-slate-100">
              <span className="text-slate-400 font-semibold text-[11px]">Filter by:</span>

              {/* Type selector */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="ALL">All Media Types</option>
                <option value="PDF">PDF Documents</option>
                <option value="EBOOK">E-Books (EPUB)</option>
                <option value="AUDIOBOOK">Audiobooks</option>
                <option value="VIDEO">Videos</option>
                <option value="EXTERNAL_RESOURCE">External Links</option>
              </select>

              {/* Subject selector */}
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="ALL">All Subjects</option>
                <option value="subj_math">Mathematics</option>
                <option value="subj_phy">Physics</option>
                <option value="subj_chem">Chemistry</option>
                <option value="subj_bio">Biology</option>
                <option value="subj_eng">English</option>
                <option value="subj_urdu">Urdu</option>
                <option value="subj_comp">Computer Science</option>
                <option value="subj_pedagogy">Faculty Training</option>
              </select>

              {/* Grade selector */}
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="ALL">All Grade Cohorts</option>
                <option value="Grade 1">Grade 1</option>
                <option value="Grade 2">Grade 2</option>
                <option value="Grade 5">Grade 5</option>
                <option value="Grade 8">Grade 8</option>
                <option value="Grade 9">Grade 9</option>
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>

              {/* Status selector */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published Only</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="RESTRICTED">Restricted</option>
              </select>

              <span className="ml-auto text-[11px] text-slate-500 font-medium">
                Showing {filteredResources.length} of {resources.length} resources
              </span>
            </div>
          </div>

          {/* Cards Grid */}
          {filteredResources.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">No digital resources match your criteria</p>
              <p className="text-slate-500 text-xs max-w-sm mx-auto">
                Try widening your search terms or clearing type and subject filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredResources.map((res) => {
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
          )}
        </div>
      )}

      {/* 2. Curated Collections Subtab */}
      {subTab === 'COLLECTIONS' && (
        <DigitalCollectionsView
          session={session}
          onOpenReader={handleOpenReader}
          onOpenDetails={handleOpenDetails}
        />
      )}

      {/* 3. Compliance & Audits Subtab */}
      {subTab === 'COMPLIANCE' && <DigitalAnalyticsView session={session} />}

      {/* 4. My Personal Shelf Subtab */}
      {subTab === 'MY_SHELF' && (
        <MyLibraryView
          session={session}
          onOpenReader={handleOpenReader}
          onOpenDetails={handleOpenDetails}
        />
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
            reloadResources();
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

      {/* Resource Create/Edit Form Modal */}
      {isFormModalOpen && (
        <DigitalResourceFormModal
          initialResource={editingResource}
          session={session}
          onClose={() => {
            setIsFormModalOpen(false);
            setEditingResource(null);
          }}
          onSaved={handleSaveResource}
        />
      )}
    </div>
  );
};
