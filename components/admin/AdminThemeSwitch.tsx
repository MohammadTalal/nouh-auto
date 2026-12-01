"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ADMIN_THEME_COOKIE } from "@/lib/admin/colours";

// switches the admin between light and dark; kept in a cookie on this device
export function AdminThemeSwitch({ initialDark }: { initialDark: boolean }) {
  const [dark, setDark] = useState(initialDark);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document
      .querySelector("[data-admin-shell]")
      ?.classList.toggle("dark", next);
    document
      .querySelector("[data-admin-shell]")
      ?.classList.toggle("scheme-dark", next);
    document.cookie = `${ADMIN_THEME_COOKIE}=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 min-w-11 gap-2 px-3 md:w-full md:justify-start"
      aria-pressed={dark}
      onClick={toggle}
    >
      {dark ? (
        <Sun aria-hidden className="size-4" />
      ) : (
        <Moon aria-hidden className="size-4" />
      )}
      <span className="sr-only md:not-sr-only">Dark mode</span>
    </Button>
  );
}
