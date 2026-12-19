import { Check, Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AccentTheme, useTheme } from "@/components/theme-provider";

const ACCENT_OPTIONS: { id: AccentTheme; label: string; color: string }[] = [
  { id: "sky", label: "Sky", color: "#0ea5e9" },
  { id: "crimson", label: "Crimson", color: "#ef4444" },
  { id: "emerald", label: "Emerald", color: "#10b981" },
  { id: "violet", label: "Violet", color: "#8b5cf6" },
  { id: "amber", label: "Amber", color: "#f59e0b" },
];

export function ModeToggle() {
  const { setTheme, accent, setAccent } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          <Sun
            className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
            size={20}
          />
          <Moon
            className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
            size={20}
          />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>
          System
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Accent color
        </DropdownMenuLabel>
        <div className="flex items-center justify-between px-2 py-1.5">
          {ACCENT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAccent(opt.id)}
              title={opt.label}
              aria-label={`Use ${opt.label} accent color`}
              style={{ backgroundColor: opt.color }}
              className={`flex items-center justify-center rounded-full size-6 transition-transform hover:scale-110 ${
                accent === opt.id
                  ? "ring-2 ring-offset-2 ring-foreground ring-offset-background"
                  : ""
              }`}
            >
              {accent === opt.id && (
                <Check size={12} className="text-white stroke-[3]" />
              )}
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
