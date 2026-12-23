import React from 'react';

export const SvgDefs: React.FC = () => (
  <svg
    className="vdefs"
    width="0"
    height="0"
    aria-hidden="true"
    focusable="false"
    style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
  >
    <defs>
      <linearGradient id="vg-dark" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24">
        <stop offset="0" stopColor="#3A2A21" />
        <stop offset="0.38" stopColor="#6E4A36" />
        <stop offset="0.5" stopColor="#EAC7A6" />
        <stop offset="0.62" stopColor="#6E4A36" />
        <stop offset="1" stopColor="#3A2A21" />
        <animateTransform
          attributeName="gradientTransform"
          type="translate"
          values="-26 -26; 26 26; 26 26"
          keyTimes="0; 0.6; 1"
          dur="3.2s"
          repeatCount="indefinite"
        />
      </linearGradient>
      <linearGradient id="vg-light" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.38" stopColor="#F3E2D4" />
        <stop offset="0.5" stopColor="#D9A985" />
        <stop offset="0.62" stopColor="#F3E2D4" />
        <stop offset="1" stopColor="#FFFFFF" />
        <animateTransform
          attributeName="gradientTransform"
          type="translate"
          values="-26 -26; 26 26; 26 26"
          keyTimes="0; 0.6; 1"
          dur="3.2s"
          repeatCount="indefinite"
        />
      </linearGradient>
    </defs>
  </svg>
);
