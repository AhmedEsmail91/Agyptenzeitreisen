import type { IconName } from '@/components/ui/Icon';
import type { StaticPathname } from '@/i18n/routing';

/**
 * The site's navigation. One definition drives the header, the mobile menu and the
 * footer, so a new page cannot appear in one and be forgotten in another. Kept short
 * on purpose: five clear destinations are easier to find than a mega-menu.
 *
 * `href` is an internal route key; `Link` turns it into the localized URL.
 *
 * `labelKey` resolves against the `nav` message namespace.
 */
export type NavItem = { href: StaticPathname; labelKey: string };

export const MAIN_NAV: NavItem[] = [
  { href: '/', labelKey: 'home' },
  { href: '/trips', labelKey: 'trips' },
  // { href: '/previous-trips', labelKey: 'previousTrips' },
  { href: '/about', labelKey: 'about' },
  { href: '/contact', labelKey: 'contact' },
];

/** Homepage "why us" pillars — copy lives in the message catalogues. */
export const VALUE_PILLARS: { key: string; icon: IconName }[] = [
  { key: 'transport', icon: 'car' },
  { key: 'guides', icon: 'headset' },
  { key: 'pricing', icon: 'wallet' },
  { key: 'support', icon: 'shield' },
];

/** The three steps of the reservation hand-off, shown on the homepage. */
export const HOW_IT_WORKS_STEPS: { key: 'choose' | 'enquire' | 'confirm'; icon: IconName }[] = [
  { key: 'choose', icon: 'search' },
  { key: 'enquire', icon: 'mail' },
  { key: 'confirm', icon: 'phone' },
];
