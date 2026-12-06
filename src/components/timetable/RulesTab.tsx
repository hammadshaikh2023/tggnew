import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, Info, Sliders, CheckCircle2 } from 'lucide-react';
import { TimetableRuleModel } from '../../types/timetable';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface RulesTabProps {
  rules: TimetableRuleModel[];
  onUpdateRule: (id: string, updates: Partial<TimetableRuleModel>) => void;
}

export const RulesTab: React.FC<RulesTabProps> = ({ rules, onUpdateRule }) => {
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [paramState, setParamState] = useState<Record<string, any>>({});

  const handleToggleActive = (rule: TimetableRuleModel) => {
    onUpdateRule(rule.id, { isActive: !rule.isActive });
  };

  const handleSeverityChange = (ruleId: string, severity: 'error' | 'warning' | 'info') => {
    onUpdateRule(ruleId, { severity });
  };

  const handleSaveParams = (ruleId: string) => {
    onUpdateRule(ruleId, { parameters: paramState[ruleId] });
    setEditingRuleId(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Institutional Scheduling Rules & Collision Policies
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Define mandatory hard constraints (blocking errors) and advisory soft constraints (warnings).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            {rules.filter((r) => r.isActive).length} Active Rules
          </Badge>
        </div>
      </div>

      {/* Rules list */}
      <div className="space-y-3">
        {rules.map((rule) => {
          const isHard = rule.severity === 'error';
          const isWarning = rule.severity === 'warning';
          const isEditing = editingRuleId === rule.id;

          return (
            <div
              key={rule.id}
              className={`p-5 rounded-2xl border transition-all ${
                rule.isActive
                  ? 'bg-white border-slate-200 shadow-xs'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      type="checkbox"
                      checked={rule.isActive}
                      onChange={() => handleToggleActive(rule)}
                      className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 cursor-pointer"
                    />
                    <h3 className="font-bold text-sm text-slate-900">{rule.name}</h3>
                    <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                      {rule.code}
                    </span>
                    <Badge
                      variant={isHard ? 'rose' : isWarning ? 'amber' : 'slate'}
                      size="xs"
                      className="uppercase font-bold tracking-wider"
                    >
                      {rule.severity === 'error'
                        ? 'Hard Constraint (Blocking)'
                        : rule.severity === 'warning'
                        ? 'Soft Constraint (Warning)'
                        : 'Advisory (Info)'}
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{rule.description}</p>
                </div>

                {/* Severity & Parameter Controls */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => handleSeverityChange(rule.id, 'error')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        rule.severity === 'error'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Error
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeverityChange(rule.id, 'warning')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        rule.severity === 'warning'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Warning
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeverityChange(rule.id, 'info')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        rule.severity === 'info'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Info
                    </button>
                  </div>

                  {rule.parameters && Object.keys(rule.parameters).length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingRuleId(isEditing ? null : rule.id);
                        setParamState({ ...paramState, [rule.id]: { ...rule.parameters } });
                      }}
                      leftIcon={<Sliders className="w-3.5 h-3.5" />}
                    >
                      {isEditing ? 'Close Config' : 'Params'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Parameter Editor Drawer if open */}
              {isEditing && rule.parameters && (
                <div className="mt-4 pt-4 border-t border-slate-100 bg-slate-50 p-4 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-800">Rule Threshold Parameters:</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(rule.parameters).map(([key, val]) => (
                      <div key={key}>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1 capitalize">
                          {key.replace(/([A-Z])/g, ' $1')}
                        </label>
                        <input
                          type="number"
                          value={paramState[rule.id]?.[key] ?? val}
                          onChange={(e) =>
                            setParamState({
                              ...paramState,
                              [rule.id]: {
                                ...paramState[rule.id],
                                [key]: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleSaveParams(rule.id)}
                    >
                      Save Parameters
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
