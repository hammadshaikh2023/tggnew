import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Search,
  Send,
  Users,
  User,
  Plus,
  Paperclip,
  Check,
  CheckCheck,
  BellOff,
  Bell,
  Archive,
  GraduationCap,
  Smile,
  Clock,
  MoreVertical,
} from 'lucide-react';
import { MessageThread, DirectMessage } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { messageThreadService } from '../../../services/communication/messageThreadService';
import { NewMessageModal } from '../modals/NewMessageModal';

interface DirectMessagingTabProps {
  session: UserSession;
}

export const DirectMessagingTab: React.FC<DirectMessagingTabProps> = ({ session }) => {
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<DirectMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [threadTypeFilter, setThreadTypeFilter] = useState<'ALL' | 'DIRECT' | 'GROUP'>('ALL');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadThreads = () => {
    const list = messageThreadService.getThreadsForUser(session.organizationId, session.id);
    setThreads(list);
    if (!selectedThreadId && list.length > 0) {
      setSelectedThreadId(list[0].id);
    }
  };

  useEffect(() => {
    loadThreads();
  }, [session]);

  useEffect(() => {
    if (selectedThreadId) {
      const msgs = messageThreadService.getMessagesForThread(selectedThreadId);
      setActiveMessages(msgs);
      messageThreadService.markThreadAsRead(selectedThreadId, session.id);
      loadThreads();
    }
  }, [selectedThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThreadId || !messageText.trim()) return;

    messageThreadService.sendMessage(selectedThreadId, session, messageText.trim());
    setMessageText('');
    const updatedMsgs = messageThreadService.getMessagesForThread(selectedThreadId);
    setActiveMessages(updatedMsgs);
    loadThreads();
  };

  const handleToggleMute = (threadId: string) => {
    messageThreadService.toggleMute(threadId, session.id);
    loadThreads();
  };

  const handleToggleArchive = (threadId: string) => {
    messageThreadService.toggleArchive(threadId, session.id);
    loadThreads();
  };

  const filteredThreads = threads.filter((t) => {
    if (threadTypeFilter !== 'ALL' && t.threadType !== threadTypeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (t.title && t.title.toLowerCase().includes(q)) ||
        t.lastMessageSnippet.toLowerCase().includes(q) ||
        t.participants.some((p) => p.name.toLowerCase().includes(q)) ||
        (t.studentContext && t.studentContext.studentName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const selectedThread = threads.find((t) => t.id === selectedThreadId);

  // Identify the other participant in direct threads
  const otherParticipant = selectedThread?.participants.find((p) => p.id !== session.id);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col md:flex-row h-[750px]">
      {/* Left Column: Thread List */}
      <div className="w-full md:w-80 border-r border-slate-200 flex flex-col bg-slate-50/50 shrink-0">
        {/* Header & New Chat Button */}
        <div className="p-4 border-b border-slate-200/80 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              <span>Messages & Threads</span>
            </h3>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-xs"
              title="New Message"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
            {(['ALL', 'DIRECT', 'GROUP'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setThreadTypeFilter(mode)}
                className={`flex-1 py-1 rounded-md transition-colors ${
                  threadTypeFilter === mode ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {mode === 'ALL' ? 'All' : mode === 'DIRECT' ? 'Direct 1:1' : 'Groups'}
              </button>
            ))}
          </div>
        </div>

        {/* Thread Items List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredThreads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No conversations found. Click '+' to start a new chat.
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isSelected = thread.id === selectedThreadId;
              const unreadCount = thread.unreadCountByUser[session.id] || 0;
              const other = thread.participants.find((p) => p.id !== session.id);
              const displayName = thread.threadType === 'GROUP' ? thread.title : other?.name || 'Chat';

              return (
                <div
                  key={thread.id}
                  onClick={() => setSelectedThreadId(thread.id)}
                  className={`p-3.5 cursor-pointer transition-colors flex items-start space-x-3 ${
                    isSelected ? 'bg-blue-50/70 border-l-4 border-blue-600' : 'hover:bg-slate-100/60'
                  }`}
                >
                  <div className="relative shrink-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ${
                        thread.threadType === 'GROUP'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {thread.threadType === 'GROUP' ? (
                        <Users className="w-5 h-5 text-purple-600" />
                      ) : (
                        displayName.charAt(0)
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                        {unreadCount}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{displayName}</h4>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(thread.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {thread.studentContext && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 font-semibold border border-amber-200 inline-block mt-0.5">
                        {thread.studentContext.studentName} ({thread.studentContext.gradeClass})
                      </span>
                    )}

                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {thread.lastMessageSnippet}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Chat Conversation Screen */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedThread ? (
          <>
            {/* Conversation Header */}
            <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                    selectedThread.threadType === 'GROUP'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {selectedThread.threadType === 'GROUP' ? (
                    <Users className="w-4 h-4" />
                  ) : (
                    (otherParticipant?.name || 'C').charAt(0)
                  )}
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    {selectedThread.threadType === 'GROUP'
                      ? selectedThread.title
                      : otherParticipant?.name || 'Direct Conversation'}
                  </h3>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                    {selectedThread.threadType === 'GROUP' ? (
                      <span>{selectedThread.participantIds.length} members</span>
                    ) : (
                      <span className="capitalize">{otherParticipant?.role}</span>
                    )}
                    {selectedThread.studentContext && (
                      <>
                        <span>•</span>
                        <span className="text-amber-800 font-medium">
                          Context: {selectedThread.studentContext.studentName}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleToggleMute(selectedThread.id)}
                  className={`p-2 rounded-lg text-xs transition-colors ${
                    selectedThread.isMutedByUser[session.id]
                      ? 'text-amber-600 bg-amber-50'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                  }`}
                  title={selectedThread.isMutedByUser[session.id] ? 'Unmute' : 'Mute'}
                >
                  {selectedThread.isMutedByUser[session.id] ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleToggleArchive(selectedThread.id)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Archive Thread"
                >
                  <Archive className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/40">
              {activeMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                  <MessageSquare className="w-8 h-8 opacity-40" />
                  <p className="text-xs">No messages yet. Say hello!</p>
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine = msg.senderId === session.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 mb-1 px-1">
                        {!isMine && <span className="font-semibold text-slate-700">{msg.senderName}</span>}
                        <span>{new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <div
                        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-xs ${
                          isMine
                            ? 'bg-blue-600 text-white rounded-tr-xs'
                            : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs'
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.body}</p>
                      </div>

                      {/* Read Status Checkmarks */}
                      {isMine && (
                        <div className="flex items-center space-x-1 text-[10px] text-slate-400 mt-0.5 px-1">
                          {msg.status === 'READ' ? (
                            <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span className="capitalize">{msg.status.toLowerCase()}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Composer Footer */}
            <form onSubmit={handleSendMessage} className="p-3.5 border-t border-slate-200 bg-white flex items-center space-x-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type your message... (Press Enter to send)"
                className="flex-1 px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-colors disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 space-y-3">
            <MessageSquare className="w-12 h-12 text-slate-300" />
            <p className="text-xs font-medium">Select a conversation or start a new message</p>
          </div>
        )}
      </div>

      {/* New Message Contact Picker Modal */}
      <NewMessageModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        session={session}
        onThreadCreated={(t) => {
          loadThreads();
          setSelectedThreadId(t.id);
        }}
      />
    </div>
  );
};
