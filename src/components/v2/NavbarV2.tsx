"use client";

import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Briefcase, Mail, Award, FolderKanban, BookOpen, Home } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { CommandMenu } from "@/components/command/CommandMenu";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/",              label: "Home",           shortLabel: "Home",     icon: Home         },
  { href: "/experience",    label: "Experience",     shortLabel: "Exp",      icon: Briefcase    },
  { href: "/certifications", label: "Certifications", shortLabel: "Certs",    icon: Award        },
  { href: "/projects",      label: "Projects",       shortLabel: "Projects", icon: FolderKanban },
  { href: "/blog",          label: "Blog",           shortLabel: "Blog",     icon: BookOpen     },
  { href: "/contact",       label: "Contact",        shortLabel: "Contact",  icon: Mail         },
];

export function NavbarV2() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 24);
  });

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 right-0 z-[100] flex justify-center px-2 sm:px-6 pt-3 sm:pt-4 pointer-events-none"
      role="banner"
      aria-label="Site header"
    >
      <nav
        aria-label="Main navigation"
        className={cn(
          "glass rounded-full px-1.5 sm:px-5 py-2 flex items-center justify-between sm:justify-start gap-0 sm:gap-1 pointer-events-auto",
          "w-full max-w-7xl sm:w-auto transition-[box-shadow,border-color,background-color] duration-300 ease-(--ease-out)",
          scrolled
            ? "border-line/16 shadow-(--shadow-floating)"
            : "shadow-(--shadow-raised)"
        )}
      >
        {/* Wordmark */}
        <Link
          href="/"
          aria-label="Bilal Ahamad — home"
          className="shrink-0 flex flex-col items-start pr-2 sm:pr-4 border-r border-line/10 hover:text-accent-ink ui-transition"
        >
          <span className="text-[9.5px] sm:text-[13px] font-black tracking-widest uppercase text-ink leading-none">
            BILAL
          </span>{" "}
          <span className="text-[6.5px] sm:text-[9px] font-semibold tracking-[0.2em] uppercase text-ink-muted leading-none mt-0.5">
            AHAMAD
          </span>
        </Link>

        {/* Nav links — icon + label on all sizes */}
        {navLinks.map(({ href, label, shortLabel, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={shortLabel === label ? undefined : `${shortLabel} — ${label}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5",
                "px-0.5 sm:px-3 py-1.5 rounded-full ui-transition",
                "group whitespace-nowrap shrink-0 flex-1 sm:flex-none",
                isActive
                  ? "bg-ink/[0.09] text-ink shadow-(--edge-highlight) ring-1 ring-line/12"
                  : "text-ink-muted hover:text-ink hover:bg-ink/[0.05]"
              )}
            >
              <Icon
                className={cn(
                  "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-colors",
                  isActive ? "text-accent-ink" : "text-ink-muted group-hover:text-ink"
                )}
                aria-hidden="true"
              />
              <span className="text-[8px] sm:text-[10px] font-semibold leading-none tracking-tighter sm:tracking-normal">
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{shortLabel ?? label}</span>
              </span>
            </Link>
          );
        })}

        {/* Command Menu & Theme control — right end of the pill */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0 ml-1.5 pl-1.5 border-l border-line/10">
          <CommandMenu />
          <ThemeToggle />
        </div>
      </nav>
    </motion.header>
  );
}
