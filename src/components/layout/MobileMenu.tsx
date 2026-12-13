'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';

import { LocaleSwitcher } from './LocaleSwitcher';
import { NavLink } from './NavLink';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';
import { Link } from '@/i18n/navigation';
import type { StaticPathname } from '@/i18n/routing';
import { formatPhoneForDisplay } from '@/lib/utils/whatsapp';

/**
 * The menu drawer for phones, tablets and narrower laptops.
 *
 * The trigger says "Menü" in words next to the icon — the three-line icon alone is
 * not universally understood. Links are large (56px rows, 20px text), and the phone
 * number and language choice sit inside the drawer as well, because the service bar
 * is hidden on small screens.
 *
 * Rendered into `document.body` through a portal so no ancestor can clip it.
 */
export function MobileMenu({
  items,
  companyName,
  phone,
}: {
  items: { href: StaticPathname; label: string }[];
  companyName: string;
  phone: string;
}) {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const [open, setOpen] = useState(false);

  // Close on Escape, and stop the page behind the drawer from scrolling.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const overlay = (
    <div className="fixed inset-0 z-100 xl:hidden">
      <button
        type="button"
        aria-label={t('close')}
        onClick={() => setOpen(false)}
        className="absolute inset-0 h-full w-full cursor-default bg-secondary-dark/50 animate-fade-in"
      />

      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t('menu')}
        className="absolute inset-y-0 end-0 flex w-[min(24rem,92vw)] flex-col bg-surface shadow-lifted"
      >
        <div className="flex items-center justify-between gap-3 border-b border-sand px-5 py-4">
          <span className="flex min-w-0 items-center gap-3">
            <Logo companyName={companyName} decorative height={34} />
            <span className="truncate font-display text-body-lg font-semibold text-secondary">{companyName}</span>
          </span>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex min-h-12 items-center gap-2 rounded-md px-3 text-body font-semibold text-secondary hover:bg-surface-sunk"
          >
            <Icon name="close" size={22} />
            {t('close')}
          </button>
        </div>

        <nav aria-label={tNav('mainLabel')} className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
          {items.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              variant="drawer"
              onNavigate={() => setOpen(false)}
            />
          ))}
        </nav>

        <div className="flex flex-col gap-4 border-t border-sand p-5">
          {phone ? (
            <a
              href={`tel:${phone.replace(/[^\d+]/g, '')}`}
              className="flex min-h-12 items-center gap-3 text-body-lg font-semibold text-secondary"
            >
              <Icon name="phone" size={22} className="text-primary-dark" />
              <span className="u-numeric">{formatPhoneForDisplay(phone)}</span>
            </a>
          ) : null}

          <LocaleSwitcher />

          <Button as={Link} href="/enquiry" variant="primary" size="lg" fullWidth onClick={() => setOpen(false)}>
            {tNav('bookNow')}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="flex min-h-12 items-center gap-2 rounded-md border border-sand px-3 text-body font-semibold text-secondary transition-colors duration-150 hover:bg-surface-sunk xl:hidden"
      >
        <Icon name="menu" size={22} />
        {t('menu')}
      </button>

      {/*
        `open` starts false and can only be set by a click, so this branch never runs
        during server rendering or hydration — `document` exists by then.
      */}
      {open ? createPortal(overlay, document.body) : null}
    </>
  );
}
