import React, { useState } from 'react';
import {
  MessageSquare,
  Search,
  Send,
  Users,
  Smartphone,
  Mail,
  CheckCircle2,
  Clock,
  Plus,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

interface MessageChannel {
  id: string;
  name: string;
  type: 'Broadcast' | 'Parent-Teacher' | 'Department';
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  membersCount: number;
}

const CHANNELS: MessageChannel[] = [
  {
    id: 'ch_1',
    name: 'Section 10-A Parent Group',
    type: 'Parent-Teacher',
    lastMessage: 'Reminder: Tomorrow morning science lab requires lab coats and safety goggles.',
    timestamp: '10:45 AM',
    unreadCount: 0,
    membersCount: 32,
  },
  {
    id: 'ch_2',
    name: 'School-wide Emergency Broadcast Channel',
    type: 'Broadcast',
    lastMessage: 'All clear: Solar panel crane delivery concluded on North Gate parking.',
    timestamp: '08:15 AM',
    unreadCount: 0,
    membersCount: 1840,
  },
  {
    id: 'ch_3',
    name: 'STEM & Science Faculty Coordination',
    type: 'Department',
    lastMessage: 'Dr. Vance: Term 1 AP diagnostic syllabus draft is ready for review.',
    timestamp: 'Yesterday',
    unreadCount: 2,
    membersCount: 14,
  },
];

export const CommunicationView: React.FC = () => {
  const [selectedChannel, setSelectedChannel] = useState<MessageChannel>(CHANNELS[0]);
  const [messages, setMessages] = useState<
    { id: string; sender: string; text: string; time: string; isMe: boolean }[]
  >([
    { id: 'm1', sender: 'Amanda Lawrence (Lucas’s Mom)', text: 'Good morning Ms. Jenkins, will Lucas be able to collect his biology test paper today?', time: '09:12 AM', isMe: false },
    { id: 'm2', sender: 'Sarah Jenkins, M.Sc.', text: 'Good morning Amanda! Yes, marked papers will be distributed in homeroom during Period 2.', time: '09:20 AM', isMe: true },
    { id: 'm3', sender: 'Sarah Jenkins, M.Sc.', text: 'Reminder: Tomorrow morning science lab requires lab coats and safety goggles.', time: '10:45 AM', isMe: true },
  ]);
  const [inputText, setInputText] = useState('');

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setMessages([
      ...messages,
      {
        id: `m_${Date.now()}`,
        sender: 'Sarah Jenkins, M.Sc.',
        text: inputText.trim(),
        time: 'Just now',
        isMe: true,
      },
    ]);
    setInputText('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-emerald-600" />
            Communication & Messaging Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Direct parent-teacher dialogues, automated SMS broadcasts, and moderation-controlled class threads.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            SMS / WhatsApp Gateway: ONLINE
          </Badge>
        </div>
      </div>

      {/* 2-Column Chat Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Channels List (4 cols) */}
        <div className="lg:col-span-4 space-y-2">
          <Card className="p-2 space-y-1">
            <div className="p-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Active Channels & Threads
              </span>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter conversations..."
                  className="w-full text-xs bg-transparent outline-none text-slate-800"
                />
              </div>
            </div>

            <div className="space-y-1 max-h-[550px] overflow-y-auto">
              {CHANNELS.map((ch) => {
                const isSelected = selectedChannel.id === ch.id;
                return (
                  <div
                    key={ch.id}
                    onClick={() => setSelectedChannel(ch)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-xs ring-1 ring-emerald-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 truncate">{ch.name}</span>
                      <span className="text-[10px] text-slate-400">{ch.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">{ch.lastMessage}</p>
                    <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-100 text-[10px] text-slate-400">
                      <Badge variant="slate" size="xs">
                        {ch.type}
                      </Badge>
                      <span>{ch.membersCount} members</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right: Active Chat Conversation (8 cols) */}
        <div className="lg:col-span-8">
          <Card className="flex flex-col h-[600px]">
            {/* Chat Header */}
            <CardHeader className="py-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm">{selectedChannel.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {selectedChannel.membersCount} participating parents and teachers • Moderation Active
                  </CardDescription>
                </div>
                <Badge variant="emerald" size="xs">
                  OFFICE HOURS ACTIVE
                </Badge>
              </div>
            </CardHeader>

            {/* Chat Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/40">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.isMe ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-slate-400 font-semibold mb-0.5 px-1">
                    {m.sender} • {m.time}
                  </span>
                  <div
                    className={`p-3 rounded-2xl max-w-[80%] text-xs leading-relaxed ${
                      m.isMe
                        ? 'bg-emerald-600 text-white rounded-br-xs shadow-xs'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs shadow-xs'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Form Footer */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a verified institutional message or announcement..."
                className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-emerald-600"
              />
              <Button variant="primary" size="sm" type="submit" leftIcon={<Send className="w-3.5 h-3.5" />}>
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};
