"use client";
import { useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { updatePreferences } from "@/app/settings/actions";
import { applyTheme, readStoredTheme, type ThemePref } from "@/lib/theme";

/** Apply now, remember on this device, and save to the profile so new devices match. */
export function saveTheme(theme: ThemePref) {
  applyTheme(theme, true);
  void updatePreferences({ theme });
}

const OPTIONS: [ThemePref, string, typeof Sun][] = [["system", "System", Monitor], ["light", "Light", Sun], ["dark", "Dark", Moon]];

export function ThemeSwitch({ saved }: { saved?: ThemePref }) {
  // This device's choice wins over the saved one, the same order ThemeInitializer uses.
  // Only rendered inside the open account menu, so reading storage up front is safe.
  const [theme, setTheme] = useState<ThemePref>(() => readStoredTheme() ?? saved ?? "dark");

  return (
    <div role="radiogroup" aria-label="Theme" className="flex gap-0.5 rounded-md border border-zinc-800 p-0.5">
      {OPTIONS.map(([value, label, Icon]) => (
        <button key={value} type="button" role="radio" aria-checked={theme === value}
          onClick={() => { setTheme(value); saveTheme(value); }}
          className={`flex h-7 flex-1 items-center justify-center gap-1.5 rounded text-xs transition-colors ${
            theme === value ? "bg-zinc-800 font-medium text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}>
          <Icon className="h-3.5 w-3.5" />{label}
        </button>
      ))}
    </div>
  );
}
