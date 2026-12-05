import { useEffect } from 'react';
import {
  useRegionStore,
  type SupportedLanguageCode,
} from '@/stores/region.store';
import { resolveMasterLabel, type TranslatableMasterEntry } from '@/constants/masterFallback';

export interface LanguageOption {
  code: SupportedLanguageCode;
  label: string;
  nativeLabel: string;
  localeTag: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', localeTag: 'en' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', localeTag: 'hi-IN' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', localeTag: 'es-ES' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', localeTag: 'fr-FR' },
];

const MESSAGES: Record<SupportedLanguageCode, Record<string, string>> = {
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.trips': 'My Trips',
    'nav.expenses': 'Expenses',
    'nav.finance': 'Finance',
    'nav.explore': 'Explore Local',
    'nav.community': 'Community Plans',
    'nav.bookings': 'My Bookings',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profile',
    'nav.admin': 'Admin Console',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.search': 'Search',
    'common.loading': 'Loading…',
    'common.retry': 'Try Again',
    'common.back': 'Back',
    'regional.title': 'Region, Language & Currency',
    'regional.subtitle':
      'Controls marketplace listings, payment rails, currency display, and timezone formatting.',
    'regional.region': 'Marketplace Region',
    'regional.language': 'Language',
    'regional.currency': 'Preferred Currency',
    'regional.timezone': 'Timezone',
    'plans.title': 'Membership Plans',
    'plans.monthly': 'Monthly Billing',
    'plans.annual': 'Annual Billing (Save)',
    'plans.free': 'Free',
    'admin.masterTitle': 'Master Lists & Taxonomy',
    'admin.masterSubtitle':
      'Manage global categories, currencies, geo hierarchy, blueprints, and policies.',
  },
  hi: {
    'nav.dashboard': 'डैशबोर्ड',
    'nav.trips': 'मेरी यात्राएं',
    'nav.expenses': 'खर्च',
    'nav.finance': 'फाइनेंस',
    'nav.explore': 'लोकल एक्सप्लोर',
    'nav.community': 'कम्युनिटी प्लान्स',
    'nav.bookings': 'मेरी बुकिंग',
    'nav.notifications': 'सूचनाएं',
    'nav.profile': 'प्रोफ़ाइल',
    'nav.admin': 'एडमिन कंसोल',
    'common.save': 'सहेजें',
    'common.cancel': 'रद्द करें',
    'common.search': 'खोजें',
    'common.loading': 'लोड हो रहा है…',
    'common.retry': 'पुनः प्रयास करें',
    'common.back': 'वापस',
    'regional.title': 'क्षेत्र, भाषा और मुद्रा',
    'regional.subtitle':
      'मार्केटप्लेस लिस्टिंग, भुगतान विकल्प, मुद्रा और समय क्षेत्र फ़ॉर्मैटिंग नियंत्रित करता है।',
    'regional.region': 'मार्केटप्लेस क्षेत्र',
    'regional.language': 'भाषा',
    'regional.currency': 'पसंदीदा मुद्रा',
    'regional.timezone': 'समय क्षेत्र',
    'plans.title': 'मेंबरशिप प्लान्स',
    'plans.monthly': 'मासिक बिलिंग',
    'plans.annual': 'वार्षिक बिलिंग (बचत)',
    'plans.free': 'मुफ़्त',
    'admin.masterTitle': 'मास्टर सूची और वर्गीकरण',
    'admin.masterSubtitle':
      'श्रेणियां, मुद्राएं, भौगोलिक डेटा, ब्लूप्रिंट और नीतियां प्रबंधित करें।',
  },
  es: {
    'nav.dashboard': 'Panel',
    'nav.trips': 'Mis Viajes',
    'nav.expenses': 'Gastos',
    'nav.finance': 'Finanzas',
    'nav.explore': 'Explorar Local',
    'nav.community': 'Planes de Comunidad',
    'nav.bookings': 'Mis Reservas',
    'nav.notifications': 'Notificaciones',
    'nav.profile': 'Perfil',
    'nav.admin': 'Consola Admin',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.search': 'Buscar',
    'common.loading': 'Cargando…',
    'common.retry': 'Reintentar',
    'common.back': 'Volver',
    'regional.title': 'Región, Idioma y Moneda',
    'regional.subtitle':
      'Controla listados locales, pasarelas de pago, formato de moneda y zona horaria.',
    'regional.region': 'Región del Marketplace',
    'regional.language': 'Idioma',
    'regional.currency': 'Moneda Preferida',
    'regional.timezone': 'Zona Horaria',
    'plans.title': 'Planes de Membresía',
    'plans.monthly': 'Facturación Mensual',
    'plans.annual': 'Facturación Anual (Ahorra)',
    'plans.free': 'Gratis',
    'admin.masterTitle': 'Listas Maestras y Taxonomía',
    'admin.masterSubtitle':
      'Gestiona categorías, monedas, geografía, blueprints y políticas.',
  },
  fr: {
    'nav.dashboard': 'Tableau de bord',
    'nav.trips': 'Mes Voyages',
    'nav.expenses': 'Dépenses',
    'nav.finance': 'Finances',
    'nav.explore': 'Explorer Local',
    'nav.community': 'Plans Communautaires',
    'nav.bookings': 'Mes Réservations',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profil',
    'nav.admin': 'Console Admin',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.search': 'Rechercher',
    'common.loading': 'Chargement…',
    'common.retry': 'Réessayer',
    'common.back': 'Retour',
    'regional.title': 'Région, Langue et Devise',
    'regional.subtitle':
      'Définit les offres locales, moyens de paiement, devises et fuseau horaire.',
    'regional.region': 'Région Marketplace',
    'regional.language': 'Langue',
    'regional.currency': 'Devise Préférée',
    'regional.timezone': 'Fuseau Horaire',
    'plans.title': 'Abonnements',
    'plans.monthly': 'Facturation Mensuelle',
    'plans.annual': 'Facturation Annuelle (Économisez)',
    'plans.free': 'Gratuit',
    'admin.masterTitle': 'Listes Maîtresses et Taxonomie',
    'admin.masterSubtitle':
      'Gérez catégories, devises, géographie, modèles et conditions.',
  },
};

export function translate(
  key: string,
  language: SupportedLanguageCode = 'en',
  fallback?: string,
): string {
  return (
    MESSAGES[language]?.[key] ??
    MESSAGES.en[key] ??
    fallback ??
    key
  );
}

export function useTranslation() {
  const language = useRegionStore((s) => s.language);
  const locale = useRegionStore((s) => s.locale);
  const setLanguage = useRegionStore((s) => s.setLanguage);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  return {
    language,
    locale,
    setLanguage,
    t: (key: string, fallback?: string) => translate(key, language, fallback),
    tMaster: (
      entry?: TranslatableMasterEntry | null,
      fallback?: string,
    ) => resolveMasterLabel(entry, locale, fallback),
  };
}
