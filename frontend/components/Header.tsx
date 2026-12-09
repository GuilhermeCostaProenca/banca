"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Logo } from "./Logo";

export function Header() {
  const { t, lang, setLang } = useI18n();
  const pathname = usePathname();
  const [provider, setProvider] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    api
      .meta()
      .then((m) => setProvider(m.provider))
      .catch(() => setProvider(null));
  }, []);

  const link = (href: string, label: string) => (
    <Link
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className={`rounded-md px-3 py-1.5 text-sm transition-colors hover:text-text ${
        pathname === href ? "text-text" : "text-muted"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="border-b border-line/70">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:rounded-md focus:bg-amber focus:px-3 focus:py-2 focus:text-ink"
      >
        {t("nav.skip")}
      </a>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Banca">
          <Logo />
          <span className="font-display text-2xl tracking-tight">Banca</span>
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1">
          {link("/", t("nav.new"))}
          {link("/history", t("nav.history"))}
          {provider && (
            <span
              title={provider === "fake" ? t("provider.fake.hint") : undefined}
              className={`ml-2 hidden rounded-full border px-2.5 py-1 font-mono text-[11px] sm:inline ${
                provider === "fake"
                  ? "border-amber/40 text-amber"
                  : "border-teal/40 text-teal"
              }`}
            >
              {provider === "fake" ? t("provider.fake") : t("provider.claude")}
            </span>
          )}
          <button
            type="button"
            onClick={() => setLang(lang === "pt-BR" ? "en" : "pt-BR")}
            aria-label={t("lang.toggle")}
            className="ml-2 rounded-md border border-line px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:border-amber/60 hover:text-text"
          >
            {lang === "pt-BR" ? "PT" : "EN"}
          </button>
        </nav>
      </div>
    </header>
  );
}
