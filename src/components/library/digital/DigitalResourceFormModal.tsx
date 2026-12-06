/**
 * The Great Garden School OS - Digital Resource Form Modal (Phase 14C)
 * Administrative modal for creating, cataloging, licensing, and publishing institutional
 * digital learning resources, e-books, curricular reading packs, and educational media.
 */

import React, { useState } from 'react';
import {
  X,
  Plus,
  BookOpen,
  FileText,
  ShieldCheck,
  Calendar,
  Layers,
  Upload,
  Globe,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import {
  LibraryDigitalResource,
  DigitalResourceType,
  DigitalResourceStatus,
  DigitalLicenseType,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';

interface DigitalResourceFormModalProps {
  initialResource?: LibraryDigitalResource | null;
  session?: UserSession | null;
  onClose: () => void;
  onSaved: (resource: LibraryDigitalResource) => void;
}

export const DigitalResourceFormModal: React.FC<DigitalResourceFormModalProps> = ({
  initialResource,
  session,
  onClose,
  onSaved,
}) => {
  const [activeTab, setActiveTab] = useState<'METADATA' | 'CURRICULUM' | 'LICENSE' | 'ASSET'>(
    'METADATA'
  );

  // Form State
  const [title, setTitle] = useState<string>(initialResource?.title || '');
  const [subtitle, setSubtitle] = useState<string>(initialResource?.subtitle || '');
  const [author, setAuthor] = useState<string>(initialResource?.author || '');
  const [publisher, setPublisher] = useState<string>(
    initialResource?.publisher || 'The Great Garden School Press'
  );
  const [publicationYear, setPublicationYear] = useState<number>(
    initialResource?.publicationYear || 2026
  );
  const [language, setLanguage] = useState<string>(initialResource?.language || 'English');
  const [resourceType, setResourceType] = useState<DigitalResourceType>(
    initialResource?.resourceType || 'PDF'
  );
  const [description, setDescription] = useState<string>(
    initialResource?.description || ''
  );
  const [coverUrl, setCoverUrl] = useState<string>(
    initialResource?.coverUrl ||
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  );
  const [targetGrades, setTargetGrades] = useState<string>(
    initialResource?.targetGrades?.join(', ') || 'Grade 9, Grade 10'
  );
  const [keywords, setKeywords] = useState<string>(
    initialResource?.keywords?.join(', ') || 'textbook, curriculum, exam review'
  );
  const [pageCount, setPageCount] = useState<number>(initialResource?.pageCount || 120);

  // Curriculum Alignment
  const [subjectId, setSubjectId] = useState<string>(
    initialResource?.subjectId || 'subj_math'
  );
  const [curriculumVersion, setCurriculumVersion] = useState<string>(
    initialResource?.curriculumRelevance?.curriculumVersion || '2026.1'
  );
  const [learningObjectives, setLearningObjectives] = useState<string>(
    initialResource?.curriculumRelevance?.learningObjectives?.join('\n') ||
      'Master core analytical principles\nApply theoretical concepts to laboratory experiments'
  );

  // License Details
  const [licensor, setLicensor] = useState<string>(
    initialResource?.license?.licensor || 'Institutional Purchase Agreement'
  );
  const [licenseType, setLicenseType] = useState<DigitalLicenseType>(
    initialResource?.license?.licenseType || 'INSTITUTIONAL_PURCHASE'
  );
  const [licenseRefNumber, setLicenseRefNumber] = useState<string>(
    initialResource?.license?.licenseRefNumber || 'LIC-2026-GG-01'
  );
  const [licenseStartDate, setLicenseStartDate] = useState<string>(
    initialResource?.license?.startDate || '2026-01-01'
  );
  const [licenseEndDate, setLicenseEndDate] = useState<string>(
    initialResource?.license?.endDate || '2028-12-31'
  );
  const [maxConcurrentUsers, setMaxConcurrentUsers] = useState<number>(
    initialResource?.license?.maxConcurrentUsers || 100
  );
  const [allowDownload, setAllowDownload] = useState<boolean>(
    initialResource?.license?.allowDownload ?? true
  );
  const [allowPrint, setAllowPrint] = useState<boolean>(
    initialResource?.license?.allowPrint ?? true
  );

  // File Asset / External Link
  const [fileName, setFileName] = useState<string>(
    initialResource?.primaryAsset?.originalFileName || 'resource_guide.pdf'
  );
  const [externalUrl, setExternalUrl] = useState<string>(
    initialResource?.externalUrl || ''
  );

  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) {
      setFormError('Resource Title and Author are strictly required.');
      setActiveTab('METADATA');
      return;
    }

    const gradesArray = targetGrades
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    const keywordsArray = keywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const objectivesArray = learningObjectives
      .split('\n')
      .map((o) => o.trim())
      .filter(Boolean);

    const resourcePayload: Partial<LibraryDigitalResource> = {
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      author: author.trim(),
      publisher: publisher.trim(),
      publicationYear,
      language,
      resourceType,
      description: description.trim(),
      coverUrl,
      targetGrades: gradesArray.length > 0 ? gradesArray : ['All Grades'],
      keywords: keywordsArray,
      pageCount: resourceType !== 'AUDIOBOOK' ? pageCount : undefined,
      externalUrl: resourceType === 'EXTERNAL_RESOURCE' ? externalUrl : undefined,
      subjectId,
      curriculumRelevance: {
        curriculumVersion,
        learningObjectives: objectivesArray,
      },
      license: {
        id: initialResource?.license?.id || `lic_${Date.now()}`,
        resourceId: initialResource?.id || '',
        licensor,
        licenseType,
        licenseReference: licenseRefNumber || 'LIC-REF',
        licenseRefNumber,
        startDate: licenseStartDate,
        endDate: licenseEndDate,
        seatLimit: maxConcurrentUsers,
        maxConcurrentUsers,
        downloadPermission: allowDownload,
        allowDownload,
        printPermission: allowPrint,
        allowPrint,
        offlinePermission: true,
        notes: 'Institutional learning compliance approval verified.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      accessPolicy: {
        id: initialResource?.accessPolicy?.id || `pol_${Date.now()}`,
        resourceId: initialResource?.id || '',
        allowedRoles: ['student', 'teacher', 'admin', 'parent'],
        allowedMemberTypes: ['STUDENT', 'TEACHER', 'STAFF'],
        allowedClasses: initialResource?.accessPolicy?.allowedClasses || ['ALL'],
        allowedAcademicLevels: initialResource?.accessPolicy?.allowedAcademicLevels || ['ALL'],
        allowedCampuses: initialResource?.accessPolicy?.allowedCampuses || ['ALL'],
        allowedBranches: initialResource?.accessPolicy?.allowedBranches || ['ALL'],
        downloadAllowed: allowDownload,
        allowDownload,
        printAllowed: allowPrint,
        allowPrint,
        sharingAllowed: false,
        offlineAllowed: true,
        watermarkEnabled: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };

    if (initialResource) {
      const updated = libraryDigitalService.updateResource(
        initialResource.id,
        resourcePayload,
        session
      );
      if (updated) {
        onSaved(updated);
      }
    } else {
      const created = libraryDigitalService.createResource(
        resourcePayload as any,
        session
      );
      onSaved(created);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {initialResource ? 'Edit Digital Learning Resource' : 'Catalog New Digital Resource'}
              </h3>
              <p className="text-xs text-slate-400">
                Institutional content governance, copyright licensing, and curriculum alignment
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 px-6 bg-slate-50 gap-2 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('METADATA')}
            className={`py-3 px-3 border-b-2 cursor-pointer transition-all ${
              activeTab === 'METADATA'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            1. Bibliographic Metadata
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CURRICULUM')}
            className={`py-3 px-3 border-b-2 cursor-pointer transition-all ${
              activeTab === 'CURRICULUM'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            2. Curriculum Alignment
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LICENSE')}
            className={`py-3 px-3 border-b-2 cursor-pointer transition-all ${
              activeTab === 'LICENSE'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            3. License & Rights
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ASSET')}
            className={`py-3 px-3 border-b-2 cursor-pointer transition-all ${
              activeTab === 'ASSET'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            4. File Asset & Storage
          </button>
        </div>

        {/* Error Notification */}
        {formError && (
          <div className="bg-rose-50 border-b border-rose-200 text-rose-800 px-6 py-2.5 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-slate-800 text-xs">
          {/* TAB 1: METADATA */}
          {activeTab === 'METADATA' && (
            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Resource Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Advanced Physics for Secondary Schools"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g. Cambridge IGCSE & O-Level Edition"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Primary Author *</label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g. Dr. Stephen Pople"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Resource Type</label>
                  <select
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value as DigitalResourceType)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  >
                    <option value="PDF">PDF Document / Reading Pack</option>
                    <option value="EBOOK">E-Book (EPUB / Text)</option>
                    <option value="AUDIOBOOK">Audiobook Recording</option>
                    <option value="VIDEO">Instructional Video</option>
                    <option value="EXTERNAL_RESOURCE">External Academic Link</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Publisher</label>
                  <input
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Year</label>
                  <input
                    type="number"
                    value={publicationYear}
                    onChange={(e) => setPublicationYear(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Abstract / Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide an overview of contents, intended audience, and classroom application..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Grades</label>
                  <input
                    type="text"
                    value={targetGrades}
                    onChange={(e) => setTargetGrades(e.target.value)}
                    placeholder="e.g. Grade 9, Grade 10"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Page Count</label>
                  <input
                    type="number"
                    value={pageCount}
                    onChange={(e) => setPageCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CURRICULUM */}
          {activeTab === 'CURRICULUM' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subject Association</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  >
                    <option value="subj_math">Mathematics</option>
                    <option value="subj_phy">Physics</option>
                    <option value="subj_chem">Chemistry</option>
                    <option value="subj_bio">Biology</option>
                    <option value="subj_eng">English Language & Literature</option>
                    <option value="subj_urdu">Urdu Literature</option>
                    <option value="subj_comp">Computer Science</option>
                    <option value="subj_pedagogy">Faculty Professional Development</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Curriculum Standard Version</label>
                  <input
                    type="text"
                    value={curriculumVersion}
                    onChange={(e) => setCurriculumVersion(e.target.value)}
                    placeholder="e.g. Cambridge IGCSE 2026-2028"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Specific Learning Objectives (One per line)
                </label>
                <textarea
                  rows={4}
                  value={learningObjectives}
                  onChange={(e) => setLearningObjectives(e.target.value)}
                  placeholder="Master Newton's laws of motion and momentum&#10;Analyze kinematics data through graphical gradients..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Search Keywords</label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="physics, kinematics, laboratory, cambridge"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>
            </div>
          )}

          {/* TAB 3: LICENSE */}
          {activeTab === 'LICENSE' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Licensor / Rights Holder</label>
                  <input
                    type="text"
                    value={licensor}
                    onChange={(e) => setLicensor(e.target.value)}
                    placeholder="e.g. Oxford University Press"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">License Type</label>
                  <select
                    value={licenseType}
                    onChange={(e) => setLicenseType(e.target.value as DigitalLicenseType)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  >
                    <option value="INSTITUTIONAL_PURCHASE">Institutional Purchase (Multi-user)</option>
                    <option value="OPEN_ACCESS">Open Educational Resource (OER)</option>
                    <option value="PUBLIC_DOMAIN">Public Domain / Historical</option>
                    <option value="SUBSCRIPTION">Commercial Subscription (Annual)</option>
                    <option value="CREATIVE_COMMONS">Creative Commons (CC-BY-NC)</option>
                    <option value="INTERNAL_CURRICULUM">Internal School Faculty Creation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">License Ref Number</label>
                  <input
                    type="text"
                    value={licenseRefNumber}
                    onChange={(e) => setLicenseRefNumber(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={licenseStartDate}
                    onChange={(e) => setLicenseStartDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={licenseEndDate}
                    onChange={(e) => setLicenseEndDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Max Concurrent Users</label>
                  <input
                    type="number"
                    value={maxConcurrentUsers}
                    onChange={(e) => setMaxConcurrentUsers(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-mono"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="allowDownload"
                    checked={allowDownload}
                    onChange={(e) => setAllowDownload(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="allowDownload" className="font-semibold text-slate-700">
                    Allow Student Downloads
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="allowPrint"
                    checked={allowPrint}
                    onChange={(e) => setAllowPrint(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="allowPrint" className="font-semibold text-slate-700">
                    Allow Print Output
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ASSET */}
          {activeTab === 'ASSET' && (
            <div className="space-y-4">
              {resourceType === 'EXTERNAL_RESOURCE' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Verified External Educational URL *
                  </label>
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                    <input
                      type="url"
                      required
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://openstax.org/details/books/..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Must start with https:// for institutional security compliance.
                  </p>
                </div>
              ) : (
                <div className="p-5 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-300 text-center space-y-2">
                  <Upload className="w-8 h-8 mx-auto text-emerald-600" />
                  <p className="font-bold text-slate-800 text-xs">
                    Institutional Storage File Simulation
                  </p>
                  <p className="text-[11px] text-slate-500">
                    All digital files are stored in private cloud buckets and accessed strictly via time-limited signed tokens.
                  </p>
                  <div className="max-w-xs mx-auto text-left pt-2">
                    <label className="block font-semibold text-slate-700 mb-1">File Name</label>
                    <input
                      type="text"
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cover Image URL</label>
                <input
                  type="url"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>
            </div>
          )}

          {/* Form Actions Footer */}
          <div className="border-t border-slate-200 pt-4 flex items-center justify-between shrink-0">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              {activeTab !== 'ASSET' ? (
                <Button
                  variant="emerald"
                  size="sm"
                  type="button"
                  onClick={() => {
                    if (activeTab === 'METADATA') setActiveTab('CURRICULUM');
                    else if (activeTab === 'CURRICULUM') setActiveTab('LICENSE');
                    else if (activeTab === 'LICENSE') setActiveTab('ASSET');
                  }}
                >
                  Next Step
                </Button>
              ) : (
                <Button variant="emerald" size="sm" type="submit" className="font-bold">
                  {initialResource ? 'Update Resource' : 'Save & Publish Resource'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
