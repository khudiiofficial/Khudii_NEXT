import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios'
const APIPath = (process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app');

const Events = () => {
  const [events, setevents] = useState([])
  const [activeVideo, setActiveVideo] = useState(null)

  function embedToWatchUrl(embedUrl) {
    const videoId = embedUrl.split("/embed/")[1].split("?")[0];
    return `https://www.youtube.com/watch?v=${videoId}`;
  }

  // Extracts the 11-char video ID and builds a clean autoplay URL
  // Handles URLs like: /embed/PjFx5nMX8V4?si=K3wiQiIu8OPY99Mb or /embed/PjFx5nMX8V4?autoplay=0
  function buildAutoplayUrl(rawSrc) {
    const baseMatch = rawSrc.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (!baseMatch) return rawSrc;
    const videoId = baseMatch[1];
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
  }

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${APIPath}/items`, { withCredentials: true });

        const arr = await Promise.all(res.data.slice(0, 6).map(async (ele) => {
          const parser = new DOMParser();
          const doc = parser.parseFromString(ele.youtube_video_url, "text/html");
          const src = doc.querySelector("iframe").getAttribute("src");
          let title;
          const watchUrl = embedToWatchUrl(src);

          const oembedRes = await fetch(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`
          );

          if (oembedRes.ok) {
            const data = await oembedRes.json();
            title = data.title;
          }

          let videoId = src.split('/')[src.split('/').length - 1]
          videoId = videoId.split("?")[0]

          return {
            url: src,
            videoId,
            title
          };
        }))

        setevents(arr)
      } catch (error) {
        console.log(error);
      }
    })();
  }, []);

  const openVideo = (evt) => {
    setActiveVideo({ url: evt.url, title: evt.title });
  };

  const closeVideo = () => {
    setActiveVideo(null);
  };

  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);

  return (
    <section ref={sectionRef} className="bg-white pb-6">
      <div className="max-w-[1240px] mx-auto px-4">

        {/* Section Header */}
        <div className={`${isVisible ? 'animate-fade-in-up' : 'opacity-0'} transition-opacity duration-700`}>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#02236e] text-center pt-6 md:pt-8 lg:pt-10">
            News & Events
          </h2>
          <p className="text-gray-600 text-lg md:text-xl max-w-4xl mx-auto text-center animate-slide-in-right pb-6 md:pb-8 lg:pb-10">
            Watch highlights from our partner organizations and community events.
          </p>
        </div>

        {/* Events Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-8">
          {events.map((evt, idx) => (
            <div
              key={evt.id || idx}
              className="group bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transform transition-all duration-500 hover:-translate-y-2 animate-fade-in-up"
              style={{ animationDelay: `${idx * 0.15}s` }}
            >
              {/* Thumbnail */}
              <div className="relative pb-[57%] h-0 overflow-hidden">
                <div
                  className="absolute inset-0 cursor-pointer bg-gray-100 flex items-center justify-center"
                  onClick={() => openVideo(evt)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && openVideo(evt)}
                  aria-label={`Play video: ${evt.title}`}
                >
                  <img
                    src={`https://img.youtube.com/vi/${evt.videoId}/hqdefault.jpg`}
                    alt={`${evt.title} thumbnail`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://img.youtube.com/vi/0/hqdefault.jpg';
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center transition-opacity  group-hover:bg-opacity-20">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors group-hover:scale-110">
                      <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="pt-6 pb-6">
                <h3 className="text-lg sm:text-xl px-6 font-semibold text-[#222222] group-hover:text-[#02236e] transition-colors duration-300 line-clamp-2">
                  {evt.title}
                </h3>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* ── YouTube Popup Modal ── */}
      {activeVideo && (
        <div
          style={{ backgroundColor: 'rgba(0,0,0,0.75)' }}
          className="fixed inset-0 z-50 flex items-center justify-center"
          onClick={closeVideo}
        >
          <div
            className="relative w-full max-w-3xl mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={closeVideo}
              className="absolute -top-10 right-0 text-white text-4xl font-light leading-none hover:text-gray-300 transition-colors focus:outline-none"
              aria-label="Close video"
            >
              &times;
            </button>

            {/* Video iFrame — clean 11-char video ID extracted, fresh autoplay URL built */}
            <div className="relative pb-[56.25%] h-0 rounded-xl overflow-hidden shadow-2xl">
              <iframe
                className="absolute top-0 left-0 w-full h-full"
                src={buildAutoplayUrl(activeVideo.url)}
                title={activeVideo.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Video Title */}
            <p className="text-white text-center mt-3 text-sm sm:text-base font-medium px-2 line-clamp-2">
              {activeVideo.title}
            </p>
          </div>
        </div>
      )}

      {/* Scoped Animations */}
      <style jsx>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-out forwards;
        }
        .animate-slide-in-right {
          animation: slideInRight 0.6s ease-out 0.2s forwards;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </section>
  );
};

export default Events;
