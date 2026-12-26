import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Briefcase, Code2, Download, GraduationCap, Layers } from 'lucide-react';
import type {
  CharacterModel,
  Education,
  Experience,
  HeroContent,
  Profile,
  Resume,
  WebsiteSettings,
} from '@/types/portfolio';
import { parseNavItems, resolveMediaUrl } from '@/lib/utils';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { HeroWhiteNav, MobileDrawer } from './Navbar';

gsap.registerPlugin(ScrollTrigger);

const HeroCharacterCanvas = lazy(() => import('@/components/three/HeroCharacterCanvas'));

interface HeroSectionProps {
  profile: Profile | null;
  hero: HeroContent | null;
  character: CharacterModel | null;
  resume: Resume | null;
  settings: WebsiteSettings | null;
  experience: Experience[];
  education: Education[];
  projectCount: number;
  skillCount: number;
}

function CharacterLoadingFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full border border-white/25" />
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
      </div>
    </div>
  );
}

export function HeroSection({
  profile,
  hero,
  character,
  resume,
  settings,
  experience,
  education,
  projectCount,
  skillCount,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [heroScroll, setHeroScroll] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  const navItems = useMemo(() => parseNavItems(settings?.navItems), [settings?.navItems]);
  const headingLines = useMemo(() => {
    const raw = hero?.heading?.trim() || 'CREATE';
    return raw
      .split(/\r?\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [hero?.heading]);

  const brandName = profile?.name || settings?.siteTitle?.split('—')[0]?.trim() || 'Portfolio';
  const rawSecondaryLink = hero?.secondaryCtaLink?.trim() || '';
  const fallbackResumeLink =
    rawSecondaryLink && /^(https?:\/\/|\/)/i.test(rawSecondaryLink)
      ? rawSecondaryLink
      : null;
  const resumeUrl = resolveMediaUrl(resume?.fileUrl || fallbackResumeLink);
  const profileImageUrl = resolveMediaUrl(profile?.profileImageUrl);
  const primaryCtaText = hero?.primaryCtaText || 'EXPLORE MY WORK';
  const primaryCtaLink = hero?.primaryCtaLink || '#work';
  const secondaryCtaText = hero?.secondaryCtaText || 'DOWNLOAD RESUME';
  const showAvailability = settings?.availabilityEnabled !== false;
  const availabilityLabel = hero?.availabilityLabel || 'AVAILABLE FOR';
  const availabilityText =
    hero?.availabilityText || profile?.availabilityStatus || 'Opportunities';
  const displayedDesignation =
    hero?.displayedDesignation || hero?.subtitle || profile?.designation || '';
  const introText = hero?.description || profile?.intro || '';

  const primaryExperience = experience[0] || null;
  const primaryEducation = education[0] || null;

  const characterConfig = useMemo(() => {
    if (!character) return null;
    return {
      ...character,
      modelUrl: resolveMediaUrl(character.modelUrl),
      primaryColor: settings?.primaryColor || '#FF5A1F',
    };
  }, [character, settings?.primaryColor]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 34,
        opacity: 0,
        duration: 0.9,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.from('.hero-panel-reveal', {
        x: 42,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          setHeroScroll(Number(self.progress.toFixed(4)));
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const isSingleWord = headingLines.length === 1;

  return (
    <section
      id="top"
      ref={sectionRef}
      className="hero-orange-canvas relative min-h-screen w-full overflow-hidden text-white"
    >
      {/* Subtle oversized curved geometric arc accents inspired by Reference Image 1 */}
      <div
        aria-hidden="true"
        className="hero-arc-shape pointer-events-none absolute -left-32 top-[22%] z-[1] h-[420px] w-[420px] rounded-full opacity-80 md:h-[600px] md:w-[600px]"
      />
      <div
        aria-hidden="true"
        className="hero-arc-shape pointer-events-none absolute -top-28 left-[18%] z-[1] h-[300px] w-[300px] rounded-full opacity-70 md:h-[420px] md:w-[420px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-140px] left-[22%] z-[1] h-[360px] w-[360px] rounded-full border-[56px] border-white/[0.06]"
      />

      {/* Right Inset White Card Panel (Desktop split composition) */}
      <div
        aria-hidden="true"
        className="hero-panel-reveal pointer-events-none z-[2] hidden rounded-[2rem] bg-white shadow-panel lg:absolute lg:inset-y-6 lg:right-6 lg:block lg:w-[49.5%]"
      />

      {/* DESKTOP CENTER OVERLAPPING 3D CHARACTER STAGE (sits above white panel, behind text/CTAs) */}
      {isDesktop && (
        <div className="pointer-events-none absolute inset-0 z-[10] hidden lg:block">
          <div className="absolute bottom-0 left-[53%] h-[88%] w-[42%] max-w-[600px] -translate-x-1/2 xl:left-[52.5%]">
            <Suspense fallback={<CharacterLoadingFallback />}>
              <HeroCharacterCanvas
                config={characterConfig}
                scrollProgress={heroScroll}
                referenceImageUrl={profileImageUrl}
                className="h-full w-full"
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* Main Responsive Grid (z-20 ensures ALL headlines, intro, CTAs, nav & cards sit above 3D stage) */}
      <div className="relative z-[20] mx-auto flex min-h-screen max-w-[1480px] flex-col justify-between px-5 pb-6 pt-5 sm:px-8 lg:px-10 lg:py-6">
        {/* Top Row: Brand Wordmark (left orange) + Minimalist Nav (right white panel) */}
        <header className="relative z-30 flex items-center justify-between gap-4 pt-1 lg:px-4">
          <a
            href="#top"
            className="hero-reveal inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-white/95 transition hover:opacity-80 sm:text-lg"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white" />
            <span>{brandName}</span>
          </a>

          <div className="lg:pr-6">
            <HeroWhiteNav
              navItems={navItems}
              onOpenDrawer={() => setDrawerOpen(true)}
            />
          </div>
        </header>

        {/* Center Hero Split Area */}
        <div className="relative my-6 grid flex-1 grid-cols-1 items-center gap-8 lg:my-0 lg:grid-cols-12 lg:gap-0">
          {/* LEFT ORANGE ZONE: Bold Condensed Headline + Intro + CTAs */}
          <div className="relative z-20 flex flex-col justify-center lg:col-span-6 lg:px-4 lg:pr-24 xl:pr-32">
            {displayedDesignation && (
              <div className="hero-reveal mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-[#111111]/20 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-white backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span>{displayedDesignation}</span>
              </div>
            )}

            <h1
              className={
                isSingleWord
                  ? 'hero-reveal font-display-condensed uppercase text-white drop-shadow-[0_14px_30px_rgba(17,17,17,0.18)] text-[clamp(5.2rem,14vw,11.5rem)]'
                  : 'hero-reveal font-display-condensed uppercase text-white drop-shadow-[0_14px_30px_rgba(17,17,17,0.18)] text-[clamp(4rem,9.2vw,7.9rem)]'
              }
            >
              {headingLines.map((line, i) => (
                <span key={`${line}-${i}`} className="block">
                  {line}
                </span>
              ))}
            </h1>

            {introText && (
              <p className="hero-reveal mt-5 max-w-md text-base leading-relaxed text-white/92 sm:text-lg">
                {introText}
              </p>
            )}

            <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href={primaryCtaLink}
                className="group inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#111111] shadow-pill transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#111111] hover:text-white"
              >
                <span>{primaryCtaText}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              {resumeUrl ? (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-[#111111]/20 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.13em] text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-[#111111]/35"
                >
                  <Download className="h-4 w-4" />
                  <span>{secondaryCtaText}</span>
                </a>
              ) : (
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-[#111111]/20 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.13em] text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-[#111111]/35"
                >
                  <span>Let&apos;s Talk</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Mobile / Tablet 3D Character Stage (single active WebGL context) */}
          {!isDesktop && (
            <div className="relative z-10 mx-auto h-[340px] w-full max-w-[420px] sm:h-[400px] lg:hidden">
              <Suspense fallback={<CharacterLoadingFallback />}>
                <HeroCharacterCanvas
                  config={characterConfig}
                  scrollProgress={heroScroll}
                  referenceImageUrl={profileImageUrl}
                  className="h-full w-full"
                />
              </Suspense>
            </div>
          )}

          {/* RIGHT WHITE PANEL CONTENT (Availability + Dynamic Highlight Card) */}
          <div className="hero-panel-reveal relative z-20 flex flex-col justify-between gap-6 rounded-[2rem] bg-white p-6 text-[#171717] shadow-panel lg:col-span-6 lg:h-[calc(100vh-11rem)] lg:bg-transparent lg:p-10 lg:pr-12 lg:shadow-none">
            <div className="flex flex-1 flex-col justify-center lg:ml-auto lg:max-w-[260px] lg:text-left">
              {showAvailability && (
                <div>
                  <div className="mb-2.5 inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
                    <span>{availabilityLabel}</span>
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-primary)]" />
                    </span>
                  </div>
                  <p className="text-2xl font-extrabold leading-tight tracking-tight text-[#111111] sm:text-3xl">
                    {availabilityText}
                  </p>
                  {profile?.location && (
                    <p className="mt-2 font-mono text-xs text-neutral-500">
                      {profile.location}
                    </p>
                  )}
                </div>
              )}

              {(projectCount > 0 || skillCount > 0) && (
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#F5F5F5] p-3.5">
                    <div className="flex items-center gap-1.5 text-[var(--color-primary)]">
                      <Layers className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        Projects
                      </span>
                    </div>
                    <p className="mt-1 font-display-condensed text-3xl text-[#111111]">
                      {String(projectCount).padStart(2, '0')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F5F5F5] p-3.5">
                    <div className="flex items-center gap-1.5 text-[var(--color-primary)]">
                      <Code2 className="h-3.5 w-3.5" />
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                        Skills
                      </span>
                    </div>
                    <p className="mt-1 font-display-condensed text-3xl text-[#111111]">
                      {String(skillCount).padStart(2, '0')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom-right Dynamic Highlight Card (NO fake testimonials) */}
            {(primaryExperience || primaryEducation) && (
              <div className="rounded-2xl border border-neutral-100 bg-[#F5F5F5] p-5 lg:ml-auto lg:w-full lg:max-w-[300px]">
                {primaryExperience ? (
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--color-primary)]">
                      <Briefcase className="h-3.5 w-3.5" />
                      <span>Current Focus</span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#111111]">
                      {primaryExperience.designation}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-neutral-600">
                      {primaryExperience.company}
                    </p>
                  </div>
                ) : null}

                {primaryEducation && (
                  <div
                    className={
                      primaryExperience
                        ? 'mt-3.5 border-t border-neutral-200/80 pt-3.5'
                        : ''
                    }
                  >
                    <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                      <GraduationCap className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                      <span>Education</span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold leading-snug text-[#111111]">
                      {primaryEducation.degree}
                    </p>
                    <p className="mt-0.5 text-[11px] text-neutral-600">
                      {primaryEducation.institution}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-left Social Row */}
        <footer className="hero-reveal relative z-30 flex items-center justify-between pt-2 lg:px-4">
          <SocialLinks profile={profile} settings={settings} variant="hero" />
          <a
            href="#about"
            className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#171717]/60 transition hover:text-[var(--color-primary)] lg:inline-flex lg:pr-10"
          >
            <span>Scroll to explore</span>
            <span className="h-px w-8 bg-current" />
          </a>
        </footer>
      </div>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        navItems={navItems}
        profile={profile}
        settings={settings}
        resumeUrl={resumeUrl}
      />
    </section>
  );
}
