import React, { useState } from 'react';
import { X, Calendar, Plus, Trash2 } from 'lucide-react';
import { TeachingStep } from '../../../types/lms';
import { lmsLessonPlanService } from '../../../services/lms/lmsLessonPlanService';
import { UserSession } from '../../../types/auth';

interface CreateLessonPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const CreateLessonPlanModal: React.FC<CreateLessonPlanModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [topic, setTopic] = useState('');
  const [lessonDate, setLessonDate] = useState(new Date().toISOString().slice(0, 10));
  const [subjectName, setSubjectName] = useState('Physical & Natural Sciences');
  const [gradeName, setGradeName] = useState('Grade 8');
  const [className, setClassName] = useState('Grade 8-A');
  const [teacherName, setTeacherName] = useState(session.fullName || 'Lead Instructor');
  const [objectives, setObjectives] = useState('Diagram chloroplast ultrastructure and photolysis.');
  const [priorKnowledge, setPriorKnowledge] = useState('Basic cell components and light energy.');
  const [materials, setMaterials] = useState('Microscopes, pondweed specimens, slides, lux meters');
  const [steps, setSteps] = useState<TeachingStep[]>([
    {
      step: 1,
      title: 'Hook / Prior Knowledge Recall',
      durationMinutes: 10,
      description: 'Review sunlight wavelengths and examine elodea bubbles.',
      teacherAction: 'Prompt students on gas identity.',
      studentAction: 'Record hypothesis in journal.',
    },
    {
      step: 2,
      title: 'Guided Investigation & Modeling',
      durationMinutes: 25,
      description: 'Wet mount preparation and light intensity experiment.',
      teacherAction: 'Verify microscope settings and slide safety.',
      studentAction: 'Measure bubble count across varied lux levels.',
    },
    {
      step: 3,
      title: 'Formative Check & Exit Ticket',
      durationMinutes: 10,
      description: '3-question formative comprehension check on photolysis.',
      teacherAction: 'Review submitted exit tickets.',
      studentAction: 'Complete LMS digital check.',
    },
  ]);
  const [differentiationNotes, setDifferentiationNotes] = useState('Paired peer laboratory investigations.');
  const [homeworkReference, setHomeworkReference] = useState('Worksheet 04');
  const [assessmentCheckReference, setAssessmentCheckReference] = useState('Exit Ticket Formative Quiz');

  if (!isOpen) return null;

  const handleAddStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        step: prev.length + 1,
        title: `Step ${prev.length + 1}: Independent Application`,
        durationMinutes: 15,
        description: '',
        teacherAction: '',
        studentAction: '',
      },
    ]);
  };

  const handleRemoveStep = (index: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== index).map((s, idx) => ({ ...s, step: idx + 1 })));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    lmsLessonPlanService.createLessonPlan(
      {
        organizationId: session.organizationId || 'org-main',
        campusId: session.campusId || 'campus-main',
        subjectId: subjectName.toLowerCase().replace(/\s+/g, '-'),
        subjectName,
        gradeId: gradeName.toLowerCase().replace(/\s+/g, '-'),
        gradeName,
        classId: className.toLowerCase().replace(/\s+/g, '-'),
        className,
        teacherId: session.userId || 'tch-001',
        teacherName,
        lessonDate,
        topic: topic.trim(),
        learningObjectives: objectives.split('\n').filter((o) => o.trim()),
        priorKnowledge: priorKnowledge.trim(),
        materials: materials.split(',').map((m) => m.trim()),
        teachingSteps: steps,
        differentiationNotes: differentiationNotes.trim(),
        homeworkReference: homeworkReference.trim(),
        assessmentCheckReference: assessmentCheckReference.trim(),
      },
      session
    );

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 overflow-y-auto backdrop-blur-xs">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col my-8">
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Create Curricular Lesson Plan</h2>
              <p className="text-xs text-slate-500">Plan instructional sequence, pedagogical steps and checks.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lesson Topic <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Chloroplasts & Photosystems"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Instruction Date
              </label>
              <input
                type="date"
                value={lessonDate}
                onChange={(e) => setLessonDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Learning Objectives
              </label>
              <textarea
                rows={2}
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Prior Knowledge & Scaffolding
              </label>
              <textarea
                rows={2}
                value={priorKnowledge}
                onChange={(e) => setPriorKnowledge(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          {/* Teaching Steps */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Instructional Steps ({steps.reduce((a, b) => a + b.durationMinutes, 0)} Total Mins)
              </span>
              <button
                type="button"
                onClick={handleAddStep}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="space-y-3">
              {steps.map((st, idx) => (
                <div
                  key={st.step}
                  className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-600">Step {st.step}</span>
                    {steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(idx)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Step Title"
                      value={st.title}
                      onChange={(e) => {
                        const copy = [...steps];
                        copy[idx].title = e.target.value;
                        setSteps(copy);
                      }}
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="Mins"
                      value={st.durationMinutes}
                      onChange={(e) => {
                        const copy = [...steps];
                        copy[idx].durationMinutes = Number(e.target.value);
                        setSteps(copy);
                      }}
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Teacher Action"
                      value={st.teacherAction}
                      onChange={(e) => {
                        const copy = [...steps];
                        copy[idx].teacherAction = e.target.value;
                        setSteps(copy);
                      }}
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Student Action"
                      value={st.studentAction}
                      onChange={(e) => {
                        const copy = [...steps];
                        copy[idx].studentAction = e.target.value;
                        setSteps(copy);
                      }}
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Differentiation</label>
              <input
                type="text"
                value={differentiationNotes}
                onChange={(e) => setDifferentiationNotes(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Formative Check Ref</label>
              <input
                type="text"
                value={assessmentCheckReference}
                onChange={(e) => setAssessmentCheckReference(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Homework Ref</label>
              <input
                type="text"
                value={homeworkReference}
                onChange={(e) => setHomeworkReference(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs cursor-pointer"
            >
              Save Lesson Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
