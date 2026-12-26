import type {
  AdminOverview,
  AdminUser,
  ApiErrorBody,
  AuthLoginResponse,
  Certification,
  CertificationPayload,
  CharacterModel,
  CharacterModelPayload,
  ContactFormPayload,
  ContactMessage,
  Education,
  EducationPayload,
  Experience,
  ExperiencePayload,
  GalleryImage,
  GalleryPayload,
  HeroContent,
  MessageStatus,
  PageResponse,
  PortfolioAggregate,
  Profile,
  Project,
  ProjectImage,
  ProjectPayload,
  ReorderItem,
  Resume,
  Skill,
  SkillPayload,
  WebsiteSettings,
} from '@/types/portfolio';
import { API_BASE_URL } from './utils';
import {
  PORTFOLIO_CACHE_KEY,
  getCachedValue,
  invalidatePortfolioCache,
  setCachedValue,
} from './cache';

export const TOKEN_STORAGE_KEY = 'gk_admin_jwt_token';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let onUnauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures.
  }
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
  invalidateCache?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = false, invalidateCache = false, headers: customHeaders, body, ...rest } = options;

  const headers = new Headers(customHeaders);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isFormData && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body,
  });

  if (response.status === 401 && auth) {
    setStoredToken(null);
    if (onUnauthorizedHandler && !path.includes('/auth/login')) {
      onUnauthorizedHandler();
    }
  }

  if (response.status === 204) {
    if (invalidateCache) invalidatePortfolioCache();
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '');

  if (!response.ok) {
    const errBody = (payload && typeof payload === 'object' ? payload : {}) as ApiErrorBody;
    const message =
      errBody.message ||
      errBody.error ||
      (typeof payload === 'string' && payload.trim() ? payload.trim() : `Request failed (${response.status})`);
    const fieldErrors = errBody.fieldErrors || errBody.errors;
    throw new ApiError(message, response.status, fieldErrors);
  }

  if (invalidateCache) {
    invalidatePortfolioCache();
  }

  return payload as T;
}

