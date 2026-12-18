// import React, { useState, useEffect, useRef } from "react";
// import { FacebookProvider, Page } from "react-facebook";

// export default function FacebookPage() {
//   const containerRef = useRef(null);
//   const [width, setWidth] = useState(600); // default width
//   const [isVisible, setIsVisible] = useState(false); // ✅ track visibility

//   useEffect(() => {
//     // Update width dynamically
//     const updateWidth = () => {
//       if (containerRef.current) {
//         const newWidth = containerRef.current.offsetWidth;
//         setWidth(newWidth > 600 ? 600 : newWidth);
//       }
//     };

//     updateWidth();
//     window.addEventListener("resize", updateWidth);

//     return () => {
//       window.removeEventListener("resize", updateWidth);
//     };
//   }, []);

//   useEffect(() => {
//     // ✅ Lazy load using IntersectionObserver
//     const observer = new IntersectionObserver(
//       (entries) => {
//         entries.forEach((entry) => {
//           if (entry.isIntersecting) {
//             setIsVisible(true);
//             observer.disconnect(); // stop observing after load
//           }
//         });
//       },
//       { threshold: 0.2 } // load when 20% of the component is visible
//     );

//     if (containerRef.current) {
//       observer.observe(containerRef.current);
//     }

//     return () => observer.disconnect();
//   }, []);

//   return (
//     <div
//       ref={containerRef}
//       className="w-full max-w-3xl mx-auto px-4 py-10 flex justify-center"
//     >
//       {isVisible ? (
//         <FacebookProvider appId="Your_APP_ID">
//           <Page
//             href="https://www.facebook.com/Khudiioficial/"
//             tabs="timeline"
//             height={600}
//             width={width}
//             adaptContainerWidth={false} // we control width manually
//           />
//         </FacebookProvider>
//       ) : (
//         // ✅ Placeholder (skeleton loader or spinner)
//         <div className="w-full h-[600px] flex items-center justify-center bg-gray-100 rounded-lg">
//           <span className="text-gray-500">Loading Facebook Page…</span>
//         </div>
//       )}
//     </div>
//   );
// }


// import React, { useState, useRef, useEffect } from 'react';

// const FacebookPage = () => {
//   const containerRef = useRef(null);
//   const [containerWidth, setContainerWidth] = useState(500);
//   const [containerHeight, setContainerHeight] = useState(900);
//   useEffect(() => {
//     const updateWidth = () => {
//       if (containerRef.current) {
//         const width = Math.min(containerRef.current.offsetWidth, 500);
//         setContainerWidth(width);
//       }
//     };


//       const updateHeight = () => {
//       if (containerRef.current) {
//         const height = Math.min(containerRef.current.offsetHeight, 500);
//         setContainerHeight(height);
//       }
//     };
//     updateHeight();
//     updateWidth();
//       window.addEventListener('resize', updateHeight);
//     window.addEventListener('resize', updateWidth);
//     return () => {
//       window.removeEventListener('resize', updateWidth);
//       window.removeEventListener('resize', updateHeight);
//     }
//   }, []);

//   const facebookSrc = `https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2FKhudiioficial&tabs=timeline&width=${containerWidth}&height=${containerHeight}&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true&appId`;

//   return (
//     <div ref={containerRef} className="w-2/3 m-auto flex items-center justify-center py-10">
//       <iframe
//         src={facebookSrc}
//         width={containerWidth}
//         height={containerHeight}
//         style={{ border: 'none', overflow: 'hidden' }}
//         scrolling="no"
//         frameBorder="0"
//         allowFullScreen={true}
//         allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
//         title="Facebook Page"
//         loading="lazy"
//       />
//     </div>
//   );
// };

// export default FacebookPage;


import React, { useState, useRef, useEffect } from 'react';

const FacebookPage = () => {
  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(500);
  const [isVisible, setIsVisible] = useState(false);
  
  // Use a single useEffect for better performance
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const width = Math.min(containerRef.current.offsetWidth, 500);
        setContainerWidth(width);
      }
    };

    // Intersection Observer to load Facebook embed only when visible
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 } // Load when 10% visible
    );

    if (containerRef.current) {
      updateDimensions();
      observer.observe(containerRef.current);
    }

    // Throttled resize handler
    let resizeTimeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(updateDimensions, 150);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimeout);
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
    };
  }, []);

  const [userActivated, setUserActivated] = useState(false);
  const facebookSrc = `https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2FKhudiioficial&tabs=timeline&width=${containerWidth}&height=500&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true&appId`;

  return (
    <section aria-label="Khudii Facebook community" ref={containerRef} className="w-full max-w-2xl mx-auto flex items-center justify-center py-8 px-4">
      {isVisible && userActivated ? (
        <iframe
          src={facebookSrc}
          width={containerWidth}
          height="500"
          style={{ border: 'none', overflow: 'hidden', borderRadius: '8px' }}
          scrolling="no"
          frameBorder="0"
          allowFullScreen={true}
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          title="Khudii Official Facebook Page Timeline"
          loading="lazy"
          className="shadow-lg"
        />
      ) : (
        <div
          className="w-full rounded-2xl border border-slate-200 bg-gradient-to-br from-[#f8fafc] to-[#eef2ff] p-6 sm:p-8 text-center shadow-sm"
          style={{ maxWidth: `${containerWidth}px` }}
        >
          <div className="w-12 h-12 bg-[#02236E] rounded-full flex items-center justify-center mx-auto mb-3 text-white font-bold text-xl">
            f
          </div>
          <h2 className="text-xl font-bold text-[#02236E] mb-2">
            Khudii Official Facebook Updates
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-5 leading-relaxed">
            Follow verified community relief drives, donor updates, and partner milestones across Pakistan on Facebook.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setUserActivated(true)}
              className="inline-flex items-center justify-center rounded-xl bg-[#02236E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 cursor-pointer"
            >
              Load Live Facebook Feed
            </button>
            <a
              href="https://www.facebook.com/Khudiioficial"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl border border-[#02236E] bg-white px-5 py-2.5 text-sm font-semibold text-[#02236E] transition hover:bg-slate-50"
            >
              Visit Facebook Page
            </a>
          </div>
        </div>
      )}
    </section>
  );
};

export default FacebookPage;