'use client';

import { useState, useTransition } from 'react';
import { drawWithKey, enterWithKey } from '@/app/actions/member';

type SessionData = {
  me: {
    id: string;
    name: string;
    hasDrawn: boolean;
    assignedTo: string | null;
  };
  participants: { id: string; name: string }[];
  restrictions: { id: string; label: string }[];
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
      <section className="panel">
        <h1>Intră cu cheia ta</h1>
        <p className="muted">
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
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={pending}>
            {pending ? 'Se verifică...' : 'Intră'}
          </button>
        </form>
      </section>
    );
  }

  const { me, participants, restrictions } = session;

  return (
    <section className="panel">
      <div className="row between">
        <div>
          <h1>Salut, {me.name}!</h1>
          <p className="muted">Ești conectat cu cheia ta privată.</p>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setSession(null);
            setKey('');
            setError('');
          }}
        >
          Ieși
        </button>
      </div>

      {me.hasDrawn ? (
        <div className="result">
          <p>Persoana ta pentru Secret Santa este:</p>
          <strong>{me.assignedTo}</strong>
        </div>
      ) : (
        <div className="stack">
          <p>Nu ai extras încă. Apasă butonul pentru a alege aleatoriu pe cineva disponibil.</p>
          <button type="button" onClick={handleDraw} disabled={pending}>
            {pending ? 'Se extrage...' : 'Extrage acum'}
          </button>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <div className="grid-2">
        <div>
          <h2>Participanți</h2>
          <ul className="list">
            {participants.map((p) => (
              <li key={p.id}>
                {p.name}
                {p.id === me.id ? ' (tu)' : ''}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Restricții</h2>
          {restrictions.length === 0 ? (
            <p className="muted">Nu există restricții.</p>
          ) : (
            <ul className="list">
              {restrictions.map((r) => (
                <li key={r.id}>{r.label}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
