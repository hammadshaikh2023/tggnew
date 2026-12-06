import React, { useState } from 'react';
import { ShieldCheck, Smartphone, Laptop, Key, Lock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { parentService } from '../../../services/parents/parentService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { useToast } from '../../ui/Toast';

interface ParentSecurityViewProps {
  session: UserSession | null;
}

export const ParentSecurityView: React.FC<ParentSecurityViewProps> = ({ session }) => {
  const toast = useToast();
  const parentId = session?.userId || 'usr_parent_01';
  const [sessions, setSessions] = useState(() => parentService.getActiveSessions(parentId));
  const [is2FAEnabled, setIs2FAEnabled] = useState(true);

  const handleRevoke = (sessionId: string) => {
    parentService.revokeSession(parentId, sessionId, session);
    setSessions(parentService.getActiveSessions(parentId));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Guardian Account Security & Devices
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage authenticated hardware devices, 2FA credentials, and portal session tokens.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            Portal Encrypted (AES-256)
          </Badge>
        </div>
      </div>

      {/* 2FA & Password Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Two-Factor Authentication (2FA)</h4>
                <p className="text-[11px] text-slate-500">
                  {is2FAEnabled ? 'Enabled via Authenticator App' : 'Disabled'}
                </p>
              </div>
            </div>

            <Button
              variant={is2FAEnabled ? 'outline' : 'primary'}
              size="xs"
              onClick={() => setIs2FAEnabled(!is2FAEnabled)}
            >
              {is2FAEnabled ? 'Configured' : 'Enable 2FA'}
            </Button>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Key className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Portal Password</h4>
                <p className="text-[11px] text-slate-500">Last changed 45 days ago</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="xs"
              onClick={() => toast.info('Verification Sent', 'Password reset verification link has been sent to your registered email.')}
            >
              Update Password
            </Button>
          </div>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Active Hardware Device Sessions</CardTitle>
          <CardDescription className="text-xs">
            Review sessions logged into this parent account. Revoke any unrecognized access immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessions.map((sess) => (
            <div
              key={sess.id}
              className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-600 shrink-0">
                  {sess.deviceName.includes('iPhone') || sess.deviceName.includes('iPad') ? (
                    <Smartphone className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Laptop className="w-5 h-5 text-blue-600" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-900">{sess.deviceName}</p>
                    {sess.isCurrentDevice && (
                      <Badge variant="emerald" size="xs">
                        Current Session
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {sess.browser} • {sess.location} • IP: {sess.ipAddress}
                  </p>
                </div>
              </div>

              {!sess.isCurrentDevice && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => handleRevoke(sess.id)}
                  className="text-rose-600 hover:bg-rose-50"
                >
                  Revoke Device
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
