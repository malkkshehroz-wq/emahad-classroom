import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ColorThemeId, HeroBannerConfig, SiteConfig } from '../types';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

const DEFAULT_HERO_BANNER_URL =
  '/src/assets/images/hero_emahad_seminary_1796154652332.jpg';

function normalizeColorTheme(raw: unknown): ColorThemeId {
  if (
    raw === 'camel' ||
    raw === 'pewter-sand' ||
    raw === 'mauve-pearl' ||
    raw === 'oxford-brass'
  ) {
    return raw;
  }
  return 'camel';
}

function buildPublicSiteSettingsDoc(
  siteConfig: SiteConfig,
  heroBanner: HeroBannerConfig,
  colorTheme: ColorThemeId
) {
  const safeBannerUrl =
    heroBanner.imageUrl && heroBanner.imageUrl.length <= 750000
      ? heroBanner.imageUrl
      : DEFAULT_HERO_BANNER_URL;

  const safePillars = (siteConfig.pillars || [])
    .slice(0, 6)
    .map((p, idx) => ({
      title: String(p.title || `Pillar ${idx + 1}`).slice(0, 120),
      desc: String(p.desc || '').slice(0, 400),
    }));

  const safeStats = (siteConfig.stats || [])
    .slice(0, 8)
    .map((s, idx) => ({
      num: String(s.num || `${idx + 1}`).slice(0, 40),
      label: String(s.label || 'Metric').slice(0, 80),
    }));

  return {
    academyName: (siteConfig.academyName || 'eMahad').trim().slice(0, 120) || 'eMahad',
    topBannerText: String(siteConfig.topBannerText || '').slice(0, 300),
    topBannerCta: String(siteConfig.topBannerCta || '').slice(0, 60),
    badgeLine: String(siteConfig.badgeLine || '').slice(0, 200),
    pillars: safePillars,
    contactEmail: String(siteConfig.contactEmail || '').slice(0, 200),
    contactPhone: String(siteConfig.contactPhone || '').slice(0, 100),
    whatsappNumber: String(siteConfig.whatsappNumber || '').slice(0, 60),
    campusLocation: String(siteConfig.campusLocation || '').slice(0, 200),
    officeHours: String(siteConfig.officeHours || '').slice(0, 120),
    aboutBadge: String(siteConfig.aboutBadge || '').slice(0, 80),
    aboutHeadline: String(siteConfig.aboutHeadline || '').slice(0, 200),
    aboutBody: String(siteConfig.aboutBody || '').slice(0, 2000),
    aboutVision: String(siteConfig.aboutVision || '').slice(0, 1500),
    footerTagline: String(siteConfig.footerTagline || '').slice(0, 300),
    stats: safeStats,
    heroBannerImageUrl: safeBannerUrl,
    heroBannerTitle: String(heroBanner.title || '').slice(0, 200),
    heroBannerSubtitle: String(heroBanner.subtitle || '').slice(0, 300),
    activeColorTheme: normalizeColorTheme(colorTheme),
    updatedBy: (auth.currentUser?.uid || 'admin').slice(0, 128),
    updatedAt: serverTimestamp(),
  };
}

export async function savePublicSiteSettingsToFirestore(
  siteConfig: SiteConfig,
  heroBanner: HeroBannerConfig,
  colorTheme: ColorThemeId
): Promise<void> {
  const path = 'site_settings/public';
  if (!auth.currentUser) return;
  try {
    await setDoc(
      doc(db, 'site_settings', 'public'),
      buildPublicSiteSettingsDoc(siteConfig, heroBanner, colorTheme)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadPublicSiteSettingsFromFirestore(): Promise<{
  siteConfig: SiteConfig;
  heroBanner: HeroBannerConfig;
  activeColorTheme: ColorThemeId;
} | null> {
  const path = 'site_settings/public';
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      siteConfig: {
        academyName: String(data.academyName || 'eMahad'),
        topBannerText: String(data.topBannerText || ''),
        topBannerCta: String(data.topBannerCta || ''),
        badgeLine: String(data.badgeLine || ''),
        pillars: Array.isArray(data.pillars)
          ? (data.pillars as { title: string; desc: string }[]).map((p) => ({
              title: String(p?.title || ''),
              desc: String(p?.desc || ''),
            }))
          : [],
        contactEmail: String(data.contactEmail || ''),
        contactPhone: String(data.contactPhone || ''),
        whatsappNumber: String(data.whatsappNumber || ''),
        campusLocation: String(data.campusLocation || ''),
        officeHours: String(data.officeHours || ''),
        aboutBadge: String(data.aboutBadge || ''),
        aboutHeadline: String(data.aboutHeadline || ''),
        aboutBody: String(data.aboutBody || ''),
        aboutVision: String(data.aboutVision || ''),
        footerTagline: String(data.footerTagline || ''),
        stats: Array.isArray(data.stats)
          ? (data.stats as { num: string; label: string }[]).map((s) => ({
              num: String(s?.num || ''),
              label: String(s?.label || ''),
            }))
          : [],
      },
      heroBanner: {
        imageUrl: String(data.heroBannerImageUrl || DEFAULT_HERO_BANNER_URL),
        title: String(data.heroBannerTitle || ''),
        subtitle: String(data.heroBannerSubtitle || ''),
      },
      activeColorTheme: normalizeColorTheme(data.activeColorTheme),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}
