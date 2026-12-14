import Link from 'next/link';
import { HandHeart, StickyNote } from 'lucide-react';
import { isSoulAtPeaceUrl, soulAtPeaceData } from '@/lib/soul-at-peace';
import styles from './SoulAtPeaceSection.module.css';

function Action({ label, url, Icon, preview }) {
  if (!label.trim() || !isSoulAtPeaceUrl(url.trim())) return null;
  const content = <>{label.trim()} <Icon size={20} strokeWidth={2.2} aria-hidden="true" /></>;
  // The admin preview must not navigate away from unsaved changes.
  return preview ? <span className={styles.action}>{content}</span> :
    <Link href={url.trim()} className={styles.action}>{content}</Link>;
}

export default function SoulAtPeaceSection({ data, sectionId, preview = false }) {
  const d = soulAtPeaceData(data);
  const logo = isSoulAtPeaceUrl(d.logo.trim());
  const photo = isSoulAtPeaceUrl(d.image.trim());
  const hasActions = (d.buttonText.trim() && isSoulAtPeaceUrl(d.buttonUrl.trim())) ||
    (d.secondaryButtonText.trim() && isSoulAtPeaceUrl(d.secondaryButtonUrl.trim()));
  const hasCopy = Boolean(d.body.trim() || hasActions);
  if (!logo && !photo && !hasCopy) return null;

  return (
    <section className={styles.section} data-khudii-section={sectionId} aria-label="Soul at Peace">
      <div className={styles.container}>
        {logo && <div className={styles.logoWrap}>
          <img src={d.logo.trim()} alt={d.logoAlt} loading="lazy" decoding="async" className={styles.logo} />
        </div>}
        {(hasCopy || photo) && <div className={`${styles.layout} ${!hasCopy || !photo ? styles.single : ''}`}>
          {hasCopy && <div className={styles.copy}>
            {d.body.trim() && <p className={styles.description}>{d.body}</p>}
            {hasActions && <div className={styles.actions}>
              <Action label={d.buttonText} url={d.buttonUrl} Icon={StickyNote} preview={preview} />
              <Action label={d.secondaryButtonText} url={d.secondaryButtonUrl} Icon={HandHeart} preview={preview} />
            </div>}
          </div>}
          {photo && <img src={d.image.trim()} alt={d.imageAlt} loading="lazy" decoding="async" className={styles.photo} />}
        </div>}
      </div>
    </section>
  );
}
