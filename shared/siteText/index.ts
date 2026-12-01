import type { SiteLocale } from '../siteLocale';
import { en } from './en';
import { ru, type SiteText } from './ru';
import { uk } from './uk';

const TEXTS: Record<SiteLocale, SiteText> = { ru, en, uk };

export const siteText = (locale: SiteLocale): SiteText => TEXTS[locale];
