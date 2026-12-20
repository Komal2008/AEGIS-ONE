import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, BookmarkPlus, Eraser, Link2, ShieldAlert } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { analyzeUrlDemo, URL_DEMO_SAMPLES, type UrlDemoResult } from '@/src/services/urlDemoAnalysisService';
import { validateUrlInput } from '@/src/utils/formatters';
import { urlResultToThreatReport } from '@/src/services/demoReportAdapters';
import { UnifiedSecurityReport } from '@/src/components/reports/UnifiedSecurityReport';
import { ScannerErrorBanner } from '@/src/components/scanners/ScannerErrorBanner';
import type { AnalysisMode, ThreatReport } from '@/src/types/security';

interface UrlScannerProps {
  mode: AnalysisMode;
  onAnalyze: (input: string) => Promise<ThreatReport>;
  onSwitchToDemo: () => void;
  onAccountOptions?: () => void;
  onSaveReport?: (report: ThreatReport) => void;
  onScanComplete?: (report: ThreatReport) => void;
  embedded?: boolean;
}

export function UrlScanner({
  mode,
  onAnalyze,
  onSwitchToDemo,
  onAccountOptions,
  onSaveReport,
  onScanComplete,
  embedded = false,
}: UrlScannerProps) {
  const [urlInput, setUrlInput] = useState('');
  const [selectedSample, setSelectedSample] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UrlDemoResult | null>(null);
  const [reportToSave, setReportToSave] = useState<ThreatReport | null>(null);
  const [liveReport, setLiveReport] = useState<ThreatReport | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [customUrlNotice, setCustomUrlNotice] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (mode === 'demo') setApiError(null);
  }, [mode]);

  const selectSample = (sampleId: string, url: string) => {
    setUrlInput(url);
    setSelectedSample(sampleId);
    setError(null);
    setApiError(null);
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setCustomUrlNotice(false);
  };

  const handleInputChange = (value: string) => {
    setUrlInput(value);
    setSelectedSample(URL_DEMO_SAMPLES.find((sample) => sample.url === value)?.id ?? null);
    setError(null);
    setApiError(null);
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setCustomUrlNotice(false);
  };

  const handleClear = () => {
    setUrlInput('');
    setSelectedSample(null);
    setError(null);
    setApiError(null);
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setCustomUrlNotice(false);
  };

  const handleScan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const validation = validateUrlInput(urlInput);
    if (!validation.valid) {
      setError(validation.error ?? 'Enter a valid URL.');
      setResult(null);
      setCustomUrlNotice(false);
      return;
    }

    setError(null);
    setApiError(null);
    setResult(null);
    setReportToSave(null);
    setLiveReport(null);
    setCustomUrlNotice(false);

    if (mode === 'live') {
      setLoading(true);
      try {
        const report = await onAnalyze(urlInput.trim());
        setLiveReport(report);
        onScanComplete?.(report);
      } catch (scanError) {
        setApiError(
          scanError instanceof Error
            ? scanError.message
            : 'The URL could not be analyzed. Please try again.',
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    timeoutRef.current = window.setTimeout(() => {
      const demoResult = analyzeUrlDemo(urlInput);
      setResult(demoResult);
      setCustomUrlNotice(demoResult === null);
      const report = demoResult ? urlResultToThreatReport(demoResult) : null;
      setReportToSave(report);
      if (report) onScanComplete?.(report);
      setLoading(false);
      timeoutRef.current = null;
    }, 320);
  };

  const activeSampleTitle =
    result && URL_DEMO_SAMPLES.find((sample) => sample.id === result.sampleId)?.title;

  return (
    <div className={`aegis-url-scanner ${embedded ? '' : 'min-h-screen'} text-white`}>
      <main className={`mx-auto flex w-full ${embedded ? 'max-w-[1320px]' : 'max-w-[1040px]'} flex-col gap-6 px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-11`}>
        <section className="max-w-[740px]">
          <p className="font-mono text-[9px] font-medium tracking-[.24em] text-[#79DCC6]">
            URL & LINK SECURITY
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.08] tracking-[-.035em] text-[#FFFDF5] sm:text-5xl">
            URL &amp; Link Inspector
          </h1>
          <p className="mt-3 max-w-[690px] text-sm leading-6 text-white/60 sm:text-base sm:leading-7">
            Inspect suspicious links before you open them.
          </p>
        </section>

        <section className="aegis-url-input-card rounded-[24px] border border-white/10 bg-[#FFFDF5] p-4 text-[#263449] shadow-[0_26px_80px_rgba(0,0,0,.24)] sm:p-6 lg:p-7">
          <div className="flex items-start gap-3 border-b border-[#E9E7DC] pb-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#20A890]/15 bg-[#20A890]/[.08] text-[#168875]">
              <Link2 className="size-[18px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-medium text-[#142D4E] sm:text-2xl">
                Inspect a URL
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#718096]">
                Try one of the clearly illustrative examples, or enter your own URL.
              </p>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.14em] text-[#718096]">
              Demo examples
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {URL_DEMO_SAMPLES.map((sample) => {
                const selected = selectedSample === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={loading}
                    onClick={() => selectSample(sample.id, sample.url)}
                    className={`rounded-xl border p-3 text-left transition-all disabled:cursor-wait disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] ${
                      selected
                        ? 'border-[#FF7100]/55 bg-[#FF7100]/[.055] shadow-[0_0_0_2px_rgba(255,113,0,.06)]'
                        : 'border-[#E9E7DC] bg-white hover:border-[#20A890]/40 hover:bg-[#20A890]/[.025]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-[#142D4E]">{sample.title}</span>
                      <span className={`size-2 shrink-0 rounded-full ${selected ? 'bg-[#FF7100]' : 'bg-[#D5DBDF]'}`} aria-hidden="true" />
                    </span>
                    <span className="mt-1.5 block break-all font-mono text-[10px] leading-4 text-[#718096]">
                      {sample.url}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-4 text-[#8995A4]">
              Both examples use reserved example domains. They are not real-site threat assessments.
            </p>
          </div>

          <form onSubmit={handleScan} noValidate className="mt-4">
            <label htmlFor="url-scanner-input" className="mb-2 block text-xs font-semibold text-[#263449]">
              URL
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Input
                id="url-scanner-input"
                name="url"
                type="url"
                inputMode="url"
                autoComplete="url"
                maxLength={2048}
                value={urlInput}
                onChange={(event) => handleInputChange(event.target.value)}
                disabled={loading}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'url-input-error' : 'url-input-help'}
                placeholder="https://example.com"
                className="aegis-url-input h-12 min-w-0 flex-1 rounded-xl border border-[#DDE3E8] bg-white px-4 font-mono text-sm text-[#142D4E] placeholder:font-sans placeholder:text-[#98A3B1] focus-visible:border-[#20A890] focus-visible:ring-4 focus-visible:ring-[#20A890]/10 disabled:opacity-70"
              />
              <button
                type="button"
                onClick={handleClear}
                disabled={loading || !urlInput}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#DDE3E8] bg-white px-4 text-xs font-semibold text-[#667386] transition-colors hover:bg-[#F7F6F0] hover:text-[#142D4E] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] sm:min-w-[112px]"
              >
                <Eraser className="size-3.5" aria-hidden="true" />
                Clear Input
              </button>
              <button
                type="submit"
                disabled={loading || !urlInput.trim()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7100] to-[#E86616] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(255,113,0,.18)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(255,113,0,.24)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7100] focus-visible:ring-offset-2 sm:min-w-[132px]"
              >
                {loading ? 'Matching…' : 'Scan URL'}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <p id="url-input-help" className="mt-2 text-[10px] leading-4 text-[#8995A4]">
              {mode === 'demo'
                ? 'This demo checks local examples only. It does not open or verify the entered website.'
                : 'Only HTTP and HTTPS URLs are accepted. URLhaus no-match does not mean a URL is safe.'}
            </p>
            {error && (
              <p id="url-input-error" role="alert" className="mt-2 text-xs text-[#B42318]">
                {error}
              </p>
            )}
          </form>

          {loading && (
            <div role="status" aria-live="polite" className="aegis-url-loading mt-4 rounded-xl border border-[#20A890]/20 bg-[#20A890]/[.035] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#142D4E]">
                  {mode === 'demo' ? 'Matching local demo example' : 'Checking URLhaus threat intelligence'}
                </p>
                <span className="font-mono text-[9px] tracking-[.12em] text-[#718096]">
                  {mode === 'demo' ? 'NO LIVE LOOKUP' : 'INDICATOR ONLY'}
                </span>
              </div>
              <div className="aegis-url-scan-track mt-3" aria-hidden="true">
                <span className="aegis-url-scan-beam" />
              </div>
            </div>
          )}
        </section>

        {apiError && (
          <ScannerErrorBanner
            message={apiError}
            showDemoSwitch={mode === 'live'}
            onSwitchToDemo={onSwitchToDemo}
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
            scanAgainLabel="Inspect Another URL"
          />
        )}

        {customUrlNotice && mode === 'demo' && (
          <section role="status" className="rounded-2xl border border-[#20A890]/20 bg-[#0A1B2C]/90 p-5 text-white shadow-[0_18px_50px_rgba(0,0,0,.16)]">
            <p className="font-mono text-[9px] font-semibold tracking-[.18em] text-[#8BE4D1]">
              CUSTOM URL · NOT VERIFIED
            </p>
            <p className="mt-2 text-sm leading-6 text-white/80">
              No local demo example matched. Switch to Live mode to submit this URL to URLhaus.
            </p>
          </section>
        )}

        {result && (
          <section
            aria-labelledby="url-demo-result-heading"
            className="aegis-url-result animate-aegis-enter overflow-hidden rounded-[24px] border border-white/10 bg-[#FFFDF5] text-[#263449] shadow-[0_24px_70px_rgba(0,0,0,.22)]"
          >
            <div className="flex flex-col gap-4 border-b border-[#E9E7DC] p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
              <div>
                <p className="font-mono text-[9px] font-semibold tracking-[.2em] text-[#D85F00]">
                  DEMO RESULT
                </p>
                <h2 id="url-demo-result-heading" className="mt-2 font-serif text-2xl font-medium text-[#142D4E] sm:text-3xl">
                  {activeSampleTitle}
                </h2>
                <p className="mt-2 max-w-[680px] break-all font-mono text-xs leading-5 text-[#667386]">
                  {result.url}
                </p>
              </div>
              <div className="inline-flex min-w-[126px] flex-col rounded-xl border border-[#64748B]/25 bg-[#64748B]/[.07] px-4 py-3 text-[#475569]">
                <span className="text-[9px] font-semibold uppercase tracking-[.16em] opacity-70">Classification</span>
                <span className="mt-0.5 font-serif text-xl font-semibold">{result.classification}</span>
              </div>
            </div>

            <div className="grid gap-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(240px,.7fr)]">
              <div className="divide-y divide-[#E9E7DC] px-5 sm:px-6">
                <section className="py-5">
                  <h3 className="text-xs font-bold uppercase tracking-[.12em] text-[#142D4E]">
                    URL structure
                  </h3>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                    {[
                      ['Protocol', result.protocol],
                      ['Hostname', result.hostname],
                      ['Path', result.path || '/'],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0 rounded-xl border border-[#E9E7DC] bg-white p-3">
                        <dt className="text-[10px] font-medium uppercase tracking-[.1em] text-[#8995A4]">{label}</dt>
                        <dd className="mt-1 break-all font-mono text-xs text-[#263449]">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                <section className="py-5">
                  <h3 className="text-xs font-bold uppercase tracking-[.12em] text-[#142D4E]">
                    Demo observations
                  </h3>
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {result.observations.map((observation) => (
                      <li key={observation.label} className="flex items-start gap-2.5 rounded-xl border border-[#E9E7DC] bg-white p-3">
                        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                        <div>
                          <p className="text-xs font-semibold text-[#263449]">{observation.label}</p>
                          <p className="mt-1 text-xs leading-5 text-[#718096]">{observation.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="py-5">
                  <h3 className="text-xs font-bold uppercase tracking-[.12em] text-[#142D4E]">
                    Explanation
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#526175]">{result.explanation}</p>
                </section>
              </div>

              <aside className="border-t border-[#E9E7DC] bg-[#FAF8F0] px-5 py-5 sm:px-6 lg:border-l lg:border-t-0">
                <h3 className="text-xs font-bold uppercase tracking-[.12em] text-[#142D4E]">
                  Recommended precautions
                </h3>
                <ol className="mt-3 flex flex-col gap-3">
                  {result.precautions.map((precaution, index) => (
                    <li key={`${index}-${precaution}`} className="flex items-start gap-2.5 text-xs leading-5 text-[#526175]">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#142D4E] text-[10px] font-semibold text-[#FFE65A]">
                        {index + 1}
                      </span>
                      {precaution}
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
                Both URLs use reserved example domains. No live website, DNS, ownership, or reputation was checked.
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
            ? 'Demo matching runs locally in your browser. Custom URLs are not verified.'
            : 'A URLhaus no-match is not proof of safety. AI analysis is not independently verified threat intelligence.'}
        </p>
      </main>
    </div>
  );
}
