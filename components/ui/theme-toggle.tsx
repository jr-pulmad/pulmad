"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import { useI18n } from "@/lib/i18n/context"

export function ThemeToggle({ variant = "default" }: { variant?: "default" | "transparent" }) {
  const { setTheme } = useTheme()
  const { language } = useI18n()

  return (
    <button
      type="button"
      // Read the live class: it's set before hydration, so it's right even before the provider mounts
      onClick={() => setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark")}
      className={cn(
        "flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-colors",
        variant === "default" ? "bg-secondary/50 text-foreground hover:bg-secondary" : "bg-white/10 text-white hover:bg-white/20",
      )}
      aria-label={language === "et" ? "Vaheta hele ja tume režiim" : "Toggle light and dark mode"}
    >
      {/* Icons follow the html class via CSS, so the right one shows from the first paint */}
      <Sun className="h-4 w-4 dark:hidden" aria-hidden="true" />
      <Moon className="hidden h-4 w-4 dark:block" aria-hidden="true" />
    </button>
  )
}
