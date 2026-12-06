import React, { useState } from 'react';
import { Megaphone, Plus, Calendar, Users, Send } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';
import { SaaSAnnouncement } from '../../../types/saas';

export const AnnouncementsView: React.FC = () => {
  const [announcements, setAnnouncements] = useState<SaaSAnnouncement[]>(saasPlatformService.getAnnouncements());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    targetAudience: 'all_schools' as 'all_schools' | 'selected_tiers' | 'selected_schools',
    priority: 'normal' as 'normal' | 'important' | 'urgent',
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    saasPlatformService.createAnnouncement(formData);
    setAnnouncements([...saasPlatformService.getAnnouncements()]);
    setIsModalOpen(false);
    setFormData({ title: '', content: '', targetAudience: 'all_schools', priority: 'normal' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-emerald-600" />
            Platform Announcements & Release Notes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Publish version release notes, maintenance advisories, and feature updates to schools
          </p>
        </div>
        <Button variant="primary" onClick={() => setIsModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
          New Announcement
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {announcements.map((ann) => (
          <Card key={ann.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <Badge variant={ann.priority === 'urgent' ? 'rose' : ann.priority === 'important' ? 'amber' : 'emerald'} size="sm">
                  {ann.priority.toUpperCase()}
                </Badge>
                <span className="text-[11px] text-slate-400 font-mono">
                  {new Date(ann.createdAt).toLocaleDateString()}
                </span>
              </div>
              <CardTitle className="text-base mt-2">{ann.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs pt-0">
              <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                {ann.content}
              </p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span className="capitalize">Audience: {ann.targetAudience.replace(/_/g, ' ')}</span>
                <span className="text-emerald-600 font-bold">Published</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Publish Platform Announcement" size="md">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <Input
            label="Announcement Title"
            required
            placeholder="e.g. Platform Version 2.1 Release Notes"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Announcement Body</label>
            <textarea
              required
              rows={4}
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="Type announcement details..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Audience"
              value={formData.targetAudience}
              onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value as any })}
              options={[
                { value: 'all_schools', label: 'All Schools' },
                { value: 'selected_tiers', label: 'Premium & Enterprise Only' },
              ]}
            />
            <Select
              label="Priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'important', label: 'Important' },
                { value: 'urgent', label: 'Urgent Alert' },
              ]}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" leftIcon={<Send className="w-4 h-4" />}>
              Publish Announcement
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
