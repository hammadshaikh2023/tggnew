import React, { useState } from 'react';
import {
  Cpu,
  Database,
  ShieldCheck,
  WifiOff,
  Layers,
  CheckCircle2,
  FileCode2,
  Terminal,
  Lock,
  GitBranch,
  Building2,
  Users2,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Tabs } from '../ui/Tabs';
import { DATABASE_SCHEMA } from '../../db/schema';
import { SYSTEM_PERMISSIONS_CATALOG } from '../../config/permissions.config';
import { APP_CONFIG } from '../../config/app.config';

export const ArchitectureOverviewView: React.FC = () => {
  const [activeTab, setActiveTab] = useState('blueprint');
  const [selectedSchemaTable, setSelectedSchemaTable] = useState(DATABASE_SCHEMA[0].tableName);

  const tabs = [
    { id: 'blueprint', label: 'System Blueprint', icon: <Layers className="w-4 h-4" /> },
    { id: 'database', label: 'Relational Database Schema', icon: <Database className="w-4 h-4" /> },
    { id: 'rbac', label: 'RBAC & Scoping Matrix', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'security', label: 'Enterprise Security Matrix', icon: <Lock className="w-4 h-4" /> },
    { id: 'roadmap', label: 'Implementation Roadmap', icon: <GitBranch className="w-4 h-4" /> },
  ];

  const currentTable = DATABASE_SCHEMA.find((t) => t.tableName === selectedSchemaTable) || DATABASE_SCHEMA[0];

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="emerald" size="sm">
                Production-Ready Foundation
              </Badge>
              <Badge variant="slate" size="sm">
                v{APP_CONFIG.version}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              The Great Garden School OS
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl mt-1 leading-relaxed">
              Enterprise-grade multi-tenant architecture with 22 standard RBAC roles, PostgreSQL schema models, immutable audit logs, and an offline-first PWA synchronization engine.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800 shrink-0">
            <div className="text-center">
              <span className="block text-xl font-bold text-emerald-400">22</span>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Roles</span>
            </div>
            <div className="text-center">
              <span className="block text-xl font-bold text-teal-400">Multi</span>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Tenant</span>
            </div>
            <div className="text-center">
              <span className="block text-xl font-bold text-blue-400">PWA</span>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Offline</span>
            </div>
            <div className="text-center">
              <span className="block text-xl font-bold text-purple-400">100%</span>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Audited</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: SYSTEM BLUEPRINT */}
      {activeTab === 'blueprint' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pillar 1: Multi-Tenant Core */}
            <Card hoverable>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle>Multi-Tenant Isolation</CardTitle>
                    <CardDescription>Zero-trust tenant boundaries</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  Every database entity is permanently tagged with <code className="text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">organization_id</code> and <code className="text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">campus_id</code>.
                </p>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600">
                  <li>Server-derived identity from verified JWT / Session</li>
                  <li>Client-supplied tenant IDs are rejected outright</li>
                  <li>Campus switcher respects delegated staff scopes</li>
                </ul>
              </CardContent>
            </Card>

            {/* Pillar 2: 22-Role RBAC & Scopes */}
            <Card hoverable>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                    <Users2 className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle>22-Role Permission Matrix</CardTitle>
                    <CardDescription>Fine-grained scopes & custom roles</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  Permissions are evaluated through <strong className="text-slate-900">Module → Resource → Action → Scope</strong>.
                </p>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600">
                  <li>Scopes: <code>all_school</code>, <code>campus</code>, <code>grade</code>, <code>class</code>, <code>section</code>, <code>own_students</code></li>
                  <li>Custom role builder for authorized school admins</li>
                  <li>UI navigation automatically reflects server capabilities</li>
                </ul>
              </CardContent>
            </Card>

            {/* Pillar 3: Offline PWA & Sync */}
            <Card hoverable>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-teal-50 text-teal-700">
                    <WifiOff className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle>Offline-First Engine</CardTitle>
                    <CardDescription>IndexedDB sync queue & conflict safety</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  Teachers and field staff can take attendance, draft marks, and record observations with zero internet.
                </p>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-600">
                  <li>Client IndexedDB store (<code>TGG_SchoolOS_OfflineDB</code>)</li>
                  <li>Automatic background sync when connection recovers</li>
                  <li>Deterministic conflict detection prevents data loss</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Architecture Layer Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Enterprise Layered Architecture</CardTitle>
              <CardDescription>Scalable decoupled stack designed for Web, PWA, iOS, and Android</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Layer 1</span>
                    <Badge variant="emerald" size="sm">Client Tier</Badge>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-900 mb-1">React SPA + PWA + Mobile</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Tailwind CSS v4 design system, IndexedDB offline cache, Service Workers, installable manifest, responsive mobile navigation.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">Layer 2</span>
                    <Badge variant="blue" size="sm">API & Gateway</Badge>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-900 mb-1">Node.js Express Engine</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Rate limiting, CSRF protection, tenant context derivation, RBAC middleware, Gemini AI proxy, and validation.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/40">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-purple-800 uppercase tracking-wider">Layer 3</span>
                    <Badge variant="purple" size="sm">Data & Ledger</Badge>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-900 mb-1">PostgreSQL + Drizzle</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Relational schema with primary/foreign keys, unique constraints, compound indexes, soft deletes, and immutable ledgers.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Layer 4</span>
                    <Badge variant="amber" size="sm">Compliance & AI</Badge>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-900 mb-1">Audit Ledger & AI Core</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Append-only security audit trail, diff recorder, and role-authorized Gemini intelligence pipelines.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: DATABASE SCHEMA INSPECTOR */}
      {activeTab === 'database' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Table List Sidebar */}
          <div className="lg:col-span-1 space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2">
              Relational Tables ({DATABASE_SCHEMA.length})
            </h4>
            <div className="space-y-1">
              {DATABASE_SCHEMA.map((table) => {
                const isSelected = table.tableName === selectedSchemaTable;
                return (
                  <button
                    key={table.tableName}
                    onClick={() => setSelectedSchemaTable(table.tableName)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <span className="font-mono">{table.tableName}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {table.columns.length} cols
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table Details */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="font-mono text-emerald-700">{currentTable.tableName}</CardTitle>
                    <Badge variant="slate" size="sm">{currentTable.category}</Badge>
                  </div>
                  <CardDescription className="mt-1">{currentTable.description}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-2.5 px-4">Column Name</th>
                        <th className="py-2.5 px-4">Data Type</th>
                        <th className="py-2.5 px-4">Attributes</th>
                        <th className="py-2.5 px-4">Default / Reference</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {currentTable.columns.map((col) => (
                        <tr key={col.name} className="hover:bg-slate-50/60 font-mono">
                          <td className="py-2.5 px-4 font-semibold text-slate-900">
                            {col.name}
                            {col.isPrimary && <span className="ml-1.5 text-[10px] text-amber-600 font-bold">[PK]</span>}
                          </td>
                          <td className="py-2.5 px-4 text-emerald-700">{col.type}</td>
                          <td className="py-2.5 px-4 text-slate-600 font-sans">
                            <div className="flex gap-1 flex-wrap">
                              {col.isPrimary && <Badge variant="amber" size="sm">Primary Key</Badge>}
                              {col.isUnique && <Badge variant="purple" size="sm">Unique</Badge>}
                              {col.index && <Badge variant="blue" size="sm">Indexed</Badge>}
                              {col.isNullable === false && <Badge variant="rose" size="sm">NOT NULL</Badge>}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-500">
                            {col.references ? (
                              <span className="text-indigo-600 font-semibold">→ {col.references}</span>
                            ) : col.defaultValue ? (
                              <code>{col.defaultValue}</code>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: RBAC & SCOPING MATRIX */}
      {activeTab === 'rbac' && (
        <Card>
          <CardHeader>
            <CardTitle>Fine-Grained Permission Catalog</CardTitle>
            <CardDescription>
              Each system module evaluates authorization using Module, Resource, Action, and Scope parameters.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-3 px-4">Module</th>
                    <th className="py-3 px-4">Protected Resource</th>
                    <th className="py-3 px-4">Allowed Actions</th>
                    <th className="py-3 px-4">Supported Scopes</th>
                    <th className="py-3 px-4">Module Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SYSTEM_PERMISSIONS_CATALOG.map((perm) => (
                    <tr key={perm.resource} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-emerald-800 uppercase tracking-wider text-[11px]">
                        {perm.module}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {perm.resource}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          {perm.actions.map((act) => (
                            <span key={act} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                              {act}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          {perm.supportedScopes.map((scope) => (
                            <Badge key={scope} variant="teal" size="sm">
                              {scope}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs">
                        {perm.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: ENTERPRISE SECURITY MATRIX */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Mandatory Security Controls</CardTitle>
              <CardDescription>Engineered to mitigate OWASP Top 10 and enterprise threats</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {[
                { title: 'Server-Side Authorization', desc: 'Zero trust given to client state; role/scope evaluated on every API request.' },
                { title: 'Tenant Boundary Isolation', desc: 'Queries strictly scoped by authenticated organization_id and campus_id.' },
                { title: 'SQL Injection Immunity', desc: 'Parameterized query execution and ORM type safety across all queries.' },
                { title: 'Immutable Financial & Audit Trail', desc: 'No row mutation for financial ledger; adjustments recorded via new entries.' },
                { title: 'Brute-Force & Lockout Defense', desc: 'Automated lockout after 5 failed login attempts with exponential backoff.' },
                { title: '2FA & Hardware Key Support', desc: 'Time-based OTP verification mandatory for administrative & financial roles.' },
              ].map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold text-slate-900">{item.title}</h5>
                    <p className="text-slate-600 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Compliance & Audit Specs</CardTitle>
              <CardDescription>Complete audit record format definition</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-950 text-emerald-400 p-4 rounded-xl font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
                <pre>{`// Immutable Audit Record Structure
{
  "id": "aud_1724059200_a8f9",
  "organization_id": "org_the_great_garden",
  "campus_id": "campus_tgg_main",
  "actor_id": "usr_teacher_01",
  "actor_role": "teacher",
  "action": "ATTENDANCE_MARKED",
  "entity_type": "Attendance",
  "entity_id": "att_sec10a_2026_08_19",
  "timestamp": "2026-08-19T08:15:22.000Z",
  "ip_address": "192.168.1.140",
  "device_type": "Tablet",
  "previous_state": null,
  "new_state": { "present": 28, "absent": 1 },
  "status": "SUCCESS"
}`}</pre>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: IMPLEMENTATION ROADMAP */}
      {activeTab === 'roadmap' && (
        <Card>
          <CardHeader>
            <CardTitle>Implementation Execution Roadmap</CardTitle>
            <CardDescription>Modular build sequence for The Great Garden School OS</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              {
                phase: 'Phase 1 (Current)',
                title: 'Foundational Architecture, Design System & Multi-Tenant Engine',
                status: 'Completed',
                points: ['22-Role RBAC Model', 'PostgreSQL Schema Design', 'Design System & Shell', 'IndexedDB Offline PWA Core', 'Immutable Audit Logger'],
              },
              {
                phase: 'Phase 2',
                title: 'Academic Core & Teacher Classroom Suite',
                status: 'Ready for Next Step',
                points: ['Live Student Enrollment & Profiles', 'Offline Attendance Marking & Conflict Resolution', 'Curriculum & Lesson Planning', 'Grading & Report Card Engine'],
              },
              {
                phase: 'Phase 3',
                title: 'Financial Ledger, Invoicing & Payroll Suite',
                status: 'Planned',
                points: ['Auditable Fee Structures', 'Stripe / Bank Reconciliation', 'Staff Payroll Engine & Payslips', 'Multi-Campus Revenue Analytics'],
              },
              {
                phase: 'Phase 4',
                title: 'Campus Operations, Fleet GPS, Health & AI Assistant',
                status: 'Planned',
                points: ['Bus Route GPS Telemetry', 'Clinic Medical Records', 'Library Catalog & Barcode Scanner', 'Server-Side Gemini AI Educational Intelligence'],
              },
            ].map((p, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">{p.phase}</span>
                    <h4 className="text-sm font-semibold text-slate-900">{p.title}</h4>
                  </div>
                  <Badge variant={p.status === 'Completed' ? 'emerald' : p.status === 'Ready for Next Step' ? 'blue' : 'slate'} size="sm">
                    {p.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mt-3">
                  {p.points.map((pt, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
