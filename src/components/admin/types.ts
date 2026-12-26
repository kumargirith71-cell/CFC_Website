import type { LucideIcon } from 'lucide-react';
import {
  Award,
  Box,
  Briefcase,
  FileText,
  FolderKanban,
  GraduationCap,
  Image,
  LayoutDashboard,
  Layers,
  Mail,
  Settings,
  Sparkles,
  User,
  UserCircle,
} from 'lucide-react';

export type AdminModuleId =
  | 'overview'
  | 'profile'
  | 'hero'
  | 'about'
  | 'projects'
  | 'skills'
  | 'experience'
  | 'education'
  | 'certifications'
  | 'gallery'
  | 'resume'
  | 'character'
  | 'messages'
  | 'settings';

export interface AdminNavItem {
  id: AdminModuleId;
  label: string;
  shortLabel: string;
  description: string;
  group: 'main' | 'content' | 'assets' | 'system';
  icon: LucideIcon;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: 'overview',
    label: 'Dashboard Overview',
    shortLabel: 'Overview',
    description: 'Portfolio health, metrics, recent enquiries and content activity.',
    group: 'main',
    icon: LayoutDashboard,
  },
  {
    id: 'profile',
    label: 'Profile Management',
    shortLabel: 'Profile',
    description: 'Personal identity, contact details, photo and social profiles.',
    group: 'main',
    icon: UserCircle,
  },
  {
    id: 'hero',
    label: 'Hero Section',
    shortLabel: 'Hero Section',
    description: 'Above-the-fold headline, CTAs, availability badge and preview.',
    group: 'content',
    icon: Sparkles,
  },
  {
    id: 'about',
    label: 'About Me',
    shortLabel: 'About Me',
    description: 'Biography, highlights, career interests and achievements.',
    group: 'content',
    icon: User,
  },
  {
    id: 'projects',
    label: 'Projects Management',
    shortLabel: 'Projects',
    description: 'CRUD projects, thumbnails, multi-screenshot galleries and order.',
    group: 'content',
    icon: FolderKanban,
  },
  {
    id: 'skills',
    label: 'Skills Management',
    shortLabel: 'Skills',
    description: 'Categorized technical stack, proficiency levels, icons and order.',
    group: 'content',
    icon: Layers,
  },
  {
    id: 'experience',
    label: 'Experience Management',
    shortLabel: 'Experience',
    description: 'Roles, employment timeline, responsibilities and company logos.',
    group: 'content',
    icon: Briefcase,
  },
  {
    id: 'education',
    label: 'Education Management',
    shortLabel: 'Education',
    description: 'Degrees, institutions, grades and academic details.',
    group: 'content',
    icon: GraduationCap,
  },
  {
    id: 'certifications',
    label: 'Certifications',
    shortLabel: 'Certifications',
    description: 'Credentials, issuers, verification links and certificate files.',
    group: 'content',
    icon: Award,
  },
  {
    id: 'gallery',
    label: 'Gallery Management',
    shortLabel: 'Gallery',
    description: 'Multi-image uploads, captions, categories and display order.',
    group: 'assets',
    icon: Image,
  },
  {
    id: 'resume',
    label: 'Resume Management',
    shortLabel: 'Resume',
    description: 'Upload PDF versions, preview inline and publish the active copy.',
    group: 'assets',
    icon: FileText,
  },
  {
    id: 'character',
    label: '3D Character',
    shortLabel: '3D Character',
    description: 'Upload GLB/GLTF models, live studio preview, transforms and versions.',
    group: 'assets',
    icon: Box,
  },
  {
    id: 'messages',
    label: 'Contact Messages',
    shortLabel: 'Messages',
    description: 'Review incoming enquiries, filter by status and manage inbox.',
    group: 'system',
    icon: Mail,
  },
  {
    id: 'settings',
    label: 'Website Settings',
    shortLabel: 'Settings',
    description: 'Site metadata, theme colors, navigation, section order and visibility.',
    group: 'system',
    icon: Settings,
  },
];

export const ADMIN_NAV_GROUPS: { id: AdminNavItem['group']; label: string }[] = [
  { id: 'main', label: 'Workspace' },
  { id: 'content', label: 'Portfolio Content' },
  { id: 'assets', label: 'Media & 3D' },
  { id: 'system', label: 'System' },
];
