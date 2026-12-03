'use client';

import Image from 'next/image';
import { useState, useTransition } from 'react';
import { drawWithKey, enterWithKey } from '@/app/actions/member';
import SnowCap from '@/components/SnowCap';

type SessionData = {
  me: {
    id: string;
    name: string;
    hasDrawn: boolean;
    assignedTo: string | null;
  };
  list: {
    id: string;
    name: string;
    eventDate: string | null;
    budgetLei: number | null;
  };
  participants: { id: string; name: string }[];
  restrictions: { id: string; giver: string; receiver: string }[];
};

export default function MemberClient() {
  const [key, setKey] = useState('');
  const [session, setSession] = useState<SessionData | null>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function handleEnter(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const formData = new FormData();
    formData.set('privateKey', key);

    startTransition(async () => {
      const result = await enterWithKey(formData);
      if (!result.ok) {
        setSession(null);
        setError(result.message);
        return;
      }
      setKey(result.privateKey);
      setSession(result.data);
    });
  }

  function handleDraw() {
    setError('');
    startTransition(async () => {
      const result = await drawWithKey(key);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSession(result.data);
    });
  }

  if (!session) {
    return (
      <div className="winter-gate">
        <section className="snow-panel enter-panel">
          <Image
            src="/stickers/reindeer-cool.png"
            alt=""
            width={325}
            height={383}
            className="panel-mascot"
            aria-hidden
            priority
          />
          <SnowCap />

          <p className="winter-kicker">Sezonul cadourilor</p>
          <h1>Intră cu cheia ta</h1>
          <p className="muted winter-lead">
            Introdu cheia privată primită de la organizator pentru a vedea lista și a extrage
            persoana căreia îi oferi cadoul.
          </p>

          <form onSubmit={handleEnter} className="stack">
            <label>
              Cheie privată
              <input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="ex: AB12CD34"
                required
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            {error && <p className="error">{error}</p>}
            <button type="submit" disabled={pending}>
              {pending ? 'Se verifică...' : 'Intră'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  const { me, list, participants, restrictions } = session;
  const initial = me.name.trim().charAt(0).toUpperCase();

  return (
    <div className="winter-session">
      <section className="member-card snow-panel">
        <Image
          src="/stickers/santa-peek.png"
          alt=""
          width={396}
          height={221}
          className="member-mascot"
          aria-hidden
          priority
        />
        <SnowCap />

        <header className="member-head">
          <span className="member-avatar" aria-hidden="true">
            {initial}
          </span>
          <div className="member-title">
            <h1>Salut, {me.name}!</h1>
            <div className="member-meta">
              <span className="member-chip">Listă: {list.name}</span>
              {list.eventDate && (
                <span className="member-chip">
                  Data:{' '}
                  {new Date(`${list.eventDate}T00:00:00`).toLocaleDateString('ro-RO', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              )}
              {list.budgetLei != null && (
                <span className="member-chip">Buget: {list.budgetLei} lei</span>
              )}
            </div>
          </div>
          <button
            type="button"
            className="member-exit"
            onClick={() => {
              setSession(null);
              setKey('');
              setError('');
            }}
          >
            Ieși
          </button>
        </header>

        {me.hasDrawn ? (
          <div className="member-result">
            <span className="member-result-icon" aria-hidden="true">
              <GiftIcon />
            </span>
            <div>
              <p>Persoana ta pentru Secret Santa este</p>
              <strong>{me.assignedTo}</strong>
            </div>
          </div>
        ) : (
          <div className="member-draw">
            <p>Nu ai extras încă. Apasă butonul pentru a alege aleatoriu pe cineva disponibil.</p>
            <button type="button" className="member-draw-btn" onClick={handleDraw} disabled={pending}>
              <GiftIcon />
              {pending ? 'Se extrage...' : 'Extrage acum'}
            </button>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <div className="member-grid">
          <section className="member-block">
            <h2>
              Participanți <span className="member-count">{participants.length}</span>
            </h2>
            <ul className="member-people">
              {participants.map((p) => (
                <li key={p.id} className={p.id === me.id ? 'is-me' : undefined}>
                  <span className="member-person-dot" aria-hidden="true">
                    {p.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="member-person-name">{p.name}</span>
                  {p.id === me.id && <span className="member-you">tu</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className="member-block">
            <h2>
              Restricții <span className="member-count">{restrictions.length}</span>
            </h2>
            {restrictions.length === 0 ? (
              <p className="member-empty">Nu există restricții.</p>
            ) : (
              <ul className="member-rules">
                {restrictions.map((r) => (
                  <li key={r.id}>
                    <span className="member-rule-icon" aria-hidden="true">
                      <BlockIcon />
                    </span>
                    <span className="member-rule-text">
                      <b>{r.giver}</b> nu poate oferi cadou către <b>{r.receiver}</b>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}

function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 1 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 1 1 0 5" />
    </svg>
  );
}

function BlockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6l12.8 12.8" />
    </svg>
  );
}
