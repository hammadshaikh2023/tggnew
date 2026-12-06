import React, { useState } from 'react';
import {
  TrendingUp,
  Send,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Mail,
  Layers,
  Users,
  RotateCcw,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { communicationAnalyticsService } from '../../../services/communication/communicationAnalyticsService';
import { channelAdapterService } from '../../../services/communication/channelAdapterService';

interface CommunicationAnalyticsTabProps {
  session: UserSession;
}

export const CommunicationAnalyticsTab: React.FC<CommunicationAnalyticsTabProps> = ({ session }) => {
  const [metrics, setMetrics] = useState(
    communicationAnalyticsService.getDashboardMetrics(session.organizationId)
  );

  const handleRetry = (deliveryId: string) => {
    channelAdapterService.retryDelivery(deliveryId);
    setMetrics(communicationAnalyticsService.getDashboardMetrics(session.organizationId));
  };

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Overall Delivery Rate</span>
            <Send className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {metrics.overallDeliveryRate}%
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Multi-channel transmission success</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Read / Open Rate</span>
            <Eye className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-2">
            {metrics.overallReadRate}%
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Recipients opened or marked as read</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Total Deliveries</span>
            <Layers className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {metrics.totalDeliveries}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Individual channel dispatches logged</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Acknowledgement Compliance</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-extrabold text-indigo-600 mt-2">
            {metrics.acknowledgementRate}%
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Mandatory policy circular slips</p>
        </div>
      </div>

      {/* Channel Breakdown Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Multi-Channel Delivery Breakdown</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(Object.entries(metrics.channelBreakdown) as [string, { total: number; delivered: number; read: number; failed: number }][]).map(([ch, data]) => {
            const successRate = data.total > 0 ? Math.round((data.delivered / data.total) * 100) : 100;
            return (
              <div key={ch} className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="uppercase">{ch}</span>
                  <span className="text-blue-600">{successRate}% success</span>
                </div>
                <div className="text-xl font-bold text-slate-900">{data.total} dispatched</div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${successRate}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                  <span>Delivered: {data.delivered}</span>
                  <span className="text-red-600">Failed: {data.failed}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Role Engagement Overview */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Audience Engagement by Stakeholder Role</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {(Object.entries(metrics.roleEngagement) as [string, { total: number; delivered: number; read: number }][]).map(([role, data]) => {
            const readPct = data.total > 0 ? Math.round((data.read / data.total) * 100) : 0;
            return (
              <div key={role} className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span className="capitalize">{role === 'school_admin' ? 'Administration' : `${role}s`}</span>
                  <Users className="w-4 h-4 text-slate-400" />
                </div>
                <div className="text-lg font-bold text-slate-900">{data.total} dispatches</div>
                <div className="text-xs text-slate-600">
                  Read rate: <strong>{readPct}%</strong> ({data.read} opened)
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${readPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Delivery Activity Feed */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Recent Transmission Audit Log</h3>
          <span className="text-xs text-slate-400">Showing last 10 dispatch events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                <th className="py-2.5 px-4">Recipient</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Communication #</th>
                <th className="py-2.5 px-4">Channel</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {metrics.recentDeliveries.map((del) => (
                <tr key={del.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{del.recipientName}</td>
                  <td className="py-2.5 px-4 capitalize">{del.recipientRole}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                    {del.communicationNumber}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-[11px]">{del.channel}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        del.state === 'READ' || del.state === 'DELIVERED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : del.state === 'FAILED'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {del.state}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-400 text-[11px]">
                    {new Date(del.queuedAt).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {del.state === 'FAILED' && (
                      <button
                        onClick={() => handleRetry(del.id)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium flex items-center space-x-1 ml-auto"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
