export interface DemoRoleSpec {
  id: string;
  label: string;
  entryFile: string;
}

export interface ProjectDemoSpec {
  projectId: string;
  appTitle: string;
  roles: DemoRoleSpec[];
}

export const DEMO_SPECS: Record<string, ProjectDemoSpec> = {
  'likhang-kamay': {
    projectId: 'likhang-kamay',
    appTitle: 'LikhangKamay',
    roles: [
      { id: 'guest', label: 'Guest', entryFile: 'guest/storefront.html' },
      { id: 'buyer', label: 'Buyer', entryFile: 'buyer/storefront.html' },
      { id: 'artisan', label: 'Artisan', entryFile: 'artisan/dashboard.html' },
      { id: 'staff', label: 'Staff', entryFile: 'staff/dashboard.html' },
      { id: 'supplier', label: 'Supplier', entryFile: 'supplier/dashboard.html' },
      { id: 'super-admin', label: 'Super Admin', entryFile: 'super-admin/dashboard.html' },
    ],
  },
  'pastil-ni-liling': {
    projectId: 'pastil-ni-liling',
    appTitle: 'Pastil ni Liling',
    roles: [
      { id: 'guest', label: 'Guest', entryFile: 'guest/storefront.html' },
      { id: 'customer', label: 'Customer', entryFile: 'customer/dashboard.html' },
      { id: 'franchisee', label: 'Branch / POS', entryFile: 'franchisee/pos-cashier.html' },
      { id: 'admin', label: 'Super Admin', entryFile: 'admin/analytics.html' },
    ],
  },
  'linggit-event-suite': {
    projectId: 'linggit-event-suite',
    appTitle: 'Linggit Event Suite',
    roles: [
      { id: 'guest', label: 'Guest', entryFile: 'guest/invitation.html' },
    ],
  },
};

export function hasProjectDemo(projectId: string): boolean {
  return Boolean(DEMO_SPECS[projectId]);
}
