import React from 'react'
import { useState, useEffect } from 'react'
import styles from './Crousel.module.css'
import { useNavigate } from '@/lib/router-compat'
const APIPath = (process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app');

const carouselTarget = (value) => {
    const slug = String(value || '').trim();
    if (!slug) return '/';
    if (/^https?:\/\//i.test(slug)) return slug;
    if (slug.startsWith('//') || slug.includes('\\')) return '/';
    return slug.startsWith('/') ? slug : `/${slug}`;
};

const opensInNewTab = (value) => value === true || value === 1 || value === '1';

const formatSlideAlt = (src, index) => {
    if (src?.alt_text && String(src.alt_text).trim()) return `${String(src.alt_text).trim()} (Slide ${index + 1})`;
    if (src?.title && String(src.title).trim()) return `${String(src.title).trim()} banner ${index + 1}`;
    const raw = String(src?.description || '').replace(/^\/+|\/+$/g, '').trim();
    if (raw) {
        const readable = raw.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return `${readable} — Khudii campaign highlight ${index + 1}`;
    }
    return `Khudii Pakistan digital welfare campaign banner ${index + 1}`;
};

const Crousel = ({ bannerIds }) => {
    const nav = useNavigate();
    const [rows, setRows] = useState([]);
    const [index, setIndex] = useState(0);
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        let live = true;
        fetch(`${APIPath}/getCrouselimages`, {cache:'no-store'})
          .then(r=>{if(!r.ok)throw Error('Banner request failed');return r.json();})
          .then(j=>{if(live&&Array.isArray(j.data))setRows(j.data);})
          .catch(()=>{});
        const mq=window.matchMedia('(max-width: 599px)');
        const sync=()=>{setIsMobile(mq.matches);setIndex(0);};sync();mq.addEventListener('change',sync);
        return ()=>{live=false;mq.removeEventListener('change',sync);};
    }, []);
    const selected = new Set(Array.isArray(bannerIds) ? bannerIds.map(Number) : []);
    const hero = rows.filter(r=>Number(r.isMobile)===Number(isMobile)&&selected.has(Number(r.id)));
    const count=hero.length;
    useEffect(()=>{setIndex(0);if(count<2)return;const t=setInterval(()=>setIndex(i=>(i+1)%count),6000);return()=>clearInterval(t);},[count,isMobile]);
    if(!count)return null;
    return (
        <>
            <section 
                aria-roledescription="carousel" 
                aria-label="Homepage banners" 
                className={`${styles.homePage} ${styles.carouselSection}`}
            >
                <div className={styles.carouselContainer}>
                    {hero.map((src, i) => {
                        const isActive = i === index % count;
                        
                        return (
                            <button
                                key={src.id || i}
                                onClick={() => {
                                    const target = carouselTarget(src.description);
                                    if (opensInNewTab(src.open_new_tab)) {
                                        window.open(target, '_blank', 'noopener,noreferrer');
                                    } else if (/^https?:\/\//i.test(target)) {
                                        window.location.assign(target);
                                    } else {
                                        nav(target);
                                    }
                                }}
                                className={styles.imageButton}
                                tabIndex={isActive ? 0 : -1}
                                aria-hidden={!isActive}
                                aria-label={`Open ${src.description || `slide ${i + 1}`}`}
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    width: '100%',
                                    height: '100%',
                                    padding: 0,
                                    border: 'none',
                                    background: 'none',
                                    cursor: 'pointer',
                                    zIndex: isActive ? 10 : 0,
                                    opacity: isActive ? 1 : 0,
                                    transition: 'opacity 0.7s ease-in-out'
                                }}
                            >
                                <img
                                    src={src.image_path}
                                    alt={formatSlideAlt(src, i)}
                                    className={styles.slide}
                                    fetchPriority={i === 0 ? "high" : "low"}
                                    decoding={i === 0 ? "sync" : "async"}
                                    loading="eager"
                                    width={isMobile ? "600" : "1920"}
                                    height={isMobile ? "400" : "350"}
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover'
                                    }}
                                />
                            </button>
                        );
                    })}
                    <div className={styles.overlay}></div>
                </div>
                <div className={styles.controls}>
                    {hero.map((_, i) => (
                        <button  
                            key={i} 
                            onClick={() => setIndex(i)} 
                            className={`${styles.indicator} ${i === index % count ? styles.indicatorActive : styles.indicatorInactive}`}
                            aria-label={`Go to slide ${i + 1}`}
                            aria-current={i === index % count}
                        />
                    ))}
                </div>
            </section>
        </>
    )
}

export default Crousel;