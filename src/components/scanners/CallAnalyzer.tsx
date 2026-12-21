import { useEffect, useRef, useState } from 'react';
import { Eraser, PhoneCall, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CALL_TRANSCRIPT_SAMPLES } from '@/src/data/demoSamples';
import { UnifiedSecurityReport } from '@/src/components/reports/UnifiedSecurityReport';
import { ScannerErrorBanner } from '@/src/components/scanners/ScannerErrorBanner';
import { ScannerLoadingState } from '@/src/components/scanners/ScannerLoadingState';
import type { AnalysisMode, ThreatReport } from '@/src/types/security';

interface CallAnalyzerProps {
  mode: AnalysisMode;
  onAnalyze: (input: string) => Promise<ThreatReport>;
  onSwitchToDemo: () => void;
  onSaveReport?: (report: ThreatReport) => void;
  embedded?: boolean;
}

export function CallAnalyzer({
  mode,
  onAnalyze,
  onSwitchToDemo,
  onSaveReport,
  embedded = false,
}: CallAnalyzerProps) {
  const [transcript, setTranscript] = useState('');
  const [selectedSample, setSelectedSample] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ThreatReport | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundNotice, setSoundNotice] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      const context = audioContextRef.current;
      audioContextRef.current = null;
      if (context && context.state !== 'closed') void context.close();
    };
  }, []);

  const playAnalysisTone = () => {
    if (!soundEnabled || typeof window.AudioContext === 'undefined') return;

    try {
      const context = new window.AudioContext();
      audioContextRef.current = context;
      void context.resume().then(() => {
        if (audioContextRef.current !== context) return;

        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startTime = context.currentTime;

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(620, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.025, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.12);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.onended = () => {
          if (audioContextRef.current === context) audioContextRef.current = null;
          if (context.state !== 'closed') void context.close();
        };
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.12);
      }).catch(() => {
        if (audioContextRef.current === context) {
          audioContextRef.current = null;
          setSoundNotice('Optional sound could not be played in this browser.');
        }
        if (context.state !== 'closed') void context.close();
      });
    } catch {
      setSoundNotice('Optional sound could not be played in this browser.');
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const trimmed = transcript.trim();
    if (trimmed.length < 15) {
      setError('Please enter at least 15 characters of a call transcript to analyze.');
      return;
    }

    setError(null);
    setSoundNotice(null);
    playAnalysisTone();
    setLoading(true);
    try {
      const result = await onAnalyze(trimmed);
      setReport(result);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred analyzing the transcript.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setTranscript('');
    setSelectedSample(null);
    setError(null);
    setReport(null);
    setSoundNotice(null);
  };

  return (
    <div className={`aegis-scanner-page mx-auto flex w-full ${embedded ? 'max-w-[1320px]' : 'max-w-[1040px]'} flex-col gap-5 animate-aegis-enter`}>
      <section className="aegis-scanner-card rounded-[24px] border border-[#E9E7DC] bg-white p-5 shadow-[0_24px_70px_rgba(0,0,0,.18),0_2px_8px_rgba(32,168,144,.04)] sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="group flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#20A890]/12 text-[#20A890] transition-colors duration-200 hover:bg-[#20A890]/[.17] motion-reduce:transition-none">
              <PhoneCall className="size-5 transition-transform duration-200 group-hover:scale-105 motion-reduce:group-hover:scale-100 motion-reduce:transition-none" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#142D4E] sm:text-xl">
                Call Scam Transcript Analyzer
              </h2>
              <p className="mt-1 text-sm text-[#718096]">
                Paste a written transcript or notes from a suspicious phone call to uncover social
                engineering tactics such as artificial urgency, OTP requests, and authority pressure.
              </p>
            </div>
          </div>
          {mode === 'live' ? (
            <span className="whitespace-nowrap text-xs font-medium text-[#718096]">Live AI Engine</span>
          ) : (
            <span className="inline-flex w-fit items-center rounded-full border border-[#20A890]/20 bg-[#20A890]/[.06] px-2.5 py-1 font-mono text-[9px] font-medium tracking-[.1em] text-[#168875]">
              DEMO MODE
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-2" role="group" aria-label="Demo transcript samples">
          {CALL_TRANSCRIPT_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              aria-pressed={selectedSample === sample.id}
              onClick={() => {
                setTranscript(sample.transcript);
                setSelectedSample(sample.id);
                setError(null);
                setReport(null);
                setSoundNotice(null);
              }}
              className={`min-h-10 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors duration-200 hover:border-[#FF7100]/40 hover:bg-[#FFE65A]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] motion-reduce:transition-none ${
                selectedSample === sample.id
                  ? 'border-[#FF7100]/55 bg-[#FFE65A]/20 text-[#142D4E]'
                  : 'border-[#E9E7DC] bg-[#FFFDF5] text-[#536276]'
              }`}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor="call-transcript-input" className="sr-only">
              Call transcript text
            </label>
            <Textarea
              id="call-transcript-input"
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                setSelectedSample(
                  CALL_TRANSCRIPT_SAMPLES.find((sample) => sample.transcript === e.target.value)?.id ?? null,
                );
                if (error) setError(null);
              }}
              rows={6}
              maxLength={8000}
              aria-describedby="call-transcript-counter"
              placeholder="Paste the conversation transcript or caller statements here (e.g., Caller claimed to be from my bank's fraud desk and asked for my 6-digit verification code)..."
              className="h-[140px] min-h-[140px] max-h-[140px] w-full resize-none rounded-xl border border-[#E9E7DC] bg-[#FFFDF5]/60 p-4 text-sm leading-relaxed text-[#263449] placeholder:text-[#718096] focus-visible:border-[#FF7100] focus-visible:ring-[#FF7100]/20 sm:h-[180px] sm:min-h-[180px] sm:max-h-[180px]"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-[#718096]">
              <span>Checks urgency, threats, impersonation, OTP requests, and transfer demands.</span>
              <span id="call-transcript-counter" className="font-mono tabular-nums">{transcript.length} / 8,000 chars</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                disabled={!transcript && !report && !error}
                className="h-10 rounded-xl border-[#E9E7DC] bg-white px-4 text-sm font-medium text-[#263449] transition-colors hover:bg-[#FAF7EB] cursor-pointer"
              >
                <Eraser className="size-4" />
                <span>Clear</span>
              </Button>
              <button
                type="button"
                aria-pressed={soundEnabled}
                onClick={() => {
                  setSoundEnabled((enabled) => !enabled);
                  setSoundNotice(null);
                }}
                className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20A890] motion-reduce:transition-none ${
                  soundEnabled
                    ? 'border-[#20A890]/35 bg-[#20A890]/[.06] text-[#168875]'
                    : 'border-[#E9E7DC] bg-white text-[#718096] hover:bg-[#FAF7EB]'
                }`}
              >
                {soundEnabled ? <Volume2 className="size-3.5" aria-hidden="true" /> : <VolumeX className="size-3.5" aria-hidden="true" />}
                <span>Sound {soundEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-10 rounded-xl bg-[#FF7100] px-5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(255,113,0,.16)] transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#E56500] hover:shadow-[0_7px_18px_rgba(255,113,0,.22)] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:transform-none cursor-pointer"
            >
              <ShieldCheck className="size-4" />
              <span>{loading ? 'Analyzing Call...' : 'Analyze Call'}</span>
            </Button>
          </div>
          {soundNotice && <p role="status" className="text-xs text-[#718096]">{soundNotice}</p>}
        </form>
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
          title="Analyzing call transcript for social engineering tactics"
          subtitle="Evaluating coercive pressure, authority impersonation, verification blocking, and OTP requests..."
        />
      )}

      {!loading && report && (
        <UnifiedSecurityReport
          report={report}
          onSaveReport={onSaveReport}
          onScanAgain={() => {
            setReport(null);
            setError(null);
          }}
          scanAgainLabel="Analyze Another Transcript"
        />
      )}
    </div>
  );
}
