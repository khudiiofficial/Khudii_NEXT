'use client';

import { GoogleOAuthProvider } from '@/lib/google-oauth';
import axios from 'axios';
import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DynamicHeader, DynamicFooter } from './KhudiiDynamicChrome';
import PublicFormPreferences from './PublicFormPreferences';
import KhudiiAnalyticsTracker from './KhudiiAnalyticsTracker';
import CmsPageLayout from './CmsPageLayout';
import Topbar from '@/legacy/public/componets/Topbar/Topbar';
import AskKhudiiChat from './AskKhudiiChat';
import MaintenanceView from './layout/MaintenanceView';
import ConsentManager from './consent/ConsentManager';

import { useGoogleAnalytics } from '@/legacy/public/Hooks/GoogleAnalytics';
import { installLargePayloadUploadInterceptor } from '@/lib/large-payload-upload';

const VapiAssistant = lazy(() => import('@/legacy/public/componets/VAPI.AI/Vapi'));
const BackToTopButton = lazy(() => import('@/legacy/public/componets/backToTopButton/BackToTopButton.jsx'));
const SocialShare = lazy(() => import('@/legacy/public/componets/SocialShare/SocialShare.jsx'));

const PublicSeoContext = createContext({ pages: [], baseUrl: '', getPage: () => undefined });

export function usePublicSeo() {
  return useContext(PublicSeoContext);
}

function LoadingFallback() {
  return (
    <div className="flex w-full h-80 items-center justify-center" aria-label="Loading page">
      <div className="w-10 h-10 border-4 border-[#e7001e] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// useGoogleAnalytics() reads the current location via useSearchParams() under the hood.
// Next.js requires any component that calls useSearchParams() to sit under its own
// <Suspense> boundary, or static prerendering of the page fails at build time. Isolating
// it in its own leaf component (rendered below inside <Suspense>) keeps the exact same
// tracking behavior without forcing the whole shell out of static rendering.
function AnalyticsTracker({ gaId, enabled }) {
  useGoogleAnalytics(gaId, enabled);
  return null;
}

export default function PublicShell({ children }) {
  useEffect(() => installLargePayloadUploadInterceptor(), []);
  const pathname = usePathname();
  const [isInteracted, setIsInteracted] = useState(false);
  const [pages, setPages] = useState([]);
  const [baseUrl, setBaseUrl] = useState('');
  const [publicSettings, setPublicSettings] = useState({});
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  useEffect(() => {
    const handleInteraction = () => {
      setIsInteracted(true);
      ['scroll', 'mousemove', 'touchstart', 'keydown', 'click'].forEach((event) =>
        window.removeEventListener(event, handleInteraction),
      );
    };

    ['scroll', 'mousemove', 'touchstart', 'keydown', 'click'].forEach((event) =>
      window.addEventListener(event, handleInteraction, { passive: true, once: true }),
    );
    const timeout = window.setTimeout(() => setIsInteracted(true), 15000);

    return () => {
      ['scroll', 'mousemove', 'touchstart', 'keydown', 'click'].forEach((event) =>
        window.removeEventListener(event, handleInteraction),
      );
      window.clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get('/api/seo', { signal: controller.signal })
      .then((response) => {
        if (response.data?.success) {
          setPages(response.data.data?.pages || []);
          setBaseUrl(response.data.data?.url || '');
        }
      })
      .catch((error) => {
        if (error?.code !== 'ERR_CANCELED') console.error('Error fetching SEO data:', error);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    // Public branding is configured in Admin > Settings > Appearance > Branding.
    const controller = new AbortController();
    fetch(`${process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app'}/cms/public-settings`, { signal: controller.signal }).then(r => r.ok ? r.json() : null).then(settings => {
      if (!settings) return;
      setPublicSettings(settings);
      if (settings.popup?.enabled) { try { setShowDisclaimer(sessionStorage.getItem('khudii_disclaimer_ack_v1') !== '1'); } catch { setShowDisclaimer(true); } }
      if (!settings?.favicon) return;
      let icon = document.querySelector('link[rel="icon"]');
      if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); }
      icon.href = settings.favicon;
    }).catch(() => { });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const seoValue = useMemo(
    () => ({ pages, baseUrl, getPage: (path) => pages.find((entry) => entry.page_url === path) }),
    [pages, baseUrl],
  );

  // Enforce Maintenance Mode (Full-Site or Selected Pages)
  const maintenance = publicSettings.maintenance || {};
  const isMaintenanceBlocked = useMemo(() => {
    if (!maintenance.enabled) return false;
    if (maintenance.scope !== 'selected') return true;
    const list = Array.isArray(maintenance.selectedPaths) ? maintenance.selectedPaths : [];
    const current = pathname || '/';
    return list.some((p) => p === current || (p !== '/' && current.startsWith(`${p}/`)));
  }, [maintenance.enabled, maintenance.scope, maintenance.selectedPaths, pathname]);

  if (isMaintenanceBlocked) {
    return (
      <MaintenanceView
        message={maintenance.message}
        logoUrl={publicSettings.logo || '/Khudii.webp'}
        siteName={publicSettings.site_name || 'Khudii'}
      />
    );
  }

  return (
    <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''}>
      <PublicSeoContext.Provider value={seoValue}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-lg focus:bg-[#02236E] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <CmsPageLayout slug="@global">
          <Topbar />
          <DynamicHeader />
          <main id="main-content">
            <Suspense fallback={null}>
              <AnalyticsTracker
                gaId={publicSettings.seo?.ga_id || ''}
                enabled={publicSettings.seo?.google_analytics_enabled !== false}
              />
              <KhudiiAnalyticsTracker surface="frontend" />
            </Suspense>
            {children}
          </main>
          <DynamicFooter />
          <PublicFormPreferences />
        </CmsPageLayout>
          {publicSettings.css?.stylesheet ? <style>{publicSettings.css.stylesheet}</style> : null}
          {showDisclaimer && publicSettings.popup?.enabled && (
            <aside
              className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-[110] rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-2xl overflow-hidden"
              role="region"
              aria-labelledby="khudii-disclaimer-title"
            >
              {publicSettings.popup.image && (
                <img
                  src={publicSettings.popup.image}
                  alt={publicSettings.popup.title || 'Notice banner'}
                  className="max-h-36 w-full object-cover"
                />
              )}
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 id="khudii-disclaimer-title" className="text-base sm:text-lg font-bold text-[#02236E]">
                    {publicSettings.popup.title || 'Important notice'}
                  </h2>
                  <button
                    type="button"
                    aria-label="Dismiss notice"
                    onClick={() => {
                      try { sessionStorage.setItem('khudii_disclaimer_ack_v1', '1'); } catch { }
                      setShowDisclaimer(false);
                    }}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-xs sm:text-sm leading-6 text-slate-600">
                  {publicSettings.popup.message || ''}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    try { sessionStorage.setItem('khudii_disclaimer_ack_v1', '1'); } catch { }
                    setShowDisclaimer(false);
                  }}
                  className="mt-3 rounded-xl bg-[#02236E] px-4 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer hover:bg-[#001850]"
                >
                  {publicSettings.popup.button_text || 'Continue'}
                </button>
              </div>
            </aside>
          )}
          {isInteracted ? (
            <Suspense fallback={null}>
              <VapiAssistant />
              <BackToTopButton />
              <SocialShare shareTools={publicSettings.share_tools} />
            </Suspense>
          ) : null}
          {publicSettings.cookies?.enabled === true && <ConsentManager />}
          <AskKhudiiChat />
      </PublicSeoContext.Provider>
    </GoogleOAuthProvider>
  );
}
