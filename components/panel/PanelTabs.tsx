'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Tab = { href: string; texto: string };

export function PanelTabs({ tabs }: { tabs: Tab[] }) {
  const ruta = usePathname();
  return (
    <div className="tabs">
      {tabs.map((t) => {
        const activa = t.href === '/panel' ? ruta === '/panel' : ruta.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={activa ? 'on' : ''}
            style={{ padding: '12px 16px', fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap',
              color: activa ? 'var(--ink)' : 'var(--muted)', borderBottom: `2px solid ${activa ? 'var(--ink)' : 'transparent'}` }}>
            {t.texto}
          </Link>
        );
      })}
    </div>
  );
}
