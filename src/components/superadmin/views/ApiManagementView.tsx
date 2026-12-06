import React, { useState } from 'react';
import { Terminal, Key, Plus, Trash2, CheckCircle2, Copy, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';
import { schoolService } from '../../../services/saas/schoolService';
import { SaaSApiKey } from '../../../types/saas';

export const ApiManagementView: React.FC = () => {
  const [keys, setKeys] = useState<SaaSApiKey[]>(saasPlatformService.getApiKeys());
  const [schools, setSchools] = useState(schoolService.getAll());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    schoolId: schools[0]?.id || '',
    name: '',
    scopes: 'students:read,attendance:write',
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const school = schools.find((s) => s.id === formData.schoolId);
    if (!school) return;

    saasPlatformService.createApiKey({
      schoolId: school.id,
      schoolName: school.name,
      name: formData.name,
      scopes: formData.scopes.split(',').map((s) => s.trim()),
    });

    setKeys([...saasPlatformService.getApiKeys()]);
    setIsModalOpen(false);
  };

  const handleRevoke = (id: string) => {
    saasPlatformService.revokeApiKey(id);
    setKeys([...saasPlatformService.getApiKeys()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Terminal className="w-6 h-6 text-emerald-600" />
            API Keys & Developer Webhooks
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Provision scoped REST API tokens for Turnstiles, Canvas LMS, and third-party integrations
          </p>
        </div>
        <Button variant="primary" onClick={() => setIsModalOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
          Generate API Key
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Token Name</th>
                  <th className="py-3 px-4">School</th>
                  <th className="py-3 px-4">Key Identifier</th>
                  <th className="py-3 px-4">Authorized Scopes</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {keys.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{k.name}</td>
                    <td className="py-3 px-4 text-slate-700">{k.schoolName}</td>
                    <td className="py-3 px-4 font-mono text-emerald-700 bg-emerald-50/50">
                      {k.keyPrefix}••••••••
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {k.scopes.map((s) => (
                          <span key={s} className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-mono text-slate-700">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">{new Date(k.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant={k.status === 'active' ? 'emerald' : 'slate'} size="sm">
                        {k.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {k.status === 'active' && (
                        <Button variant="danger" size="xs" onClick={() => handleRevoke(k.id)}>
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Generate Scoped API Key" size="md">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <Select
            label="School"
            value={formData.schoolId}
            onChange={(e) => setFormData({ ...formData, schoolId: e.target.value })}
            options={schools.map((s) => ({ value: s.id, label: s.name }))}
          />
          <Input
            label="Integration Label"
            required
            placeholder="e.g. Biometric Turnstile Terminal A"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <Input
            label="Scopes (comma-separated)"
            value={formData.scopes}
            onChange={(e) => setFormData({ ...formData, scopes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Issue Key
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
