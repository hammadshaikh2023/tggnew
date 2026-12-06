/**
 * The Great Garden School OS - Institutional Digital Reader Modal (Phase 14C)
 * Secure in-app viewer with page navigation, zoom, document search, bookmarking,
 * progress tracking heartbeat, audio/video playback simulation, and print/download governance.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Bookmark,
  BookmarkCheck,
  Download,
  Printer,
  Search,
  BookOpen,
  Volume2,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  ExternalLink,
  ShieldCheck,
  Clock,
  Sparkles,
  Layers,
  FileText,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import {
  LibraryDigitalResource,
  LibraryDigitalBookmark,
  SecureViewAuthorization,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';

interface DigitalReaderModalProps {
  resource: LibraryDigitalResource;
  auth: SecureViewAuthorization;
  session?: UserSession | null;
  onClose: () => void;
}

export const DigitalReaderModal: React.FC<DigitalReaderModalProps> = ({
  resource,
  auth,
  session,
  onClose,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(() => {
    return auth.currentProgress?.currentPage || 1;
  });
  const totalPages = resource.pageCount || 100;
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
  const [bookmarkNote, setBookmarkNote] = useState<string>('');
  const [showBookmarkPrompt, setShowBookmarkPrompt] = useState<boolean>(false);
  const [sessionSecondsElapsed, setSessionSecondsElapsed] = useState<number>(0);
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState<string | null>(null);

  // Audio / Video states
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSeconds, setPlaybackSeconds] = useState<number>(0);
  const totalDuration = resource.durationSeconds || 1800;
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);

  const userId = session?.userId || 'usr_stud_lucas';
  const userName = session?.fullName || 'Lucas Lawrence';
  const userRole = session?.role || 'student';

  // Heartbeat & session duration timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionSecondsElapsed((prev) => prev + 1);
      if (auth.sessionId) {
        libraryDigitalService.heartbeatSession(auth.sessionId);
      }
    }, 1000);

    return () => {
      clearInterval(timer);
      if (auth.sessionId) {
        libraryDigitalService.terminateSession(auth.sessionId);
      }
    };
  }, [auth.sessionId]);

  // Check initial bookmark
  useEffect(() => {
    const bookmarks = libraryDigitalService.getBookmarks(userId, resource.id);
    const existing = bookmarks.find((b) => b.pageOrPosition === currentPage);
    setIsBookmarked(!!existing);
  }, [currentPage, resource.id, userId]);

  // Periodic reading progress auto-sync
  useEffect(() => {
    const syncInterval = setInterval(() => {
      const progressPercent = Math.min(100, Math.round((currentPage / totalPages) * 100));
      libraryDigitalService.updateReadingProgress(userId, userName, userRole, resource.id, {
        progressPercent,
        currentPage,
        totalPages,
        lastPosition: `Page ${currentPage} of ${totalPages}`,
        durationMinutesRead: 1,
      });
    }, 60000); // sync every minute

    return () => clearInterval(syncInterval);
  }, [currentPage, totalPages, resource.id, userId, userName, userRole]);

  // Audio / video playback timer
  useEffect(() => {
    let playTimer: NodeJS.Timeout;
    if (isPlaying) {
      playTimer = setInterval(() => {
        setPlaybackSeconds((sec) => {
          if (sec >= totalDuration) {
            setIsPlaying(false);
            return totalDuration;
          }
          return sec + 1;
        });
      }, 1000 / playbackSpeed);
    }
    return () => clearInterval(playTimer);
  }, [isPlaying, totalDuration, playbackSpeed]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);

    // Update progress on page flip
    const progressPercent = Math.min(100, Math.round((newPage / totalPages) * 100));
    libraryDigitalService.updateReadingProgress(userId, userName, userRole, resource.id, {
      progressPercent,
      currentPage: newPage,
      totalPages,
      lastPosition: `Page ${newPage} of ${totalPages}`,
    });
  };

  const handleToggleBookmark = () => {
    if (isBookmarked) {
      const bookmarks = libraryDigitalService.getBookmarks(userId, resource.id);
      const bmk = bookmarks.find((b) => b.pageOrPosition === currentPage);
      if (bmk) {
        libraryDigitalService.deleteBookmark(bmk.id, userId);
      }
      setIsBookmarked(false);
    } else {
      setShowBookmarkPrompt(true);
    }
  };

  const handleSaveBookmark = () => {
    libraryDigitalService.addBookmark(userId, resource.id, currentPage, bookmarkNote || undefined);
    setIsBookmarked(true);
    setShowBookmarkPrompt(false);
    setBookmarkNote('');
  };

  const handleDownload = () => {
    const res = libraryDigitalService.authorizeSecureDownload(resource.id, {
      id: userId,
      name: userName,
      role: (session?.role as any) || 'student',
      campusId: session?.campusId,
    });

    if (res.authorized) {
      setDownloadSuccessMessage(
        `Authorized download token generated (${res.downloadToken}). Simulated download initiated for "${res.fileName}".`
      );
      setTimeout(() => setDownloadSuccessMessage(null), 5000);
    } else {
      alert(res.error || 'Download authorization failed');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Sample page text generator based on resource
  const renderPageContent = () => {
    if (resource.resourceType === 'AUDIOBOOK') {
      return (
        <div className="p-8 max-w-xl mx-auto text-center space-y-6">
          <div className="w-32 h-32 mx-auto rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-slate-100">
            <img
              src={resource.coverUrl}
              alt={resource.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">{resource.title}</h3>
            <p className="text-sm text-slate-500 mt-1">{resource.author}</p>
            <Badge variant="indigo" size="xs" className="mt-2">
              Audiobook • Chapter {Math.ceil(playbackSeconds / 300) || 1}
            </Badge>
          </div>

          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
              <span>{formatTime(playbackSeconds)}</span>
              <span>{formatTime(totalDuration)}</span>
            </div>
            <input
              type="range"
              min="0"
              max={totalDuration}
              value={playbackSeconds}
              onChange={(e) => setPlaybackSeconds(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setPlaybackSeconds((s) => Math.max(0, s - 15))}
                className="p-2 text-slate-600 hover:text-indigo-600 rounded-full hover:bg-slate-200 transition-all cursor-pointer"
                title="Skip back 15s"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 shadow-md transition-all cursor-pointer"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
              </button>
              <button
                onClick={() => setPlaybackSeconds((s) => Math.min(totalDuration, s + 15))}
                className="p-2 text-slate-600 hover:text-indigo-600 rounded-full hover:bg-slate-200 transition-all cursor-pointer"
                title="Skip forward 15s"
              >
                <RotateCw className="w-5 h-5" />
              </button>
              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                className="text-xs bg-white border border-slate-300 rounded-md px-2 py-1 cursor-pointer"
              >
                <option value="0.75">0.75x</option>
                <option value="1">1.0x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2.0x</option>
              </select>
            </div>
          </div>
        </div>
      );
    }

    if (resource.resourceType === 'EXTERNAL_RESOURCE') {
      return (
        <div className="p-8 max-w-xl mx-auto text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ExternalLink className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">{resource.title}</h3>
            <p className="text-sm text-slate-500 mt-2">{resource.description}</p>
          </div>

          <div className="p-5 bg-amber-50 rounded-2xl border border-amber-200 text-left space-y-2 text-xs text-amber-800">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Verified Institutional Educational External Link</span>
            </div>
            <p>
              This resource is hosted on an authorized academic platform:
            </p>
            <div className="font-mono bg-white px-3 py-1.5 rounded border border-amber-300 break-all text-[11px] text-slate-700">
              {resource.externalUrl}
            </div>
            <p className="text-[11px] text-amber-700">
              Verified with HTTPS encryption. No external account or commercial credentials required.
            </p>
          </div>

          <a
            href={resource.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer text-sm"
          >
            <span>Launch Resource in Protected Tab</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      );
    }

    // Default: PDF / E-Book Document Viewer
    return (
      <div
        className="max-w-3xl mx-auto bg-white shadow-md border border-slate-200 rounded-xl p-8 sm:p-12 text-slate-800 transition-all font-serif leading-relaxed"
        style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
      >
        <div className="border-b border-slate-200 pb-4 mb-6 flex items-center justify-between font-sans text-xs text-slate-400">
          <span>{resource.title}</span>
          <span>Section: Unit {Math.ceil(currentPage / 15)}</span>
        </div>

        <h2 className="text-2xl font-bold font-sans text-slate-900 mb-2">
          {currentPage === 1 ? resource.title : `Chapter ${Math.ceil(currentPage / 12)}: Concepts & Guided Practice`}
        </h2>
        {currentPage === 1 && (
          <p className="text-sm font-sans text-slate-500 mb-6 italic">{resource.subtitle || resource.author}</p>
        )}

        <div className="space-y-4 text-sm sm:text-base leading-7 text-slate-700">
          <p>
            <strong>Core Concept Analysis:</strong> In this chapter, students investigate the underlying mechanisms
            and theoretical principles governing curricular standard {resource.curriculumRelevance?.curriculumVersion || '2026.1'}.
            Through step-by-step problem-solving and worked analytical examples, learners develop foundational confidence
            and rigorous analytical understanding.
          </p>

          <div className="p-4 bg-slate-50 border-l-4 border-emerald-500 rounded-r-lg font-sans text-xs sm:text-sm text-slate-700 my-6">
            <span className="font-bold text-emerald-900 block mb-1">Key Curriculum Learning Objective:</span>
            {resource.curriculumRelevance?.learningObjectives?.[currentPage % (resource.curriculumRelevance.learningObjectives.length || 1)] ||
              'Apply theoretical principles and quantitative reasoning to solve multi-step problems.'}
          </div>

          <p>
            The mathematical and conceptual models presented here establish direct continuity with previous laboratory
            investigations. Reviewers should note that all notation complies with international secondary educational
            standards, with cross-references to practical homework exercises.
          </p>

          <p>
            <em>Worked Example {(currentPage * 1.3).toFixed(1)}:</em> Consider an applied scenario where external variables
            are held constant while internal pressure is observed. Calculate the net change over three consecutive
            measurement intervals and evaluate experimental error tolerances.
          </p>

          <div className="grid grid-cols-2 gap-3 my-6 font-sans text-xs">
            <div className="p-3 bg-slate-100 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-800 block">Step 1: Formula Formulation</span>
              <span className="text-slate-600 font-mono">ΔV = (P₁ × V₁) / T₂</span>
            </div>
            <div className="p-3 bg-slate-100 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-800 block">Step 2: Boundary Resolution</span>
              <span className="text-slate-600 font-mono">Limit as t → ∞ = 14.82 kPa</span>
            </div>
          </div>

          <p>
            Students are recommended to complete the self-assessment review questions at the conclusion of this section.
            Mark your work using the rubric in Appendix B or consult your subject teacher during laboratory periods.
          </p>
        </div>

        <div className="border-t border-slate-200 pt-6 mt-8 flex items-center justify-between font-sans text-xs text-slate-400">
          <span>{resource.publisher || 'The Great Garden School Press'}</span>
          <span className="font-bold text-slate-700">Page {currentPage} of {totalPages}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/90 backdrop-blur-xs flex flex-col overflow-hidden animate-in fade-in duration-150">
      {/* Top Reader Navigation Bar */}
      <header className="bg-slate-900 text-white px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white truncate max-w-md">
              {resource.title}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{resource.author}</span>
              <span>•</span>
              <Badge variant="emerald" size="xs">
                {resource.resourceType}
              </Badge>
              {auth.readOnly && (
                <span className="text-[10px] text-slate-500">Read-Only Protected</span>
              )}
            </div>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          {resource.resourceType !== 'AUDIOBOOK' && resource.resourceType !== 'EXTERNAL_RESOURCE' && (
            <div className="hidden sm:flex items-center gap-1 bg-slate-800 px-2 py-1 rounded-lg border border-slate-700">
              <button
                onClick={() => setZoomLevel((z) => Math.max(75, z - 10))}
                className="p-1 hover:text-emerald-400 text-slate-300 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono px-1 text-slate-300">{zoomLevel}%</span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
                className="p-1 hover:text-emerald-400 text-slate-300 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Bookmark Toggle Button */}
          <button
            onClick={handleToggleBookmark}
            className={`p-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
              isBookmarked
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Bookmark this page"
          >
            {isBookmarked ? (
              <BookmarkCheck className="w-4 h-4 text-amber-400" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>

          {/* Print Button (Governed) */}
          {auth.printAllowed && (
            <button
              onClick={handlePrint}
              className="p-2 bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              title="Print Document"
            >
              <Printer className="w-4 h-4" />
            </button>
          )}

          {/* Download Button (Governed) */}
          {auth.downloadAllowed && (
            <button
              onClick={handleDownload}
              className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer shadow-xs"
              title="Download Protected Asset"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
          )}

          {/* Active Session Timer Badge */}
          <div className="hidden lg:flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700 text-slate-400 text-xs font-mono">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{formatTime(sessionSecondsElapsed)}</span>
          </div>

          {/* Close Modal Button */}
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
            title="Close Viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Download Alert Notification */}
      {downloadSuccessMessage && (
        <div className="bg-emerald-700 text-white px-4 py-2 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{downloadSuccessMessage}</span>
          </div>
          <button onClick={() => setDownloadSuccessMessage(null)} className="text-white hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Bookmark Note Prompt Modal */}
      {showBookmarkPrompt && (
        <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl text-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-emerald-600" />
                <span>Bookmark Page {currentPage}</span>
              </h3>
              <button
                onClick={() => setShowBookmarkPrompt(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Optional Study Note:
              </label>
              <textarea
                value={bookmarkNote}
                onChange={(e) => setBookmarkNote(e.target.value)}
                placeholder="e.g. Formula on linear substitution to review before Term 1 exam..."
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowBookmarkPrompt(false)}
              >
                Cancel
              </Button>
              <Button
                variant="emerald"
                size="sm"
                onClick={handleSaveBookmark}
              >
                Save Bookmark
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Document Content Canvas */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950 flex flex-col justify-start">
        {renderPageContent()}
      </main>

      {/* Bottom Pager & Reading Progress Control */}
      {resource.resourceType !== 'AUDIOBOOK' && resource.resourceType !== 'EXTERNAL_RESOURCE' && (
        <footer className="bg-slate-900 border-t border-slate-800 px-4 py-2.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Previous Page"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1 text-xs">
              <span className="text-slate-400">Page</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={currentPage}
                onChange={(e) => handlePageChange(Number(e.target.value))}
                className="w-14 bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-center font-bold text-white text-xs"
              />
              <span className="text-slate-400">of {totalPages}</span>
            </div>

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Next Page"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Reading Progress Slider */}
          <div className="flex items-center gap-3 max-w-xs sm:max-w-md w-full mx-4">
            <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
              {Math.round((currentPage / totalPages) * 100)}%
            </span>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700">
              <div
                className="bg-emerald-500 h-full transition-all duration-200"
                style={{ width: `${(currentPage / totalPages) * 100}%` }}
              />
            </div>
          </div>

          <div className="text-xs text-slate-400 hidden sm:block">
            Auto-saved progress
          </div>
        </footer>
      )}
    </div>
  );
};
