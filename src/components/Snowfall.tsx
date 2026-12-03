'use client';

const COUNT = 96;

// Integer hash: identical on server and client (unlike Math.sin, which may
// differ in the last bits between Node and the browser and cause hydration errors).
function hash(n: number) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

function pick(n: number, max: number) {
  return hash(n) % max;
}

// Stratified horizontal positions in tenths of a percent: each flake owns its
// own slice of the width, so the snow covers the whole screen evenly.
const FLAKES = Array.from({ length: COUNT }, (_, i) => {
  const leftTenths = Math.floor((i * 1000 + pick(i + 1, 1000)) / COUNT);
  return {
    id: i,
    left: leftTenths / 10,
    size: 2 + pick(i + 101, 6),
    durationMs: 9000 + pick(i + 201, 14000),
    delayMs: -pick(i + 301, 22000),
    drift: (pick(i + 401, 2) === 0 ? -1 : 1) * (18 + pick(i + 501, 30)),
    opacity: (30 + pick(i + 601, 60)) / 100,
  };
});

export default function Snowfall() {
  return (
    <div className="snowfall" aria-hidden="true">
      {FLAKES.map((flake) => (
        <span
          key={flake.id}
          className="snowflake"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            animationDuration: `${flake.durationMs / 1000}s`,
            animationDelay: `${flake.delayMs / 1000}s`,
            opacity: flake.opacity,
            ['--drift' as string]: `${flake.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
