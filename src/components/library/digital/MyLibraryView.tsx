/**
 * The Great Garden School OS - My Digital Library & Personal Shelf (Phase 14C)
 * Patron personal library view with "Continue Reading" shelf, saved bookmarks,
 * favorites, and reading activity summaries.
 */

import React, { useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Heart,
  CheckCircle2,
  Clock,
  Award,
  Sparkles,
  ExternalLink,
  Layers,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import {
  LibraryDigitalResource,
  LibraryReadingHistory,
  LibraryDigitalBookmark,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';
import { DigitalResourceCard } from './DigitalResourceCard';

interface MyLibraryViewProps {
  session?: UserSession | null;
  onOpenReader: (resource: LibraryDigitalResource) => void;
  onOpenDetails: (resource: LibraryDigitalResource) => void;
}

export const MyLibraryView: React.FC<MyLibraryViewProps> = ({
  session,
  onOpenReader,
  onOpenDetails,
}) => {
  const userId = session?.userId || 'usr_stud_lucas';

  const [readingHistory, setReadingHistory] = useState<LibraryReadingHistory[]>(() =>
    libraryDigitalService.getUserReadingHistory(userId)
  );
  const [bookmarks, setBookmarks] = useState<LibraryDigitalBookmark[]>(() =>
    libraryDigitalService.getBookmarks(userId)
  );
  const [activeTab, setActiveTab] = useState<'IN_PROGRESS' | 'BOOKMARKS' | 'FAVORITES' | 'COMPLETED'>(
    'IN_PROGRESS'
  );

  const allResources = libraryDigitalService.getAllResources();
  const resourceMap = new Map<string, LibraryDigitalResource>(
    allResources.map((r) => [r.id, r])
  );

  const inProgressList = readingHistory.filter((h) => !h.completed);
  const completedList = readingHistory.filter((h) => h.completed);
  const favoriteResources = allResources.filter((r) =>
    libraryDigitalService.isFavorite(userId, r.id)
  );

  // Overall Stats
  const totalMinutesRead = readingHistory.reduce((acc, h) => acc + h.durationMinutesRead, 0);
  const completedCount = completedList.length;

  const handleDeleteBookmark = (bmkId: string) => {
    libraryDigitalService.deleteBookmark(bmkId, userId);
    setBookmarks(libraryDigitalService.getBookmarks(userId));
  };

  return (
    <div className="space-y-6">
      {/* Top Patron Reading Summary */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-6 rounded-3xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-2xl shrink-0">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">My Digital Reading Desk</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Personal bookshelf, continuous progress synchronizer, and annotated study notes.
            </p>
          </div>
        </div>

        {/* Quick KPI stats */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/10">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Read</span>
            <span className="text-lg font-bold text-emerald-400">{totalMinutesRead} mins</span>
          </div>

          <div className="bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/10">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Completed</span>
            <span className="text-lg font-bold text-indigo-400">{completedCount} books</span>
          </div>

          <div className="bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/10">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Bookmarks</span>
            <span className="text-lg font-bold text-amber-400">{bookmarks.length} saved</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 gap-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('IN_PROGRESS')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'IN_PROGRESS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4 text-emerald-600" />
          <span>Continue Reading ({inProgressList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('BOOKMARKS')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'BOOKMARKS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bookmark className="w-4 h-4 text-amber-600" />
          <span>Bookmarks & Notes ({bookmarks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('FAVORITES')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'FAVORITES'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Heart className="w-4 h-4 text-rose-500" />
          <span>My Favorites ({favoriteResources.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('COMPLETED')}
          className={`py-3 px-4 border-b-2 flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === 'COMPLETED'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Award className="w-4 h-4 text-indigo-600" />
          <span>Finished Titles ({completedList.length})</span>
        </button>
      </div>

      {/* Tab Panels */}
      {/* 1. Continue Reading */}
      {activeTab === 'IN_PROGRESS' && (
        <div>
          {inProgressList.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">No books currently in progress</p>
              <p className="text-slate-500 text-xs max-w-sm mx-auto">
                Explore the digital catalog to begin reading textbook modules, reference guides, or curriculum literature.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {inProgressList.map((item) => {
                const res = resourceMap.get(item.resourceId);
                if (!res) return null;
                return (
                  <DigitalResourceCard
                    key={item.id}
                    resource={res}
                    readingProgress={item}
                    session={session}
                    onOpenReader={onOpenReader}
                    onOpenDetails={onOpenDetails}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Bookmarks & Notes */}
      {activeTab === 'BOOKMARKS' && (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <Bookmark className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">No bookmarks saved yet</p>
              <p className="text-slate-500 text-xs max-w-sm mx-auto">
                Click the Bookmark icon while reading any e-book or document to save specific pages and annotations.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bookmarks.map((bmk) => {
                const res = resourceMap.get(bmk.resourceId);
                return (
                  <div
                    key={bmk.id}
                    className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="amber" size="xs">
                          Page {bmk.pageOrPosition}
                        </Badge>
                        <span className="text-xs font-bold text-slate-900 line-clamp-1">
                          {res?.title || 'Digital Document'}
                        </span>
                      </div>
                      {bmk.note ? (
                        <p className="text-xs text-slate-600 bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/60 italic">
                          "{bmk.note}"
                        </p>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No note added</p>
                      )}
                      <span className="text-[10px] text-slate-400 block">
                        Saved on {new Date(bmk.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {res && (
                        <Button
                          variant="emerald"
                          size="xs"
                          onClick={() => onOpenReader(res)}
                          className="text-xs font-semibold"
                        >
                          Jump to Page
                        </Button>
                      )}
                      <button
                        onClick={() => handleDeleteBookmark(bmk.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                        title="Delete Bookmark"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. Favorites */}
      {activeTab === 'FAVORITES' && (
        <div>
          {favoriteResources.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <Heart className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">No favorites saved</p>
              <p className="text-slate-500 text-xs max-w-sm mx-auto">
                Click the heart icon on any digital resource card to bookmark it to your favorite study collection.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {favoriteResources.map((res) => (
                <DigitalResourceCard
                  key={res.id}
                  resource={res}
                  isFavorite={true}
                  session={session}
                  onOpenReader={onOpenReader}
                  onOpenDetails={onOpenDetails}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Completed Books */}
      {activeTab === 'COMPLETED' && (
        <div>
          {completedList.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">No completed books yet</p>
              <p className="text-slate-500 text-xs max-w-sm mx-auto">
                As you read through 100% of e-books and reading packs, your completed achievements will appear here!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {completedList.map((item) => {
                const res = resourceMap.get(item.resourceId);
                if (!res) return null;
                return (
                  <div key={item.id} className="relative">
                    <DigitalResourceCard
                      resource={res}
                      readingProgress={item}
                      session={session}
                      onOpenReader={onOpenReader}
                      onOpenDetails={onOpenDetails}
                    />
                    <div className="absolute top-2 right-2 z-10 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Finished</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
