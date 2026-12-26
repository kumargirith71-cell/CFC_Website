import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Calendar, ExternalLink, FileText, GraduationCap, X } from 'lucide-react';
import type { Certification, Education } from '@/types/portfolio';
import { formatDateRange, resolveMediaUrl } from '@/lib/utils';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/StateDisplay';

interface EducationCertificationsSectionProps {
  education: Education[];
  certifications: Certification[];
}

export function EducationCertificationsSection({
  education,
  certifications,
}: EducationCertificationsSectionProps) {
  const [previewCert, setPreviewCert] = useState<Certification | null>(null);
  const previewUrl = resolveMediaUrl(previewCert?.fileUrl);
  const isPdf =
    previewCert?.fileType?.toLowerCase().includes('pdf') ||
    Boolean(previewUrl?.toLowerCase().endsWith('.pdf'));

  return (
    <section id="education" className="reveal-section bg-[#FFFFFF] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="Credentials"
          title="Education & Certifications"
          subtitle="Academic foundation and verified credentials managed dynamically from the CMS."
        />

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Education Column */}
          <div className={certifications.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'}>
            <div className="mb-5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-neutral-500">
              <GraduationCap className="h-4 w-4 text-[var(--color-primary)]" />
              <span>Education</span>
            </div>

            {education.length === 0 ? (
              <EmptyState title="No education records yet" />
            ) : (
              <div className="space-y-4">
                {education.map((edu) => {
                  const dateLabel = formatDateRange(edu.startDate, edu.endDate);
                  return (
                    <article
                      key={edu.id}
                      className="rounded-[2rem] border border-neutral-200 bg-[#F5F5F5] p-6 transition hover:border-[var(--color-primary)]/40 hover:bg-white hover:shadow-card sm:p-7"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#111111] text-white">
                          <GraduationCap className="h-5 w-5" />
                        </div>
                        {dateLabel && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-[11px] font-medium text-neutral-600">
                            <Calendar className="h-3 w-3 text-[var(--color-primary)]" />
                            {dateLabel}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 text-xl font-extrabold text-[#111111]">
                        {edu.degree}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-[var(--color-primary)]">
                        {edu.institution}
                      </p>
                      {edu.fieldOfStudy && (
                        <p className="mt-1 text-sm text-neutral-600">{edu.fieldOfStudy}</p>
                      )}
                      {edu.grade && (
                        <p className="mt-2 font-mono text-xs text-neutral-500">
                          Grade: {edu.grade}
                        </p>
                      )}
                      {edu.description && (
                        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                          {edu.description}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Certifications Column */}
          {certifications.length > 0 && (
            <div className="lg:col-span-6">
              <div className="mb-5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-neutral-500">
                <Award className="h-4 w-4 text-[var(--color-primary)]" />
                <span>Certifications</span>
              </div>

              <div className="space-y-4">
                {certifications.map((cert) => {
                  const fileUrl = resolveMediaUrl(cert.fileUrl);
                  return (
                    <article
                      key={cert.id}
                      className="rounded-[2rem] border border-neutral-200 bg-[#F5F5F5] p-6 transition hover:border-[var(--color-primary)]/40 hover:bg-white hover:shadow-card sm:p-7"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-white">
                          <Award className="h-5 w-5" />
                        </div>
                        {cert.issueDate && (
                          <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-medium text-neutral-600">
                            {cert.issueDate}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-4 text-lg font-extrabold text-[#111111]">
                        {cert.title}
                      </h3>
                      {cert.issuer && (
                        <p className="mt-0.5 text-sm font-semibold text-neutral-600">
                          {cert.issuer}
                        </p>
                      )}
                      {cert.credentialId && (
                        <p className="mt-1.5 font-mono text-[11px] text-neutral-500">
                          ID: {cert.credentialId}
                        </p>
                      )}

                      {(fileUrl || cert.credentialUrl) && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {fileUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewCert(cert)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[var(--color-primary)]"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Preview Certificate
                            </button>
                          )}
                          {cert.credentialUrl && (
                            <a
                              href={cert.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#171717] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Verify
                            </a>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Certificate Preview Modal */}
      <AnimatePresence>
        {previewCert && previewUrl && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={previewCert.title}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewCert(null)}
              className="absolute inset-0 bg-[#111111]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
                <div>
                  <h4 className="text-base font-bold text-[#111111]">
                    {previewCert.title}
                  </h4>
                  {previewCert.issuer && (
                    <p className="text-xs text-neutral-500">{previewCert.issuer}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-[#F5F5F5] px-4 py-2 text-xs font-semibold text-[#171717] transition hover:bg-[var(--color-primary)] hover:text-white"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewCert(null)}
                    aria-label="Close preview"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-white transition hover:bg-[var(--color-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto bg-[#F5F5F5] p-4">
                {isPdf ? (
                  <iframe
                    src={previewUrl}
                    title={previewCert.title}
                    className="h-[70vh] w-full rounded-xl bg-white"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={previewCert.title}
                    className="mx-auto max-h-[72vh] rounded-xl object-contain"
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
