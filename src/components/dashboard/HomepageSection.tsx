import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Link2,
  Mail,
  Phone,
} from 'lucide-react';
import homepageVideo from '../../../From Klickpin.com- Need fresh inspiration Love these dreamy new year goals ideas to make your next project easier and prettier with practical insp.mp4';
import { RiskBadge } from '@/src/components/ui/RiskBadge';
import type { DashboardSection, ThreatReport } from '@/src/types/security';
import { formatCategoryLabel, formatTimestamp } from '@/src/utils/formatters';

interface HomepageSectionProps {
  onNavigate: (section: DashboardSection) => void;
  history: ThreatReport[];
  onViewReport: (report: ThreatReport) => void;
}

const securityTools: {
  id: DashboardSection;
  title: string;
  description: string;
  signal: string;
  Icon: typeof Mail;
  accent: 'orange' | 'yellow' | 'teal';
}[] = [
  {
    id: 'message-scanner',
    title: 'Message & Email Scanner',
    description: 'Review messages for phishing cues, impersonation, and risky links.',
    signal: 'CONTENT ANALYSIS',
    Icon: Mail,
    accent: 'orange',
  },
  {
    id: 'url-scanner',
    title: 'URL Scanner',
    description: 'Inspect domain structure, redirects, and verification signals.',
    signal: 'LINK INSPECTION',
    Icon: Link2,
    accent: 'yellow',
  },
  {
    id: 'call-analyzer',
    title: 'Call Scam Analyzer',
    description: 'Review call transcripts for social engineering tactics.',
    signal: 'TRANSCRIPT REVIEW',
    Icon: Phone,
    accent: 'teal',
  },
];

