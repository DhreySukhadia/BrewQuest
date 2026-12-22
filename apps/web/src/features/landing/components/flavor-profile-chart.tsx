import React from 'react';
import { cn } from '@/lib/utils';

export interface FlavorAttribute {
  label: string;
  /** 0–1 */
  value: number;
}

export interface FlavorProfileChartProps {
  attributes: FlavorAttribute[];
  /** Accessible description of what the chart shows. */
  label: string;
  className?: string;
}

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 104;
const RINGS = [0.25, 0.5, 0.75, 1];
/** Horizontal room for axis labels set outside the polygon (e.g. "SWEETNESS"). */
const LABEL_GUTTER = 64;

function point(index: number, count: number, scale: number) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return {
    x: CENTER + Math.cos(angle) * RADIUS * scale,
    y: CENTER + Math.sin(angle) * RADIUS * scale,
  };
}

const toPath = (points: { x: number; y: number }[]) =>
  points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** Flavour polygon (Stitch "Flavor Wheel Polygon"): coffee-brown lines, caramel fill at 15%. */
export function FlavorProfileChart({ attributes, label, className }: FlavorProfileChartProps) {
  const count = attributes.length;
  const values = attributes.map((a, i) => point(i, count, Math.min(Math.max(a.value, 0), 1)));

  return (
    <svg
      viewBox={`${-LABEL_GUTTER} 0 ${SIZE + LABEL_GUTTER * 2} ${SIZE}`}
      role="img"
      aria-label={label}
      className={cn('h-auto w-full', className)}
    >
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={toPath(attributes.map((_, i) => point(i, count, ring)))}
          fill="none"
          className="stroke-border"
          strokeWidth={1}
        />
      ))}
      {attributes.map((attribute, i) => {
        const end = point(i, count, 1);
        return (
          <line
            key={attribute.label}
            x1={CENTER}
            y1={CENTER}
            x2={end.x}
            y2={end.y}
            className="stroke-border"
            strokeWidth={1}
          />
        );
      })}
      <polygon
        points={toPath(values)}
        className="fill-caramel/15 stroke-accent"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {values.map((p, i) => (
        <circle key={attributes[i].label} cx={p.x} cy={p.y} r={3} className="fill-caramel" />
      ))}
      {attributes.map((attribute, i) => {
        const labelPoint = point(i, count, 1.24);
        const anchor =
          Math.abs(labelPoint.x - CENTER) < 4 ? 'middle' : labelPoint.x > CENTER ? 'start' : 'end';
        return (
          <text
            key={attribute.label}
            x={labelPoint.x}
            y={labelPoint.y}
            textAnchor={anchor}
            dominantBaseline="middle"
            className="fill-muted-foreground font-sans text-[11px] uppercase tracking-[0.1em]"
          >
            {attribute.label}
          </text>
        );
      })}
    </svg>
  );
}
