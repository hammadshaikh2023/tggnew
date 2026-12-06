import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Search,
  Briefcase,
  Building,
  Mail,
  Phone,
  Globe,
  Award,
  Filter,
  UserCheck,
  Edit2,
  Plus,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { AlumniProfile } from '../../types/studentOfficialRecords';
import { studentLifecycleTransitionService } from '../../services/students/studentLifecycleTransitionService';
import { authService } from '../../services/auth/authService';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';

export const AlumniDirectoryTab: React.FC = () => {
  const [alumniList, setAlumniList] = useState<AlumniProfile[]>([]);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [selectedAlumni, setSelectedAlumni] = useState<AlumniProfile | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Edit form state
  const [higherEdInst, setHigherEdInst] = useState('');
  const [higherEdDegree, setHigherEdDegree] = useState('');
  const [higherEdMajor, setHigherEdMajor] = useState('');
  const [empOrg, setEmpOrg] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [empIndustry, setEmpIndustry] = useState('');

  const reload = () => {
    const list = studentLifecycleTransitionService.getAlumniProfiles({
      graduationYear: yearFilter !== 'all' ? parseInt(yearFilter, 10) : undefined,
      search: search.trim() || undefined,
    });
    setAlumniList(list);
  };

  useEffect(() => {
    reload();
    const unsub = studentLifecycleTransitionService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [search, yearFilter]);

  const handleOpenEdit = (alumni: AlumniProfile) => {
    setSelectedAlumni(alumni);
    const firstEdu = alumni.higherEducation?.[0];
    setHigherEdInst(firstEdu?.institution || '');
    setHigherEdDegree(firstEdu?.degree || '');
    setHigherEdMajor(firstEdu?.major || '');
    setEmpOrg(alumni.currentEmployment?.organization || '');
    setEmpRole(alumni.currentEmployment?.roleTitle || '');
    setEmpIndustry(alumni.currentEmployment?.industry || '');
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlumni) return;

    const session = authService.getSession();
    studentLifecycleTransitionService.updateAlumniProfile(
      selectedAlumni.id,
      {
        higherEducation: higherEdInst
          ? [
              {
                institution: higherEdInst,
                degree: higherEdDegree || 'Bachelor of Science',
                major: higherEdMajor || 'General Studies',
              },
            ]
          : undefined,
        currentEmployment: empOrg
          ? {
              organization: empOrg,
              roleTitle: empRole || 'Professional',
              industry: empIndustry || 'Technology / Research',
            }
          : undefined,
      },
      session
    );

    setIsEditModalOpen(false);
    reload();
  };

  const uniqueYears = Array.from(new Set(alumniList.map((a) => a.graduationYear))).sort((a: number, b: number) => b - a);

  return (
    <div className="space-y-6">
      {/* Top Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search alumni name, university, employer, industry..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Graduating Classes</option>
            {uniqueYears.map((yr) => (
              <option key={yr} value={yr.toString()}>
                Class of {yr}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 font-mono">
          <strong>{alumniList.length}</strong> Registered Alumni Profiles
        </div>
      </div>

      {/* Alumni Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {alumniList.length > 0 ? (
          alumniList.map((alumni) => {
            const edu = alumni.higherEducation?.[0];
            const emp = alumni.currentEmployment;

            return (
              <Card key={alumni.id} className="p-5 space-y-4 hover:shadow-xs transition-shadow">
                {/* Header Lockup */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        alumni.avatarUrl ||
                        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
                      }
                      alt={alumni.fullName}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{alumni.fullName}</h4>
                      <p className="text-xs font-semibold text-emerald-700 font-mono">
                        {alumni.graduatingClass} · {alumni.admissionNumber}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {alumni.campusName} · {alumni.exitType.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenEdit(alumni)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                    title="Update Higher Ed & Career Progression"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Higher Ed & Employment Info */}
                <div className="space-y-2 text-xs">
                  {edu ? (
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex items-start gap-2">
                      <GraduationCap className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-800 block">{edu.institution}</span>
                        <span className="text-[11px] text-slate-600">
                          {edu.degree} in {edu.major} {edu.graduationYear ? `(${edu.graduationYear})` : ''}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 bg-slate-50 rounded-lg text-[11px] text-slate-400 italic">
                      No higher education credentials recorded.
                    </div>
                  )}

                  {emp ? (
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex items-start gap-2">
                      <Briefcase className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-800 block">
                          {emp.roleTitle} @ {emp.organization}
                        </span>
                        <span className="text-[11px] text-slate-600">
                          Industry: {emp.industry} {emp.location ? `· ${emp.location}` : ''}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 bg-slate-50 rounded-lg text-[11px] text-slate-400 italic">
                      No career employment information recorded.
                    </div>
                  )}
                </div>

                {/* Achievements Chips & Contact */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {alumni.achievements && alumni.achievements.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {alumni.achievements.map((ach, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md font-medium"
                        >
                          {ach}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono pt-1">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {alumni.email}
                    </span>
                    {alumni.currentCity && (
                      <span className="text-slate-400">
                        {alumni.currentCity}, {alumni.currentCountry}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="col-span-2 py-12 text-center text-slate-400 text-xs">
            No alumni registered matching the selected search criteria.
          </div>
        )}
      </div>

      {/* Edit Career Progression Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Update Alumni Telemetry: ${selectedAlumni?.fullName}`}
        description="Maintain lifelong educational and career progression linked to canonical student identity."
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveEdit}>
              Save Progression Updates
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <div className="space-y-2">
            <span className="font-bold text-slate-800 uppercase tracking-wider block text-[11px]">
              Higher Education (University / College)
            </span>
            <Input
              label="Institution Name"
              placeholder="e.g. Stanford University"
              value={higherEdInst}
              onChange={(e) => setHigherEdInst(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Degree Conferred / Pursued"
                placeholder="e.g. B.S."
                value={higherEdDegree}
                onChange={(e) => setHigherEdDegree(e.target.value)}
              />
              <Input
                label="Field of Study / Major"
                placeholder="e.g. Computer Science"
                value={higherEdMajor}
                onChange={(e) => setHigherEdMajor(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="font-bold text-slate-800 uppercase tracking-wider block text-[11px]">
              Career & Professional Employment
            </span>
            <Input
              label="Organization / Company"
              placeholder="e.g. Google AI Research"
              value={empOrg}
              onChange={(e) => setEmpOrg(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Job Title / Role"
                placeholder="e.g. Machine Learning Engineer"
                value={empRole}
                onChange={(e) => setEmpRole(e.target.value)}
              />
              <Input
                label="Industry Domain"
                placeholder="e.g. Artificial Intelligence"
                value={empIndustry}
                onChange={(e) => setEmpIndustry(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
