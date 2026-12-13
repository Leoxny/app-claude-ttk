"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Boxes, Globe, HeartHandshake, LayoutGrid, Link2, Paintbrush, PanelLeftClose, PanelLeftOpen, Plug, Settings, ShoppingBag, ShoppingCart, Store, Target } from "lucide-react";

type Item = { label: string; href?: string; icon: React.ComponentType<{ className?: string }>; phase?: string };

const items: Item[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Lojas", href: "/lojas", icon: Store },
  { label: "Análises", icon: BarChart3, phase: "Fase 4" },
  { label: "UTMs", icon: Link2, phase: "Fase 6" },
  { label: "Recuperação", icon: HeartHandshake, phase: "Fase 5" },
  { label: "Pedidos", icon: ShoppingBag, phase: "Fase 4" },
  { label: "Loja builder", icon: Paintbrush, phase: "Fase 7" },
  { label: "Catálogo", icon: Boxes, phase: "Fase 2" },
  { label: "Checkout", icon: ShoppingCart, phase: "Fase 5" },
  { label: "Pixels", icon: Target, phase: "Fase 6" },
  { label: "Integrações", icon: Plug, phase: "Fase 6" },
  { label: "Domínios", icon: Globe, phase: "Fase 8" },
];

export function Sidebar() {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={`hidden shrink-0 flex-col border-r border-line bg-bg transition-[width] md:flex ${collapsed ? "w-[68px]" : "w-64"}`}>
      <div className="flex h-16 items-center justify-between px-4">
        <span className="text-lg font-semibold tracking-tight">{collapsed ? "S" : "Skale"}</span>
        <button onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? "Expandir menu" : "Recolher menu"} className="rounded-md p-1.5 text-muted hover:bg-raised hover:text-fg">
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {items.map(({ label, href, icon: Icon, phase }) => {
          const active = href && path.startsWith(href);
          const base = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm";
          const content = (<><Icon className="size-[18px] shrink-0" />{!collapsed && <span className="flex-1">{label}</span>}{!collapsed && phase && <span className="text-[11px] text-muted">{phase}</span>}</>);
          return href ? (
            <Link key={label} href={href} title={label} aria-current={active ? "page" : undefined}
              className={`${base} ${active ? "bg-raised text-fg" : "text-muted hover:bg-raised hover:text-fg"}`}>{content}</Link>
          ) : (
            <div key={label} title={`${label}: chega na ${phase}`} aria-disabled className={`${base} cursor-not-allowed text-muted/50`}>{content}</div>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <div title="Ajustes: chega na Fase 8" aria-disabled className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted/50">
          <Settings className="size-[18px] shrink-0" />{!collapsed && <span className="flex-1">Ajustes</span>}{!collapsed && <span className="text-[11px]">Fase 8</span>}
        </div>
      </div>
    </aside>
  );
}
