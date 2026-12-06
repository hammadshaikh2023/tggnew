import React, { useState, useEffect } from 'react';
import {
  Radio,
  Play,
  Pause,
  Square,
  Users,
  MessageSquare,
  Hand,
  BarChart2,
  HelpCircle,
  Megaphone,
  Layers,
  FileText,
  Video,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Plus,
  Send,
  Eye,
  Settings,
  ChevronRight,
  ArrowLeft,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  LiveClassroomSession,
  LivePoll,
  LiveFormativeQuestion,
  LiveStudentResponse,
  RaiseHandRecord,
  LiveAnnouncement,
  SessionChatMessage,
  BreakoutRoom,
} from '../../../types/liveTeaching';
import {
  liveSessionService,
  liveInteractionService,
  liveAnalyticsService,
} from '../../../services/lms';

interface LiveTeachingConsoleProps {
  session: LiveClassroomSession;
  currentUser: UserSession;
  onClose: () => void;
  onRefreshSession: () => void;
}

export const LiveTeachingConsole: React.FC<LiveTeachingConsoleProps> = ({
  session,
  currentUser,
  onClose,
  onRefreshSession,
}) => {
  const [activeTab, setActiveTab] = useState<'stage' | 'questions' | 'hands' | 'chat' | 'breakouts' | 'notes' | 'tech'>('stage');
  const [activeSession, setActiveSession] = useState<LiveClassroomSession>(session);
  const [polls, setPolls] = useState<LivePoll[]>([]);
  const [questions, setQuestions] = useState<LiveFormativeQuestion[]>([]);
  const [activeResponses, setActiveResponses] = useState<LiveStudentResponse[]>([]);
  const [hands, setHands] = useState<RaiseHandRecord[]>([]);
  const [announcements, setAnnouncements] = useState<LiveAnnouncement[]>([]);
  const [chatMessages, setChatMessages] = useState<SessionChatMessage[]>([]);
  const [breakouts, setBreakouts] = useState<BreakoutRoom[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Modals & form state
  const [showNewPollModal, setShowNewPollModal] = useState(false);
  const [newPollQuestion, setNewPollQuestion] = useState('');
  const [newPollOptions, setNewPollOptions] = useState(['', '']);

  const [showNewQuestionModal, setShowNewQuestionModal] = useState(false);
  const [newQPrompt, setNewQPrompt] = useState('');
  const [newQType, setNewQType] = useState<'MULTIPLE_CHOICE' | 'SHORT_ANSWER'>('SHORT_ANSWER');
  const [newQOptions, setNewQOptions] = useState(['True', 'False']);
  const [newQCorrect, setNewQCorrect] = useState('');

  const [announcementInput, setAnnouncementInput] = useState('');
  const [announcementPriority, setAnnouncementPriority] = useState<'NORMAL' | 'URGENT'>('NORMAL');

  const [sessionNotes, setSessionNotes] = useState(session.sessionNotes || '');
  const [notesSavedNotice, setNotesSavedNotice] = useState(false);
  const [canonicalAttNotice, setCanonicalAttNotice] = useState<string | null>(null);

  // Polling data refresh
  useEffect(() => {
    refreshAll();
    const interval = setInterval(refreshAll, 3000);
    return () => clearInterval(interval);
  }, [session.id]);

  const refreshAll = () => {
    const updated = liveSessionService.getSessionById(session.id, currentUser.organizationId);
    if (updated) setActiveSession(updated);

    const currentPolls = liveInteractionService.getPolls(session.id);
    setPolls(currentPolls);

    const currentQuestions = liveInteractionService.getQuestions(session.id);
    setQuestions(currentQuestions);

    const activeQ = currentQuestions.find((q) => q.status === 'ACTIVE');
    if (activeQ) {
      setActiveResponses(liveInteractionService.getQuestionResponses(activeQ.id));
    }

    setHands(liveInteractionService.getRaiseHandQueue(session.id));
    setAnnouncements(liveInteractionService.getAnnouncements(session.id));
    setChatMessages(liveInteractionService.getChat(session.id));
    setBreakouts(liveInteractionService.getBreakoutRooms(session.id));
  };

  // State actions
  const handleStartSession = () => {
    liveSessionService.updateStatus(activeSession.id, 'LIVE', currentUser);
    refreshAll();
    onRefreshSession();
  };

  const handlePauseSession = () => {
    liveSessionService.updateStatus(activeSession.id, 'PAUSED', currentUser);
    refreshAll();
    onRefreshSession();
  };

  const handleResumeSession = () => {
    liveSessionService.updateStatus(activeSession.id, 'LIVE', currentUser);
    refreshAll();
    onRefreshSession();
  };

  const handleEndSession = () => {
    if (confirm('Are you sure you want to end this live session? Recording and attendee logs will be finalized.')) {
      liveSessionService.updateStatus(activeSession.id, 'ENDED', currentUser);
      refreshAll();
      onRefreshSession();
    }
  };

  const handleToggleChat = () => {
    const nextState = !activeSession.controls.chatEnabled;
    liveSessionService.updateControls(activeSession.id, { chatEnabled: nextState }, currentUser);
    refreshAll();
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    liveInteractionService.sendMessage(activeSession.id, chatInput.trim(), currentUser);
    setChatInput('');
    refreshAll();
  };

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementInput.trim()) return;
    liveInteractionService.broadcastAnnouncement(
      activeSession.id,
      announcementInput.trim(),
      announcementPriority,
      currentUser
    );
    setAnnouncementInput('');
    refreshAll();
  };

  const handleLaunchPoll = (pollId: string) => {
    liveInteractionService.launchPoll(pollId);
    refreshAll();
  };

  const handleClosePoll = (pollId: string) => {
    liveInteractionService.closePoll(pollId);
    refreshAll();
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPollQuestion.trim()) return;
    const cleanOptions = newPollOptions.filter((o) => o.trim().length > 0);
    if (cleanOptions.length < 2) return;

    const poll = liveInteractionService.createPoll(activeSession.id, newPollQuestion.trim(), cleanOptions);
    liveInteractionService.launchPoll(poll.id);
    setShowNewPollModal(false);
    setNewPollQuestion('');
    setNewPollOptions(['', '']);
    refreshAll();
  };

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQPrompt.trim()) return;
    const q = liveInteractionService.createQuestion(
      activeSession.id,
      newQPrompt.trim(),
      newQType,
      newQType === 'MULTIPLE_CHOICE' ? newQOptions.filter((o) => o.trim()) : undefined,
      newQCorrect.trim() || undefined
    );
    liveInteractionService.launchQuestion(q.id);
    setShowNewQuestionModal(false);
    setNewQPrompt('');
    setNewQCorrect('');
    refreshAll();
  };

  const handleAcknowledgeHand = (handId: string) => {
    liveInteractionService.acknowledgeHand(handId);
    refreshAll();
  };

  const handleLowerHand = (studentId: string) => {
    liveInteractionService.lowerHand(activeSession.id, studentId);
    refreshAll();
  };

  const handleSaveNotes = () => {
    liveSessionService.saveSessionNotes(activeSession.id, sessionNotes, activeSession.postSessionResources, currentUser);
    setNotesSavedNotice(true);
    setTimeout(() => setNotesSavedNotice(false), 3000);
  };

  const handleExportAttendance = () => {
    try {
      const result = liveSessionService.exportAttendanceToCanonical(activeSession.id, currentUser);
      setCanonicalAttNotice(`Successfully linked to canonical Attendance! Ref: ${result.attendanceReference} (${result.totalPresent} Present)`);
      refreshAll();
    } catch {
      alert('Failed to bridge attendance.');
    }
  };

  const analytics = liveAnalyticsService.getSessionAnalytics(activeSession.id, currentUser.organizationId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Header Bar */}
      <header className="h-16 px-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Exit to LMS"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-slate-800 text-emerald-400">
                {activeSession.sessionNumber}
              </span>
              <h1 className="font-semibold text-white truncate max-w-md">
                {activeSession.title}
              </h1>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center space-x-1 ${
                  activeSession.status === 'LIVE'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                    : activeSession.status === 'PAUSED'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Radio className="w-3 h-3 mr-1" />
                {activeSession.status}
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-cyan-400 font-medium">
                {activeSession.sessionMode}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {activeSession.courseTitle} &bull; {activeSession.lessonTitle || 'Live Instruction'} &bull; Instructor: {activeSession.teacherName}
            </p>
          </div>
        </div>

        {/* Live Controls Toolbar */}
        <div className="flex items-center space-x-3">
          {activeSession.status === 'SCHEDULED' || activeSession.status === 'READY' ? (
            <button
              onClick={handleStartSession}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white flex items-center space-x-2 text-sm shadow-lg shadow-emerald-950"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Go Live</span>
            </button>
          ) : activeSession.status === 'LIVE' ? (
            <>
              <button
                onClick={handlePauseSession}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 font-medium text-white flex items-center space-x-1.5 text-sm"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
              <button
                onClick={handleEndSession}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 font-medium text-white flex items-center space-x-1.5 text-sm"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>End Session</span>
              </button>
            </>
          ) : activeSession.status === 'PAUSED' ? (
            <>
              <button
                onClick={handleResumeSession}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-medium text-white flex items-center space-x-1.5 text-sm"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Resume Live</span>
              </button>
              <button
                onClick={handleEndSession}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 font-medium text-white flex items-center space-x-1.5 text-sm"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>End Session</span>
              </button>
            </>
          ) : (
            <span className="text-xs text-slate-400">Session Ended</span>
          )}

          <div className="h-6 w-px bg-slate-800 mx-2" />

          {/* Participant count */}
          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-sm text-slate-300">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>{activeSession.attendeeRecords.length} in room</span>
          </div>

          {/* Recording indicator */}
          <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono">
            <div className={`w-2.5 h-2.5 rounded-full ${activeSession.controls.recordingActive ? 'bg-rose-500 animate-pulse' : 'bg-slate-600'}`} />
            <span className={activeSession.controls.recordingActive ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
              {activeSession.controls.recordingActive ? 'REC' : 'STANDBY'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Studio Viewport */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Stage (Video Stream, Presentation & Whiteboard) */}
        <div className="flex-1 flex flex-col bg-slate-950 p-4 overflow-y-auto">
          {/* Main Visual Screen */}
          <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 relative flex flex-col items-center justify-center min-h-[420px] overflow-hidden group">
            {activeSession.activeMaterialId ? (
              <div className="w-full h-full flex flex-col">
                <div className="bg-slate-800/80 px-4 py-2 border-b border-slate-700/60 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    <span className="font-semibold text-white">
                      Active Presentation: {activeSession.sessionMaterials.find((m) => m.id === activeSession.activeMaterialId)?.title}
                    </span>
                  </div>
                  <a
                    href={activeSession.sessionMaterials.find((m) => m.id === activeSession.activeMaterialId)?.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                  >
                    <span>Open Reference</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-950">
                  <div className="w-20 h-20 rounded-2xl bg-cyan-950/60 border border-cyan-800/40 flex items-center justify-center mb-4 text-cyan-400 shadow-xl">
                    <Layers className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    {activeSession.sessionMaterials.find((m) => m.id === activeSession.activeMaterialId)?.title}
                  </h3>
                  <p className="text-sm text-slate-400 max-w-lg mb-6">
                    {activeSession.sessionMaterials.find((m) => m.id === activeSession.activeMaterialId)?.notes ||
                      'Interactive slides and simulation synchronizing synchronously with all participating students.'}
                  </p>
                  <div className="flex items-center space-x-3">
                    <span className="text-xs px-3 py-1 rounded bg-slate-800 text-slate-300 font-mono">
                      SYNC: BROADCASTING
                    </span>
                    <button
                      onClick={() => alert('Simulated screen annotation layer enabled.')}
                      className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
                    >
                      Annotate Whiteboard
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center p-8">
                <Video className="w-16 h-16 text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-white mb-1">Live Classroom Stream</h3>
                <p className="text-sm text-slate-400 max-w-md mb-4">
                  Hardware stream connected via {activeSession.provider}. Select a slide deck or simulation below to share with your students.
                </p>
                <div className="flex justify-center space-x-3">
                  <button
                    onClick={() => {
                      if (activeSession.sessionMaterials.length > 0) {
                        liveSessionService.setActivePresentationMaterial(
                          activeSession.id,
                          activeSession.sessionMaterials[0].id,
                          currentUser
                        );
                        refreshAll();
                      }
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium"
                  >
                    Share First Material
                  </button>
                </div>
              </div>
            )}

            {/* Overlaid Banner for Urgent Announcements */}
            {announcements.length > 0 && announcements[0].priority === 'URGENT' && (
              <div className="absolute top-3 left-3 right-3 bg-rose-600/90 text-white px-4 py-2 rounded-lg flex items-center space-x-2 text-sm shadow-xl backdrop-blur">
                <Megaphone className="w-4 h-4 animate-bounce" />
                <span className="font-bold">BROADCAST:</span>
                <span className="flex-1 truncate">{announcements[0].message}</span>
              </div>
            )}
          </div>

          {/* Quick Materials Shelf */}
          <div className="mt-4 bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Session Materials & Synchronized Media
              </span>
              <span className="text-xs text-slate-500">
                {activeSession.sessionMaterials.length} materials loaded
              </span>
            </div>
            <div className="flex items-center space-x-2 overflow-x-auto pb-1">
              {activeSession.sessionMaterials.map((mat) => {
                const isActive = mat.id === activeSession.activeMaterialId;
                return (
                  <button
                    key={mat.id}
                    onClick={() => {
                      liveSessionService.setActivePresentationMaterial(activeSession.id, mat.id, currentUser);
                      refreshAll();
                    }}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors shrink-0 ${
                      isActive
                        ? 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[160px]">{mat.title}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-cyan-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Interaction & Teaching Controls */}
        <div className="w-96 bg-slate-900 border-l border-slate-800 flex flex-col">
          {/* Subtabs navigation */}
          <div className="flex border-b border-slate-800 bg-slate-950 overflow-x-auto text-xs">
            <button
              onClick={() => setActiveTab('stage')}
              className={`px-3 py-3 font-medium border-b-2 whitespace-nowrap transition-colors flex items-center space-x-1 ${
                activeTab === 'stage'
                  ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Polls ({polls.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('questions')}
              className={`px-3 py-3 font-medium border-b-2 whitespace-nowrap transition-colors flex items-center space-x-1 ${
                activeTab === 'questions'
                  ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Quick Check ({questions.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('hands')}
              className={`px-3 py-3 font-medium border-b-2 whitespace-nowrap transition-colors flex items-center space-x-1 ${
                activeTab === 'hands'
                  ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Hands ({hands.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-3 py-3 font-medium border-b-2 whitespace-nowrap transition-colors flex items-center space-x-1 ${
                activeTab === 'chat'
                  ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat ({chatMessages.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('notes')}
              className={`px-3 py-3 font-medium border-b-2 whitespace-nowrap transition-colors flex items-center space-x-1 ${
                activeTab === 'notes'
                  ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Notes</span>
            </button>
            <button
              onClick={() => setActiveTab('tech')}
              className={`px-3 py-3 font-medium border-b-2 whitespace-nowrap transition-colors flex items-center space-x-1 ${
                activeTab === 'tech'
                  ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Tech</span>
            </button>
          </div>

          {/* Tab 1: Live Polls */}
          {activeTab === 'stage' && (
            <div className="flex-1 p-4 overflow-y-auto flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white text-sm flex items-center space-x-2">
                  <BarChart2 className="w-4 h-4 text-emerald-400" />
                  <span>Live Audience Polls</span>
                </h3>
                <button
                  onClick={() => setShowNewPollModal(true)}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Create Poll</span>
                </button>
              </div>

              {polls.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No polls created yet. Click "Create Poll" to gauge student comprehension.
                </div>
              ) : (
                <div className="space-y-4">
                  {polls.map((poll) => (
                    <div
                      key={poll.id}
                      className={`p-3 rounded-xl border text-xs ${
                        poll.status === 'ACTIVE'
                          ? 'bg-slate-800/90 border-emerald-500/50'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                          poll.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {poll.status}
                        </span>
                        <span className="text-slate-400 font-mono">
                          {poll.totalVotes} votes
                        </span>
                      </div>
                      <p className="font-semibold text-slate-200 mb-3 text-sm">{poll.question}</p>

                      {/* Options & Votes bars */}
                      <div className="space-y-2 mb-3">
                        {poll.options.map((opt) => {
                          const percentage = poll.totalVotes > 0 ? Math.round((opt.votesCount / poll.totalVotes) * 100) : 0;
                          return (
                            <div key={opt.id} className="space-y-1">
                              <div className="flex justify-between text-slate-300">
                                <span>{opt.text}</span>
                                <span className="font-mono text-slate-400">{opt.votesCount} ({percentage}%)</span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-700 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Actions */}
                      <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                        {poll.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleClosePoll(poll.id)}
                            className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200"
                          >
                            Close Poll
                          </button>
                        ) : (
                          <button
                            onClick={() => handleLaunchPoll(poll.id)}
                            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                          >
                            Launch Poll
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Quick Formative Comprehension Check */}
          {activeTab === 'questions' && (
            <div className="flex-1 p-4 overflow-y-auto flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white text-sm flex items-center space-x-2">
                  <HelpCircle className="w-4 h-4 text-cyan-400" />
                  <span>Formative Quick Checks</span>
                </h3>
                <button
                  onClick={() => setShowNewQuestionModal(true)}
                  className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Ask Question</span>
                </button>
              </div>

              {questions.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No formative questions launched yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((q) => (
                    <div
                      key={q.id}
                      className={`p-3 rounded-xl border text-xs ${
                        q.status === 'ACTIVE'
                          ? 'bg-slate-800/90 border-cyan-500/50'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                          q.status === 'ACTIVE' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {q.status} &bull; {q.type.replace('_', ' ')}
                        </span>
                        <span className="text-slate-400 font-mono">
                          {q.responsesCount} responses
                        </span>
                      </div>
                      <p className="font-semibold text-slate-200 mb-2">{q.prompt}</p>

                      {q.status === 'ACTIVE' && activeResponses.length > 0 && (
                        <div className="mt-3 space-y-2 border-t border-slate-700/60 pt-2">
                          <span className="text-[11px] font-bold text-slate-400">Live Responses:</span>
                          {activeResponses.map((rsp) => (
                            <div key={rsp.id} className="p-2 rounded bg-slate-900 border border-slate-800 space-y-1">
                              <div className="flex justify-between items-center text-[11px]">
                                <span className="font-bold text-emerald-400">{rsp.studentName}</span>
                                {rsp.isCorrect !== undefined && (
                                  <span className={rsp.isCorrect ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                                    {rsp.isCorrect ? 'Correct' : 'Needs Review'}
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-300 italic">{rsp.response}</p>
                              {rsp.teacherFeedback && (
                                <p className="text-[10px] text-cyan-400 bg-cyan-950/40 p-1 rounded">
                                  Feedback: {rsp.teacherFeedback}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Raise Hand Queue */}
          {activeTab === 'hands' && (
            <div className="flex-1 p-4 overflow-y-auto flex flex-col">
              <h3 className="font-semibold text-white text-sm mb-3 flex items-center space-x-2">
                <Hand className="w-4 h-4 text-amber-400" />
                <span>Raised Hands Queue</span>
              </h3>
              {hands.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No active hand raises. Students with questions will appear here in chronological order.
                </div>
              ) : (
                <div className="space-y-2">
                  {hands.map((h, index) => (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center font-mono text-xs">
                          #{index + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-white">{h.studentName}</p>
                          <p className="text-[10px] text-slate-400">
                            Raised at {new Date(h.raisedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        {h.status === 'RAISED' ? (
                          <button
                            onClick={() => handleAcknowledgeHand(h.id)}
                            className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-medium text-[11px]"
                          >
                            Acknowledge
                          </button>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-bold px-2 py-0.5 bg-emerald-950/40 rounded">
                            Calling On
                          </span>
                        )}
                        <button
                          onClick={() => handleLowerHand(h.studentId)}
                          className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 text-[11px]"
                        >
                          Lower
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Moderated Chat & Announcements */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Broadcast announcement box */}
              <div className="p-3 bg-slate-950 border-b border-slate-800">
                <form onSubmit={handlePostAnnouncement} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300 flex items-center space-x-1">
                      <Megaphone className="w-3.5 h-3.5 text-rose-400" />
                      <span>Teacher Broadcast</span>
                    </span>
                    <select
                      value={announcementPriority}
                      onChange={(e) => setAnnouncementPriority(e.target.value as any)}
                      className="bg-slate-900 border border-slate-800 text-[11px] rounded px-1.5 py-0.5 text-slate-300"
                    >
                      <option value="NORMAL">Normal</option>
                      <option value="URGENT">Urgent Banner</option>
                    </select>
                  </div>
                  <div className="flex space-x-1.5">
                    <input
                      type="text"
                      value={announcementInput}
                      onChange={(e) => setAnnouncementInput(e.target.value)}
                      placeholder="Post alert to entire class..."
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 rounded text-xs font-semibold text-white"
                    >
                      Broadcast
                    </button>
                  </div>
                </form>
              </div>

              {/* Chat controls header */}
              <div className="px-4 py-2 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Moderated Discussion</span>
                <button
                  onClick={handleToggleChat}
                  className={`flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                    activeSession.controls.chatEnabled
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {activeSession.controls.chatEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                  <span>{activeSession.controls.chatEnabled ? 'Chat Open' : 'Chat Muted'}</span>
                </button>
              </div>

              {/* Message list */}
              <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-2 rounded-lg ${
                      msg.senderRole === 'teacher'
                        ? 'bg-emerald-950/40 border border-emerald-800/40 ml-4'
                        : 'bg-slate-800 mr-4'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1">
                      <span className={`font-bold ${msg.senderRole === 'teacher' ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {msg.senderName} {msg.senderRole === 'teacher' && '(Instructor)'}
                      </span>
                      <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-slate-200">{msg.message}</p>
                  </div>
                ))}
              </div>

              {/* Chat input */}
              <form onSubmit={handleSendChat} className="p-3 bg-slate-950 border-t border-slate-800 flex space-x-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Send chat message to room..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="p-1.5 bg-emerald-600 hover:bg-emerald-500 rounded text-white"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* Tab 5: Session Notes & Attendance Bridge */}
          {activeTab === 'notes' && (
            <div className="flex-1 p-4 overflow-y-auto flex flex-col space-y-4 text-xs">
              <h3 className="font-semibold text-white text-sm flex items-center space-x-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Session Summary & Follow-Up</span>
              </h3>

              <div className="space-y-1.5">
                <label className="text-slate-400 font-medium">Instructor Lesson Summary & Key Points:</label>
                <textarea
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  rows={6}
                  placeholder="Summarize main concepts covered, homework directives, and students who require additional intervention..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>

              <div className="flex items-center justify-between">
                <button
                  onClick={handleSaveNotes}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded font-semibold"
                >
                  Save Notes
                </button>
                {notesSavedNotice && (
                  <span className="text-emerald-400 font-medium flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Saved!</span>
                  </span>
                )}
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-200">Official Attendance Bridge</h4>
                <p className="text-slate-400 text-[11px]">
                  Factual live attendance logs: {activeSession.attendeeRecords.length} attendees recorded. Export to the canonical school attendance registry.
                </p>
                <button
                  onClick={handleExportAttendance}
                  className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium text-xs flex items-center justify-center space-x-1.5 border border-slate-700"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Sync to Canonical Attendance</span>
                </button>
                {canonicalAttNotice && (
                  <p className="text-[11px] text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-900/50">
                    {canonicalAttNotice}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tab 6: Hardware & Tech Checklist */}
          {activeTab === 'tech' && (
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
              <h3 className="font-semibold text-white text-sm flex items-center space-x-2">
                <Settings className="w-4 h-4 text-purple-400" />
                <span>Classroom Technology & AV Status</span>
              </h3>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Smartboard / Touchscreen</span>
                  <span className="text-emerald-400 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Active</span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>HD Camera / Studio Rig</span>
                  <span className="text-emerald-400 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Streaming (1080p)</span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Microphone Array</span>
                  <span className="text-emerald-400 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Clear (-12 dB)</span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>Room Audio / Speakers</span>
                  <span className="text-emerald-400 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Operational</span>
                  </span>
                </div>
              </div>

              {analytics && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-200">Session Real-Time Factual Analytics</h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-900 p-2 rounded border border-slate-800">
                      <div className="text-base font-bold text-emerald-400 font-mono">
                        {analytics.pollResponsesCount + analytics.questionResponsesCount}
                      </div>
                      <div className="text-[10px] text-slate-400">Responses Recorded</div>
                    </div>
                    <div className="bg-slate-900 p-2 rounded border border-slate-800">
                      <div className="text-base font-bold text-amber-400 font-mono">
                        {analytics.handsRaisedCount}
                      </div>
                      <div className="text-[10px] text-slate-400">Hands Raised</div>
                    </div>
                    <div className="bg-slate-900 p-2 rounded border border-slate-800">
                      <div className="text-base font-bold text-cyan-400 font-mono">
                        {analytics.durationMinutes}m
                      </div>
                      <div className="text-[10px] text-slate-400">Duration Elapsed</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Create Poll */}
      {showNewPollModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white text-base">Create & Launch Poll</h3>
              <button onClick={() => setShowNewPollModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePoll} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-medium block mb-1">Poll Question / Prompt:</label>
                <input
                  type="text"
                  required
                  value={newPollQuestion}
                  onChange={(e) => setNewPollQuestion(e.target.value)}
                  placeholder="e.g. Which substance acts as the limiting reactant?"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-slate-300 font-medium block">Options:</label>
                {newPollOptions.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const updated = [...newPollOptions];
                      updated[idx] = e.target.value;
                      setNewPollOptions(updated);
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                  />
                ))}
                {newPollOptions.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setNewPollOptions([...newPollOptions, ''])}
                    className="text-cyan-400 hover:text-cyan-300 font-semibold"
                  >
                    + Add Option
                  </button>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewPollModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-white"
                >
                  Launch Immediately
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Formative Question */}
      {showNewQuestionModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white text-base">Quick Formative Check</h3>
              <button onClick={() => setShowNewQuestionModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateQuestion} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-medium block mb-1">Question Prompt:</label>
                <textarea
                  required
                  value={newQPrompt}
                  onChange={(e) => setNewQPrompt(e.target.value)}
                  placeholder="e.g. In one sentence, why must temperature be in Kelvin for ideal gas equations?"
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">Response Type:</label>
                <select
                  value={newQType}
                  onChange={(e) => setNewQType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                >
                  <option value="SHORT_ANSWER">Short Student Answer (Text)</option>
                  <option value="MULTIPLE_CHOICE">True / False or Multiple Choice</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewQuestionModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 font-bold text-white"
                >
                  Broadcast Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
