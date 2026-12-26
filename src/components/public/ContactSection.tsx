import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import type { Profile, WebsiteSettings } from '@/types/portfolio';
import { ApiError, publicApi } from '@/lib/api';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SocialLinks } from '@/components/ui/SocialLinks';

interface ContactSectionProps {
  profile: Profile | null;
  settings: WebsiteSettings | null;
}

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

export function ContactSection({ profile, settings }: ContactSectionProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const email = profile?.email || settings?.contactEmail || null;
  const location = profile?.location || settings?.contactLocation || null;

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Please enter your name.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      next.message = 'Message must be at least 10 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittedMessage(null);
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await publicApi.submitContact({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim() || undefined,
        message: form.message.trim(),
      });
      setSubmittedMessage(
        res?.message || 'Thank you! Your message has been sent successfully.',
      );
      setForm(INITIAL_FORM);
      setErrors({});
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setErrors(err.fieldErrors as Partial<Record<keyof FormState, string>>);
        }
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to send message right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="reveal-section bg-[#F5F5F5] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="overflow-hidden rounded-[2.5rem] bg-[#111111] shadow-panel">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Orange Callout Panel */}
            <div className="hero-orange-canvas relative flex flex-col justify-between p-8 text-white sm:p-10 lg:col-span-5 lg:p-12">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.22em] text-white/90">
                  <span className="h-2 w-2 rounded-full bg-white" />
                  <span>Contact</span>
                </div>
                <h2 className="font-display-condensed text-5xl uppercase leading-[0.9] text-white sm:text-6xl">
                  Let&apos;s Build Something Great
                </h2>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/90 sm:text-base">
                  Have a backend engineering opportunity, freelance project, or collaboration idea? Send a message directly into the inbox.
                </p>
              </div>

              <div className="mt-10 space-y-5">
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="flex items-center gap-3 text-sm font-medium text-white transition hover:opacity-80"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                      <Mail className="h-4 w-4" />
                    </span>
                    <span className="break-all">{email}</span>
                  </a>
                )}
                {location && (
                  <div className="flex items-center gap-3 text-sm font-medium text-white">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <span>{location}</span>
                  </div>
                )}

                <div className="pt-2">
                  <SocialLinks profile={profile} settings={settings} variant="hero" />
                </div>
              </div>
            </div>

            {/* Right Dark / White Form Area */}
            <div className="bg-white p-8 sm:p-10 lg:col-span-7 lg:p-12">
              <SectionHeader
                eyebrow="Send Enquiry"
                title="Drop a Message"
                className="mb-8 md:mb-8"
              />

              {submittedMessage && (
                <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>{submittedMessage}</span>
                </div>
              )}

              {submitError && (
                <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                    >
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-4 py-3 text-sm text-[#171717] outline-none transition focus:border-[var(--color-primary)] focus:bg-white"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-4 py-3 text-sm text-[#171717] outline-none transition focus:border-[var(--color-primary)] focus:bg-white"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="What would you like to discuss?"
                    className="w-full rounded-xl border border-neutral-200 bg-[#F5F5F5] px-4 py-3 text-sm text-[#171717] outline-none transition focus:border-[var(--color-primary)] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell me about the role, project scope, or question..."
                    className="w-full resize-y rounded-xl border border-neutral-200 bg-[#F5F5F5] px-4 py-3 text-sm text-[#171717] outline-none transition focus:border-[var(--color-primary)] focus:bg-white"
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#111111] px-8 py-4 text-xs font-extrabold uppercase tracking-[0.16em] text-white transition-all hover:bg-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
