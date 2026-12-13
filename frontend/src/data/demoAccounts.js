export const DEMO_ACCOUNTS = {
  member: {
    email: "alex@taskflow.dev",
    password: "Password123!",
    label: "Demo member",
    detail: "Alex Morgan · 12 tasks",
  },
  admin: {
    email: "admin@taskflow.dev",
    password: "Admin12345!",
    label: "Demo admin",
    detail: "Avery Stone · platform access",
  },
};

// Set VITE_SHOW_DEMO_ACCOUNTS=false for a deployment without demo shortcuts.
export const SHOW_DEMO_ACCOUNTS =
  import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== "false";
