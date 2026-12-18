import { FlaskConical, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { AnalysisMode, AppSettings } from '@/src/types/security';

interface SettingsSectionProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  effectiveMode: AnalysisMode;
  geminiConfigured: boolean;
  onClearHistory: () => void;
  onRestoreDemoSamples: () => void;
}

export function SettingsSection({
  settings,
  onUpdateSettings,
  effectiveMode,
  geminiConfigured,
  onClearHistory,
  onRestoreDemoSamples,
}: SettingsSectionProps) {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-6 animate-aegis-enter">
      {/* Analysis Engine Mode */}
      <section className="rounded-2xl border border-[#E9E7DC] bg-white p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE65A] text-[#142D4E]">
            {effectiveMode === 'live' ? (
              <ShieldCheck className="size-5" aria-hidden="true" />
            ) : (
              <FlaskConical className="size-5" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1">
            <h2 className="font-heading text-lg font-bold text-[#142D4E]">
              Analysis Engine Mode
            </h2>
            <p className="mt-1 text-sm text-[#718096]">
              {geminiConfigured
                ? 'Your server is connected to the live threat analysis engine. You can optionally switch to Demo Mode for offline testing.'
                : 'Live backend AI credentials are not configured on this server, so AEGIS ONE is transparently running in Demo Mode using local heuristic pattern inspection.'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-[#E9E7DC] bg-[#FFFDF5] p-4">
          <div>
            <p className="text-sm font-semibold text-[#142D4E]">Use Demo Mode (Simulated Scans)</p>
            <p className="mt-0.5 text-xs text-[#718096]">
              Clearly marks every scan result as Demo Mode and avoids sending content to external
              services.
            </p>
          </div>
          <Switch
            checked={effectiveMode === 'demo'}
            disabled={!geminiConfigured}
            onCheckedChange={(checked) => onUpdateSettings({ preferDemoMode: checked })}
            aria-label="Toggle Demo Mode"
          />
        </div>
      </section>

      {/* History & Privacy Preferences */}
      <section className="rounded-2xl border border-[#E9E7DC] bg-white p-6">
        <h2 className="font-heading text-lg font-bold text-[#142D4E]">
          History & Verification Preferences
        </h2>
        <p className="mt-1 text-sm text-[#718096]">
          Control how scan reports are stored in your browser session.
        </p>

        <div className="mt-5 divide-y divide-[#E9E7DC] rounded-xl border border-[#E9E7DC]">
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-semibold text-[#142D4E]">
                Auto-Save Scans to Local History
              </p>
              <p className="mt-0.5 text-xs text-[#718096]">
                Keep recent scans in browser localStorage for quick report lookup.
              </p>
            </div>
            <Switch
              checked={settings.autoSaveHistory}
              onCheckedChange={(checked) => onUpdateSettings({ autoSaveHistory: checked })}
              aria-label="Auto-save scans to local history"
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-semibold text-[#142D4E]">
                Show Labelled Demo Sample Records
              </p>
              <p className="mt-0.5 text-xs text-[#718096]">
                Include pre-populated sample threats in Overview and History for reference.
              </p>
            </div>
            <Switch
              checked={settings.includeSampleHistory}
              onCheckedChange={(checked) => onUpdateSettings({ includeSampleHistory: checked })}
              aria-label="Show labelled demo sample records"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onRestoreDemoSamples}
            className="h-9 rounded-xl border-[#E9E7DC] text-xs font-semibold text-[#142D4E] hover:bg-[#FAF7EB] cursor-pointer"
          >
            Restore Sample Records
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClearHistory}
            className="h-9 rounded-xl border-[#D92D20]/25 text-xs font-semibold text-[#B42318] hover:bg-[#D92D20]/5 cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            <span>Clear All Saved History</span>
          </Button>
        </div>
      </section>

      {/* Workspace Profile */}
      <section className="rounded-2xl border border-[#E9E7DC] bg-white p-6">
        <h2 className="font-heading text-lg font-bold text-[#142D4E]">Workspace Profile</h2>
        <p className="mt-1 text-sm text-[#718096]">
          Customize the operator display name shown in the dashboard header.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-analyst-name"
              className="block text-xs font-semibold text-[#142D4E]"
            >
              Display Name
            </label>
            <Input
              id="settings-analyst-name"
              value={settings.analystName}
              onChange={(e) => onUpdateSettings({ analystName: e.target.value })}
              className="mt-1.5 h-10 rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/60 text-sm text-[#263449]"
            />
          </div>
          <div>
            <label
              htmlFor="settings-org-name"
              className="block text-xs font-semibold text-[#142D4E]"
            >
              Workspace / Organization
            </label>
            <Input
              id="settings-org-name"
              value={settings.organizationName}
              onChange={(e) => onUpdateSettings({ organizationName: e.target.value })}
              className="mt-1.5 h-10 rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/60 text-sm text-[#263449]"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
