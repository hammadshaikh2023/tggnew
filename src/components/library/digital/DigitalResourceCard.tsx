/**
 * The Great Garden School OS - Digital Resource Card (Phase 14C)
 * Standard visual representation of institutional digital assets, textbooks,
 * e-books, study guides, and multimedia with reading progress and action controls.
 */

import React, { useState } from 'react';
import {
  BookOpen,
  FileText,
  Headphones,
  Video,
  Globe,
  Download,
  Heart,
  ExternalLink,
  ShieldCheck,
  Clock,
  Layers,
  Sparkles,
  Info,
  Lock,
} from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import {
  LibraryDigitalResource,
  LibraryReadingHistory,
} from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';

interface DigitalResourceCardProps {
  resource: LibraryDigitalResource;
  readingProgress?: LibraryReadingHistory;
  isFavorite?: boolean;
  session?: UserSession | null;
  onOpenReader: (resource: LibraryDigitalResource) => void;
  onOpenDetails: (resource: LibraryDigitalResource) => void;
  onToggleFavorite?: (resourceId: string) => void;
}

export const DigitalResourceCard: React.FC<DigitalResourceCardProps> = ({
  resource,
  readingProgress,
  isFavorite = false,
  session,
  onOpenReader,
  onOpenDetails,
  onToggleFavorite,
}) => {
  const [favoriteActive, setFavoriteActive] = useState<boolean>(isFavorite);

  const getResourceTypeIcon = () => {
    switch (resource.resourceType) {
      case 'AUDIOBOOK':
        return <Headphones className="w-3.5 h-3.5" />;
      case 'VIDEO':
        return <Video className="w-3.5 h-3.5" />;
      case 'EXTERNAL_RESOURCE':
        return <Globe className="w-3.5 h-3.5" />;
      case 'EBOOK':
        return <BookOpen className="w-3.5 h-3.5" />;
      default:
        return <FileText className="w-3.5 h-3.5" />;
    }
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const userId = session?.userId || 'usr_stud_lucas';
    const res = libraryDigitalService.toggleFavorite(userId, resource.id);
    setFavoriteActive(res.isFavorite);
    if (onToggleFavorite) onToggleFavorite(resource.id);
  };

  const isRestricted = resource.status === 'RESTRICTED' || resource.status === 'EXPIRED';
  const isLicenseExpired = resource.license && new Date(resource.license.endDate) < new Date();

  return (
    <div
      onClick={() => onOpenDetails(resource)}
      className="group bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col overflow-hidden cursor-pointer relative"
    >
      {/* Top Cover / Media Header */}
      <div className="relative h-44 sm:h-48 w-full bg-slate-100 overflow-hidden shrink-0">
        <img
          src={
            resource.coverUrl ||
            'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
          }
          alt={resource.title}
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

        {/* Floating Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge
              variant={
                resource.resourceType === 'AUDIOBOOK'
                  ? 'indigo'
                  : resource.resourceType === 'EXTERNAL_RESOURCE'
                  ? 'blue'
                  : 'emerald'
              }
              size="xs"
              className="gap-1 shadow-xs font-bold"
            >
              {getResourceTypeIcon()}
              <span>{resource.resourceType}</span>
            </Badge>

            {resource.isFeatured && (
              <Badge variant="amber" size="xs" className="shadow-xs">
                Featured
              </Badge>
            )}
          </div>

          {/* Favorite Toggle Button */}
          <button
            onClick={handleFavoriteClick}
            className={`p-1.5 rounded-full backdrop-blur-xs transition-all cursor-pointer ${
              favoriteActive
                ? 'bg-rose-500 text-white shadow-xs'
                : 'bg-black/40 text-white hover:bg-black/60'
            }`}
            title={favoriteActive ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart className="w-3.5 h-3.5 fill-current" />
          </button>
        </div>

        {/* Bottom floating title summary */}
        <div className="absolute bottom-2.5 left-3 right-3">
          <div className="flex items-center gap-1.5 text-[11px] text-white/90 font-medium">
            <span>{resource.targetGrades.join(', ')}</span>
            <span>•</span>
            <span>{resource.language}</span>
            {resource.pageCount ? (
              <>
                <span>•</span>
                <span>{resource.pageCount} pages</span>
              </>
            ) : resource.durationSeconds ? (
              <>
                <span>•</span>
                <span>{Math.round(resource.durationSeconds / 60)} mins</span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Card Content Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-emerald-700 transition-colors line-clamp-2">
              {resource.title}
            </h3>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1 truncate">
            {resource.author}
          </p>

          <p className="text-xs text-slate-600 line-clamp-2 mt-2 leading-relaxed">
            {resource.description}
          </p>
        </div>

        {/* Reading Progress Bar (if user previously read) */}
        {readingProgress && (
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">Reading Progress</span>
              <span className="font-bold text-emerald-700">
                {readingProgress.progressPercent}%
              </span>
            </div>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all"
                style={{ width: `${readingProgress.progressPercent}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {readingProgress.lastPosition || `Page ${readingProgress.currentPage}`}
            </div>
          </div>
        )}

        {/* License & Restrictions Notification */}
        {isLicenseExpired && (
          <div className="flex items-center gap-1.5 text-[11px] text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span className="font-semibold truncate">License Expired — View Restricted</span>
          </div>
        )}

        {/* Actions Footer */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(resource);
            }}
            className="text-xs text-slate-600 hover:text-slate-900"
          >
            <Info className="w-3.5 h-3.5 mr-1" />
            <span>Details</span>
          </Button>

          <Button
            variant={readingProgress && !readingProgress.completed ? 'emerald' : 'default'}
            size="xs"
            disabled={isRestricted}
            onClick={(e) => {
              e.stopPropagation();
              onOpenReader(resource);
            }}
            className="text-xs font-semibold shadow-2xs"
          >
            <BookOpen className="w-3.5 h-3.5 mr-1" />
            <span>
              {readingProgress && !readingProgress.completed ? 'Continue Reading' : 'Read Now'}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
};
