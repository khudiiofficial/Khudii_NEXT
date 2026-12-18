'use client';

import { usePublicSeo } from './PublicShell';

export default function PublicPage({ component: Component, seoPath, passSeo = true, componentProps = {} }) {
  const { getPage, baseUrl } = usePublicSeo();
  if (!passSeo) return <Component {...componentProps} />;
  return <Component con={getPage(seoPath)} url={baseUrl} {...componentProps} />;
}
