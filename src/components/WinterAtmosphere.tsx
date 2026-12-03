'use client';

import Snowfall from '@/components/Snowfall';

export default function WinterAtmosphere() {
  return (
    <div className="winter-atmosphere" aria-hidden="true">
      <div className="winter-glow" />
      <Snowfall />
    </div>
  );
}
