"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Dumbbell, Utensils, Activity, Bot, Settings, FileText, TrendingUp, Pill } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workout", label: "Workout", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", icon: Utensils },
  { href: "/body", label: "Body", icon: Activity },
  { href: "/program", label: "Program", icon: FileText },
  { href: "/supplements", label: "Supplements", icon: Pill },
  { href: "/ai-coach", label: "AI Coach", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex flex-col w-60 min-h-screen bg-surface border-r border-border shrink-0">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-border">
        <TrendingUp size={22} className="text-amber-500" />
        <div>
          <div className="font-heading text-base text-white tracking-wide">NIGHT SHIFT</div>
          <div className="font-heading text-[10px] text-muted tracking-widest">ATHLETE</div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 h-10 rounded-lg text-sm transition-colors",
                active
                  ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                  : "text-muted hover:text-white hover:bg-border"
              )}
            >
              <Icon size={16} strokeWidth={active ? 2.5 : 1.75} />
              <span className={cn("font-body", active ? "font-medium" : "")}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
