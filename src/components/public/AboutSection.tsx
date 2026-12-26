import { Award, Briefcase, GraduationCap, MapPin, Sparkles } from 'lucide-react';
import type { Education, Experience, Profile } from '@/types/portfolio';
import { parseLineList, parseStringList, resolveMediaUrl } from '@/lib/utils';
import { SectionHeader } from '@/components/ui/SectionHeader';

interface AboutSectionProps {
  profile: Profile | null;
  education: Education[];
  experience: Experience[];
}

export function AboutSection({ profile, education, experience }: AboutSectionProps) {
  const imageUrl = resolveMediaUrl(profile?.profileImageUrl);
  const interests = parseStringList(profile?.careerInterests);
  const achievements = parseLineList(profile?.achievements);

  if (!profile && education.length === 0 && experience.length === 0) {
    return null;
  }

  return (
    <section id="about" className="reveal-section bg-[#FFFFFF] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="About Me"
          title="Engineering With Precision"
          subtitle={profile?.designation || undefined}
        />

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Portrait Card */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute -bottom-4 -right-4 h-full w-full rounded-[2rem] bg-[var(--color-primary)]/15"
              />
              <div className="relative overflow-hidden rounded-[2rem] border border-neutral-200 bg-[#111111] shadow-card">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={profile?.name || 'Profile portrait'}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex aspect-[4/5] w-full items-center justify-center bg-gradient-to-br from-[#111111] to-[#272727] p-8 text-center">
                    <span className="font-display-condensed text-6xl uppercase text-white/30">
                      {profile?.name || 'Profile'}
                    </span>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/45 to-transparent p-6 text-white">
                  <p className="text-xl font-bold">{profile?.name}</p>
                  {profile?.designation && (
                    <p className="mt-0.5 font-mono text-xs uppercase tracking-widest text-[var(--color-primary)]">
                      {profile.designation}
                    </p>
                  )}
                  {profile?.location && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/80">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{profile.location}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bio & Structured Highlights */}
          <div className="space-y-8 lg:col-span-7">
            {(profile?.bio || profile?.intro) && (
              <div className="space-y-4">
                <p className="text-lg leading-relaxed text-[#171717] md:text-xl md:leading-relaxed">
                  {profile?.bio || profile?.intro}
                </p>
              </div>
            )}

            {/* Dynamic Education & Experience Snapshot Cards */}
            {(education.length > 0 || experience.length > 0) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {experience[0] && (
                  <div className="rounded-2xl border border-neutral-200 bg-[#F5F5F5] p-5 transition hover:border-[var(--color-primary)]/40">
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                      Experience
                    </p>
                    <p className="mt-1 text-base font-bold text-[#111111]">
                      {experience[0].designation}
                    </p>
                    <p className="text-sm text-neutral-600">{experience[0].company}</p>
                  </div>
                )}
                {education[0] && (
                  <div className="rounded-2xl border border-neutral-200 bg-[#F5F5F5] p-5 transition hover:border-[var(--color-primary)]/40">
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#111111] text-white">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                      Education
                    </p>
                    <p className="mt-1 text-base font-bold text-[#111111]">
                      {education[0].degree}
                    </p>
                    <p className="text-sm text-neutral-600">{education[0].institution}</p>
                  </div>
                )}
              </div>
            )}

            {/* Career Interests */}
            {interests.length > 0 && (
              <div>
                <div className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  <span>Career Interests</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {interests.map((interest) => (
                    <span
                      key={interest}
                      className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm font-medium text-[#171717]"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Achievements */}
            {achievements.length > 0 && (
              <div>
                <div className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
                  <Award className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  <span>Achievements</span>
                </div>
                <ul className="space-y-2.5">
                  {achievements.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-xl bg-[#F5F5F5] px-4 py-3 text-sm text-[#171717]"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
