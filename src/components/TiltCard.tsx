import React, { useRef, useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glareOpacity?: number;
  disabled?: boolean;
}

/**
 * High-craft 3D tilt card with cursor-following champagne glare.
 * Direct pointer tracking while moving (no laggy tween while hovered),
 * smooth ease-out settle on mouse leave.
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTilt = 8,
  glareOpacity = 0.22,
  disabled = false,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState<{ x: number; y: number; visible: boolean }>({
    x: 50,
    y: 50,
    visible: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height; // 0..1

    const rotateY = (px - 0.5) * 2 * maxTilt;
    const rotateX = (0.5 - py) * 2 * maxTilt;

    setStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`,
      transition: 'transform 45ms linear',
    });
    setGlare({ x: px * 100, y: py * 100, visible: true });
  };

  const handleMouseLeave = () => {
    if (disabled) return;
    setStyle({
      transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
    });
    setGlare((prev) => ({ ...prev, visible: false }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {!disabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: glare.visible ? glareOpacity : 0,
            background: `radial-gradient(circle 280px at ${glare.x}% ${glare.y}%, rgba(255, 241, 201, 0.75) 0%, rgba(235, 208, 136, 0.25) 35%, rgba(235, 208, 136, 0) 72%)`,
          }}
        />
      )}
    </div>
  );
};
