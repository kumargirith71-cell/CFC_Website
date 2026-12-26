export type SkillCategory = 'BACKEND' | 'DATABASE' | 'FRONTEND' | 'DEVOPS' | 'TOOLS';

export type MessageStatus = 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED';

export interface Profile {
  id?: number;
  name: string;
  designation: string;
  intro?: string | null;
  bio?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  profileImageUrl?: string | null;
  availabilityStatus?: string | null;
  isAvailable?: boolean;
  careerInterests?: string | null;
  achievements?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  twitterUrl?: string | null;
  instagramUrl?: string | null;
  websiteUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HeroContent {
  id?: number;
  heading: string;
  subtitle?: string | null;
  description?: string | null;
  primaryCtaText?: string | null;
  primaryCtaLink?: string | null;
  secondaryCtaText?: string | null;
  secondaryCtaLink?: string | null;
  availabilityLabel?: string | null;
  availabilityText?: string | null;
  displayedDesignation?: string | null;
  backgroundMode?: string | null;
  heroImageUrl?: string | null;
  highlightTitle?: string | null;
  highlightSubtitle?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectImage {
  id: number;
  imageUrl: string;
  caption?: string | null;
  displayOrder: number;
}

export interface Project {
  id: number;
  title: string;
  slug?: string;
  shortDescription?: string | null;
  fullDescription?: string | null;
  technologies?: string | string[] | null;
  thumbnailUrl?: string | null;
  githubUrl?: string | null;
  liveUrl?: string | null;
  featured: boolean;
  published: boolean;
  displayOrder: number;
  images?: ProjectImage[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectPayload {
  title: string;
  shortDescription?: string | null;
  fullDescription?: string | null;
  technologies?: string | null;
  thumbnailUrl?: string | null;
  githubUrl?: string | null;
  liveUrl?: string | null;
  featured?: boolean;
  published?: boolean;
  displayOrder?: number;
}

export interface Skill {
  id: number;
  name: string;
  category: SkillCategory | string;
  proficiency?: number | null;
  iconUrl?: string | null;
  iconKey?: string | null;
  enabled: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SkillPayload {
  name: string;
  category: string;
  proficiency?: number | null;
  iconUrl?: string | null;
  iconKey?: string | null;
  enabled?: boolean;
  displayOrder?: number;
}

export interface Experience {
  id: number;
  company: string;
  designation: string;
  employmentType?: string | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  current?: boolean;
  description?: string | null;
  responsibilities?: string | null;
  technologies?: string | string[] | null;
  logoUrl?: string | null;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExperiencePayload {
  company: string;
  designation: string;
  employmentType?: string | null;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  current?: boolean;
  description?: string | null;
  responsibilities?: string | null;
  technologies?: string | null;
  logoUrl?: string | null;
  displayOrder?: number;
}

export interface Education {
  id: number;
  degree: string;
  institution: string;
  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  grade?: string | null;
  description?: string | null;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface EducationPayload {
  degree: string;
  institution: string;
  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  grade?: string | null;
  description?: string | null;
  displayOrder?: number;
}

export interface Certification {
  id: number;
  title: string;
  issuer?: string | null;
  issueDate?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
  fileUrl?: string | null;
  fileType?: string | null;
  description?: string | null;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CertificationPayload {
  title: string;
  issuer?: string | null;
  issueDate?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
  fileUrl?: string | null;
  fileType?: string | null;
  description?: string | null;
  displayOrder?: number;
}

export interface GalleryImage {
  id: number;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  imageUrl: string;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryPayload {
  title?: string | null;
  description?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
}

export interface Resume {
  id: number;
  title: string;
  fileName?: string | null;
  fileUrl: string;
  fileSize?: number | null;
  version?: string | null;
  published: boolean;
  uploadedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CharacterModel {
  id: number;
  name: string;
  description?: string | null;
  modelUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  isPublished: boolean;
  scale: number;
  positionX: number;
  positionY: number;
  positionZ: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  enableIdleAnimation: boolean;
  enableMouseParallax: boolean;
  enableScrollMotion: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CharacterModelPayload {
  name: string;
  modelUrl?: string | null;
  isPublished?: boolean;
  scale: number;
  positionX: number;
  positionY: number;
  positionZ: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  enableIdleAnimation: boolean;
  enableMouseParallax: boolean;
  enableScrollMotion: boolean;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  status: MessageStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactFormPayload {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export interface NavItemConfig {
  label: string;
  href: string;
  enabled?: boolean;
}

export interface WebsiteSettings {
  id?: number;
  siteTitle?: string | null;
  siteDescription?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  navItems?: string | NavItemConfig[] | null;
  footerText?: string | null;
  contactEmail?: string | null;
  contactLocation?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  twitterUrl?: string | null;
  instagramUrl?: string | null;
  websiteUrl?: string | null;
  sectionVisibility?: string | Record<string, boolean> | null;
  sectionOrder?: string | string[] | null;
  availabilityEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PortfolioAggregate {
  profile: Profile | null;
  hero: HeroContent | null;
  projects: Project[];
  skills: Skill[];
  experience: Experience[];
  education: Education[];
  certifications: Certification[];
  gallery: GalleryImage[];
  resume: Resume | null;
  settings: WebsiteSettings | null;
  character: CharacterModel | null;
}

export interface AdminUser {
  id?: number;
  email: string;
  name?: string | null;
  role?: string;
}

export interface AuthLoginResponse {
  token: string;
  tokenType?: string;
  expiresIn?: number;
  admin?: AdminUser;
  email?: string;
  name?: string;
  role?: string;
}

export interface RecentActivityItem {
  type: string;
  title: string;
  timestamp?: string;
  id?: number;
}

export interface AdminOverview {
  totalProjects: number;
  publishedProjects?: number;
  totalSkills: number;
  totalExperience: number;
  totalEducation?: number;
  totalCertifications: number;
  totalGalleryImages?: number;
  unreadMessages: number;
  totalMessages: number;
  recentMessages?: ContactMessage[];
  recentUpdates?: RecentActivityItem[];
  publishedResumeTitle?: string | null;
  publishedCharacterName?: string | null;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first?: boolean;
  last?: boolean;
}

export interface ReorderItem {
  id: number;
  displayOrder: number;
}

export interface ApiErrorBody {
  message?: string;
  error?: string;
  status?: number;
  errors?: Record<string, string>;
  fieldErrors?: Record<string, string>;
  timestamp?: string;
}
