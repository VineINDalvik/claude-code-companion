'use client';

import { useEffect, useState } from 'react';
import type { CharacterState } from '@claude-companion/shared';

interface PixelCharacterProps {
  state: CharacterState;
  size?: number;
}

// CSS-based pixel character using divs
export function PixelCharacter({ state, size = 64 }: PixelCharacterProps) {
  const [frame, setFrame] = useState(0);

  // Animation frame
  useEffect(() => {
    const interval = setInterval(() => {
      setFrame((f) => (f + 1) % 4);
    }, 300);
    return () => clearInterval(interval);
  }, []);

  // Character colors
  const skinColor = '#f5d0c5';
  const hairColor = '#4a3728';
  const shirtColor = '#6366f1'; // Indigo
  const pantsColor = '#1e1b4b';
  const shoeColor = '#1f2937';

  // State-based animation
  const getStateAnimation = () => {
    switch (state) {
      case 'WORKING':
        return 'animate-bounce-slow';
      case 'WAITING':
        return 'animate-pulse';
      default:
        return '';
    }
  };

  return (
    <div
      className={`relative mx-auto ${getStateAnimation()}`}
      style={{ width: size, height: size * 1.5 }}
    >
      {/* SVG Pixel Character */}
      <svg
        viewBox="0 0 32 48"
        className="w-full h-full pixel-character"
        style={{ imageRendering: 'pixelated' }}
      >
        {/* Head */}
        <rect x="10" y="2" width="12" height="12" fill={skinColor} />
        {/* Hair */}
        <rect x="10" y="0" width="12" height="4" fill={hairColor} />
        <rect x="8" y="2" width="2" height="4" fill={hairColor} />
        <rect x="22" y="2" width="2" height="4" fill={hairColor} />

        {/* Eyes */}
        {state === 'WAITING' ? (
          <>
            <rect x={12 + (frame % 2)} y="6" width="2" height="2" fill="#1e1e2e" />
            <rect x={18 + (frame % 2)} y="6" width="2" height="2" fill="#1e1e2e" />
          </>
        ) : state === 'WORKING' ? (
          <>
            <rect x="12" y="6" width="2" height="1" fill="#1e1e2e" />
            <rect x="18" y="6" width="2" height="1" fill="#1e1e2e" />
          </>
        ) : (
          <>
            <rect x="12" y="6" width="2" height="2" fill="#1e1e2e" className={frame === 0 ? 'opacity-0' : ''} />
            <rect x="18" y="6" width="2" height="2" fill="#1e1e2e" className={frame === 0 ? 'opacity-0' : ''} />
          </>
        )}

        {/* Mouth */}
        {state === 'WORKING' ? (
          <rect x="14" y="10" width="4" height="1" fill="#1e1e2e" />
        ) : (
          <rect x="14" y="10" width="4" height="1" fill="#1e1e2e" />
        )}

        {/* Body */}
        <rect x="8" y="14" width="16" height="16" fill={shirtColor} />

        {/* Arms */}
        <rect x="4" y="14" width="4" height="12" fill={skinColor} />
        <rect x="24" y="14" width="4" height="12" fill={skinColor} />

        {/* Hands */}
        <rect x="4" y="26" width="4" height="4" fill={skinColor} />
        <rect x="24" y="26" width="4" height="4" fill={skinColor} />

        {/* Working animation - typing hands */}
        {state === 'WORKING' && (
          <>
            <rect x="6" y={28 + (frame % 2)} width="2" height="2" fill={skinColor} />
            <rect x="24" y={28 + ((frame + 2) % 2)} width="2" height="2" fill={skinColor} />
          </>
        )}

        {/* Waiting animation - raised hand */}
        {state === 'WAITING' && (
          <rect x="24" y={10 + (frame % 2)} width="4" height="4" fill={skinColor} />
        )}

        {/* Legs */}
        <rect x="10" y="30" width="4" height="12" fill={pantsColor} />
        <rect x="18" y="30" width="4" height="12" fill={pantsColor} />

        {/* Feet */}
        <rect x="8" y="42" width="6" height="4" fill={shoeColor} />
        <rect x="18" y="42" width="6" height="4" fill={shoeColor} />

        {/* Walking animation for IDLE */}
        {state === 'IDLE' && frame === 3 && (
          <>
            <rect x="8" y="42" width="6" height="4" fill={shoeColor} transform="translate(2, 0)" />
          </>
        )}
      </svg>

      {/* Status indicator */}
      <div
        className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${
          state === 'IDLE' ? 'bg-green-500' :
          state === 'WORKING' ? 'bg-yellow-500 animate-pulse' :
          'bg-blue-500'
        }`}
      />
    </div>
  );
}
