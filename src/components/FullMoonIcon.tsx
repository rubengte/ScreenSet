import React, { useId } from 'react';

interface FullMoonIconProps {
  size: number;
  opacity: number;
  className?: string;
}

export const FullMoonIcon: React.FC<FullMoonIconProps> = ({
  size,
  opacity,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const discGradId = `moon-disc-${uid}`;
  const shadowGradId = `moon-rim-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ opacity }}
      className={`select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={discGradId} cx="38%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="52%" stopColor="#F4EFE6" />
          <stop offset="85%" stopColor="#DED6C6" />
          <stop offset="100%" stopColor="#C4BAA8" />
        </radialGradient>
        <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
          <stop offset="82%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#6D6659" stopOpacity="0.22" />
        </radialGradient>
      </defs>

      {/* Primary full moon disc */}
      <circle cx="60" cy="60" r="56" fill={`url(#${discGradId})`} />

      {/* Subtle lunar maria & craters */}
      <ellipse cx="44" cy="43" rx="14" ry="11" transform="rotate(-18 44 43)" fill="#D2C9B8" opacity="0.45" />
      <ellipse cx="74" cy="48" rx="10" ry="13" transform="rotate(14 74 48)" fill="#CBC1AF" opacity="0.38" />
      <ellipse cx="56" cy="72" rx="16" ry="9" transform="rotate(-8 56 72)" fill="#D5CCB9" opacity="0.35" />
      <circle cx="38" cy="68" r="5.5" fill="#C7BDA9" opacity="0.42" />
      <circle cx="80" cy="76" r="4" fill="#C2B8A4" opacity="0.4" />
      <circle cx="61" cy="31" r="3.2" fill="#D5CCB9" opacity="0.45" />
      <circle cx="71" cy="63" r="2.6" fill="#C7BDA9" opacity="0.35" />

      {/* Subtle spherical rim shading */}
      <circle cx="60" cy="60" r="56" fill={`url(#${shadowGradId})`} />
      <circle
        cx="60"
        cy="60"
        r="55.5"
        stroke="#FFFDF7"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
    </svg>
  );
};
