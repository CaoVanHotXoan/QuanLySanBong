import React from 'react';

export default function SoccerBallIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <img
      src="/logo-bird-transparent.png"
      alt="Logo"
      className={`${className} object-contain`}
    />
  );
}