export function HomepageSection({ onNavigate, history, onViewReport }: HomepageSectionProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const homepageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handlePreferenceChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    motionPreference.addEventListener('change', handlePreferenceChange);
    return () => motionPreference.removeEventListener('change', handlePreferenceChange);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const video = videoRef.current;
    if (!hero || !video || prefersReducedMotion || videoUnavailable) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        video.pause();
        return;
      }

      void video.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('AEGIS ONE hero video playback failed; using the navy fallback.', error);
        setVideoUnavailable(true);
      });
    });

    observer.observe(hero);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [prefersReducedMotion, videoUnavailable]);

  useEffect(() => {
    const homepage = homepageRef.current;
    if (!homepage) return;

    const revealTargets = homepage.querySelectorAll<HTMLElement>('[data-scroll-reveal]');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      revealTargets.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    revealTargets.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
  };

  return (
    <div ref={homepageRef} className="aegis-homepage relative z-10 overflow-hidden text-[#FFFDF5]">
      <section
        id="home"
        ref={heroRef}
        className="aegis-hero relative isolate min-h-[calc(100svh-84px)] overflow-hidden sm:min-h-[calc(100svh-92px)]"
      >
        {!prefersReducedMotion && !videoUnavailable && (
          <video
            ref={videoRef}
            className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center transition-opacity duration-500 ${videoLoaded ? 'opacity-100' : 'opacity-0'}`}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            tabIndex={-1}
            aria-hidden="true"
            onLoadedData={() => setVideoLoaded(true)}
            onError={() => {
              console.error('AEGIS ONE hero video failed to load; using the navy fallback.');
              setVideoUnavailable(true);
            }}
          >
            <source src={homepageVideo} type="video/mp4" />
          </video>
        )}
        <div className="aegis-hero-video-overlay pointer-events-none absolute inset-0 z-[1]" />
        <div className="aegis-hero-copy relative z-10 mx-auto flex min-h-[calc(100svh-84px)] max-w-[1080px] flex-col items-center justify-center px-4 py-10 text-center sm:min-h-[calc(100svh-92px)]">
          <p className="mb-3 font-mono text-[9px] font-medium tracking-[.28em] text-[#8CEBD6]/80 sm:mb-4 sm:text-[10px]">
            DIGITAL SECURITY INTELLIGENCE
          </p>
          <h1 className="font-serif text-[clamp(1.55rem,7.2vw,7.2rem)] font-medium uppercase leading-[.97] tracking-[-.035em]">
            <span className="aegis-heading-line-first block whitespace-nowrap">YOUR DIGITAL WORLD</span>
            <span className="aegis-heading-accent block whitespace-nowrap">DESERVES PROTECTION</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[560px] text-sm leading-6 text-white/75 sm:text-base">
            One intelligent platform to identify and understand digital threats.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => scrollTo('security-tools')}
              className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#FF7100] px-5 text-xs font-semibold text-white shadow-[0_6px_24px_rgba(255,113,0,.2)] transition-all hover:-translate-y-0.5 hover:bg-[#FF8425] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071425]"
            >
              Explore Security
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('how-it-works')}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/20 bg-[#0A1B2C]/55 px-5 text-xs font-semibold text-white/90 backdrop-blur-md transition-colors hover:border-[#FFE65A]/45 hover:bg-white/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              How It Works
            </button>
          </div>
        </div>
      </section>

      <section
        aria-label="Security capabilities"
        data-scroll-reveal
        className="aegis-capability-strip relative border-y border-white/[.08] px-5 py-5 sm:px-8 sm:py-6 lg:px-14 xl:px-20"
      >
        <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-3 text-center md:flex-row md:justify-between md:text-left">
          <p className="font-mono text-[9px] font-medium tracking-[.2em] text-white/50">
            ONE PLATFORM / THREE CAPABILITIES
          </p>
          <ul className="flex flex-wrap items-center justify-center text-xs font-medium text-white/75 sm:text-sm md:justify-end">
            {['Message Protection', 'URL Intelligence', 'Call Scam Analysis'].map((capability) => (
              <li
                key={capability}
                className="border-l border-white/20 px-3 py-1 first:border-l-0 first:pl-0 last:pr-0"
              >
                {capability}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="security-tools"
        data-scroll-reveal
        className="aegis-tools-section relative border-t border-white/[.07] px-5 py-20 sm:px-8 sm:py-24 lg:px-14 xl:px-20"
      >
        <div className="aegis-section-glow aegis-section-glow-left" />
        <div className="relative mx-auto max-w-[1280px]">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10px] font-medium tracking-[.24em] text-[#FF9A4A]">
                AEGIS ONE / SECURITY TOOLS
              </p>
              <h2 className="mt-3 font-serif text-4xl font-medium tracking-[-.035em] text-white sm:text-5xl">
                Three tools. One trusted layer.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#91A2B6] sm:text-base">
              Choose a focused review for the message, link, or call you want to check.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {securityTools.map(({ id, title, description, signal, Icon, accent }, index) => (
              <article
                key={id}
                role="button"
                tabIndex={0}
                aria-label={`Open ${title}`}
                onClick={() => onNavigate(id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!event.repeat) onNavigate(id);
                  }
                }}
                className={`aegis-tool-card aegis-tool-card-${index + 1} group relative flex min-h-[284px] cursor-pointer flex-col overflow-hidden rounded-[22px] border border-white/[.1] bg-[#0D1D30]/90 p-7 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071425] sm:p-8`}
              >
                <div className="aegis-card-glow pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="relative flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`aegis-tool-icon aegis-tool-icon-${accent}`}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[9px] tracking-[.2em] text-[#9BE6D7]/65">
                      {signal}
                    </span>
                  </div>
                  <span className="font-serif text-5xl leading-none text-white/[.08]">
                    0{index + 1}
                  </span>
                </div>
                <div className="relative mt-auto pt-12">
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-white sm:text-[1.7rem]">
                    {title}
                  </h3>
                  <p className="mt-2 max-w-[330px] text-sm leading-6 text-[#B2BECC]">
                    {description}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#FF7100]/20 bg-[#FF7100]/[.06] px-3 py-2 text-xs font-semibold text-[#FF9A4A] transition-[color,border-color,background-color] duration-200 group-hover:border-[#FF7100]/40 group-hover:bg-[#FF7100]/[.12] group-hover:text-[#FFC27C]">
                    Open scanner
                    <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        data-scroll-reveal
        className="aegis-unified-section relative overflow-hidden border-y border-white/[.07] px-5 py-20 sm:px-8 sm:py-24 lg:px-14 xl:px-20"
      >
        <div className="aegis-section-glow aegis-section-glow-right" />
        <div className="relative mx-auto max-w-[1280px]">
          <div className="max-w-[700px]">
            <p className="font-mono text-[10px] font-medium tracking-[.24em] text-[#65DCC2]">
              A CLEAR THREE-STEP PROCESS
            </p>
            <h2 className="mt-3 font-serif text-4xl font-medium tracking-[-.035em] text-white sm:text-5xl">
              From first signal to clear next step.
            </h2>
          </div>

          <div className="aegis-process-grid relative mt-12">
            <span className="aegis-process-line" aria-hidden="true" />
            <ol className="relative grid list-none gap-8 p-0 md:grid-cols-3 md:gap-6">
              {[
                {
                  number: '01',
                  title: 'Submit',
                  description: 'Share a suspicious message, link, or call transcript.',
                },
                {
                  number: '02',
                  title: 'Analyze',
                  description: 'Review relevant context and threat signals in one place.',
                },
                {
                  number: '03',
                  title: 'Protect',
                  description: 'Use clear findings to choose a safer next step.',
                },
              ].map((step) => (
                <li key={step.number} className="aegis-process-step relative z-10 flex items-start gap-4 md:flex-col md:items-center md:text-center">
                  <span className="aegis-process-number flex size-12 shrink-0 items-center justify-center rounded-full border border-[#20A890]/35 bg-[#0A1B2C] font-mono text-xs tracking-wider text-[#9BE6D7]">
                    {step.number}
                  </span>
                  <div className="pt-1 md:pt-5">
                    <h3 className="font-serif text-2xl font-medium text-white">{step.title}</h3>
                    <p className="mt-2 max-w-[280px] text-sm leading-6 text-[#91A2B6] md:mx-auto">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section
        id="about"
        data-scroll-reveal
        className="aegis-unified-section aegis-about-section relative overflow-hidden border-b border-white/[.07] px-5 py-20 sm:px-8 sm:py-24 lg:px-14 xl:px-20"
      >
        <div className="aegis-section-glow aegis-section-glow-left aegis-about-glow" />
        <div className="relative z-10 mx-auto grid max-w-[1280px] gap-12 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:gap-20">
          <div className="max-w-[680px]">
            <p className="font-mono text-[10px] font-medium tracking-[.24em] text-[#FF9A4A]">
              AEGIS ONE / ABOUT
            </p>
            <h2 className="mt-4 font-serif text-4xl font-medium leading-tight tracking-[-.035em] text-white sm:text-6xl">
              Security for your digital world.
            </h2>
            <p className="mt-5 max-w-[600px] text-base leading-7 text-[#A5B3C4]">
              AEGIS ONE brings message, URL, and call analysis together to help you understand
              digital threats and choose a clearer next step.
            </p>
            <button
              type="button"
              onClick={() => scrollTo('security-tools')}
              className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#FFE65A]/25 bg-[#FFE65A]/[.06] px-5 py-3 text-xs font-semibold text-[#FFF1B0] transition-colors hover:border-[#FF7100]/50 hover:bg-[#FF7100]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              Explore security tools
              <ArrowRight className="size-3.5 text-[#FF9A4A]" aria-hidden="true" />
            </button>
          </div>

          <div className="aegis-about-list rounded-2xl border border-white/[.09] bg-[#0A1B2C]/65 p-6 sm:p-8">
            <p className="font-mono text-[9px] tracking-[.2em] text-white/40">ONE PLATFORM</p>
            <ol className="mt-5 divide-y divide-white/[.08]">
              {securityTools.map(({ title }, index) => (
                <li key={title} className="flex items-center gap-5 py-4 first:pt-0 last:pb-0">
                  <span className="font-serif text-2xl text-[#FFE65A]/70">0{index + 1}</span>
                  <span className="font-serif text-lg text-white/90">{title}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section
        id="security-history"
        data-scroll-reveal
        className="aegis-tools-section relative border-b border-white/[.07] px-5 py-20 sm:px-8 sm:py-24 lg:px-14 xl:px-20"
      >
        <div className="aegis-section-glow aegis-section-glow-right" />
        <div className="relative mx-auto max-w-[1280px]">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10px] font-medium tracking-[.24em] text-[#65DCC2]">
                YOUR SCAN RECORDS
              </p>
              <h2 className="mt-3 font-serif text-4xl font-medium tracking-[-.035em] text-white sm:text-5xl">
                Security history
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#91A2B6]">
              Review completed analyses and open their reports. Only scans submitted in this
              browser are shown here.
            </p>
          </div>

          {history.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-white/[.09] bg-[#0A1B2C]/65 px-6 py-10 text-center sm:px-10">
              <p className="font-serif text-2xl text-white">No completed scans yet.</p>
              <p className="mt-2 text-sm text-[#91A2B6]">
                Choose a scanner to create your first security report.
              </p>
              <button
                type="button"
                onClick={() => scrollTo('security-tools')}
                className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#FF9A4A] transition-colors hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
              >
                Choose a scanner
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
              <div className="mt-10 grid gap-3 lg:grid-cols-3">
                {history.slice(0, 3).map((report) => (
                  <article
                    key={report.id}
                    className="aegis-history-card flex flex-col rounded-2xl border border-white/[.09] bg-[#0A1B2C]/75 p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-[9px] tracking-[.16em] text-[#9BE6D7]/75">
                        {formatCategoryLabel(report.category).toUpperCase()}
                      </p>
                      <time
                        dateTime={report.timestamp}
                        className="text-[10px] tabular-nums text-white/40"
                      >
                        {formatTimestamp(report.timestamp)}
                      </time>
                    </div>
                    <h3 className="mt-5 line-clamp-2 font-serif text-xl leading-snug text-white">
                      {report.summary}
                    </h3>
                    <p className="mt-2 truncate font-mono text-[11px] text-white/45">
                      {report.inputPreview}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                      <div className="flex flex-col items-start gap-2">
                        <RiskBadge level={report.riskLevel} />
                        <span className="font-mono text-[8px] tracking-[.12em] text-white/35">
                          {report.mode === 'live' ? 'LIVE AI' : 'DEMO MODE'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewReport(report)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF9A4A] transition-colors hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                      >
                        View report
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {history.length > 3 && (
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-[#FF9A4A] transition-colors hover:text-[#FFC27C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
                >
                  View all scan records
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <footer className="border-t border-white/[.08] bg-[#071425] px-5 py-8 sm:px-8 lg:px-14 xl:px-20">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[.15em] text-white/50">
              AEGIS ONE · DIGITAL SECURITY INTELLIGENCE
            </p>
            <p className="mt-2 max-w-xl text-xs leading-5 text-white/40">
              Message, URL, and call transcript analysis—unified in one explainable security platform.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs text-white/45 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE65A]"
            >
              Settings
            </button>
            <p className="text-xs text-white/40">One Platform. Every Digital Threat.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
