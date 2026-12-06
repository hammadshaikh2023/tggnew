import React, { useState } from 'react';
import {
  Users2,
  Search,
  Filter,
  Shield,
  Lock,
  Unlock,
  Key,
  Mail,
  Building2,
  CheckCircle2,
  UserX,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Avatar } from '../../ui/Avatar';
import { RoleType } from '../../../types/auth';

interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  role: RoleType;
  schoolName: string;
  campusName: string;
  is2FAEnabled: boolean;
  isLocked: boolean;
  lastLogin: string;
}

const SEED_SAAS_USERS: UserRecord[] = [
  {
    id: 'u_1',
    fullName: 'Alexander Wright',
    email: 'director@thegreatgarden.edu',
    role: 'super_admin',
    schoolName: 'The Great Garden (HQ)',
    campusName: 'Main Campus',
    is2FAEnabled: true,
    isLocked: false,
    lastLogin: 'Active now',
  },
  {
    id: 'u_2',
    fullName: 'Victoria Sterling',
    email: 'admin.main@thegreatgarden.edu',
    role: 'school_admin',
    schoolName: 'The Great Garden',
    campusName: 'Main Campus',
    is2FAEnabled: true,
    isLocked: false,
    lastLogin: '10 mins ago',
  },
  {
    id: 'u_3',
    fullName: 'Dr. Evelyn Hawthorne, Ph.D.',
    email: 'principal@thegreatgarden.edu',
    role: 'principal',
    schoolName: 'The Great Garden',
    campusName: 'Main Campus',
    is2FAEnabled: true,
    isLocked: false,
    lastLogin: '2 hours ago',
  },
  {
    id: 'u_4',
    fullName: 'Sarah Jenkins, M.Sc.',
    email: 'sarah.jenkins@thegreatgarden.edu',
    role: 'teacher',
    schoolName: 'The Great Garden',
    campusName: 'Main Campus',
    is2FAEnabled: false,
    isLocked: false,
    lastLogin: 'Yesterday',
  },
  {
    id: 'u_5',
    fullName: 'Dr. Robert Lawrence',
    email: 'robert.lawrence@gmail.com',
    role: 'parent',
    schoolName: 'The Great Garden',
    campusName: 'Main Campus',
    is2FAEnabled: false,
    isLocked: false,
    lastLogin: '3 days ago',
  },
  {
    id: 'u_6',
    fullName: 'Lucas Lawrence',
    email: 'lucas.lawrence@student.thegreatgarden.edu',
    role: 'student',
    schoolName: 'The Great Garden',
    campusName: 'Main Campus',
    is2FAEnabled: false,
    isLocked: false,
    lastLogin: '4 days ago',
  },
  {
    id: 'u_7',
    fullName: 'Dr. Arthur Sterling',
    email: 'dean@oakwoodprep.org',
    role: 'school_admin',
    schoolName: 'Oakwood International Academy',
    campusName: 'Beacon Hill',
    is2FAEnabled: true,
    isLocked: false,
    lastLogin: '18 mins ago',
  },
  {
    id: 'u_8',
    fullName: 'Father Thomas Kelly',
    email: 'headmaster@stjudegrammar.co.uk',
    role: 'school_admin',
    schoolName: 'St. Jude Grammar School',
    campusName: 'Kensington',
    is2FAEnabled: false,
    isLocked: false,
    lastLogin: '1 hour ago',
  },
  {
    id: 'u_9',
    fullName: 'David Miller',
    email: 'david.miller@stjudegrammar.co.uk',
    role: 'accountant',
    schoolName: 'St. Jude Grammar School',
    campusName: 'Kensington',
    is2FAEnabled: false,
    isLocked: true,
    lastLogin: 'Locked by Admin',
  },
];

interface UsersManagementViewProps {
  initialRoleFilter?: string;
}

export const UsersManagementView: React.FC<UsersManagementViewProps> = ({ initialRoleFilter = 'all' }) => {
  const [users, setUsers] = useState<UserRecord[]>(SEED_SAAS_USERS);
  const [roleFilter, setRoleFilter] = useState<string>(initialRoleFilter);
  const [searchTerm, setSearchTerm] = useState('');

  const toggleLock = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, isLocked: !u.isLocked } : u))
    );
  };

  const filteredUsers = users.filter((u) => {
    let matchesRole = true;
    if (roleFilter === 'school-admins') matchesRole = u.role === 'school_admin';
    else if (roleFilter === 'principals') matchesRole = u.role === 'principal' || u.role === 'vice_principal';
    else if (roleFilter === 'teachers') matchesRole = u.role === 'teacher';
    else if (roleFilter === 'parents') matchesRole = u.role === 'parent';
    else if (roleFilter === 'students') matchesRole = u.role === 'student';
    else if (roleFilter === 'staff') matchesRole = ['accountant', 'hr_payroll_officer', 'librarian', 'transport_manager'].includes(u.role);

    const matchesSearch =
      searchTerm === '' ||
      u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.schoolName.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users2 className="w-6 h-6 text-emerald-600" />
            Global Platform Users
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Cross-tenant user directory, security lock controls, and two-factor authentication states
          </p>
        </div>
      </div>

      {/* Filter and Search */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              {[
                { id: 'all', label: 'All Users' },
                { id: 'school-admins', label: 'School Admins' },
                { id: 'principals', label: 'Principals' },
                { id: 'teachers', label: 'Teachers' },
                { id: 'parents', label: 'Parents' },
                { id: 'students', label: 'Students' },
                { id: 'staff', label: 'Operations Staff' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setRoleFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    roleFilter === tab.id
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-72">
              <Input
                placeholder="Search user name, email, school..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">School & Campus</th>
                  <th className="py-3 px-4 text-center">2FA Active</th>
                  <th className="py-3 px-4 text-center">Account Status</th>
                  <th className="py-3 px-4">Last Activity</th>
                  <th className="py-3 px-4 text-right">Security Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={user.fullName} size="sm" />
                        <div>
                          <p className="font-bold text-slate-900">{user.fullName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="blue" size="sm" className="capitalize">
                        {user.role.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <p className="font-medium">{user.schoolName}</p>
                      <p className="text-[11px] text-slate-400">{user.campusName}</p>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {user.is2FAEnabled ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold text-[10px]">
                          <Shield className="w-3 h-3 text-emerald-600" /> 2FA ON
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Disabled</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {user.isLocked ? (
                        <Badge variant="rose" size="sm">LOCKED</Badge>
                      ) : (
                        <Badge variant="emerald" size="sm">ACTIVE</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                      {user.lastLogin}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant={user.isLocked ? 'primary' : 'outline'}
                        size="xs"
                        onClick={() => toggleLock(user.id)}
                        leftIcon={user.isLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      >
                        {user.isLocked ? 'Unlock Account' : 'Lock User'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
