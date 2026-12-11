
import {
  LayoutDashboard,
  Users,
  Tractor,
  Package,
  Wrench,
  CalendarDays,
  ClipboardList,
  ClipboardCheck,
  CloudSun,
  Droplets,
  BarChart3,
  Bell,
  Bot,
  Map,
  Sprout,
  UserCircle,
} from 'lucide-react';

// Frontend role permissions.
// Real authorization is enforced by the Spring Boot backend.
export const ROLE_PERMISSIONS = {
  farmer: [
    'overview',
    'farms',
    'gisMapping',
    'cropLifecycle',
    'profile',
    'inventory',
    'equipment',
    'equipmentBookings',
    'resources',
    'weather',
    'irrigation',
    'analytics',
    'aiAssistant',
    'notifications',
  ],

  field_worker: [
    'overview',
    'farms',
    'gisMapping',
    'cropLifecycle',
    'profile',
    'equipment',
    'equipmentBookings',
    'fieldWork',
    'weather',
    'irrigation',
    'analytics',
    'notifications',
  ],

  admin: [
    'overview',
    'users',
    'activity-history',
    'farms',
    'gisMapping',
    'cropLifecycle',
    'profile',
    'inventory',
    'equipment',
    'equipmentBookings',
    'resources',
    'weather',
    'irrigation',
    'analytics',
    'aiAssistant',
    'notifications',
  ],
};

// Sidebar navigation with section grouping
export const NAV_ITEMS = [
  {
    key: 'overview',
    label: 'Overview',
    path: '/overview',
    icon: LayoutDashboard,
    section: 'MAIN',
  },

  // FARM OPERATIONS
  {
    key: 'farms',
    label: 'Farm Management',
    path: '/farms',
    icon: Tractor,
    section: 'FARM OPERATIONS',
  },
  {
    key: 'gisMapping',
    label: 'GIS Farm Mapping',
    path: '/gis-farm-mapping',
    icon: Map,
    section: 'FARM OPERATIONS',
  },
  {
    key: 'cropLifecycle',
    label: 'Crop Lifecycle Tracking',
    path: '/crop-lifecycle-tracking',
    icon: Sprout,
    section: 'FARM OPERATIONS',
  },
  {
    key: 'weather',
    label: 'Weather Monitoring',
    path: '/weather',
    icon: CloudSun,
    section: 'FARM OPERATIONS',
  },
  {
    key: 'irrigation',
    label: 'Irrigation Scheduling',
    path: '/irrigation',
    icon: Droplets,
    section: 'FARM OPERATIONS',
  },

  // RESOURCE MANAGEMENT
  {
    key: 'inventory',
    label: 'Inventory Management',
    path: '/inventory',
    icon: Package,
    section: 'RESOURCE MANAGEMENT',
  },
  {
    key: 'equipment',
    label: 'Equipment Management',
    path: '/equipment',
    icon: Wrench,
    section: 'RESOURCE MANAGEMENT',
  },
  {
    key: 'equipmentBookings',
    label: 'Equipment Bookings',
    path: '/equipment/bookings',
    icon: CalendarDays,
    section: 'RESOURCE MANAGEMENT',
  },
  {
    key: 'resources',
    label: 'Farm Resource Planning',
    path: '/resources',
    icon: ClipboardList,
    section: 'RESOURCE MANAGEMENT',
  },
  {
    key: 'fieldWork',
    label: 'My Field Tasks',
    path: '/field-work',
    icon: ClipboardCheck,
    section: 'RESOURCE MANAGEMENT',
  },

  // INSIGHTS & INTELLIGENCE
  {
    key: 'analytics',
    label: 'Agricultural Analytics',
    path: '/analytics',
    icon: BarChart3,
    section: 'INSIGHTS & INTELLIGENCE',
  },
  {
    key: 'aiAssistant',
    label: 'AI Assistant',
    path: '/ai-assistant',
    icon: Bot,
    section: 'INSIGHTS & INTELLIGENCE',
  },

  // ADMINISTRATION
  {
    key: 'users',
    label: 'User & Access Management',
    path: '/users',
    icon: Users,
    section: 'ADMINISTRATION',
  },
  {
    key: 'notifications',
    label: 'Notifications',
    path: '/notifications',
    icon: Bell,
    section: 'ADMINISTRATION',
  },
  {
    key: 'profile',
    label: 'User Profile',
    path: '/profile',
    icon: UserCircle,
    section: 'ADMINISTRATION',
  },
];

// Normalize backend roles
export const normalizeRole = (role = '') =>
  role.toLowerCase().replace(/-/g, '_');

// Permission checking
export const can = (role, key) =>
  (ROLE_PERMISSIONS[normalizeRole(role)] || []).includes(key);

export const ROLES = ['farmer', 'field_worker', 'admin'];

// Capitalize role text
export const cap = (value = '') =>
  value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export const roleLabel = (role = '') =>
  cap(normalizeRole(role));
