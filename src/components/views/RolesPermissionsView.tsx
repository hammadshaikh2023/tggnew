import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Search,
  Plus,
  Copy,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Save,
  CheckSquare,
  Square,
  Lock,
  ChevronDown,
  ChevronRight,
  Filter,
  Users2,
  Sparkles,
  Info,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { RoleBadge } from '../ui/RoleBadge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import {
  rolePermissionService,
  PERMISSION_GROUPS_CATALOG,
  ALL_ACTION_TYPES,
  ALL_SCOPES,
  PermissionGroupMeta,
} from '../../services/auth/rolePermissionService';
import { authService } from '../../services/auth/authService';
import {
  RoleDefinition,
  RoleType,
  PermissionRule,
  PermissionResourceGroup,
  PermissionAction,
  PermissionScope,
} from '../../types/auth';

interface RolesPermissionsViewProps {
  onSelectRole?: (role: RoleType) => void;
}

export const RolesPermissionsView: React.FC<RolesPermissionsViewProps> = ({ onSelectRole }) => {
  const [roles, setRoles] = useState<RoleDefinition[]>(rolePermissionService.getAllRoles());
  const [selectedRoleId, setSelectedRoleId] = useState<string>('role_school_admin');
  const [roleSearch, setRoleSearch] = useState('');
  const [permissionSearch, setPermissionSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // Working permissions for currently edited role (supports dirty state & cancellation)
  const [workingPermissions, setWorkingPermissions] = useState<PermissionRule[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRoleCategory, setNewRoleCategory] = useState<RoleDefinition['category']>('Custom');
  const [cloneSourceRoleId, setCloneSourceRoleId] = useState<string>('role_teacher');

  const currentRole = roles.find((r) => r.id === selectedRoleId) || roles[0];

  // Sync working permissions when selecting a role
  useEffect(() => {
    if (currentRole) {
      setWorkingPermissions(JSON.parse(JSON.stringify(currentRole.permissions)));
      setIsDirty(false);
    }
  }, [selectedRoleId]);

  // Subscribe to service updates
  useEffect(() => {
    const unsub = rolePermissionService.subscribe(() => {
      setRoles([...rolePermissionService.getAllRoles()]);
    });
    return unsub;
  }, []);

  // Filtered roles
  const filteredRoles = roles.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(roleSearch.toLowerCase()) ||
      r.description.toLowerCase().includes(roleSearch.toLowerCase()) ||
      r.category.toLowerCase().includes(roleSearch.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Filtered permission groups
  const filteredGroups = PERMISSION_GROUPS_CATALOG.filter((group) => {
    if (!permissionSearch) return true;
    const q = permissionSearch.toLowerCase();
    return (
      group.label.toLowerCase().includes(q) ||
      group.description.toLowerCase().includes(q) ||
      group.actions.some((a) => a.toLowerCase().includes(q))
    );
  });

  // Helper to check if a specific action is granted in working permissions
  const hasAction = (groupKey: PermissionResourceGroup, action: PermissionAction): boolean => {
    return workingPermissions.some((p) => p.module === groupKey && (p.action === action || p.action === 'manage'));
  };

  // Get current scope for a group action
  const getActionScope = (groupKey: PermissionResourceGroup, action: PermissionAction): PermissionScope => {
    const rule = workingPermissions.find((p) => p.module === groupKey && (p.action === action || p.action === 'manage'));
    return rule?.scope || 'campus';
  };

  // Toggle single action
  const handleToggleAction = (groupKey: PermissionResourceGroup, action: PermissionAction, defaultScope: PermissionScope) => {
    let updated: PermissionRule[];
    const exists = hasAction(groupKey, action);

    if (exists) {
      // Remove rule
      updated = workingPermissions.filter((p) => !(p.module === groupKey && (p.action === action || p.action === 'manage')));
    } else {
      // Add rule
      const newRule: PermissionRule = {
        id: `perm_${groupKey}_${action}_${Date.now()}`,
        module: groupKey,
        resource: groupKey,
        action,
        scope: defaultScope,
      };
      updated = [...workingPermissions, newRule];
    }

    setWorkingPermissions(updated);
    setIsDirty(true);
  };

  // Change scope for an entire group or specific action
  const handleChangeGroupScope = (groupKey: PermissionResourceGroup, newScope: PermissionScope) => {
    const updated = workingPermissions.map((p) => {
      if (p.module === groupKey) {
        return { ...p, scope: newScope };
      }
      return p;
    });
    setWorkingPermissions(updated);
    setIsDirty(true);
  };

  // Module-level toggle (Enable all or disable all for group)
  const handleToggleModule = (group: PermissionGroupMeta) => {
    const allEnabled = group.actions.every((act) => hasAction(group.key, act));
    let updated: PermissionRule[];

    if (allEnabled) {
      // Disable all in group
      updated = workingPermissions.filter((p) => p.module !== group.key);
    } else {
      // Enable all actions in group
      const existingOther = workingPermissions.filter((p) => p.module !== group.key);
      const newRules: PermissionRule[] = group.actions.map((act) => ({
        id: `perm_${group.key}_${act}_${group.defaultScope}`,
        module: group.key,
        resource: group.key,
        action: act,
        scope: group.defaultScope,
      }));
      updated = [...existingOther, ...newRules];
    }

    setWorkingPermissions(updated);
    setIsDirty(true);
  };

  // Select all permissions across entire school OS
  const handleSelectAll = () => {
    const allRules: PermissionRule[] = [];
    PERMISSION_GROUPS_CATALOG.forEach((group) => {
      group.actions.forEach((act) => {
        allRules.push({
          id: `perm_${group.key}_${act}_${group.defaultScope}`,
          module: group.key,
          resource: group.key,
          action: act,
          scope: group.defaultScope,
        });
      });
    });
    setWorkingPermissions(allRules);
    setIsDirty(true);
  };

  // Deselect all
  const handleDeselectAll = () => {
    setWorkingPermissions([]);
    setIsDirty(true);
  };

  // Save changes
  const handleSaveChanges = () => {
    const session = authService.getSession();
    rolePermissionService.updateRolePermissions(currentRole.id, workingPermissions, session);
    setIsDirty(false);
    setSaveMessage(`Successfully updated ${workingPermissions.length} permissions for ${currentRole.name}.`);
    setTimeout(() => setSaveMessage(null), 3000);
  };

  // Revert changes
  const handleCancelChanges = () => {
    if (currentRole) {
      setWorkingPermissions(JSON.parse(JSON.stringify(currentRole.permissions)));
      setIsDirty(false);
    }
  };

  // Create custom role
  const handleCreateRole = () => {
    if (!newRoleName.trim()) return;
    const session = authService.getSession();
    const created = rolePermissionService.createCustomRole(
      {
        name: newRoleName.trim(),
        description: newRoleDesc.trim() || 'Custom institutional role with specific access privileges',
        category: newRoleCategory,
      },
      session
    );
    setIsCreateModalOpen(false);
    setNewRoleName('');
    setNewRoleDesc('');
    setSelectedRoleId(created.id);
  };

  // Clone role
  const handleCloneRole = () => {
    if (!newRoleName.trim()) return;
    const session = authService.getSession();
    const cloned = rolePermissionService.cloneRole(cloneSourceRoleId, newRoleName.trim(), session);
    if (cloned) {
      setIsCloneModalOpen(false);
      setNewRoleName('');
      setSelectedRoleId(cloned.id);
    }
  };

  // Delete custom role
  const handleDeleteRole = (roleId: string, roleName: string) => {
    if (confirm(`Are you sure you want to permanently delete custom role "${roleName}"?`)) {
      const session = authService.getSession();
      rolePermissionService.deleteCustomRole(roleId, session);
      setSelectedRoleId('role_school_admin');
    }
  };

  const categories = ['All', 'Executive', 'Academic', 'Administrative', 'Operations', 'Specialist', 'Stakeholder', 'Custom'];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
              Advanced Roles & Permissions Matrix
            </h1>
            <Badge variant="emerald" size="sm">21 Standard Roles + Custom</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Enterprise RBAC enforcing 21 resource domains, 14 granular actions, and 9 institutional scope tiers with real-time multi-layer guard.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCloneSourceRoleId(selectedRoleId);
              setNewRoleName(`${currentRole.name} (Copy)`);
              setIsCloneModalOpen(true);
            }}
            leftIcon={<Copy className="w-3.5 h-3.5" />}
          >
            Clone Role
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Add Custom Role
          </Button>
        </div>
      </div>

      {saveMessage && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {saveMessage}
        </div>
      )}

      {/* Main 2-Column Interface: Left = Roles List, Right = Permission Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: ROLES DIRECTORY (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Institutional Roles ({filteredRoles.length})</CardTitle>
              <CardDescription className="text-xs">Select a role to inspect or modify access permissions</CardDescription>

              {/* Search Roles */}
              <div className="pt-2">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    placeholder="Search roles..."
                    className="w-full text-xs bg-transparent outline-none text-slate-800"
                  />
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex gap-1 overflow-x-auto pt-2 pb-1 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="p-2 space-y-1 max-h-[700px] overflow-y-auto">
              {filteredRoles.map((role) => {
                const isSelected = selectedRoleId === role.id;
                return (
                  <div
                    key={role.id}
                    onClick={() => {
                      if (isDirty) {
                        if (!confirm('You have unsaved changes. Switch role without saving?')) {
                          return;
                        }
                      }
                      setSelectedRoleId(role.id);
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer relative ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-xs ring-1 ring-emerald-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{role.name}</span>
                        {role.isSystem ? (
                          <Badge variant="slate" size="xs">Built-in</Badge>
                        ) : (
                          <Badge variant="purple" size="xs">Custom</Badge>
                        )}
                      </div>
                      <Badge variant={role.badgeVariant} size="sm">
                        {role.category}
                      </Badge>
                    </div>

                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{role.description}</p>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100/80 text-[10px] text-slate-400">
                      <span>{role.permissions.length} active permissions</span>
                      <div className="flex items-center gap-2">
                        {role.userCount !== undefined && <span>{role.userCount} assigned users</span>}
                        {!role.isSystem && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRole(role.id, role.name);
                            }}
                            className="text-rose-500 hover:text-rose-700 p-0.5"
                            title="Delete custom role"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: PERMISSION MATRIX (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Header Card for Selected Role */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-slate-900">{currentRole.name}</h2>
                    <RoleBadge role={currentRole.code as RoleType} size="sm" />
                    {isDirty && (
                      <Badge variant="amber" size="sm" className="animate-pulse">
                        Unsaved Changes
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{currentRole.description}</p>
                </div>

                {/* Save & Reset Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {isDirty && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancelChanges}
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    variant={isDirty ? 'primary' : 'outline'}
                    size="sm"
                    onClick={handleSaveChanges}
                    disabled={!isDirty}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save Permissions
                  </Button>

                  {onSelectRole && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectRole(currentRole.code as RoleType)}
                    >
                      Test Role Live
                    </Button>
                  )}
                </div>
              </div>

              {/* Stats & Matrix Toolbar */}
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 mt-2">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={permissionSearch}
                    onChange={(e) => setPermissionSearch(e.target.value)}
                    placeholder="Search 21 resource groups..."
                    className="w-full text-xs bg-transparent outline-none text-slate-800"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAll}
                    className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    onClick={handleDeselectAll}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 cursor-pointer"
                  >
                    Deselect All
                  </button>
                  <div className="h-4 w-px bg-slate-200 mx-1" />
                  <span className="text-xs font-mono font-bold text-slate-700">
                    {workingPermissions.length} Active Rules
                  </span>
                </div>
              </div>
            </CardHeader>

            {/* Permission Resource Groups Matrix */}
            <CardContent className="p-0 divide-y divide-slate-100 max-h-[650px] overflow-y-auto">
              {filteredGroups.map((group) => {
                const isGroupFullyEnabled = group.actions.every((act) => hasAction(group.key, act));
                const isGroupPartiallyEnabled = group.actions.some((act) => hasAction(group.key, act));
                const currentScope = getActionScope(group.key, group.actions[0]);

                return (
                  <div key={group.key} className="p-4 hover:bg-slate-50/50 transition-colors space-y-3">
                    {/* Resource Group Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleToggleModule(group)}
                          className="text-slate-700 hover:text-emerald-600 cursor-pointer p-0.5"
                          title="Toggle all permissions in this module"
                        >
                          {isGroupFullyEnabled ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : isGroupPartiallyEnabled ? (
                            <div className="w-4 h-4 rounded bg-emerald-100 border border-emerald-600 flex items-center justify-center">
                              <div className="w-2 h-2 bg-emerald-600 rounded-xs" />
                            </div>
                          ) : (
                            <Square className="w-4 h-4 text-slate-300" />
                          )}
                        </button>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{group.label}</span>
                            <span className="text-[10px] font-mono text-slate-400 uppercase">
                              ({group.key})
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1">{group.description}</p>
                        </div>
                      </div>

                      {/* Scope Selector for Group */}
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-medium text-slate-400">Scope:</span>
                        <select
                          value={currentScope}
                          onChange={(e) => handleChangeGroupScope(group.key, e.target.value as PermissionScope)}
                          className="bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 py-1 px-2 outline-none focus:border-emerald-500"
                        >
                          {group.allowedScopes.map((scopeKey) => {
                            const scopeLabel = ALL_SCOPES.find((s) => s.key === scopeKey)?.label || scopeKey;
                            return (
                              <option key={scopeKey} value={scopeKey}>
                                {scopeLabel}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    {/* Action Checkboxes */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 pt-1 pl-7">
                      {group.actions.map((action) => {
                        const granted = hasAction(group.key, action);
                        const actionLabel = ALL_ACTION_TYPES.find((a) => a.key === action)?.label || action;

                        return (
                          <label
                            key={action}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer select-none transition-all ${
                              granted
                                ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-bold shadow-2xs'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={granted}
                              onChange={() => handleToggleAction(group.key, action, group.defaultScope)}
                              className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            />
                            <span className="capitalize">{actionLabel}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Custom Role Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Custom Institutional Role"
        description="Establish custom access rules for specialized school appointments and delegated roles."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateRole}>
              Create Role
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Role Title"
            placeholder="e.g. Department Head - STEM & Robotics"
            required
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
          />
          <Input
            label="Description & Responsibilities"
            placeholder="Oversees science lab equipment, curriculum alignment, and grade 11 faculty"
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
          />
          <Select
            label="Role Classification Category"
            value={newRoleCategory}
            onChange={(e) => setNewRoleCategory(e.target.value as RoleDefinition['category'])}
            options={[
              { value: 'Academic', label: 'Academic & Curriculum' },
              { value: 'Administrative', label: 'Administrative & Front Desk' },
              { value: 'Operations', label: 'Operations & Facilities' },
              { value: 'Specialist', label: 'Specialist & Student Welfare' },
              { value: 'Custom', label: 'Custom Stakeholder' },
            ]}
          />
        </div>
      </Modal>

      {/* Clone Role Modal */}
      <Modal
        isOpen={isCloneModalOpen}
        onClose={() => setIsCloneModalOpen(false)}
        title="Clone Role Permissions"
        description="Duplicate an existing role's full permission matrix to create a modified derivative role."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsCloneModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCloneRole}>
              Clone & Create
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Base Role Template"
            value={cloneSourceRoleId}
            onChange={(e) => setCloneSourceRoleId(e.target.value)}
            options={roles.map((r) => ({ value: r.id, label: `${r.name} (${r.category})` }))}
          />
          <Input
            label="New Cloned Role Name"
            placeholder="e.g. Senior Teacher & Grade Leader"
            required
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};
