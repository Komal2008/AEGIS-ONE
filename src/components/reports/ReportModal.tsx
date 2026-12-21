import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { UnifiedSecurityReport } from '@/src/components/reports/UnifiedSecurityReport';
import type { ThreatReport } from '@/src/types/security';

interface ReportModalProps {
  report: ThreatReport | null;
  onClose: () => void;
  onScanAgain: (report: ThreatReport) => void;
  onSaveReport?: (report: ThreatReport) => void;
}

export function ReportModal({ report, onClose, onScanAgain, onSaveReport }: ReportModalProps) {
  return (
    <Dialog open={Boolean(report)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto border border-[#E9E7DC] bg-[#FFFDF5] p-4 sm:p-6">
        <DialogHeader className="sr-only">
          <DialogTitle>Security Analysis Report</DialogTitle>
        </DialogHeader>
        {report && (
          <UnifiedSecurityReport
            report={report}
            onSaveReport={onSaveReport}
            onScanAgain={() => onScanAgain(report)}
            scanAgainLabel="Run New Scan"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
