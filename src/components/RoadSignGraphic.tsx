import React from 'react';
import { RoadSignData } from '../types/app';

export const RoadSignGraphic: React.FC<{ sign: RoadSignData; size?: number }> = ({
  sign,
  size = 76,
}) => {
  if (sign.shape === 'octagon') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
        <polygon
          points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30"
          fill="#dc2626"
          stroke="#ffffff"
          strokeWidth="4"
        />
        <text
          x="50"
          y="57"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="24"
          fontWeight="800"
          fontFamily="Outfit, sans-serif"
        >
          STOP
        </text>
      </svg>
    );
  }

  if (sign.shape === 'no_entry') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
        <circle cx="50" cy="50" r="44" fill="#dc2626" stroke="#ffffff" strokeWidth="4" />
        <rect x="20" y="42" width="60" height="16" rx="2" fill="#ffffff" />
      </svg>
    );
  }

  if (sign.shape === 'circle_red') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
        <circle cx="50" cy="50" r="44" fill="#ffffff" stroke="#dc2626" strokeWidth="10" />
        {sign.id === 'no_overtaking' ? (
          <g>
            {/* Left red overtaking car, right black car */}
            <rect x="23" y="40" width="20" height="24" rx="4" fill="#dc2626" />
            <rect x="57" y="40" width="20" height="24" rx="4" fill="#0f172a" />
            <line x1="25" y1="68" x2="41" y2="68" stroke="#dc2626" strokeWidth="3" />
            <line x1="59" y1="68" x2="75" y2="68" stroke="#0f172a" strokeWidth="3" />
          </g>
        ) : sign.id === 'no_moto' ? (
          <g fill="#0f172a">
            <circle cx="34" cy="60" r="9" fill="none" stroke="#0f172a" strokeWidth="4" />
            <circle cx="66" cy="60" r="9" fill="none" stroke="#0f172a" strokeWidth="4" />
            <path d="M34 60 L48 44 L62 44 L66 60 M45 40 L55 40" stroke="#0f172a" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          </g>
        ) : sign.id === 'no_horn' ? (
          <g>
            <path d="M28 54 L48 54 L66 42 L66 66 L48 54 Z" fill="#0f172a" />
            <line x1="22" y1="22" x2="78" y2="78" stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
          </g>
        ) : (
          <text
            x="50"
            y="60"
            textAnchor="middle"
            fill="#0f172a"
            fontSize="34"
            fontWeight="800"
            fontFamily="Outfit, sans-serif"
          >
            {sign.symbol}
          </text>
        )}
      </svg>
    );
  }

  if (sign.shape === 'circle_blue') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
        <circle cx="50" cy="50" r="44" fill="#0284c7" stroke="#ffffff" strokeWidth="4" />
        <path
          d="M28 54 L66 54 M54 40 L68 54 L54 68"
          stroke="#ffffff"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );
  }

  if (sign.shape === 'square_blue') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
        <rect x="8" y="8" width="84" height="84" rx="10" fill="#0284c7" stroke="#ffffff" strokeWidth="4" />
        <text
          x="50"
          y="67"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="52"
          fontWeight="800"
          fontFamily="Outfit, sans-serif"
        >
          {sign.symbol}
        </text>
      </svg>
    );
  }

  if (sign.id === 'yield') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
        <polygon points="8,14 92,14 50,90" fill="#ffffff" stroke="#dc2626" strokeWidth="10" strokeLinejoin="round" />
      </svg>
    );
  }

  // Danger / Priority Triangles
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label={sign.symbol}>
      <polygon points="50,10 92,86 8,86" fill="#ffffff" stroke="#dc2626" strokeWidth="9" strokeLinejoin="round" />
      {sign.id === 'pedestrian' && (
        <g fill="#0f172a">
          <circle cx="50" cy="40" r="5" />
          <path d="M50 47 L43 65 M50 47 L57 65 M42 54 L58 54" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
          <rect x="30" y="72" width="8" height="4" />
          <rect x="46" y="72" width="8" height="4" />
          <rect x="62" y="72" width="8" height="4" />
        </g>
      )}
      {sign.id === 'roundabout' && (
        <g fill="none" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round">
          <circle cx="50" cy="58" r="14" strokeDasharray="20 8" />
        </g>
      )}
      {sign.id === 'speed_bump' && (
        <path
          d="M24 72 L38 72 Q50 52 62 72 L76 72"
          fill="#0f172a"
        />
      )}
      {sign.id === 'narrow_road' && (
        <g stroke="#0f172a" strokeWidth="4.5" fill="none" strokeLinecap="round">
          <path d="M38 74 L38 56 L43 44 L43 34" />
          <path d="M62 74 L62 56 L57 44 L57 34" />
        </g>
      )}
      {sign.id === 'priority_cross' && (
        <g stroke="#0f172a" strokeWidth="6" strokeLinecap="round">
          <line x1="50" y1="36" x2="50" y2="74" />
          <line x1="34" y1="56" x2="66" y2="56" />
        </g>
      )}
    </svg>
  );
};
