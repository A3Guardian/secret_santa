'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import {
  addParticipant,
  addRestriction,
  adminLogin,
  adminLogout,
  createList,
  deleteList,
  deleteParticipant,
  deleteRestriction,
  regenerateKey,
  renameList,
  resetAllDraws,
  resetDraw,
  validateListDraw,
} from '@/app/actions/admin';
import SnowCap from '@/components/SnowCap';
type SantaListSummary = {
  id: string;
  name: string;
  eventDate: string | null;
  budgetLei: number | null;
  participantCount: number;
};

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
  initialLists,
  initialActiveListId,
  initialParticipants,
  initialRestrictions,
}: {
  initialAuthenticated: boolean;
  initialLists: SantaListSummary[];
  initialActiveListId: string | null;
  initialParticipants: Participant[];
  initialRestrictions: Restriction[];
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [lists, setLists] = useState(initialLists);
  const [activeListId, setActiveListId] = useState(initialActiveListId);
  const [participants, setParticipants] = useState(initialParticipants);
  const [restrictions, setRestrictions] = useState(initialRestrictions);
  const [email, setEmail] = useState('admin@secret-santa.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [listNameDraft, setListNameDraft] = useState('');
  const [listEventDateDraft, setListEventDateDraft] = useState('');
  const [listBudgetDraft, setListBudgetDraft] = useState('');
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const activeList = lists.find((l) => l.id === activeListId) ?? null;

  function scrollToFeedback() {
    window.setTimeout(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  useEffect(() => {
    return () => {
      if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    };
  }, []);

  function peekAssignment(participantId: string) {
    if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    setRevealedId(participantId);
    revealTimeoutRef.current = setTimeout(() => {
      setRevealedId(null);
      revealTimeoutRef.current = null;
    }, 3000);
  }

  async function refresh(listId?: string | null) {
    const target = listId ?? activeListId;
    const qs = target ? `?listId=${encodeURIComponent(target)}` : '';
    const res = await fetch(`/api/admin/data${qs}`, { cache: 'no-store' });
    if (!res.ok) {
      setAuthenticated(false);
      return;
    }
    const json = await res.json();
    setLists(json.lists);
    setActiveListId(json.activeListId);
    setParticipants(json.participants);
    setRestrictions(json.restrictions);
    setAuthenticated(true);
  }

  function selectList(id: string) {
    setError('');
    setMessage('');
    setEditingName(false);
    setActiveListId(id);
    startTransition(async () => {
      await refresh(id);
    });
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
      setLists([]);
      setActiveListId(null);
      setParticipants([]);
      setRestrictions([]);
    });
  }

  if (!authenticated) {
    return (
      <div className="winter-gate">
        <section className="snow-panel enter-panel admin-login">
          <SnowCap />
          <p className="winter-kicker">Organizare</p>
          <h1>Panou Admin</h1>
          <p className="muted winter-lead">Autentifică-te pentru a gestiona listele și participanții.</p>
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
      </div>
    );
  }

  return (
    <div className="admin-workspace">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-head">
          <p className="admin-eyebrow">Liste</p>
          <button type="button" className="secondary admin-logout" onClick={handleLogout}>
            Ieși
          </button>
        </div>

        <ul className="admin-list-nav">
          {lists.map((list) => (
            <li key={list.id}>
              <button
                type="button"
                className={`admin-list-item${list.id === activeListId ? ' is-active' : ''}`}
                onClick={() => selectList(list.id)}
              >
                <span className="admin-list-name">{list.name}</span>
                <span className="admin-list-count">{list.participantCount}</span>
              </button>
            </li>
          ))}
          {lists.length === 0 && <li className="muted">Nicio listă încă.</li>}
        </ul>

        <form
          className="admin-create-list"
          onSubmit={(e) => {
            e.preventDefault();
            setError('');
            setMessage('');
            const form = e.currentTarget;
            const formData = new FormData(form);
            startTransition(async () => {
              const result = await createList(formData);
              if (!result.ok) {
                setError(result.message);
                return;
              }
              form.reset();
              setMessage(result.message);
              await refresh(result.listId);
            });
          }}
        >
          <input name="name" placeholder="Listă nouă..." required />
          <button type="submit" disabled={pending}>
            +
          </button>
        </form>
      </aside>

      <div className="admin-main">
        {!activeList ? (
          <section className="admin-empty">
            <h1>Creează prima listă</h1>
            <p className="muted">Fiecare listă are propriii participanți, restricții și extracții.</p>
          </section>
        ) : (
          <>
            <header className="admin-main-header">
              {editingName ? (
                <form
                  className="admin-rename"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    setMessage('');
                    const formData = new FormData();
                    formData.set('id', activeList.id);
                    formData.set('name', listNameDraft);
                    formData.set('eventDate', listEventDateDraft);
                    formData.set('budgetLei', listBudgetDraft);
                    startTransition(async () => {
                      const result = await renameList(formData);
                      if (!result.ok) {
                        setError(result.message);
                        return;
                      }
                      setEditingName(false);
                      setMessage(result.message);
                      await refresh(activeList.id);
                    });
                  }}
                >
                  <label>
                    Nume listă
                    <input
                      value={listNameDraft}
                      onChange={(e) => setListNameDraft(e.target.value)}
                      required
                      autoFocus
                    />
                  </label>
                  <div className="admin-rename-meta">
                    <label>
                      Data evenimentului
                      <input
                        type="date"
                        value={listEventDateDraft}
                        onChange={(e) => setListEventDateDraft(e.target.value)}
                      />
                    </label>
                    <label>
                      Buget (lei)
                      <input
                        type="number"
                        min={0}
                        step={1}
                        inputMode="numeric"
                        placeholder="ex: 100"
                        value={listBudgetDraft}
                        onChange={(e) => setListBudgetDraft(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="admin-rename-actions">
                    <button type="submit" disabled={pending}>
                      Salvează
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setEditingName(false)}
                    >
                      Anulează
                    </button>
                  </div>
                </form>
              ) : (
                <div className="admin-title-row">
                  <div>
                    <p className="admin-eyebrow">Listă activă</p>
                    <h1>{activeList.name}</h1>
                    <div className="admin-list-meta">
                      <span>
                        Data:{' '}
                        {activeList.eventDate
                          ? new Date(`${activeList.eventDate}T00:00:00`).toLocaleDateString('ro-RO', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })
                          : 'nesetată'}
                      </span>
                      <span>
                        Buget:{' '}
                        {activeList.budgetLei != null ? `${activeList.budgetLei} lei` : 'nesetat'}
                      </span>
                    </div>
                  </div>
                  <div className="admin-title-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setListNameDraft(activeList.name);
                        setListEventDateDraft(activeList.eventDate ?? '');
                        setListBudgetDraft(
                          activeList.budgetLei != null ? String(activeList.budgetLei) : '',
                        );
                        setEditingName(true);
                      }}
                    >
                      Editează
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => {
                        if (
                          !confirm(
                            'Ștergi această listă împreună cu toți participanții și restricțiile?',
                          )
                        ) {
                          return;
                        }
                        startTransition(async () => {
                          const result = await deleteList(activeList.id);
                          if (!result.ok) {
                            setError(result.message);
                            return;
                          }
                          setMessage(result.message);
                          setEditingName(false);
                          await refresh(null);
                        });
                      }}
                    >
                      Șterge lista
                    </button>
                  </div>
                </div>
              )}
            </header>

            <div ref={feedbackRef} className="admin-feedback" tabIndex={-1}>
              {error && <p className="error">{error}</p>}
              {message && <p className="success">{message}</p>}
            </div>

            <div className="admin-panels">
              <section className="admin-card">
                <div className="admin-card-head">
                  <h2>Participanți</h2>
                  <span className="admin-chip">{participants.length}</span>
                </div>

                <form
                  className="admin-add-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    setMessage('');
                    const form = e.currentTarget;
                    const formData = new FormData(form);
                    formData.set('listId', activeList.id);
                    startTransition(async () => {
                      const result = await addParticipant(formData);
                      if (!result.ok) {
                        setError(result.message);
                        return;
                      }
                      form.reset();
                      setMessage(result.message);
                      await refresh(activeList.id);
                    });
                  }}
                >
                  <input name="name" placeholder="Nume participant" required />
                  <button type="submit" disabled={pending}>
                    Adaugă
                  </button>
                </form>

                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Nume</th>
                        <th>Cheie</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {participants.map((p) => (
                        <tr key={p.id}>
                          <td className="admin-name-cell">{p.name}</td>
                          <td>
                            <code>{p.privateKey}</code>
                          </td>
                          <td>
                            {p.hasDrawn ? (
                              revealedId === p.id ? (
                                <span className="admin-status is-peek">
                                  → {p.assignedTo}
                                </span>
                              ) : (
                                <span className="admin-status is-done">Extras</span>
                              )
                            ) : (
                              <span className="admin-status">Neextras</span>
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
                                  await refresh(activeList.id);
                                })
                              }
                            >
                              Cheie
                            </button>
                            {p.hasDrawn && (
                              <>
                                <button
                                  type="button"
                                  className="secondary"
                                  onClick={() => peekAssignment(p.id)}
                                >
                                  Vezi
                                </button>
                                <button
                                  type="button"
                                  className="secondary"
                                  onClick={() => {
                                    if (!confirm('Resetezi extracția acestui participant?')) return;
                                    startTransition(async () => {
                                      await resetDraw(p.id);
                                      setMessage('Extracție resetată.');
                                      await refresh(activeList.id);
                                    });
                                  }}
                                >
                                  Reset
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="danger"
                              onClick={() => {
                                if (!confirm('Ștergi acest participant?')) return;
                                startTransition(async () => {
                                  await deleteParticipant(p.id);
                                  await refresh(activeList.id);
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
                            Adaugă primul participant în această listă.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="admin-list-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setError('');
                      setMessage('');
                      startTransition(async () => {
                        const result = await validateListDraw(activeList.id);
                        if (!result.ok) {
                          setError(result.message);
                          scrollToFeedback();
                          return;
                        }
                        if (result.valid) {
                          setMessage(result.message);
                        } else {
                          setError(result.message);
                        }
                        scrollToFeedback();
                      });
                    }}
                  >
                    Verifică extracția
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      if (!confirm('Resetezi TOATE extracțiile din această listă?')) return;
                      startTransition(async () => {
                        const result = await resetAllDraws(activeList.id);
                        if (!result.ok) {
                          setError(result.message);
                          return;
                        }
                        setMessage(result.message);
                        await refresh(activeList.id);
                      });
                    }}
                  >
                    Resetează extracțiile din listă
                  </button>
                </div>
              </section>

              <section className="admin-card">
                <div className="admin-card-head">
                  <h2>Restricții</h2>
                  <span className="admin-chip">{restrictions.length}</span>
                </div>
                <p className="muted admin-card-lead">
                  Exemplu: Alex nu poate oferi cadou către Maria.
                </p>

                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setError('');
                    setMessage('');
                    const form = e.currentTarget;
                    const formData = new FormData(form);
                    formData.set('listId', activeList.id);
                    startTransition(async () => {
                      const result = await addRestriction(formData);
                      if (!result.ok) {
                        setError(result.message);
                        return;
                      }
                      form.reset();
                      setMessage(result.message);
                      await refresh(activeList.id);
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
                    Nu poate oferi cadou către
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
                  <label className="checkbox-label">
                    <input type="checkbox" name="reciprocal" value="true" />
                    Reciproc (ideal pentru cupluri)
                  </label>
                  <button type="submit" disabled={pending || participants.length < 2}>
                    Adaugă restricție
                  </button>
                </form>

                <ul className="admin-restriction-list">
                  {restrictions.map((r) => (
                    <li key={r.id}>
                      <span>{r.label}</span>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          if (!confirm('Ștergi această restricție?')) return;
                          startTransition(async () => {
                            await deleteRestriction(r.id);
                            await refresh(activeList.id);
                          });
                        }}
                      >
                        Șterge
                      </button>
                    </li>
                  ))}
                  {restrictions.length === 0 && (
                    <li className="muted">Nicio restricție pe această listă.</li>
                  )}
                </ul>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
