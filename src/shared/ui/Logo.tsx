import React from 'react';

export function Logo({ className = "w-8 h-8", showText = true }: { className?: string; showText?: boolean }) {
    return (
        <div className="flex items-center gap-3">
            <div className={`relative flex items-center justify-center ${className}`}>
                {/* Sun Aura */}
                <div className="absolute inset-0 bg-orange-400/20 rounded-full blur-xl animate-pulse" />

                {/* Icon */}
                <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full relative z-10">
                    <defs>
                        <linearGradient id="sunGradient" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#F59E0B" />
                            <stop offset="100%" stopColor="#EA580C" />
                        </linearGradient>
                        <linearGradient id="panelGradient" x1="10" y1="20" x2="30" y2="35" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#3B82F6" />
                            <stop offset="100%" stopColor="#1E40AF" />
                        </linearGradient>
                    </defs>

                    {/* Sun Rays */}
                    <path d="M20 2V6M20 34V38M38 20H34M6 20H2M32.728 7.272L29.9 10.1M10.1 29.9L7.272 32.728M32.728 32.728L29.9 29.9M10.1 10.1L7.272 7.272" stroke="url(#sunGradient)" strokeWidth="2" strokeLinecap="round" />

                    {/* Sun Body */}
                    <circle cx="20" cy="20" r="8" fill="url(#sunGradient)" />

                    {/* Technical Panel Overlay */}
                    <path d="M10 24L14 34H26L30 24H10Z" fill="url(#panelGradient)" fillOpacity="0.9" stroke="white" strokeWidth="1" strokeLinejoin="round" />
                    <path d="M14 24L16 29M26 24L24 29" stroke="white" strokeWidth="0.5" strokeOpacity="0.5" />
                </svg>
            </div>

            {showText && (
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        <span className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-brand-600 to-slate-900 dark:from-white dark:via-brand-400 dark:to-white tracking-tighter">
                            MST
                        </span>
                        <div className="h-4 w-[2px] bg-slate-200 dark:bg-slate-700 rotate-[20deg]" />
                        <span className="text-sm font-bold text-slate-600 dark:text-slate-400 tracking-tight">
                            Marty Solar Tracker
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
