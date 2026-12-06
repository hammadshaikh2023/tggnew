/**
 * The Great Garden School OS - Curated Digital Collections View (Phase 14C)
 * Displays curated thematic reading lists, course packs, examination prep bundles,
 * and academic department repositories.
 */

import React, { useState } from 'react';
import {
  FolderArchive,
  BookOpen,
  Plus,
  Sparkles,
  Layers,
  GraduationCap,
  ChevronRight,
  Search,
  CheckCircle2,
  Trash2,
  Info,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import {
  LibraryDigitalCollection,
  LibraryDigitalResource,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';
import { DigitalResourceCard } from './DigitalResourceCard';

interface DigitalCollectionsViewProps {
  session?: UserSession | null;
  onOpenReader: (resource: LibraryDigitalResource) => void;
  onOpenDetails: (resource: LibraryDigitalResource) => void;
}

export const DigitalCollectionsView: React.FC<DigitalCollectionsViewProps> = ({
  session,
  onOpenReader,
  onOpenDetails,
}) => {
  const [collections, setCollections] = useState<LibraryDigitalCollection[]>(() =>
    libraryDigitalService.getAllCollections()
  );
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(() =>
    collections[0]?.id || ''
  );
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDescription, setNewDescription] = useState<string>('');
  const [newAudience, setNewAudience] = useState<string>('ALL');

  const selectedCollection = collections.find((c) => c.id === selectedCollectionId);
  const allResources = libraryDigitalService.getAllResources();

  const collectionResources = selectedCollection
    ? allResources.filter((r) => selectedCollection.resourceIds.includes(r.id))
    : [];

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const created = libraryDigitalService.createCollection({
      title: newTitle.trim(),
      description: newDescription.trim(),
      resourceIds: [],
      targetAudience: newAudience as any,
      isFeatured: false,
    });

    setCollections(libraryDigitalService.getAllCollections());
    setSelectedCollectionId(created.id);
    setShowCreateModal(false);
    setNewTitle('');
    setNewDescription('');
  };

  const handleRemoveFromCollection = (resourceId: string) => {
    if (!selectedCollection) return;
    const updatedIds = selectedCollection.resourceIds.filter((id) => id !== resourceId);
    libraryDigitalService.updateCollection(selectedCollection.id, {
      resourceIds: updatedIds,
    });
    setCollections(libraryDigitalService.getAllCollections());
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Curated E-Resource Collections</h2>
            <Badge variant="indigo" size="xs">
              {collections.length} Institutional Bundles
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Departmental reading packages, Cambridge syllabus cohorts, and faculty study repositories.
          </p>
        </div>

        <Button
          variant="emerald"
          size="sm"
          onClick={() => setShowCreateModal(true)}
          className="gap-1.5 shrink-0 font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>New Collection</span>
        </Button>
      </div>

      {/* Main Collections Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Collection Selector Sidebar */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2 lg:col-span-1 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 block">
            Thematic Collections
          </span>

          <div className="space-y-1">
            {collections.map((coll) => (
              <button
                key={coll.id}
                onClick={() => setSelectedCollectionId(coll.id)}
                className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border ${
                  selectedCollectionId === coll.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-transparent hover:border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs line-clamp-1">{coll.title}</span>
                  <Badge
                    variant={selectedCollectionId === coll.id ? 'slate' : 'indigo'}
                    size="xs"
                    className="font-mono"
                  >
                    {coll.resourceIds.length}
                  </Badge>
                </div>
                <p
                  className={`text-[11px] line-clamp-2 ${
                    selectedCollectionId === coll.id ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {coll.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Collection Contents */}
        <div className="lg:col-span-3 space-y-6">
          {selectedCollection && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-slate-900">{selectedCollection.title}</h3>
                    <Badge variant="emerald" size="xs">
                      Target: {selectedCollection.targetAudience}
                    </Badge>
                    {selectedCollection.isFeatured && (
                      <Badge variant="amber" size="xs">
                        Featured
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{selectedCollection.description}</p>
                </div>
              </div>

              {/* Items Grid */}
              {collectionResources.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <FolderArchive className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="font-bold text-slate-800 text-xs">No resources in this collection yet</p>
                  <p className="text-slate-500 text-xs">
                    Browse the digital catalog to associate e-books, study guides, and media with this bundle.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 pt-2">
                  {collectionResources.map((res) => (
                    <div key={res.id} className="relative group">
                      <DigitalResourceCard
                        resource={res}
                        session={session}
                        onOpenReader={onOpenReader}
                        onOpenDetails={onOpenDetails}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* New Collection Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <FolderArchive className="w-5 h-5 text-emerald-600" />
              <span>Create Curated Collection</span>
            </h3>

            <form onSubmit={handleCreateCollection} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Collection Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Grade 10 Matric Science Essentials"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Curricular focus, learning targets, and suggested reading plan..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Audience</label>
                <select
                  value={newAudience}
                  onChange={(e) => setNewAudience(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs"
                >
                  <option value="ALL">All Patrons & Students</option>
                  <option value="PRIMARY">Primary School (Grades 1-5)</option>
                  <option value="MIDDLE">Middle School (Grades 6-8)</option>
                  <option value="SECONDARY">Secondary School (Grades 9-10)</option>
                  <option value="STAFF_ONLY">Faculty & Staff Only</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button variant="emerald" size="sm" type="submit" className="font-bold">
                  Create Collection
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
