import React, { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  HelpCircle,
  FileText,
  Send,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useToast } from '../ui/Toast';

export const AiAssistantView: React.FC = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'lesson_planner' | 'quiz_generator' | 'tutor'>('lesson_planner');
  
  // Lesson Planner State
  const [lessonSubject, setLessonSubject] = useState('Advanced Biology');
  const [lessonTopic, setLessonTopic] = useState('CRISPR Cas-9 Gene Editing & Bioethics');
  const [lessonGrade, setLessonGrade] = useState('Grade 10-A');
  const [isGeneratingLesson, setIsGeneratingLesson] = useState(false);
  const [generatedLesson, setGeneratedLesson] = useState<string | null>(
    `# Lesson Plan: CRISPR-Cas9 & Ethical Biotechnology
**Grade Level:** Grade 10 Honors | **Duration:** 55 Minutes | **Subject:** Advanced Biology

### Learning Objectives
1. Explain the biochemical mechanism of guide RNA (gRNA) targeting and Cas9 endonuclease cleavage.
2. Distinguish somatic cell therapies vs. germline modifications.
3. Formulate reasoned bioethical arguments regarding CRISPR usage in human diagnostics.

### 55-Minute Lesson Structure
- **00-10m | Bellringer Hook:** Video snippet showing sickle-cell disease therapeutic breakthrough via Exa-cel.
- **10-25m | Core Direct Instruction:** Molecular diagrams of sgRNA complementary base pairing and double-strand break repair (NHEJ vs HDR).
- **25-45m | Socratic Cooperative Lab:** Groups analyze mock genetic patient case studies and evaluate CRISPR application proposals.
- **45-55m | Exit Ticket Assessment:** 3-question formative check on Cas9 PAM sequence requirement.`
  );

  // Quiz Generator State
  const [quizTopic, setQuizTopic] = useState('Cellular Respiration & Krebs Cycle');
  const [quizNumQuestions, setQuizNumQuestions] = useState(5);
  const [generatedQuiz, setGeneratedQuiz] = useState<string | null>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);

  const handleGenerateLesson = () => {
    setIsGeneratingLesson(true);
    setTimeout(() => {
      setGeneratedLesson(
        `# Lesson Plan: ${lessonTopic}\n**Subject:** ${lessonSubject} | **Cohort:** ${lessonGrade}\n\n### Core Pedagogical Objectives\n- Understand primary principles of ${lessonTopic}\n- Practical laboratory and analytical problem solving\n- Collaborative peer assessment\n\n### Structural Timing (55 Mins)\n- 10m: Conceptual Introduction & Bellringer\n- 25m: Interactive Deep Dive & Real-World Application\n- 15m: Cooperative Group Activity\n- 5m: Formative Exit Ticket`
      );
      setIsGeneratingLesson(false);
    }, 1000);
  };

  const handleGenerateQuiz = () => {
    setIsGeneratingQuiz(true);
    setTimeout(() => {
      setGeneratedQuiz(
        `### Automated Assessment Quiz: ${quizTopic}\n\n**Q1:** What is the primary net ATP yield generated from one glucose molecule through aerobic glycolysis, Krebs cycle, and oxidative phosphorylation?\n- A) 2 ATP\n- B) 4 ATP\n- C) 30-32 ATP (Correct)\n- D) 64 ATP\n\n**Q2:** In which cellular organelle subcompartment does the Krebs cycle take place?\n- A) Cytosol\n- B) Mitochondrial Matrix (Correct)\n- C) Inner Mitochondrial Intermembrane Space\n- D) Golgi Apparatus\n\n**Q3:** What is the final electron acceptor in the electron transport chain?\n- A) NAD+\n- B) FAD\n- C) Oxygen (O2) (Correct)\n- D) Pyruvate`
      );
      setIsGeneratingQuiz(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-emerald-600" />
            AI Pedagogical Assistant
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gemini 2.5 powered lesson plan authoring, automated multi-choice quiz generators, and pedagogical tutors.
          </p>
        </div>

        <Badge variant="purple" size="sm">
          POWERED BY GEMINI 2.5
        </Badge>
      </div>

      {/* Tabs Row */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('lesson_planner')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'lesson_planner'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" /> Lesson Plan Generator
        </button>
        <button
          onClick={() => setActiveTab('quiz_generator')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'quiz_generator'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <HelpCircle className="w-4 h-4" /> Automated Quiz Maker
        </button>
      </div>

      {/* 1. LESSON PLANNER TAB */}
      {activeTab === 'lesson_planner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Lesson Parameters</CardTitle>
                <CardDescription className="text-xs">Specify curriculum details for AI generation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <Input
                  label="Subject & Department"
                  value={lessonSubject}
                  onChange={(e) => setLessonSubject(e.target.value)}
                />
                <Input
                  label="Curriculum Topic / Standard"
                  value={lessonTopic}
                  onChange={(e) => setLessonTopic(e.target.value)}
                />
                <Input
                  label="Target Cohort"
                  value={lessonGrade}
                  onChange={(e) => setLessonGrade(e.target.value)}
                />
                <Button
                  variant="primary"
                  className="w-full"
                  size="sm"
                  onClick={handleGenerateLesson}
                  disabled={isGeneratingLesson}
                  leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                >
                  {isGeneratingLesson ? 'Drafting Lesson Plan...' : 'Generate 55m Lesson Plan'}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8">
            <Card>
              <CardHeader className="py-3 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Generated Curriculum Artifact</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (generatedLesson && typeof navigator !== 'undefined' && navigator.clipboard) {
                        navigator.clipboard.writeText(generatedLesson).catch(() => {});
                      }
                      toast.success('Lesson Plan Copied', 'Lesson plan has been copied to your clipboard.');
                    }}
                    leftIcon={<Copy className="w-3.5 h-3.5" />}
                  >
                    Copy Plan
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {generatedLesson}
                </pre>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 2. QUIZ GENERATOR TAB */}
      {activeTab === 'quiz_generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Quiz Parameters</CardTitle>
                <CardDescription className="text-xs">Create automated rubrics and answer keys</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <Input
                  label="Topic / Unit Title"
                  value={quizTopic}
                  onChange={(e) => setQuizTopic(e.target.value)}
                />
                <Input
                  label="Number of Questions"
                  type="number"
                  value={quizNumQuestions}
                  onChange={(e) => setQuizNumQuestions(Number(e.target.value))}
                />
                <Button
                  variant="primary"
                  className="w-full"
                  size="sm"
                  onClick={handleGenerateQuiz}
                  disabled={isGeneratingQuiz}
                  leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                >
                  {isGeneratingQuiz ? 'Authoring Questions...' : 'Generate Multi-Choice Quiz'}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8">
            <Card>
              <CardHeader className="py-3 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Generated Assessment Item Bank</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.success('Exporting Quiz to LMS', 'Assessment item bank queued for LMS export.');
                    }}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                  >
                    Export to LMS
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {generatedQuiz ? (
                  <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                    {generatedQuiz}
                  </pre>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Click "Generate Multi-Choice Quiz" to draft questions with answer keys.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
