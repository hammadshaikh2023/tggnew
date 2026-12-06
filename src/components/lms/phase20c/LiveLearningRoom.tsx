import React, { useState, useEffect } from 'react';
import {
  Radio,
  Hand,
  BarChart2,
  HelpCircle,
  Megaphone,
  FileText,
  Video,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Send,
  MessageSquare,
  ArrowLeft,
  Users,
  Award,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  LiveClassroomSession,
  LivePoll,
  LiveFormativeQuestion,
  RaiseHandRecord,
  LiveAnnouncement,
  SessionChatMessage,
} from '../../../types/liveTeaching';
import {
  liveSessionService,
  liveInteractionService,
} from '../../../services/lms';

interface LiveLearningRoomProps {
  session: LiveClassroomSession;
  currentUser: UserSession;
  onLeave: () => void;
}

export const LiveLearningRoom: React.FC<LiveLearningRoomProps> = ({
  session,
  currentUser,
  onLeave,
}) => {
  const [activeSession, setActiveSession] = useState<LiveClassroomSession>(session);
  const [activePoll, setActivePoll] = useState<LivePoll | undefined>();
  const [selectedPollOption, setSelectedPollOption] = useState<string | null>(null);
  const [pollVoted, setPollVoted] = useState(false);

  const [activeQuestion, setActiveQuestion] = useState<LiveFormativeQuestion | undefined>();
  const [questionAnswer, setQuestionAnswer] = useState('');
  const [questionSubmitted, setQuestionSubmitted] = useState(false);

  const [handRecord, setHandRecord] = useState<RaiseHandRecord | undefined>();
  const [announcements, setAnnouncements] = useState<LiveAnnouncement[]>([]);
  const [chatMessages, setChatMessages] = useState<SessionChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Register student entry into room on mount
  useEffect(() => {
    liveSessionService.joinSession(
      session.id,
      currentUser.userId,
      currentUser.fullName,
      currentUser.organizationId
    );

    refreshState();
    const interval = setInterval(refreshState, 3000);

    return () => {
      clearInterval(interval);
      liveSessionService.leaveSession(session.id, currentUser.userId, currentUser.organizationId);
    };
  }, [session.id]);

  const refreshState = () => {
    const updated = liveSessionService.getSessionById(session.id, currentUser.organizationId);
    if (updated) setActiveSession(updated);

    const poll = liveInteractionService.getActivePoll(session.id);
    setActivePoll(poll);
    if (poll && poll.studentVotes[currentUser.userId]) {
      setPollVoted(true);
      setSelectedPollOption(poll.studentVotes[currentUser.userId]);
    } else if (poll) {
      setPollVoted(false);
    }

    const q = liveInteractionService.getActiveQuestion(session.id);
    setActiveQuestion(q);
    if (q) {
      const responses = liveInteractionService.getQuestionResponses(q.id);
      const myResp = responses.find((r) => r.studentId === currentUser.userId);
      setQuestionSubmitted(!!myResp);
      if (myResp) setQuestionAnswer(myResp.response);
    }

    const hands = liveInteractionService.getRaiseHandQueue(session.id);
    const myHand = hands.find((h) => h.studentId === currentUser.userId);
    setHandRecord(myHand);

    setAnnouncements(liveInteractionService.getAnnouncements(session.id));
    setChatMessages(liveInteractionService.getChat(session.id));
  };

  const handleVotePoll = () => {
    if (!activePoll || !selectedPollOption) return;
    liveInteractionService.submitPollVote(activePoll.id, currentUser.userId, selectedPollOption);
    setPollVoted(true);
    refreshState();
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion || !questionAnswer.trim()) return;
    liveInteractionService.submitQuestionResponse(
      activeQuestion.id,
      currentUser.userId,
      currentUser.fullName,
      questionAnswer.trim()
    );
    setQuestionSubmitted(true);
    refreshState();
  };

  const handleToggleHand = () => {
    if (handRecord && handRecord.status === 'RAISED') {
      liveInteractionService.lowerHand(session.id, currentUser.userId);
      setHandRecord(undefined);
    } else {
      const h = liveInteractionService.raiseHand(session.id, currentUser.userId, currentUser.fullName);
      setHandRecord(h);
    }
    refreshState();
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeSession.controls.chatEnabled) return;
    liveInteractionService.sendMessage(session.id, chatInput.trim(), currentUser);
    setChatInput('');
    refreshState();
  };

  const activeMaterial = activeSession.sessionMaterials.find(
    (m) => m.id === activeSession.activeMaterialId
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Student Header */}
      <header className="h-16 px-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onLeave}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Leave Classroom"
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
                    : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                <Radio className="w-3 h-3 mr-1" />
                {activeSession.status}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Instructor: <strong className="text-slate-300">{activeSession.teacherName}</strong> &bull; {activeSession.courseTitle}
            </p>
          </div>
        </div>

        {/* Student Action Bar */}
        <div className="flex items-center space-x-3">
          {/* Raise Hand Button */}
          <button
            onClick={handleToggleHand}
            className={`px-4 py-2 rounded-lg font-semibold text-xs flex items-center space-x-2 transition-colors ${
              handRecord && handRecord.status === 'RAISED'
                ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-950/50'
                : handRecord && handRecord.status === 'ACKNOWLEDGED'
                ? 'bg-emerald-600 text-white animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            <Hand className="w-4 h-4" />
            <span>
              {handRecord?.status === 'ACKNOWLEDGED'
                ? 'Teacher is Calling on You!'
                : handRecord?.status === 'RAISED'
                ? 'Hand Raised (Lower)'
                : 'Raise Hand'}
            </span>
          </button>

          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-xs text-slate-300">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>{activeSession.participantIds.length} classmates</span>
          </div>

          <button
            onClick={onLeave}
            className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold"
          >
            Leave
          </button>
        </div>
      </header>

      {/* Main Student Stage */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Stage: Broadcast Presentation & Activities */}
        <div className="flex-1 flex flex-col bg-slate-950 p-4 overflow-y-auto space-y-4">
          {/* Urgent Announcement Header */}
          {announcements.length > 0 && announcements[0].priority === 'URGENT' && (
            <div className="bg-rose-600 text-white px-4 py-2.5 rounded-xl flex items-center space-x-2 text-sm shadow-xl font-medium">
              <Megaphone className="w-4 h-4 animate-bounce" />
              <span className="font-bold">TEACHER ANNOUNCEMENT:</span>
              <span className="flex-1">{announcements[0].message}</span>
            </div>
          )}

          {/* Active Presentation Canvas */}
          <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 relative flex flex-col items-center justify-center min-h-[420px] overflow-hidden">
            {activeMaterial ? (
              <div className="w-full h-full flex flex-col">
                <div className="bg-slate-800/80 px-4 py-2.5 border-b border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    <span>Synchronized Screen: {activeMaterial.title}</span>
                  </span>
                  <a
                    href={activeMaterial.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 font-medium"
                  >
                    <span>Download Resource</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-slate-900 to-slate-950">
                  <div className="w-16 h-16 rounded-2xl bg-cyan-950 border border-cyan-800 flex items-center justify-center mb-4 text-cyan-400">
                    <Video className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{activeMaterial.title}</h3>
                  <p className="text-sm text-slate-400 max-w-md mb-4">
                    {activeMaterial.notes || 'Presentation synchronized live with your teacher.'}
                  </p>
                  <span className="px-3 py-1 rounded bg-slate-800 text-cyan-400 font-mono text-xs">
                    STREAM ACTIVE &bull; 1080P HD
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center p-8">
                <Video className="w-16 h-16 text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">Live Classroom Stage</h3>
                <p className="text-sm text-slate-400 max-w-md">
                  Listening to Instructor {activeSession.teacherName}. Materials shared by your teacher will appear here.
                </p>
              </div>
            )}
          </div>

          {/* Interactive Poll / Formative Check Dock */}
          {(activePoll || activeQuestion) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Active Poll Widget */}
              {activePoll && (
                <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 shadow-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1">
                      <BarChart2 className="w-4 h-4 mr-1" />
                      <span>Live Classroom Poll</span>
                    </span>
                    <span className="text-xs text-slate-400">{activePoll.totalVotes} votes submitted</span>
                  </div>
                  <p className="font-semibold text-white text-sm mb-3">{activePoll.question}</p>

                  <div className="space-y-2 mb-3">
                    {activePoll.options.map((opt) => {
                      const isSelected = selectedPollOption === opt.id;
                      const percentage = activePoll.totalVotes > 0 ? Math.round((opt.votesCount / activePoll.totalVotes) * 100) : 0;
                      return (
                        <button
                          key={opt.id}
                          disabled={pollVoted}
                          onClick={() => setSelectedPollOption(opt.id)}
                          className={`w-full text-left p-2.5 rounded-lg text-xs font-medium border transition-colors flex items-center justify-between ${
                            isSelected
                              ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                          } ${pollVoted ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                          <span>{opt.text}</span>
                          {pollVoted && (
                            <span className="font-mono text-slate-400">{percentage}%</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!pollVoted ? (
                    <button
                      disabled={!selectedPollOption}
                      onClick={handleVotePoll}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-opacity"
                    >
                      Submit Vote
                    </button>
                  ) : (
                    <div className="text-center text-xs text-emerald-400 font-semibold flex items-center justify-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Vote Recorded! Waiting for results.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Active Formative Quick Check Widget */}
              {activeQuestion && (
                <div className="bg-slate-900 border border-cyan-500/40 rounded-xl p-4 shadow-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center space-x-1">
                      <HelpCircle className="w-4 h-4 mr-1" />
                      <span>Quick Comprehension Check</span>
                    </span>
                    <span className="text-xs text-slate-400">
                      {activeQuestion.type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="font-semibold text-white text-sm mb-3">{activeQuestion.prompt}</p>

                  <form onSubmit={handleSubmitAnswer} className="space-y-3">
                    <textarea
                      disabled={questionSubmitted}
                      value={questionAnswer}
                      onChange={(e) => setQuestionAnswer(e.target.value)}
                      rows={2}
                      placeholder="Type your explanation or response..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-70"
                    />
                    {!questionSubmitted ? (
                      <button
                        type="submit"
                        disabled={!questionAnswer.trim()}
                        className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-opacity"
                      >
                        Submit Response to Teacher
                      </button>
                    ) : (
                      <div className="text-center text-xs text-cyan-400 font-semibold flex items-center justify-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Response sent to Instructor Sarah Jenkins!</span>
                      </div>
                    )}
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Moderated Discussion & Post-Session Materials */}
        <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col">
          <div className="p-3 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
            <span className="font-semibold text-xs text-slate-300 flex items-center space-x-1.5">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>Session Discussion</span>
            </span>
            <span className="text-[10px] text-slate-400">
              {activeSession.controls.chatEnabled ? 'Chat Active' : 'Chat Muted'}
            </span>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2 text-xs">
            {chatMessages.map((msg) => {
              const isMe = msg.senderId === currentUser.userId;
              const isTeacher = msg.senderRole === 'teacher';
              return (
                <div
                  key={msg.id}
                  className={`p-2 rounded-lg ${
                    isTeacher
                      ? 'bg-emerald-950/50 border border-emerald-800/40 text-slate-200'
                      : isMe
                      ? 'bg-slate-800 border border-slate-700 text-slate-100 ml-4'
                      : 'bg-slate-850 text-slate-300 mr-4'
                  }`}
                >
                  <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1">
                    <span className={`font-bold ${isTeacher ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {msg.senderName} {isTeacher && '(Instructor)'}
                    </span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-xs">{msg.message}</p>
                </div>
              );
            })}
          </div>

          {/* Student Chat Input */}
          <form onSubmit={handleSendChat} className="p-3 bg-slate-950 border-t border-slate-800 flex space-x-2">
            <input
              type="text"
              disabled={!activeSession.controls.chatEnabled}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={activeSession.controls.chatEnabled ? 'Ask a question in chat...' : 'Chat muted by instructor'}
              className="flex-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!activeSession.controls.chatEnabled || !chatInput.trim()}
              className="p-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded text-white"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Post Session Handouts List */}
          {activeSession.postSessionResources.length > 0 && (
            <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs">
              <span className="font-semibold text-slate-400 block mb-2">Class Handouts:</span>
              <div className="space-y-1.5">
                {activeSession.postSessionResources.map((res) => (
                  <a
                    key={res.id}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-between text-slate-300 hover:text-white"
                  >
                    <span className="truncate">{res.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
