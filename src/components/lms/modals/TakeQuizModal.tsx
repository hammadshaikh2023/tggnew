import React, { useState, useEffect } from 'react';
import { X, Clock, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { LMSQuiz, LMSQuestion, LMSQuizAttempt } from '../../../types/lms';
import { lmsActivityService } from '../../../services/lms/lmsActivityService';
import { UserSession } from '../../../types/auth';

interface TakeQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  quiz: LMSQuiz;
  session: UserSession;
  onAttemptCompleted: () => void;
}

export const TakeQuizModal: React.FC<TakeQuizModalProps> = ({
  isOpen,
  onClose,
  quiz,
  session,
  onAttemptCompleted,
}) => {
  const [questions, setQuestions] = useState<LMSQuestion[]>([]);
  const [activeAttempt, setActiveAttempt] = useState<LMSQuizAttempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [completedAttempt, setCompletedAttempt] = useState<LMSQuizAttempt | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState((quiz.timeLimitMinutes || 15) * 60);

  useEffect(() => {
    if (isOpen) {
      // Safe student question retrieval
      const fetched = lmsActivityService.getQuestionsForQuiz(quiz.id, true) as LMSQuestion[];
      setQuestions(fetched);
      setCurrentIndex(0);
      setAnswers({});
      setCompletedAttempt(null);
      setSecondsRemaining((quiz.timeLimitMinutes || 15) * 60);

      try {
        const attempt = lmsActivityService.startQuizAttempt(
          quiz.id,
          session.userId || 'stu-001',
          session.fullName || 'Student Learner',
          session.organizationId || 'org-main',
          session.campusId || 'campus-main'
        );
        setActiveAttempt(attempt);
      } catch (err: any) {
        alert(err.message || 'Cannot start quiz');
        onClose();
      }
    }
  }, [isOpen, quiz.id]);

  useEffect(() => {
    if (!isOpen || completedAttempt || secondsRemaining <= 0) return;
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, completedAttempt, secondsRemaining]);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const handleSelectAnswer = (qId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const handleSubmitQuiz = () => {
    if (!activeAttempt) return;
    const result = lmsActivityService.submitQuizAttempt(activeAttempt.id, answers);
    setCompletedAttempt(result);
    onAttemptCompleted();
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 font-mono block">
              {quiz.quizNumber}
            </span>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{quiz.title}</h2>
          </div>

          <div className="flex items-center gap-3">
            {!completedAttempt && (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-mono font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
                </span>
              </div>
            )}
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        {completedAttempt ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full mx-auto bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Formative Check Complete</h3>
              <p className="text-xs text-slate-500 mt-1">{completedAttempt.feedback}</p>
            </div>

            <div className="max-w-xs mx-auto p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] text-slate-500 block">Calculated Score</span>
                <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                  {completedAttempt.score} / {completedAttempt.maxScore}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Percentage</span>
                <span className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
                  {completedAttempt.percentage}%
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Return to Course Space
            </button>
          </div>
        ) : currentQ ? (
          <div className="p-6 space-y-5">
            {/* Question Progress bar */}
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {currentQ.questionType.replace('_', ' ')}
              </span>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            {/* Question Text */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                {currentQ.questionText}
              </p>
            </div>

            {/* Choices */}
            <div className="space-y-2">
              {currentQ.choices?.map((choice) => {
                const isSelected = answers[currentQ.id] === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleSelectAnswer(currentQ.id, choice.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-950 dark:text-indigo-200 font-bold'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span>{choice.text}</span>
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => prev - 1)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => prev + 1)}
                  className="px-4 py-1.5 text-xs font-bold bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="px-5 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Submit Quiz</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-slate-500">No questions available for this quiz.</div>
        )}
      </div>
    </div>
  );
};
