'use client';

function getYouTubeVideoId(value) {
  const input = String(value || '').trim();
  const iframeSource = input.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
  const source = iframeSource || input;
  if (/^[\w-]{11}$/.test(source)) return source;

  try {
    const url = new URL(source);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    let videoId = '';

    if (hostname === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (hostname === 'youtube.com' || hostname === 'm.youtube.com' || hostname === 'youtube-nocookie.com') {
      videoId = url.searchParams.get('v')
        || url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1]
        || '';
    }

    return /^[\w-]{11}$/.test(videoId) ? videoId : '';
  } catch {
    return '';
  }
}

export default function YouTubeThumbnailPreview({ value }) {
  const videoId = getYouTubeVideoId(value);

  return (
    <div className="mt-3" aria-live="polite">
      {videoId ? (
        <div className="max-w-md overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
            alt="YouTube video thumbnail preview"
            className="aspect-video w-full object-cover"
          />
          <p className="px-3 py-2 text-xs font-medium text-slate-600">YouTube thumbnail preview</p>
        </div>
      ) : (
        <p className="text-xs text-slate-500">Enter a YouTube video URL or embed code to preview its thumbnail.</p>
      )}
    </div>
  );
}
