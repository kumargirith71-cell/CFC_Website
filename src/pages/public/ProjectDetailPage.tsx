import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Github, Star } from 'lucide-react';
import type { Project } from '@/types/portfolio';
import { publicApi } from '@/lib/api';
import { parseStringList, resolveMediaUrl } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/StateDisplay';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    publicApi
      .getProject(id)
      .then((res) => {
        setProject(res);
        document.title = `${res.title} — Project`;
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Project not found.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] px-6 py-16">
        <div className="mx-auto max-w-4xl space-y-6">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-16 w-2/3" />
          <Skeleton className="h-80 w-full rounded-[2rem]" />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F5] p-6">
        <ErrorState
          title="Project not found"
          message={error || 'This project may have been unpublished or removed.'}
        />
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#111111] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to portfolio
        </Link>
      </div>
    );
  }

  const tags = parseStringList(project.technologies);
  const thumbUrl = resolveMediaUrl(project.thumbnailUrl);
  const galleryImages = (project.images || [])
    .map((img) => ({
      id: img.id,
      url: resolveMediaUrl(img.imageUrl),
      caption: img.caption ?? null,
    }))
    .filter((item): item is { id: number; url: string; caption: string | null } =>
      Boolean(item.url),
    );

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#171717]">
      <div className="hero-orange-canvas px-5 pb-16 pt-8 text-white sm:px-8">
        <div className="mx-auto max-w-5xl">
          <Link
            to="/#work"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm transition hover:bg-white hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {project.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                <Star className="h-3 w-3 fill-[var(--color-primary)] text-[var(--color-primary)]" />
                Featured Project
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display-condensed text-5xl uppercase leading-[0.9] sm:text-7xl">
            {project.title}
          </h1>

          {project.shortDescription && (
            <p className="mt-4 max-w-2xl text-lg text-white/90">
              {project.shortDescription}
            </p>
          )}

          {(project.githubUrl || project.liveUrl) && (
            <div className="mt-7 flex flex-wrap gap-3">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#111111] transition hover:bg-[#111111] hover:text-white"
                >
                  <ExternalLink className="h-4 w-4" />
                  Live Demo
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-white/10 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/20"
                >
                  <Github className="h-4 w-4" />
                  GitHub Repository
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <main className="mx-auto -mt-8 max-w-5xl px-5 pb-20 sm:px-8">
        <div className="overflow-hidden rounded-[2rem] bg-white p-6 shadow-panel sm:p-10">
          {thumbUrl && (
            <div className="mb-8 overflow-hidden rounded-[1.5rem] bg-[#111111]">
              <img
                src={thumbUrl}
                alt={project.title}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          )}

          {project.fullDescription && (
            <div className="prose max-w-none">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
                Overview
              </h2>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-neutral-700 sm:text-lg">
                {project.fullDescription}
              </p>
            </div>
          )}

          {tags.length > 0 && (
            <div className="mt-8 border-t border-neutral-100 pt-6">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">
                Technology Stack
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-neutral-200 bg-[#F5F5F5] px-4 py-1.5 font-mono text-xs font-medium text-[#171717]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {galleryImages.length > 0 && (
            <div className="mt-10 border-t border-neutral-100 pt-8">
              <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">
                Screenshots
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {galleryImages.map((img) => (
                  <figure key={img.id} className="overflow-hidden rounded-2xl border border-neutral-200 bg-[#F5F5F5]">
                    <img
                      src={img.url}
                      alt={img.caption || project.title}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    {img.caption && (
                      <figcaption className="px-4 py-2.5 text-xs text-neutral-600">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
