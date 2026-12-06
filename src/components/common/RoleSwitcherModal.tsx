import React, { useState } from 'react';
import { Search, ShieldAlert, Check } from 'lucide-react';
import { RoleType } from '../../types/auth';
import { SYSTEM_ROLES } from '../../config/roles.config';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';

interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: RoleType;
  onSelectRole: (role: RoleType) => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  onSelectRole,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Executive', 'Academic', 'Administrative', 'Operations', 'Specialist', 'Stakeholder'];

  const allRoles = Object.values(SYSTEM_ROLES);

  const filteredRoles = allRoles.filter((r) => {
    const matchesCat = selectedCategory === 'All' || r.category === selectedCategory;
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.code.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Multi-Role Switcher & Context Simulator"
      description="The Great Garden School OS enforces strict server-side RBAC across 22 roles. Select any role below to verify authorized access controls."
      size="xl"
    >
      {/* Category Pills & Search */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search roles by title, code, or responsibilities..."
            className="w-full text-xs bg-transparent outline-hidden text-slate-800 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer',
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Role Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[50vh] overflow-y-auto pr-1">
        {filteredRoles.map((roleDef) => {
          const isSelected = currentRole === roleDef.code;
          return (
            <div
              key={roleDef.code}
              onClick={() => {
                onSelectRole(roleDef.code);
                onClose();
              }}
              className={cn(
                'p-3.5 rounded-xl border transition-all cursor-pointer text-left flex flex-col justify-between',
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-500/20'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 bg-white'
              )}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-900">{roleDef.name}</span>
                    <Badge variant={roleDef.badgeVariant} size="sm">
                      {roleDef.category}
                    </Badge>
                  </div>
                  {isSelected && (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                  {roleDef.description}
                </p>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <code>code: {roleDef.code}</code>
                <span>{roleDef.isSystem ? 'System Core' : 'Custom'}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong>Security Note:</strong> In production, role tokens and permissions are authenticated server-side with zero trust given to client state.
        </p>
      </div>
    </Modal>
  );
};
