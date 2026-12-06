import React, { useState } from 'react';
import { Download, Upload, FileText, Plus, CheckCircle, Trash2, Eye } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { teacherService } from '../../../services/teachers/teacherService';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';
import { TeacherStudyMaterial } from '../../../types/teacher';

interface TeacherStudyMaterialsViewProps {
  session: UserSession | null;
}

export const TeacherStudyMaterialsView: React.FC<TeacherStudyMaterialsViewProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const [materials, setMaterials] = useState<TeacherStudyMaterial[]>(() =>
    teacher ? teacherService.getStudyMaterials(teacher.id) : []
  );

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectName, setSubjectName] = useState('Advanced Biology');
  const [classSectionName, setClassSectionName] = useState('Section 10-A (Honors)');
  const [materialType, setMaterialType] = useState<any>('pdf');

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher || !title.trim()) return;

    const created = teacherService.addStudyMaterial({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      title: title.trim(),
      description: description.trim(),
      subjectId: 'sub_bio_adv',
      subjectName,
      classSectionId: 'sec_10a',
      classSectionName,
      materialType,
      fileUrl: `/materials/${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
      fileName: `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
      fileSize: 3400000,
    });

    setMaterials([created, ...materials]);
    setTitle('');
    setDescription('');
    setIsUploadModalOpen(false);
  };

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Study Materials & Digital Resources</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Distribute syllabus notes, lecture slide decks, laboratory protocols, and revision worksheets.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsUploadModalOpen(true)}
          leftIcon={<Upload className="w-4 h-4" />}
        >
          Upload Material
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {materials.map((mat) => (
          <div
            key={mat.id}
            className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3 hover:border-emerald-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <Badge variant="emerald" size="sm">{mat.subjectName}</Badge>
                <span className="text-[10px] text-slate-400 font-mono font-semibold">{mat.materialType.toUpperCase()}</span>
              </div>

              <h3 className="font-bold text-base text-slate-900 mt-2">{mat.title}</h3>
              <p className="text-xs text-slate-500 font-medium">{mat.classSectionName}</p>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{mat.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-400 font-mono">
                {(Number(mat.fileSize || 2500000) / 1024 / 1024).toFixed(1)} MB • {mat.downloadsCount} downloads
              </span>

              <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />}>
                Download
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Upload Academic Resource"
        description="Share courseware and lecture PDFs with students."
        size="md"
      >
        <form onSubmit={handleUpload} className="space-y-4 text-xs">
          <Input
            label="Resource Title"
            required
            placeholder="e.g. Chapter 4 Cellular Respiration Slides"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Subject"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              options={[
                { value: 'Advanced Biology', label: 'Advanced Biology' },
                { value: 'Environmental Science', label: 'Environmental Science' },
                { value: 'AP Calculus BC', label: 'AP Calculus BC' },
              ]}
            />
            <Select
              label="Cohort"
              value={classSectionName}
              onChange={(e) => setClassSectionName(e.target.value)}
              options={[
                { value: 'Section 10-A (Honors)', label: 'Section 10-A (Honors)' },
                { value: 'Section 10-B', label: 'Section 10-B' },
                { value: 'Section 11-Advanced', label: 'Section 11-Advanced' },
              ]}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Description & Notes
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary of contents..."
              className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsUploadModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" leftIcon={<Upload className="w-4 h-4" />}>
              Upload Document
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
