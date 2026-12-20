import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookmarkPlus, Eraser, LoaderCircle, MailWarning } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { UnifiedSecurityReport } from '@/src/components/reports/UnifiedSecurityReport';
import { ScannerErrorBanner } from '@/src/components/scanners/ScannerErrorBanner';
import { ScannerLoadingState } from '@/src/components/scanners/ScannerLoadingState';
import {
  analyzeMessageDemo,
  MESSAGE_DEMO_SAMPLES,
  type MessageDemoResult,
} from '@/src/services/messageDemoAnalysisService';
import { messageResultToThreatReport } from '@/src/services/demoReportAdapters';
import type { AnalysisMode, ThreatReport } from '@/src/types/security';

interface MessageScannerProps {
  mode: AnalysisMode;
  onAnalyze: (input: string) => Promise<ThreatReport>;
  onSwitchToDemo: () => void;
  onAccountOptions?: () => void;
  onSaveReport?: (report: ThreatReport) => void;
  onScanComplete?: (report: ThreatReport) => void;
  embedded?: boolean;
}

const riskTone: Record<MessageDemoResult['risk'], string> = {
  High: 'border-[#D92D20]/20 bg-[#D92D20]/[.06] text-[#B42318]',
  Low: 'border-[#D97706]/25 bg-[#FFE65A]/20 text-[#8A4B00]',
};

