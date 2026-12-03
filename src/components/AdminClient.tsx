'use client';

import { useState, useTransition } from 'react';
import {
  addParticipant,
  addRestriction,
  adminLogin,
  adminLogout,
  deleteParticipant,
  deleteRestriction,
  regenerateKey,
  resetAllDraws,
  resetDraw,
} from '@/app/actions/admin';

type Participant = {
  id: string;
  name: string;
  privateKey: string;
  hasDrawn: boolean;
  assignedTo: string | null;
};

type Restriction = {
  id: string;
  label: string;
};

export default function AdminClient({
  initialAuthenticated,
  initialParticipants,
  initialRestrictions,
}: {
  initialAuthenticated: boolean;
  initialParticipants: Participant[];
  initialRestrictions: Restriction[];
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [participants, setParticipants] = useState(initialParticipants);
  const [restrictions, setRestrictions] = useState(initialRestrictions);
  const [email, setEmail] = useState('admin@secret-santa.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  async function refresh() {
    const res = await fetch('/api/admin/data', { cache: 'no-store' });
    if (!res.ok) {
      setAuthenticated(false);
      return;
    }
    const json = await res.json();
    setParticipants(json.participants);
    setRestrictions(json.restrictions);
    setAuthenticated(true);
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const formData = new FormData();
    formData.set('email', email);
    formData.set('password', password);

    startTransition(async () => {
      const result = await adminLogin(formData);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setPassword('');
      await refresh();
    });
  }

  function handleLogout() {
    startTransition(async () => {
      await adminLogout();
      setAuthenticated(false);
      setParticipants([]);
      setRestrictions([]);
    });
  }

  if (!authenticated) {
    return (
      <section className="panel">
        <h1>Panou Admin</h1>
        <p className="muted">Autentifică-te cu contul de administrator.</p>
        <form onSubmit={handleLogin} className="stack">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
            />
          </label>
          <label>
            Parolă
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={pending}>
            Autentificare
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="panel wide">
      <div className="row between">
        <h1>Panou Admin</h1>
        <button type="button" className="secondary" onClick={handleLogout}>
          Deconectare
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <div className="grid-2">
        <div>
          <h2>Participanți</h2>
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              setMessage('');
              const formData = new FormData(e.currentTarget);
              startTransition(async () => {
                const result = await addParticipant(formData);
                if (!result.ok) {
                  setError(result.message);
                  return;
                }
                e.currentTarget.reset();
                setMessage(result.message);
                await refresh();
              });
            }}
          >
            <input name="name" placeholder="Nume participant" required />
            <button type="submit" disabled={pending}>
              Adaugă
            </button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nume</th>
                  <th>Cheie</th>
                  <th>Extras</th>
                  <th>Acțiuni</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>
                      <code>{p.privateKey}</code>
                    </td>
                    <td>
                      {p.hasDrawn ? (
                        <span>
                          Da → <strong>{p.assignedTo}</strong>
                        </span>
                      ) : (
                        'Nu'
                      )}
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={() =>
                          startTransition(async () => {
                            await regenerateKey(p.id);
                            setMessage('Cheie regenerată.');
                            await refresh();
                          })
                        }
                      >
                        Cheie nouă
                      </button>
                      {p.hasDrawn && (
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            if (!confirm('Resetezi extracția acestui participant?')) return;
                            startTransition(async () => {
                              await resetDraw(p.id);
                              setMessage('Extracție resetată.');
                              await refresh();
                            });
                          }}
                        >
                          Reset
                        </button>
                      )}
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          if (!confirm('Ștergi acest participant?')) return;
                          startTransition(async () => {
                            await deleteParticipant(p.id);
                            await refresh();
                          });
                        }}
                      >
                        Șterge
                      </button>
                    </td>
                  </tr>
                ))}
                {participants.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted">
                      Niciun participant încă.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            className="secondary"
            onClick={() => {
              if (!confirm('Resetezi TOATE extracțiile?')) return;
              startTransition(async () => {
                await resetAllDraws();
                setMessage('Toate extracțiile au fost resetate.');
                await refresh();
              });
            }}
          >
            Resetează toate extracțiile
          </button>
        </div>

        <div>
          <h2>Restricții</h2>
          <p className="muted">Exemplu: Alex nu poate oferi cadou lui Maria.</p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              setMessage('');
              const formData = new FormData(e.currentTarget);
              startTransition(async () => {
                const result = await addRestriction(formData);
                if (!result.ok) {
                  setError(result.message);
                  return;
                }
                e.currentTarget.reset();
                setMessage(result.message);
                await refresh();
              });
            }}
          >
            <label>
              Cine dă cadoul
              <select name="giverId" required defaultValue="">
                <option value="" disabled>
                  Alege...
                </option>
                {participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nu poate oferi lui
              <select name="receiverId" required defaultValue="">
                <option value="" disabled>
                  Alege...
                </option>
                {participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" disabled={pending}>
              Adaugă restricție
            </button>
          </form>

          <ul className="list">
            {restrictions.map((r) => (
              <li key={r.id} className="row between">
                <span>{r.label}</span>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (!confirm('Ștergi această restricție?')) return;
                    startTransition(async () => {
                      await deleteRestriction(r.id);
                      await refresh();
                    });
                  }}
                >
                  Șterge
                </button>
              </li>
            ))}
            {restrictions.length === 0 && <li className="muted">Nicio restricție.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}