export const publicApi = {
  async getPortfolio(forceRefresh = false): Promise<PortfolioAggregate> {
    if (!forceRefresh) {
      const cached = getCachedValue<PortfolioAggregate>(PORTFOLIO_CACHE_KEY);
      if (cached) return cached;
    }
    const data = await request<PortfolioAggregate>('/api/public/portfolio');
    setCachedValue(PORTFOLIO_CACHE_KEY, data);
    return data;
  },
  getProfile: () => request<Profile>('/api/public/profile'),
  getHero: () => request<HeroContent>('/api/public/hero'),
  getProjects: () => request<Project[]>('/api/public/projects'),
  getProject: (id: number | string) => request<Project>(`/api/public/projects/${id}`),
  getSkills: () => request<Skill[]>('/api/public/skills'),
  getExperience: () => request<Experience[]>('/api/public/experience'),
  getEducation: () => request<Education[]>('/api/public/education'),
  getCertifications: () => request<Certification[]>('/api/public/certifications'),
  getGallery: () => request<GalleryImage[]>('/api/public/gallery'),
  getResume: () => request<Resume | null>('/api/public/resume'),
  getSettings: () => request<WebsiteSettings>('/api/public/settings'),
  getCharacter: () => request<CharacterModel | null>('/api/public/character'),
  submitContact: (payload: ContactFormPayload) =>
    request<{ message?: string; id?: number }>('/api/public/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  // Auth & Overview
  login: (email: string, password: string) =>
    request<AuthLoginResponse>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<AdminUser>('/api/admin/auth/me', { auth: true }),
  getOverview: () => request<AdminOverview>('/api/admin/overview', { auth: true }),

  // Profile
  getProfile: () => request<Profile>('/api/admin/profile', { auth: true }),
  updateProfile: (payload: Partial<Profile>) =>
    request<Profile>('/api/admin/profile', {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  uploadProfilePhoto: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Profile>('/api/admin/profile/photo', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },

  // Hero
  getHero: () => request<HeroContent>('/api/admin/hero', { auth: true }),
  updateHero: (payload: Partial<HeroContent>) =>
    request<HeroContent>('/api/admin/hero', {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  uploadHeroImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<HeroContent>('/api/admin/hero/image', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },

  // Projects
  getProjects: () => request<Project[]>('/api/admin/projects', { auth: true }),
  createProject: (payload: ProjectPayload) =>
    request<Project>('/api/admin/projects', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: Partial<ProjectPayload>) =>
    request<Project>(`/api/admin/projects/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: number) =>
    request<void>(`/api/admin/projects/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),
  uploadProjectThumbnail: (id: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Project>(`/api/admin/projects/${id}/thumbnail`, {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },
  uploadProjectImages: (id: number, files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    return request<ProjectImage[] | Project>(`/api/admin/projects/${id}/images`, {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },
  deleteProjectImage: (id: number, imageId: number) =>
    request<void>(`/api/admin/projects/${id}/images/${imageId}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),
  reorderProjects: (items: ReorderItem[]) =>
    request<void>('/api/admin/projects/reorder', {
      method: 'PATCH',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(items),
    }),

  // Skills
  getSkills: () => request<Skill[]>('/api/admin/skills', { auth: true }),
  createSkill: (payload: SkillPayload) =>
    request<Skill>('/api/admin/skills', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  updateSkill: (id: number, payload: Partial<SkillPayload>) =>
    request<Skill>(`/api/admin/skills/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  deleteSkill: (id: number) =>
    request<void>(`/api/admin/skills/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),
  uploadSkillIcon: (id: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Skill>(`/api/admin/skills/${id}/icon`, {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },
  reorderSkills: (items: ReorderItem[]) =>
    request<void>('/api/admin/skills/reorder', {
      method: 'PATCH',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(items),
    }),

  // Experience
  getExperience: () => request<Experience[]>('/api/admin/experience', { auth: true }),
  createExperience: (payload: ExperiencePayload) =>
    request<Experience>('/api/admin/experience', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  updateExperience: (id: number, payload: Partial<ExperiencePayload>) =>
    request<Experience>(`/api/admin/experience/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  deleteExperience: (id: number) =>
    request<void>(`/api/admin/experience/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),
  uploadExperienceLogo: (id: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Experience>(`/api/admin/experience/${id}/logo`, {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },

  // Education
  getEducation: () => request<Education[]>('/api/admin/education', { auth: true }),
  createEducation: (payload: EducationPayload) =>
    request<Education>('/api/admin/education', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  updateEducation: (id: number, payload: Partial<EducationPayload>) =>
    request<Education>(`/api/admin/education/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  deleteEducation: (id: number) =>
    request<void>(`/api/admin/education/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),

  // Certifications
  getCertifications: () => request<Certification[]>('/api/admin/certifications', { auth: true }),
  createCertification: (payload: CertificationPayload) =>
    request<Certification>('/api/admin/certifications', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  updateCertification: (id: number, payload: Partial<CertificationPayload>) =>
    request<Certification>(`/api/admin/certifications/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  deleteCertification: (id: number) =>
    request<void>(`/api/admin/certifications/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),
  uploadCertificationFile: (id: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Certification>(`/api/admin/certifications/${id}/file`, {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },

  // Gallery
  getGallery: () => request<GalleryImage[]>('/api/admin/gallery', { auth: true }),
  uploadGalleryImage: (
    file: File,
    meta?: { title?: string; description?: string; category?: string },
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (meta?.title) formData.append('title', meta.title);
    if (meta?.description) formData.append('description', meta.description);
    if (meta?.category) formData.append('category', meta.category);
    return request<GalleryImage>('/api/admin/gallery/upload', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },
  updateGalleryImage: (id: number, payload: GalleryPayload) =>
    request<GalleryImage>(`/api/admin/gallery/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  deleteGalleryImage: (id: number) =>
    request<void>(`/api/admin/gallery/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),
  reorderGallery: (items: ReorderItem[]) =>
    request<void>('/api/admin/gallery/reorder', {
      method: 'PATCH',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(items),
    }),

  // Resume
  getResumes: () => request<Resume[]>('/api/admin/resume', { auth: true }),
  uploadResume: (file: File, title?: string, version?: string, publish = true) => {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    if (version) formData.append('version', version);
    formData.append('published', String(publish));
    return request<Resume>('/api/admin/resume', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },
  publishResume: (id: number) =>
    request<Resume>(`/api/admin/resume/${id}/publish`, {
      method: 'PATCH',
      auth: true,
      invalidateCache: true,
    }),
  deleteResume: (id: number) =>
    request<void>(`/api/admin/resume/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),

  // 3D Character Models
  getCharacters: () => request<CharacterModel[]>('/api/admin/character', { auth: true }),
  uploadCharacterModel: (
    file: File | null,
    config: Partial<CharacterModelPayload>,
  ) => {
    const formData = new FormData();
    if (file) formData.append('file', file);
    Object.entries(config).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });
    return request<CharacterModel>('/api/admin/character', {
      method: 'POST',
      auth: true,
      invalidateCache: true,
      body: formData,
    });
  },
  updateCharacter: (id: number, payload: Partial<CharacterModelPayload>) =>
    request<CharacterModel>(`/api/admin/character/${id}`, {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
  publishCharacter: (id: number) =>
    request<CharacterModel>(`/api/admin/character/${id}/publish`, {
      method: 'PATCH',
      auth: true,
      invalidateCache: true,
    }),
  deleteCharacter: (id: number) =>
    request<void>(`/api/admin/character/${id}`, {
      method: 'DELETE',
      auth: true,
      invalidateCache: true,
    }),

  // Contact Messages
  getMessages: (params?: { status?: MessageStatus | ''; page?: number; size?: number }) => {
    const search = new URLSearchParams();
    if (params?.status) search.set('status', params.status);
    if (params?.page !== undefined) search.set('page', String(params.page));
    if (params?.size !== undefined) search.set('size', String(params.size));
    const qs = search.toString();
    return request<PageResponse<ContactMessage> | ContactMessage[]>(
      `/api/admin/messages${qs ? `?${qs}` : ''}`,
      { auth: true },
    );
  },
  updateMessageStatus: (id: number, status: MessageStatus) =>
    request<ContactMessage>(`/api/admin/messages/${id}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),
  deleteMessage: (id: number) =>
    request<void>(`/api/admin/messages/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Website Settings
  getSettings: () => request<WebsiteSettings>('/api/admin/settings', { auth: true }),
  updateSettings: (payload: Partial<WebsiteSettings>) =>
    request<WebsiteSettings>('/api/admin/settings', {
      method: 'PUT',
      auth: true,
      invalidateCache: true,
      body: JSON.stringify(payload),
    }),
};
