export const ACTION_LABELS = {
  view: "View",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  publish: "Publish",
  status: "Status",
  convert: "Convert to Store",
  reply: "Reply",
  viewLogs: "Audit Logs"
};

export const PERMISSION_GROUPS = [
  {
    id: "franchise_hq",
    title: "Franchise Network (HQ)",
    description: "Control salon franchise stores, billing plans, leads, support desk, and platform settings.",
    modules: [
      { key: "stores", label: "Franchise Stores", desc: "Create stores, edit details & issue credentials", actions: ["view", "create", "edit", "status"] },
      { key: "leads", label: "Franchise Leads", desc: "Website franchise enquiries & convert to store", actions: ["view", "edit", "convert"] },
      { key: "plans", label: "Plans & Billing", desc: "Franchise royalty plans & subscriptions", actions: ["view", "create", "edit"] },
      { key: "support", label: "Support Desk", desc: "Reply to franchise store tickets", actions: ["view", "reply", "status"] },
      { key: "platform", label: "Platform Settings & Audit", desc: "Maintenance mode, HQ defaults & logs", actions: ["view", "edit", "viewLogs"] }
    ]
  },
  {
    id: "mini_web_cms",
    title: "Styluxe Mini Website CMS",
    description: "Control what content HQ staff can create, edit, publish, or delete on Styluxe Web.",
    modules: [
      { key: "overview", label: "Dashboard", desc: "Overview KPIs and activity", actions: ["view"] },
      { key: "brand", label: "Home & Brand", desc: "Hero copy, contact details & gallery moments", actions: ["view", "edit", "publish"] },
      { key: "services", label: "Services Catalog", desc: "Manage public visibility of salon services", actions: ["view", "edit"] },
      { key: "offers", label: "Global Offers", desc: "Promotional banners & coupon codes", actions: ["view", "create", "edit", "delete", "publish"] },
      { key: "reviews", label: "Reviews Management", desc: "Client, stylist & franchise partner reviews", actions: ["view", "create", "edit", "delete", "publish"] },
      { key: "blogs", label: "News & Blogs", desc: "Salon articles, rich text & SEO publishing", actions: ["view", "create", "edit", "delete", "publish"] },
      { key: "franchise", label: "Franchise Listings", desc: "City franchise opportunity pages", actions: ["view", "create", "edit", "delete"] }
    ]
  },
  {
    id: "team_system",
    title: "Team & Access Control",
    description: "Manage HQ admin staff accounts and role permissions.",
    modules: [
      { key: "team", label: "Staff & Permissions", desc: "Create HQ team members & assign permissions", actions: ["view", "create", "edit", "delete"] }
    ]
  }
];

export const PERMISSION_MODULES = PERMISSION_GROUPS.flatMap((g) => g.modules);

export const buildFullPermissions = () =>
  Object.fromEntries(PERMISSION_MODULES.map((m) => [m.key, [...m.actions]]));

export const ROLE_PRESETS = [
  {
    id: "super_admin",
    label: "Super Admin",
    role: "SUPER_ADMIN",
    designation: "Super Administrator",
    description: "Full unrestricted access to Franchise HQ & Styluxe CMS",
    permissions: buildFullPermissions()
  },
  {
    id: "franchise_manager",
    label: "Franchise Manager",
    role: "MANAGER",
    designation: "Franchise Expansion Manager",
    description: "Onboard stores, issue credentials, manage leads, plans & support",
    permissions: {
      overview: ["view"],
      stores: ["view", "create", "edit", "status"],
      leads: ["view", "edit", "convert"],
      plans: ["view", "create", "edit"],
      support: ["view", "reply", "status"],
      franchise: ["view", "create", "edit"]
    }
  },
  {
    id: "content_writer",
    label: "Content / Blog Writer",
    role: "STAFF",
    designation: "Content Writer & Editor",
    description: "Write & edit salon blogs and reviews without delete permissions",
    permissions: {
      overview: ["view"],
      blogs: ["view", "create", "edit"],
      reviews: ["view", "create", "edit"]
    }
  },
  {
    id: "marketing_publisher",
    label: "Marketing & Publisher",
    role: "MANAGER",
    designation: "Marketing & SEO Specialist",
    description: "Full control over Blogs, Offers, Reviews & Home Brand",
    permissions: {
      overview: ["view"],
      brand: ["view", "edit", "publish"],
      blogs: ["view", "create", "edit", "delete", "publish"],
      offers: ["view", "create", "edit", "delete", "publish"],
      reviews: ["view", "create", "edit", "delete", "publish"]
    }
  },
  {
    id: "support_exec",
    label: "Support Executive",
    role: "STAFF",
    designation: "Franchise Support Executive",
    description: "Handle franchise store support tickets & view stores/leads",
    permissions: {
      overview: ["view"],
      support: ["view", "reply", "status"],
      stores: ["view"],
      leads: ["view", "edit"]
    }
  }
];

export function normalizePermissions(raw, role = "STAFF") {
  const upper = String(role || "").toUpperCase().trim();
  if (upper === "SUPER_ADMIN" || upper === "ADMIN") {
    return buildFullPermissions();
  }
  if (!raw || typeof raw !== "object") return { overview: ["view"] };
  return { overview: ["view"], ...raw };
}

export function countEnabledModules(permissions, role) {
  const norm = normalizePermissions(permissions, role);
  return Object.values(norm).filter((arr) => Array.isArray(arr) && arr.length > 0).length;
}