export function MessageScanner({
  mode,
  onAnalyze,
  onSwitchToDemo,
  onAccountOptions,
  onSaveReport,
  onScanComplete,
  embedded = false,
}: MessageScannerProps) {
  const [text, setText] = useState('');
  const [selectedSample, setSelectedSample] = useState<string | null>(null);
  const [result, setResult] = useState<MessageDemoResult | null>(null);
  const [reportToSave, setReportToSave] = useState<ThreatReport | null>(null);
  const [liveReport, setLiveReport] = useState<ThreatReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customMessageNotice, setCustomMessageNotice] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setError(null);
    setLiveReport(null);
    setResult(null);
    setCustomMessageNotice(false);
  }, [mode]);

  const handleSampleSelect = (sampleId: string, message: string) => {
    setText(message);
    setSelectedSample(sampleId);
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setError(null);
    setCustomMessageNotice(false);
  };

  const handleTextChange = (value: string) => {
    setText(value);
    setSelectedSample(
      MESSAGE_DEMO_SAMPLES.find((sample) => sample.message === value)?.id ?? null
    );
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setError(null);
    setCustomMessageNotice(false);
  };

  const handleClear = () => {
    setText('');
    setSelectedSample(null);
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setError(null);
    setCustomMessageNotice(false);
    textareaRef.current?.focus();
  };

  const handleAnalyze = async () => {
    const message = text.trim();
    if (!message || loading) return;

    setError(null);
    setResult(null);
    setLiveReport(null);
    setReportToSave(null);
    setCustomMessageNotice(false);

    if (mode === 'demo') {
      const demoResult = analyzeMessageDemo(message);
      setResult(demoResult);
      setCustomMessageNotice(demoResult === null);
      const report = demoResult ? messageResultToThreatReport(message, demoResult) : null;
      setReportToSave(report);
      if (report) onScanComplete?.(report);
      return;
    }

    setLoading(true);
    try {
      const report = await onAnalyze(message);
      setLiveReport(report);
      onScanComplete?.(report);
    } catch (scanError) {
      setError(
        scanError instanceof Error
          ? scanError.message
          : 'The message could not be analyzed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`aegis-message-scanner ${embedded ? '' : 'min-h-screen'} text-white`}>
      <main className={`mx-auto flex w-full ${embedded ? 'max-w-[1320px]' : 'max-w-[1040px]'} flex-col gap-6 px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-11`}>
        <section className="max-w-[740px]">
          <p className="font-mono text-[9px] font-medium tracking-[.24em] text-[#79DCC6]">
            MESSAGE & EMAIL SECURITY
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.08] tracking-[-.035em] text-[#FFFDF5] sm:text-5xl">
            Understand before you trust.
          </h1>
          <p className="mt-3 max-w-[690px] text-sm leading-6 text-white/60 sm:text-base sm:leading-7">
            Analyze suspicious messages and emails for phishing, impersonation and social-engineering indicators.
          </p>
        </section>

        <section className="aegis-message-input-card rounded-[24px] border border-white/10 bg-[#FFFDF5] p-4 text-[#263449] shadow-[0_26px_80px_rgba(0,0,0,.24)] sm:p-6 lg:p-7">
          <div className="flex items-start gap-3 border-b border-[#E9E7DC] pb-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#FF7100]/15 bg-[#FF7100]/[.08] text-[#D85F00]">
              <MailWarning className="size-[18px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-medium text-[#142D4E] sm:text-2xl">
                Message Content
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#718096]">
                Choose an illustrative sample or enter your own text.
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#718096]">
              Illustrative samples
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {MESSAGE_DEMO_SAMPLES.map((sample) => {
                const selected = selectedSample === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSampleSelect(sample.id, sample.message)}
                    className={`rounded-xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] ${
                      selected
                        ? 'border-[#FF7100]/55 bg-[#FF7100]/[.055] shadow-[0_0_0_2px_rgba(255,113,0,.06)]'
                        : 'border-[#E9E7DC] bg-white hover:border-[#20A890]/40 hover:bg-[#20A890]/[.025]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-[#142D4E]">{sample.title}</span>
                      <span className={`size-2 shrink-0 rounded-full ${selected ? 'bg-[#FF7100]' : 'bg-[#D5DBDF]'}`} aria-hidden="true" />
                    </span>
                    <span className="mt-1.5 line-clamp-2 block text-[11px] leading-4 text-[#718096]">
                      {sample.message}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="message-scanner-input" className="mb-2 block text-xs font-semibold tracking-[.02em] text-[#263449]">
              Message Content
            </label>
            <Textarea
              ref={textareaRef}
              id="message-scanner-input"
              name="message-content"
              value={text}
              onChange={(event) => handleTextChange(event.target.value)}
              rows={6}
              maxLength={8000}
              aria-describedby="message-scanner-help message-scanner-counter"
              placeholder="Paste a suspicious SMS, email or chat message here..."
              className="aegis-message-input h-[140px] min-h-[140px] max-h-[140px] w-full resize-none rounded-2xl border border-[#DDE3E8] bg-white p-3.5 text-sm leading-6 text-[#263449] placeholder:text-[#98A3B1] focus-visible:border-[#20A890] focus-visible:ring-4 focus-visible:ring-[#20A890]/10 sm:h-[180px] sm:min-h-[180px] sm:max-h-[180px] sm:p-4"
            />
            <div className="mt-2 flex flex-col gap-1 text-[11px] text-[#718096] sm:flex-row sm:items-center sm:justify-between">
              <span id="message-scanner-help">
                {mode === 'demo'
                  ? 'Demo mode only matches the supplied illustrative samples; custom text is not sent to a server.'
                  : 'Live mode sends this text to the AEGIS ONE analysis backend. Do not include passwords, OTPs, or other secrets.'}
              </span>
              <output
                id="message-scanner-counter"
                htmlFor="message-scanner-input"
                aria-live="polite"
                className="font-mono tabular-nums"
              >
                {text.length.toLocaleString()} / 8,000 characters
              </output>
            </div>
          </div>

          <div className="mt-4 flex flex-col-reverse gap-3 border-t border-[#E9E7DC] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleClear}
              disabled={!text && !result && !customMessageNotice}
              className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl px-3 text-xs font-semibold text-[#667386] transition-colors hover:bg-[#F3F4F2] hover:text-[#142D4E] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
            >
              <Eraser className="size-3.5" aria-hidden="true" />
              Clear Input
            </button>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!text.trim() || loading}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7100] to-[#E86616] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,113,0,.18)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(255,113,0,.24)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7100] focus-visible:ring-offset-2"
            >
              {loading ? 'Analyzing…' : 'Analyze Message'}
              {loading ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </section>

        {error && (
          <ScannerErrorBanner
            message={error}
            showDemoSwitch={mode === 'live'}
            onSwitchToDemo={onSwitchToDemo}
          />
        )}

        {loading && (
          <ScannerLoadingState
            title="Analyzing message content"
            subtitle="Checking for phishing, impersonation, suspicious links, urgency, and social engineering indicators..."
          />
        )}

        {!loading && liveReport && (
          <UnifiedSecurityReport
            report={liveReport}
            onSaveReport={(report) => {
              if (onSaveReport) onSaveReport(report);
              else onAccountOptions?.();
            }}
            onScanAgain={() => setLiveReport(null)}
            scanAgainLabel="Analyze Another Message"
          />
        )}

        {customMessageNotice && (
          <section
            role="status"
            className="rounded-2xl border border-[#20A890]/20 bg-[#0A1B2C]/90 p-5 text-white shadow-[0_18px_50px_rgba(0,0,0,.16)]"
          >
            <p className="font-mono text-[9px] font-semibold tracking-[.18em] text-[#8BE4D1]">
              CUSTOM MESSAGE · NO DEMO FINDINGS
            </p>
            <p className="mt-2 text-sm leading-6 text-white/80">
              Switch to Live mode to submit this message to the analysis backend.
            </p>
          </section>
        )}

        {result && (
          <section
            aria-labelledby="message-analysis-heading"
            className="aegis-message-result animate-aegis-enter overflow-hidden rounded-[24px] border border-white/10 bg-[#FFFDF5] text-[#263449] shadow-[0_24px_70px_rgba(0,0,0,.22)]"
          >
            <div className="flex flex-col gap-4 border-b border-[#E9E7DC] p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
              <div>
                <p className="font-mono text-[9px] font-semibold tracking-[.2em] text-[#D85F00]">
                  DEMO RESULT
                </p>
                <h2 id="message-analysis-heading" className="mt-2 font-serif text-2xl font-medium text-[#142D4E] sm:text-3xl">
                  {result.sampleId === 'bank-sms' ? 'Suspicious Bank SMS' : 'Routine Appointment Reminder'}
                </h2>
                <p className="mt-2 max-w-[650px] text-sm leading-6 text-[#667386]">
                  {result.explanation}
                </p>
              </div>
              <div className={`inline-flex min-w-[100px] flex-col rounded-xl border px-4 py-3 ${riskTone[result.risk]}`}>
                <span className="text-[9px] font-semibold uppercase tracking-[.16em] opacity-70">Illustrative risk</span>
                <span className="mt-0.5 font-serif text-2xl font-semibold">{result.risk}</span>
              </div>
            </div>

            <div className="grid gap-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(240px,.7fr)]">
              <section className="px-5 py-5 sm:px-6">
                <h3 className="text-xs font-bold uppercase tracking-[.12em] text-[#142D4E]">
                  Detected indicators
                </h3>
                <ul className="mt-3 flex flex-col gap-2.5">
                  {result.indicators.map((indicator) => (
                    <li key={indicator.label} className="rounded-xl border border-[#E9E7DC] bg-white p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#263449]">{indicator.label}</span>
                        <span className="font-mono text-[9px] font-semibold uppercase tracking-[.1em] text-[#718096]">
                          {indicator.severity === 'context' ? 'Sample context' : `${indicator.severity} signal`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-[#718096]">{indicator.detail}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <aside className="border-t border-[#E9E7DC] bg-[#FAF8F0] px-5 py-5 sm:px-6 lg:border-l lg:border-t-0">
                <h3 className="text-xs font-bold uppercase tracking-[.12em] text-[#142D4E]">
                  Recommended safety actions
                </h3>
                <ol className="mt-3 flex flex-col gap-3">
                  {result.recommendedActions.map((action, index) => (
                    <li key={`${index}-${action}`} className="flex items-start gap-2.5 text-xs leading-5 text-[#526175]">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#142D4E] text-[10px] font-semibold text-[#FFE65A]">
                        {index + 1}
                      </span>
                      {action}
                    </li>
                  ))}
                </ol>
              </aside>
            </div>

            <div className="border-t border-[#E9E7DC] bg-[#FFF8E8] px-5 py-3.5 text-center sm:px-6">
              <p className="text-xs font-semibold text-[#75500C]">
                Illustrative Demo Result — Not a Live Scan
              </p>
              <p className="mt-1 text-[10px] leading-4 text-[#856A32]">
                This sample-only result does not verify a sender, inspect a link, or establish that a message is safe.
              </p>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#E9E7DC] bg-white/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs leading-5 text-[#718096]">
                {onSaveReport
                  ? 'This report will be saved only for the current browser session.'
                  : 'Account-backed report features can be connected after backend integration.'}
              </p>
              {onSaveReport && reportToSave ? (
                <button
                  type="button"
                  onClick={() => onSaveReport(reportToSave)}
                  className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-xl bg-[#142D4E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3C66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                >
                  <BookmarkPlus className="size-3.5" aria-hidden="true" />
                  Save to My Vault
                </button>
              ) : onAccountOptions ? (
                <button
                  type="button"
                  onClick={onAccountOptions}
                  className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-xl border border-[#142D4E]/15 bg-white px-3.5 text-xs font-semibold text-[#142D4E] transition-colors hover:bg-[#F7F6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890]"
                >
                  Account options
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </section>
        )}

        <p className="text-center text-[10px] leading-5 text-white/35">
          {mode === 'demo'
            ? 'Demo sample matching runs locally in your browser. Custom messages are not analyzed.'
            : 'Live analysis is AI-generated and is not independently verified threat intelligence.'}
        </p>
      </main>
    </div>
  );
}
