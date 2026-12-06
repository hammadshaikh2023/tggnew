import React from 'react';
import { FileCheck, Download, ShieldCheck, Lock, Calendar } from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { parentService } from '../../../services/parents/parentService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { useToast } from '../../ui/Toast';

interface ParentDocumentsViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentDocumentsView: React.FC<ParentDocumentsViewProps> = ({
  child,
  session,
}) => {
  const toast = useToast();
  const parentId = session?.userId || 'usr_parent_01';
  const docs = parentService.getDocumentsForParent(parentId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-emerald-600" />
            Verified Academic Documents & Records
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Official digitally verified certificates, report cards, and enrollment documents for {child.fullName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            {docs.length} Verified Files
          </Badge>
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {docs.map((doc) => (
          <Card key={doc.id} className="hover:border-emerald-300 transition-all">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                    PDF
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-slate-900 leading-snug">{doc.title}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Category: {doc.documentType.replace('_', ' ')}
                    </p>
                  </div>
                </div>

                <Badge variant="emerald" size="xs" dot>
                  Verified
                </Badge>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                <span>{(doc.fileSize / 1024 / 1024).toFixed(2)} MB • Verified by {doc.verifiedBy}</span>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => toast.success('Download Started', `Preparing verified copy of ${doc.title}`)}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  Download PDF
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
