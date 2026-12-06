import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Edit2,
  Archive,
  Search,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Building,
  ArrowUpDown,
  BookOpen,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { UserSession } from '../../types/auth';
import { AcademicLevelModel, CreateAcademicLevelPayload, UpdateAcademicLevelPayload } from '../../types/academic';
import { classSectionService } from '../../services/academic/classSectionService';
import { useToast } from '../ui/Toast';

interface AcademicLevelsViewProps {
  session: UserSession;
  onNavigateToClasses?: (levelId: string) => void;
}

export const AcademicLevelsView: React.FC<AcademicLevelsViewProps> = ({
  session,
  onNavigateToClasses,
}) => {
  const [levels, setLevels] = useState<AcademicLevelModel[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<AcademicLevelModel | null>(null);
  const { toast } = useToast();
  const [confirmArchiveLevel, setConfirmArchiveLevel] = useState<AcademicLevelModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<CreateAcademicLevelPayload>({
    name: '',
    code: '',
    description: '',
    sequence: 1,
    campusScope: 'all',
  });

  const loadLevels = () => {
    const list = classSectionService.getAcademicLevels();
    setLevels(list);
  };

  useEffect(() => {
    loadLevels();
    const unsub = classSectionService.subscribe(() => {
      loadLevels();
    });
    return () => unsub();
  }, []);

  const handleOpenCreate = () => {
    setError(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      sequence: levels.length + 1,
      campusScope: 'all',
    });
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (level: AcademicLevelModel) => {
    setError(null);
    setEditingLevel(level);
    setFormData({
      name: level.name,
      code: level.code,
      description: level.description || '',
      sequence: level.sequence,
      campusScope: level.campusScope,
      campusId: level.campusId,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (editingLevel) {
        classSectionService.updateAcademicLevel(
          editingLevel.id,
          {
            name: formData.name,
            code: formData.code,
            description: formData.description,
            sequence: Number(formData.sequence),
            campusScope: formData.campusScope,
            campusId: formData.campusId,
          },
          session
        );
        setSuccessMessage(`Academic Level "${formData.name}" updated successfully.`);
        setEditingLevel(null);
      } else {
        classSectionService.createAcademicLevel(formData, session);
        setSuccessMessage(`Academic Level "${formData.name}" created successfully.`);
        setIsCreateModalOpen(false);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  const handleArchive = (level: AcademicLevelModel) => {
    setConfirmArchiveLevel(level);
  };

  const handleConfirmArchive = () => {
    if (!confirmArchiveLevel) return;
    try {
      classSectionService.archiveAcademicLevel(confirmArchiveLevel.id, session);
      setSuccessMessage(`Level "${confirmArchiveLevel.name}" archived.`);
      toast.success('Level Archived', `"${confirmArchiveLevel.name}" moved to archive.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      toast.error('Archive Failed', err.message || 'Could not archive academic level.');
    } finally {
      setConfirmArchiveLevel(null);
    }
  };

  const filteredLevels = levels.filter((lvl) => {
    const matchesSearch =
      lvl.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lvl.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lvl.description && lvl.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || lvl.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            {successMessage}
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-800 text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-emerald-600" />
            Academic Levels & Tiers
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Define standard institutional tiers (e.g. Early Years, Primary, Middle, Secondary, Higher Secondary).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleOpenCreate} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
            <Plus className="w-4 h-4 mr-1.5" />
            Add Academic Level
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-white border-slate-200 shadow-xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search levels by name or code (e.g. Early Years, SEC, PRI)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-slate-50 border-slate-200"
              />
            </div>
            <div className="md:col-span-4">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Tiers</option>
                <option value="archived">Archived Tiers</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Levels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredLevels.map((lvl) => (
          <Card
            key={lvl.id}
            className={`border transition-all duration-200 shadow-2xs hover:shadow-md ${
              lvl.status === 'archived' ? 'opacity-70 bg-slate-50 border-slate-300' : 'bg-white border-slate-200'
            }`}
          >
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-sm shadow-2xs border border-emerald-200">
                  #{lvl.sequence}
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                    {lvl.name}
                    <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono font-bold">
                      {lvl.code}
                    </span>
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    {lvl.campusScope === 'all' ? 'All Campuses' : 'Campus Specific'}
                  </CardDescription>
                </div>
              </div>
              <Badge variant={lvl.status === 'active' ? 'success' : 'neutral'}>
                {lvl.status.toUpperCase()}
              </Badge>
            </CardHeader>

            <CardContent className="pt-4 pb-4 space-y-3">
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed min-h-[32px]">
                {lvl.description || 'No description provided for this academic level tier.'}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-medium">Classes Linked</div>
                  <div className="text-base font-black text-slate-800 mt-0.5">
                    {lvl.classesCount || 0}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-slate-400 font-medium">Sort Order</div>
                  <div className="text-base font-black text-slate-800 mt-0.5">
                    Tier {lvl.sequence}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                {onNavigateToClasses && (
                  <button
                    onClick={() => onNavigateToClasses(lvl.id)}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    View Classes ({lvl.classesCount || 0})
                  </button>
                )}
                <div className="flex items-center gap-1.5 ml-auto">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenEdit(lvl)}
                    className="h-8 px-2.5 text-xs font-semibold"
                  >
                    <Edit2 className="w-3.5 h-3.5 mr-1" />
                    Edit
                  </Button>
                  {lvl.status === 'active' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleArchive(lvl)}
                      className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50"
                      title="Archive Level"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {filteredLevels.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Academic Levels Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Try adjusting your search filters or click "Add Academic Level" to create your institutional tiers.
          </p>
        </div>
      )}

      {/* Create / Edit Modal */}
      {(isCreateModalOpen || editingLevel) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateModalOpen(false);
            setEditingLevel(null);
          }}
          title={editingLevel ? `Edit Academic Level: ${editingLevel.name}` : 'Add Academic Level'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Level / Tier Name *
              </label>
              <Input
                required
                placeholder="e.g. Early Years, Primary, Middle School, Secondary"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Code * (Unique)
                </label>
                <Input
                  required
                  placeholder="e.g. EY, PRI, MID, SEC, HSEC"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Sequence / Order *
                </label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={formData.sequence}
                  onChange={(e) => setFormData({ ...formData, sequence: parseInt(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Campus Scope
              </label>
              <Select
                value={formData.campusScope}
                onChange={(e) => setFormData({ ...formData, campusScope: e.target.value as any })}
              >
                <option value="all">All Campuses</option>
                <option value="specific">Specific Campus</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Description / Educational Scope
              </label>
              <textarea
                rows={3}
                placeholder="Describe curriculum focus, student age band, or academic milestones..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setEditingLevel(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {editingLevel ? 'Save Changes' : 'Create Level'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {confirmArchiveLevel && (
        <Modal
          isOpen={Boolean(confirmArchiveLevel)}
          onClose={() => setConfirmArchiveLevel(null)}
          title="Archive Academic Level"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Archive academic level <strong className="text-slate-900">&quot;{confirmArchiveLevel.name}&quot;</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmArchiveLevel(null)}>
                Cancel
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={handleConfirmArchive}>
                Confirm Archive
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
