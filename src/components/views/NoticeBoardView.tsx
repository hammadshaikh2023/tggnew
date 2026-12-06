import React, { useState } from 'react';
import {
  Bell,
  Search,
  Plus,
  Pin,
  Calendar,
  Users,
  Eye,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

interface NoticeItem {
  id: string;
  title: string;
  category: 'Academic' | 'Administrative' | 'Emergency' | 'Sports & Events';
  targetAudience: 'All School' | 'Parents Only' | 'Staff Only' | 'Students Only';
  publishDate: string;
  isPinned: boolean;
  content: string;
  author: string;
  viewCount: number;
}

const INITIAL_NOTICES: NoticeItem[] = [
  {
    id: 'not_001',
    title: 'Annual Botanical Science Fair & Innovation Symposium 2026',
    category: 'Academic',
    targetAudience: 'All School',
    publishDate: '2026-08-18',
    isPinned: true,
    content:
      'We are pleased to announce the 2026 Science Fair taking place on September 15. Student registrations for robotics, botanical sustainability, and genetic projects are now open on the portal.',
    author: 'Dr. Evelyn Hawthorne, Principal',
    viewCount: 1420,
  },
  {
    id: 'not_002',
    title: 'Term 1 Parent-Teacher Conference Scheduling Live',
    category: 'Administrative',
    targetAudience: 'Parents Only',
    publishDate: '2026-08-16',
    isPinned: true,
    content:
      'Parents can now book 15-minute one-on-one conference slots with subject teachers and homeroom mentors via the parent portal communication tab.',
    author: 'Claire Montgomery, Academic Office',
    viewCount: 980,
  },
  {
    id: 'not_003',
    title: 'Campus Solar Energy Installation & Minor Traffic Advisory',
    category: 'Administrative',
    targetAudience: 'All School',
    publishDate: '2026-08-12',
    isPinned: false,
    content:
      'North Gate parking will experience partial redirection between 07:00 and 08:00 AM due to green energy solar panel delivery. Please use East Gate drop-off.',
    author: 'Facilities & Operations Directorate',
    viewCount: 650,
  },
];

export const NoticeBoardView: React.FC = () => {
  const [notices, setNotices] = useState<NoticeItem[]>(INITIAL_NOTICES);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<NoticeItem['category']>('Academic');
  const [newAudience, setNewAudience] = useState<NoticeItem['targetAudience']>('All School');
  const [newContent, setNewContent] = useState('');
  const [newPinned, setNewPinned] = useState(false);

  const filteredNotices = notices.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCat === 'All' || n.category === selectedCat;
    return matchesSearch && matchesCat;
  });

  const handleAddNotice = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    const item: NoticeItem = {
      id: `not_${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      targetAudience: newAudience,
      publishDate: '2026-08-19',
      isPinned: newPinned,
      content: newContent.trim(),
      author: 'Institutional Administration',
      viewCount: 0,
    };
    setNotices([item, ...notices]);
    setIsAddOpen(false);
    setNewTitle('');
    setNewContent('');
  };

  const categories = ['All', 'Academic', 'Administrative', 'Emergency', 'Sports & Events'];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6 text-emerald-600" />
            Notice Board & Official Circulars
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Broadcast institutional circulars, pin high-priority announcements, and track community readership.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsAddOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Publish Circular
        </Button>
      </div>

      {/* Filter Row */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circulars by keyword..."
              className="w-full text-xs bg-transparent outline-none text-slate-800"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCat === cat
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Notices List */}
      <div className="space-y-3">
        {filteredNotices.map((notice) => (
          <Card
            key={notice.id}
            className={`hover:border-emerald-300 transition-all ${
              notice.isPinned ? 'ring-1 ring-emerald-500/20 bg-emerald-50/20' : ''
            }`}
          >
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {notice.isPinned && (
                      <span className="flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        <Pin className="w-3 h-3 text-emerald-600" /> Pinned
                      </span>
                    )}
                    <Badge variant="blue" size="xs">
                      {notice.category}
                    </Badge>
                    <Badge variant="slate" size="xs">
                      {notice.targetAudience}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{notice.title}</h3>
                </div>

                <span className="text-[11px] text-slate-400 whitespace-nowrap">{notice.publishDate}</span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{notice.content}</p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                <span>Published by: {notice.author}</span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {notice.viewCount} views
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Publish Official Notice"
        description="Broadcast a circular across the parent, teacher, or student portals."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddNotice}>
              Publish Circular
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Circular Title"
            placeholder="e.g. Winter Holiday Schedule & Exam Instructions"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Notice Category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as any)}
              options={[
                { value: 'Academic', label: 'Academic' },
                { value: 'Administrative', label: 'Administrative' },
                { value: 'Emergency', label: 'Emergency Alert' },
                { value: 'Sports & Events', label: 'Sports & Events' },
              ]}
            />
            <Select
              label="Audience Channel"
              value={newAudience}
              onChange={(e) => setNewAudience(e.target.value as any)}
              options={[
                { value: 'All School', label: 'All School Community' },
                { value: 'Parents Only', label: 'Parents Only' },
                { value: 'Staff Only', label: 'Staff & Faculty Only' },
                { value: 'Students Only', label: 'Students Only' },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Notice Content & Body
            </label>
            <textarea
              rows={4}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write the full circular announcement..."
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-emerald-600"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={newPinned}
              onChange={(e) => setNewPinned(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span className="font-semibold text-slate-800">Pin to top of portal home screen</span>
          </label>
        </div>
      </Modal>
    </div>
  );
};
