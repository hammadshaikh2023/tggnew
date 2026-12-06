import React, { useState } from 'react';
import { ShieldCheck, Plus, Trash2, CheckCircle2, User, Phone, AlertTriangle } from 'lucide-react';
import { StudentSummaryForParent, ParentPickupAuthorization } from '../../../types/parent';
import { parentService } from '../../../services/parents/parentService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';

interface ParentPickupViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentPickupView: React.FC<ParentPickupViewProps> = ({
  child,
  session,
}) => {
  const parentId = session?.userId || 'usr_parent_01';
  const [pickups, setPickups] = useState<ParentPickupAuthorization[]>(() =>
    parentService.getPickupsForParent(parentId)
  );

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [personName, setPersonName] = useState('');
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [notes, setNotes] = useState('');

  const reload = () => {
    setPickups(parentService.getPickupsForParent(parentId));
  };

  const handleAddPickup = () => {
    if (!personName.trim() || !phone.trim()) return;

    parentService.addPickupAuthorization(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: child.campusId,
        parentId,
        studentId: child.id,
        studentName: child.fullName,
        authorizedPersonName: personName.trim(),
        relationship: relation.trim() || 'Designated Escort',
        phone: phone.trim(),
        nationalId: idNumber.trim() || undefined,
        authorizedByParentId: parentId,
        startDate: new Date().toISOString().split('T')[0],
        notes: notes.trim() || undefined,
        authorizationStatus: 'Active',
      },
      session
    );

    setIsAddOpen(false);
    setPersonName('');
    setPhone('');
    setIdNumber('');
    setNotes('');
    reload();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Gate Pickup & Dismissal Authorizations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage verified persons legally authorized to pick up {child.fullName} at campus security gates.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsAddOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Authorize New Person
        </Button>
      </div>

      {/* Authorized Pickup Persons Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {pickups.map((pick) => (
          <Card key={pick.id} className="hover:border-emerald-300 transition-all">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                    {pick.authorizedPersonName[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-slate-900 leading-snug">
                      {pick.authorizedPersonName}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {pick.relationship} • {pick.phone}
                    </p>
                  </div>
                </div>

                <Badge variant="emerald" size="xs" dot>
                  Pass Active
                </Badge>
              </div>

              {pick.notes && (
                <p className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {pick.notes}
                </p>
              )}

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                <span>Pass valid for {child.campusName}</span>
                <span className="text-emerald-700 font-bold">Biometric Verified</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Pickup Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Authorize Designated Pickup Person"
        description="Register a legal escort for campus gate dismissal."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddPickup}>
              Authorize Pass
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Full Name of Authorized Person"
            placeholder="e.g. Robert Vance"
            required
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Relationship to Child"
              placeholder="e.g. Grandfather / Uncle / Driver"
              required
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
            />
            <Input
              label="Phone Number"
              placeholder="+1 (555) 000-0000"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <Input
            label="National ID / Driver License No."
            placeholder="e.g. DL-CA-983104"
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
          />

          <div>
            <label className="block font-bold text-slate-700 mb-1">Security Notes / Dismissal Days</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Authorized for Friday afternoon dismissal only"
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
