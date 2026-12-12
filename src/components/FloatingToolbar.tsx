import React, { useEffect, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Layers,
  Moon,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import {
  isDarkModeEnabled,
  setDarkModeEnabled,
  subscribeThemeChange,
} from "@/lib/theme";

const TOOLBAR_COLLAPSED_KEY = "emwave-toolbar-collapsed";

interface NavSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_SECTIONS: NavSection[] = [
  { id: "converter", label: "Converter", icon: SlidersHorizontal },
  { id: "materials", label: "Materials", icon: Layers },
  { id: "equations", label: "Equations", icon: BookOpen },
  { id: "faq", label: "FAQ", icon: HelpCircle },
];

export default function FloatingToolbar() {
  const [isDark, setIsDark] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("converter");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(isDarkModeEnabled());

    try {
      const savedCollapsed = window.localStorage.getItem(TOOLBAR_COLLAPSED_KEY);
      if (savedCollapsed === "true") {
        setIsCollapsed(true);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }

    return subscribeThemeChange((nextIsDark) => {
      setIsDark(nextIsDark);
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const elements = NAV_SECTIONS.map((sec) =>
      document.getElementById(sec.id)
    ).filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const updateActiveByScroll = () => {
      const threshold = window.scrollY + window.innerHeight * 0.35;
      let current = elements[0].id;
      for (const el of elements) {
        if (el.offsetTop <= threshold) {
          current = el.id;
        }
      }
      setActiveSection(current);
    };

    updateActiveByScroll();
    window.addEventListener("scroll", updateActiveByScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActiveByScroll);
    };
  }, []);

  function handleToggleTheme() {
    const next = !isDark;
    setIsDark(next);
    setDarkModeEnabled(next);
  }

  function handleToggleCollapse(nextCollapsed: boolean) {
    setIsCollapsed(nextCollapsed);
    try {
      window.localStorage.setItem(
        TOOLBAR_COLLAPSED_KEY,
        nextCollapsed ? "true" : "false"
      );
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function handleScrollTop() {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (isCollapsed) {
    return (
      <div className="fixed right-4 bottom-4 z-40 print:hidden">
        <button
          type="button"
          onClick={() => handleToggleCollapse(false)}
          aria-label="Expand bottom toolbar"
          title="Show toolbar"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-hairline-strong bg-canvas/95 px-3.5 text-xs font-medium text-ink shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-md transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
          <span>Toolbar</span>
        </button>
      </div>
    );
  }

  return (
    <nav
      aria-label="Quick navigation and theme toolbar"
      className="fixed bottom-4 left-1/2 z-40 max-w-[calc(100vw-24px)] -translate-x-1/2 print:hidden"
    >
      <div className="flex items-center gap-1 rounded-full border border-hairline-strong bg-canvas/95 p-1.5 text-ink shadow-[0_8px_28px_rgba(0,0,0,0.12)] backdrop-blur-md dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
        {/* Section jump links */}
        <div className="flex items-center gap-0.5">
          {NAV_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                aria-label={sec.label}
                title={sec.label}
                aria-current={isActive ? "location" : undefined}
                className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)] sm:px-3 ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-body hover:bg-surface-soft hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{sec.label}</span>
              </a>
            );
          })}
        </div>

        <span
          className="mx-0.5 h-4 w-px shrink-0 bg-hairline-strong"
          aria-hidden="true"
        />

        {/* Dark / Light Mode toggle */}
        <button
          type="button"
          onClick={handleToggleTheme}
          aria-label={
            mounted && isDark ? "Switch to light mode" : "Switch to dark mode"
          }
          aria-pressed={mounted ? isDark : false}
          title={mounted && isDark ? "Light Mode" : "Dark Mode"}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)] sm:px-3"
        >
          {mounted && isDark ? (
            <>
              <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        {/* Scroll to top */}
        <button
          type="button"
          onClick={handleScrollTop}
          aria-label="Scroll to top"
          title="Back to top"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body transition-colors hover:bg-surface-soft hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)]"
        >
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {/* Collapse toolbar */}
        <button
          type="button"
          onClick={() => handleToggleCollapse(true)}
          aria-label="Minimize bottom toolbar"
          title="Minimize toolbar"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body transition-colors hover:bg-surface-soft hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)]"
        >
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
