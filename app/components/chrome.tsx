"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AmountPrivacyContext } from "./amount-privacy";
import { useState, useTransition } from "react";
import type { Dictionary, Language } from "@/lib/i18n/server";
import { Icon } from "./line-icon";

export function Chrome({ dictionary: d, lang, children, initialHidden = false }: { dictionary: Dictionary; lang: Language; children: React.ReactNode; initialHidden?: boolean }) {
  const [hidden,setHidden] = useState(initialHidden);
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const tabs = [
    { href: "/capture", label: d.navCapture, icon: "camera" as const },
    { href: "/passbook", label: d.navPassbook, icon: "book" as const },
    { href: "/community", label: d.navCommunity, icon: "people" as const },
  ];
  return <AmountPrivacyContext.Provider value={hidden}>
    <header className="site-header"><div className="header-inner">
      <Link className="wordmark" href="/"><Image src="/brand/remitlens-mark.svg" alt="" width={30} height={30} unoptimized priority />RemitLens</Link>
      <button className="language-toggle" lang={lang === "en" ? "my" : "en"} disabled={pending} onClick={() => {
        document.cookie = `lang=${lang === "en" ? "my" : "en"}; Path=/; Max-Age=31536000; SameSite=Lax`;
        startTransition(() => router.refresh());
      }}>{d.langToggle}</button>
    </div></header>
    <div className="privacy-toolbar"><p>{d.screenPrivacyNote}</p><button className="button quiet compact-action" type="button" aria-pressed={hidden} onClick={() => { const next=!hidden; document.cookie=`hideAmounts=${next ? "1" : "0"}; Path=/; SameSite=Lax`; setHidden(next); }}>{hidden ? d.showAmounts : d.hideAmounts}</button></div>
    <main className="page-shell">{children}</main>
    <nav className="bottom-nav"><div className="tabs">
      {tabs.map((tab) => {
        const communitySubpage = tab.href === "/community" && pathname?.startsWith("/community/");
        const currentPage = pathname === tab.href ||
          (tab.href === "/capture" && (pathname === "/confirm" || pathname === "/calculator"));
        const current = currentPage ? "page" : communitySubpage ? "location" : undefined;
        return <Link key={tab.href} href={tab.href} className={`tab ${current ? "active" : ""}`} aria-current={current}>
          <Icon name={tab.icon} /><span>{tab.label}</span>
        </Link>;
      })}
    </div></nav>
  </AmountPrivacyContext.Provider>;
}
