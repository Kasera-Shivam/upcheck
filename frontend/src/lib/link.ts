import {
  ActivityIcon,
  CreditCardIcon,
  SettingsIcon,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export const NAV: NavItem[] = [
  { to: "/monitors", label: "Monitors", icon: ActivityIcon },
  { to: "/plans", label: "Plans & Billing", icon: CreditCardIcon },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export const LINKS = [
  { to: "/monitors", label: "Monitors" },
  { to: "/plans", label: "Plans" },
  { to: "/settings", label: "Settings" },
];
