import { useMemo, useState } from 'react';
import { Eye, Filter, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import type { DashboardSection, RiskLevel, ScanCategory, ThreatReport } from '@/src/types/security';
import { formatCategoryLabel, formatTimestamp } from '@/src/utils/formatters';
import { cn } from '@/lib/utils';

interface SecurityHistorySectionProps {
  records: ThreatReport[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onViewReport: (report: ThreatReport) => void;
  onClearHistory: () => void;
  onNavigate: (section: DashboardSection) => void;
}

const CATEGORY_TABS: { value: 'all' | ScanCategory; label: string }[] = [
  { value: 'all', label: 'All Scans' },
  { value: 'message', label: 'Messages' },
  { value: 'url', label: 'URLs' },
  { value: 'call', label: 'Calls' },
];

export function SecurityHistorySection({
  records,
  searchQuery,
  onSearchQueryChange,
  onViewReport,
  onClearHistory,
  onNavigate,
}: SecurityHistorySectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ScanCategory>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (riskFilter !== 'all' && item.riskLevel !== riskFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.inputPreview.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        formatCategoryLabel(item.category).toLowerCase().includes(q)
      );
    });
  }, [records, categoryFilter, riskFilter, searchQuery]);

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 animate-aegis-enter">
      {/* Controls Bar */}
      <section className="rounded-2xl border border-[#E9E7DC] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#142D4E]">
              Security Scan History
            </h2>
            <p className="mt-0.5 text-xs text-[#718096]">
              Review completed analyses and inspect their full security reports. Guest history is stored on this browser only and is not synced to an account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {records.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClearHistory}
                className="h-9 rounded-xl border-[#D92D20]/25 bg-white text-xs font-medium text-[#B42318] hover:bg-[#D92D20]/5 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>Clear History</span>
              </Button>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Interactive Category Segmented Control */}
          <div
            role="group"
            aria-label="Filter by scan category"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#FAF7EB] p-1 border border-[#E9E7DC]"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setCategoryFilter(tab.value)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                    active
                      ? 'bg-white text-[#142D4E] font-semibold shadow-xs'
                      : 'text-[#718096] hover:text-[#142D4E]'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center md:max-w-md">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#718096]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Filter by keyword or domain..."
                aria-label="Filter history by keyword"
                className="h-9 rounded-xl border border-[#E9E7DC] bg-[#FFFDF5] pl-9 text-xs text-[#263449]"
              />
            </div>

            <Select
              value={riskFilter}
              onValueChange={(val) => setRiskFilter((val ?? 'all') as 'all' | RiskLevel)}
            >
              <SelectTrigger
                aria-label="Filter by risk status"
                className="h-9 w-full sm:w-[155px] rounded-xl border border-[#E9E7DC] bg-white text-xs font-medium text-[#142D4E]"
              >
                <Filter className="size-3.5 text-[#718096]" aria-hidden="true" />
                <SelectValue placeholder="All Risks" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-[#E9E7DC]">
                <SelectItem value="all">All Risk Levels</SelectItem>
                <SelectItem value="HIGH">High Risk</SelectItem>
                <SelectItem value="MEDIUM">Medium Risk</SelectItem>
                <SelectItem value="SAFE">Safe</SelectItem>
                <SelectItem value="UNKNOWN">Unverified</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Results List / Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E9E7DC] bg-white">
        {filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="font-serif text-lg font-semibold text-[#142D4E]">
              No matching scan records
            </p>
            <p className="mt-1 max-w-md text-sm text-[#718096]">
              {records.length === 0
                ? 'Your history is empty. Run a scan to see completed analyses here.'
                : 'Try clearing your search query or adjusting the category and risk filters.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {records.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCategoryFilter('all');
                    setRiskFilter('all');
                    onSearchQueryChange('');
                  }}
                  className="rounded-xl border-[#E9E7DC] text-xs font-semibold text-[#142D4E] cursor-pointer"
                >
                  Reset Filters
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => onNavigate('message-scanner')}
                  className="rounded-xl bg-[#FF7100] text-xs font-semibold text-white hover:bg-[#E56500] cursor-pointer"
                >
                  Start a New Scan
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E9E7DC] bg-[#FFFDF5] text-xs font-semibold text-[#718096]">
                  <th className="px-5 py-3.5">Category & Date</th>
                  <th className="px-5 py-3.5">Analyzed Content</th>
                  <th className="px-5 py-3.5">Risk Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E7DC]">
                {filteredRecords.map((record) => (
                  <tr
                    key={record.id}
                    className="transition-colors hover:bg-[#FFFDF5]"
                  >
                    <td className="px-5 py-4 align-top whitespace-nowrap">
                      <p className="font-heading text-xs font-bold text-[#142D4E]">
                        {formatCategoryLabel(record.category)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#718096] tabular-nums">
                        {formatTimestamp(record.timestamp)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#718096]">
                        {record.mode === 'live' ? 'Live AI' : 'Demo Mode'}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top max-w-md">
                      <p className="text-sm font-medium text-[#263449] line-clamp-1">
                        {record.summary}
                      </p>
                      <p className="mt-1 font-mono text-xs text-[#718096] truncate">
                        {record.inputPreview}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top whitespace-nowrap">
                      <RiskBadge level={record.riskLevel} />
                    </td>
                    <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onViewReport(record)}
                        className="rounded-lg border-[#E9E7DC] bg-white text-xs font-semibold text-[#142D4E] hover:bg-[#FAF7EB] cursor-pointer"
                      >
                        <Eye className="size-3.5" />
                        <span>View Report</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
