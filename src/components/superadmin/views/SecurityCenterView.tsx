import React, { useState } from 'react';
import { Shield, Lock, AlertTriangle, UserX, CheckCircle2, ShieldAlert, Laptop, Globe, Plus, Trash2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { securityService } from '../../../services/saas/securityService';
import { authService } from '../../../services/auth/authService';

export const SecurityCenterView: React.FC = () => {
  const [alerts, setAlerts] = useState(securityService.getAlerts());
  const [sessions, setSessions] = useState(securityService.getActiveSessions());
  const [rateRules, setRateRules] = useState(securityService.getRateLimitRules());
  const [blacklistedIPs, setBlacklistedIPs] = useState(securityService.getBlacklistedIPs());
  const [newIP, setNewIP] = useState('');

  const handleResolveAlert = (id: string) => {
    const actor = authService.getSession();
    securityService.resolveAlert(id, actor);
    setAlerts([...securityService.getAlerts()]);
  };

  const handleTerminateSession = (sessionId: string) => {
    const actor = authService.getSession();
    securityService.terminateSession(sessionId, actor);
    setSessions([...securityService.getActiveSessions()]);
  };

  const handleAddIP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIP.trim()) return;
    securityService.toggleIPBlacklist(newIP.trim());
    setBlacklistedIPs([...securityService.getBlacklistedIPs()]);
    setNewIP('');
  };

  const handleRemoveIP = (ip: string) => {
    securityService.toggleIPBlacklist(ip);
    setBlacklistedIPs([...securityService.getBlacklistedIPs()]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-6 h-6 text-emerald-600" />
          Super Admin Security & Threat Defense Center
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Suspicious login alerts, 2FA policies, rate-limiting enforcement, and active session termination
        </p>
      </div>

      {/* Security Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            Threat Detection & Suspicious Activity Alerts
          </CardTitle>
          <CardDescription>Automated anomaly detection: brute force attempts, Tor exit nodes, bulk data scraping</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Severity & Type</th>
                  <th className="py-3 px-4">Target School / Actor</th>
                  <th className="py-3 px-4">IP & User Agent</th>
                  <th className="py-3 px-4">Incident Details</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <Badge variant={a.severity === 'high' ? 'rose' : 'amber'} size="sm">
                        {a.severity.toUpperCase()} • {a.type.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{a.schoolName || 'Global Platform'}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{a.actorEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                      <p className="font-bold text-slate-800">{a.ipAddress}</p>
                      <p className="text-[10px] text-slate-400 truncate max-w-xs">{a.userAgent}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs">{a.details}</td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant={a.isResolved ? 'emerald' : 'rose'} size="sm">
                        {a.isResolved ? 'RESOLVED' : 'ACTIVE THREAT'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!a.isResolved && (
                        <Button variant="primary" size="xs" onClick={() => handleResolveAlert(a.id)}>
                          Resolve & Clear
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

      {/* Active Administrative Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-emerald-600" />
            Active Administrative Sessions
          </CardTitle>
          <CardDescription>Live JWT sessions currently authenticated on School OS</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">User & Role</th>
                  <th className="py-3 px-4">Institution</th>
                  <th className="py-3 px-4">Device & IP</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4 text-right">Revocation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{s.userName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{s.userEmail} ({s.role})</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{s.schoolName}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      <p>{s.device}</p>
                      <p className="text-slate-400">{s.ipAddress}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.location}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {s.isCurrent ? <Badge variant="emerald" size="sm">THIS DEVICE</Badge> : s.lastActive}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!s.isCurrent && (
                        <Button variant="danger" size="xs" onClick={() => handleTerminateSession(s.id)}>
                          Revoke Session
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

      {/* IP Blacklisting & Rate Limits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>IP Blacklist & Firewall Rules</CardTitle>
            <CardDescription>Block malicious scrapers or compromised network ranges</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <form onSubmit={handleAddIP} className="flex gap-2">
              <Input
                placeholder="Enter IP to block (e.g. 194.26.29.112)"
                value={newIP}
                onChange={(e) => setNewIP(e.target.value)}
              />
              <Button variant="primary" type="submit">Block IP</Button>
            </form>

            <div className="space-y-2">
              {blacklistedIPs.map((ip) => (
                <div key={ip} className="flex items-center justify-between p-2.5 bg-rose-50 rounded-xl border border-rose-200">
                  <span className="font-mono font-bold text-rose-900">{ip}</span>
                  <button
                    onClick={() => handleRemoveIP(ip)}
                    className="p-1 text-rose-700 hover:text-rose-900 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rate Limiting Configuration</CardTitle>
            <CardDescription>DDoS mitigation and burst limits per endpoint pattern</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {rateRules.map((rule) => (
              <div key={rule.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                <div>
                  <p className="font-mono font-bold text-slate-800">{rule.pathPattern}</p>
                  <p className="text-[11px] text-slate-500">
                    Max: {rule.maxRequestsPerMinute} req/min (Burst: {rule.burstAllowance})
                  </p>
                </div>
                <Badge variant="blue" size="sm" className="uppercase">{rule.action}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
