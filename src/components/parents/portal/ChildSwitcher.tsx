import React, { useState } from 'react';
import { ChevronDown, GraduationCap, Check, Users } from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { Badge } from '../../ui/Badge';

interface ChildSwitcherProps {
  childrenList: StudentSummaryForParent[];
  selectedChildId: string;
  onSelectChild: (studentId: string) => void;
}

export const ChildSwitcher: React.FC<ChildSwitcherProps> = ({
  childrenList,
  selectedChildId,
  onSelectChild,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const selectedChild =
    childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  if (!selectedChild) return null;

  return (
    <div className="relative">
      {/* Selected Child Pill / Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-2.5 bg-emerald-900/90 text-white rounded-2xl border border-emerald-700/50 shadow-md hover:bg-emerald-800 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white font-black flex items-center justify-center text-xs shrink-0 shadow-xs ring-2 ring-emerald-400/30">
            {selectedChild.avatarUrl ? (
              <img
                src={selectedChild.avatarUrl}
                alt={selectedChild.fullName}
                className="w-full h-full rounded-xl object-cover"
              />
            ) : (
              `${selectedChild.firstName[0]}${selectedChild.lastName[0]}`
            )}
          </div>

          <div className="text-left truncate">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs text-white truncate">
                {selectedChild.fullName}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-700 text-emerald-100 font-semibold shrink-0">
                {selectedChild.gradeLevel}
              </span>
            </div>
            <p className="text-[10px] text-emerald-200 truncate">
              {selectedChild.classSectionName} • Adm: {selectedChild.admissionNumber}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {childrenList.length > 1 && (
            <span className="text-[10px] bg-emerald-950/60 text-emerald-300 px-1.5 py-0.5 rounded-full font-bold">
              {childrenList.length} Sibling Profiles
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-emerald-300 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {/* Sibling Switcher Dropdown */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 space-y-1 animate-in fade-in zoom-in-95">
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Select Enrolled Child
            </div>
            {childrenList.map((child) => {
              const isSelected = child.id === selectedChild.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => {
                    onSelectChild(child.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-950 font-bold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {child.firstName[0]}
                    </div>
                    <div className="truncate">
                      <p className="text-xs truncate">{child.fullName}</p>
                      <p className="text-[10px] text-slate-400">
                        {child.gradeLevel} • {child.classSectionName}
                      </p>
                    </div>
                  </div>

                  {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
