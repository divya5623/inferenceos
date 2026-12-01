import React from 'react';

export const BrandCubeIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className}>
    <defs>
      <linearGradient id="brandGrad" x1="0" y1="0" x2="36" y2="36">
        <stop offset="0%" stopColor="#818cf8" />
        <stop offset="100%" stopColor="#7c3aed" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="32" height="32" rx="9" fill="url(#brandGrad)" />
    <path d="M18 8L27 13V23L18 28L9 23V13L18 8Z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M18 18L27 13M18 18L9 13M18 18V28" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const IsometricServerIllustration: React.FC<{ className?: string }> = ({ className = 'h-36 w-48' }) => (
  <svg viewBox="0 0 240 180" fill="none" className={className}>
    <defs>
      <radialGradient id="serverGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.55" />
        <stop offset="65%" stopColor="#8b5cf6" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="topFace" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#818cf8" />
        <stop offset="100%" stopColor="#4f46e5" />
      </linearGradient>
      <linearGradient id="leftFace" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#312e81" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
      <linearGradient id="rightFace" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4338ca" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="100" rx="105" ry="68" fill="url(#serverGlow)" />
    {/* Energy waves */}
    <path d="M25 130 C60 110, 80 155, 120 135 C160 115, 185 150, 220 125" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2" />
    <path d="M20 142 C65 125, 95 162, 130 142 C168 122, 195 156, 225 136" stroke="#a855f7" strokeOpacity="0.4" strokeWidth="1.5" />
    {/* Stacked 3D Server Layers */}
    {[88, 64, 40].map((y, idx) => (
      <g key={y}>
        <polygon points={`120,${y} 174,${y + 24} 120,${y + 48} 66,${y + 24}`} fill="url(#topFace)" stroke="#a5b4fc" strokeOpacity="0.6" />
        <polygon points={`66,${y + 24} 120,${y + 48} 120,${y + 62} 66,${y + 38}`} fill="url(#leftFace)" stroke="#6366f1" strokeOpacity="0.45" />
        <polygon points={`174,${y + 24} 120,${y + 48} 120,${y + 62} 174,${y + 38}`} fill="url(#rightFace)" stroke="#6366f1" strokeOpacity="0.45" />
        <circle cx="80" cy={y + 36} r="2.2" fill={idx === 0 ? '#34d399' : '#38bdf8'} />
        <circle cx="90" cy={y + 40} r="2.2" fill="#818cf8" />
        <line x1="134" y1={y + 47} x2="162" y2={y + 35} stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    ))}
    {/* Floating circuit particles */}
    <circle cx="52" cy="48" r="3" fill="#38bdf8" opacity="0.8" />
    <circle cx="192" cy="54" r="2.5" fill="#c084fc" opacity="0.85" />
    <circle cx="182" cy="118" r="3" fill="#34d399" opacity="0.75" />
  </svg>
);

export const ProviderLogo: React.FC<{ provider: string; className?: string }> = ({
  provider,
  className = 'h-7 w-7',
}) => {
  const p = provider.toLowerCase();
  if (p.includes('openai') || p.includes('gpt')) {
    return (
      <div className={`${className} flex items-center justify-center rounded-lg bg-slate-800/90 border border-slate-600/40 text-slate-100 font-bold text-xs`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      </div>
    );
  }
  if (p.includes('anthropic') || p.includes('claude')) {
    return (
      <div className={`${className} flex items-center justify-center rounded-lg bg-amber-500/20 border border-amber-400/35 text-amber-300 font-bold text-xs`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
        </svg>
      </div>
    );
  }
  if (p.includes('google') || p.includes('gemini')) {
    return (
      <div className={`${className} flex items-center justify-center rounded-lg bg-sky-500/20 border border-sky-400/35 text-sky-300 font-extrabold text-sm`}>
        G
      </div>
    );
  }
  if (p.includes('mistral')) {
    return (
      <div className={`${className} flex items-center justify-center rounded-lg bg-orange-500/20 border border-orange-400/35 text-orange-300 font-extrabold text-sm`}>
        M
      </div>
    );
  }
  return (
    <div className={`${className} flex items-center justify-center rounded-lg bg-violet-500/20 border border-violet-400/35 text-violet-300 font-bold text-xs`}>
      AI
    </div>
  );
};
