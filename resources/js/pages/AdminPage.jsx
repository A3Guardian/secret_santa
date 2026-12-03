import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

export default function AdminPage() {
    const [authenticated, setAuthenticated] = useState(false);
    const [checking, setChecking] = useState(true);
    const [email, setEmail] = useState('admin@secret-santa.local');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [participants, setParticipants] = useState([]);
    const [restrictions, setRestrictions] = useState([]);
    const [newName, setNewName] = useState('');
    const [giverId, setGiverId] = useState('');
    const [receiverId, setReceiverId] = useState('');

    const loadData = useCallback(async () => {
        const [p, r] = await Promise.all([
            api('/admin/participants'),
            api('/admin/restrictions'),
        ]);
        setParticipants(p.data);
        setRestrictions(r.data);
    }, []);

    useEffect(() => {
        api('/admin/me')
            .then(async (res) => {
                setAuthenticated(res.authenticated);
                if (res.authenticated) {
                    await loadData();
                }
            })
            .catch(() => setAuthenticated(false))
            .finally(() => setChecking(false));
    }, [loadData]);

    async function handleLogin(e) {
        e.preventDefault();
        setError('');
        try {
            await api('/admin/login', { method: 'POST', body: { email, password } });
            setAuthenticated(true);
            setPassword('');
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleLogout() {
        await api('/admin/logout', { method: 'POST' });
        setAuthenticated(false);
        setParticipants([]);
        setRestrictions([]);
    }

    async function addParticipant(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            await api('/admin/participants', { method: 'POST', body: { name: newName } });
            setNewName('');
            setMessage('Participant adăugat.');
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function deleteParticipant(id) {
        if (!confirm('Ștergi acest participant?')) return;
        setError('');
        try {
            await api(`/admin/participants/${id}`, { method: 'DELETE' });
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function regenerateKey(id) {
        setError('');
        try {
            await api(`/admin/participants/${id}/regenerate-key`, { method: 'POST' });
            setMessage('Cheie regenerată.');
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function resetDraw(id) {
        if (!confirm('Resetezi extracția acestui participant?')) return;
        setError('');
        try {
            await api(`/admin/participants/${id}/reset-draw`, { method: 'POST' });
            setMessage('Extracție resetată.');
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function resetAllDraws() {
        if (!confirm('Resetezi TOATE extracțiile?')) return;
        setError('');
        try {
            await api('/admin/participants/reset-all-draws', { method: 'POST' });
            setMessage('Toate extracțiile au fost resetate.');
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function addRestriction(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            await api('/admin/restrictions', {
                method: 'POST',
                body: {
                    giver_id: Number(giverId),
                    receiver_id: Number(receiverId),
                },
            });
            setGiverId('');
            setReceiverId('');
            setMessage('Restricție adăugată.');
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    async function deleteRestriction(id) {
        if (!confirm('Ștergi această restricție?')) return;
        setError('');
        try {
            await api(`/admin/restrictions/${id}`, { method: 'DELETE' });
            await loadData();
        } catch (err) {
            setError(err.message);
        }
    }

    if (checking) {
        return <section className="panel">Se încarcă...</section>;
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
                    <button type="submit">Autentificare</button>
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
                    <form onSubmit={addParticipant} className="inline-form">
                        <input
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Nume participant"
                            required
                        />
                        <button type="submit">Adaugă</button>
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
                                            <code>{p.private_key}</code>
                                        </td>
                                        <td>
                                            {p.has_drawn ? (
                                                <span>
                                                    Da → <strong>{p.assigned_to}</strong>
                                                </span>
                                            ) : (
                                                'Nu'
                                            )}
                                        </td>
                                        <td className="actions">
                                            <button
                                                type="button"
                                                className="secondary"
                                                onClick={() => regenerateKey(p.id)}
                                            >
                                                Cheie nouă
                                            </button>
                                            {p.has_drawn && (
                                                <button
                                                    type="button"
                                                    className="secondary"
                                                    onClick={() => resetDraw(p.id)}
                                                >
                                                    Reset
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="danger"
                                                onClick={() => deleteParticipant(p.id)}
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

                    <button type="button" className="secondary" onClick={resetAllDraws}>
                        Resetează toate extracțiile
                    </button>
                </div>

                <div>
                    <h2>Restricții</h2>
                    <p className="muted">Exemplu: Alex nu poate oferi cadou lui Maria.</p>
                    <form onSubmit={addRestriction} className="stack">
                        <label>
                            Cine dă cadoul
                            <select
                                value={giverId}
                                onChange={(e) => setGiverId(e.target.value)}
                                required
                            >
                                <option value="">Alege...</option>
                                {participants.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Nu poate oferi lui
                            <select
                                value={receiverId}
                                onChange={(e) => setReceiverId(e.target.value)}
                                required
                            >
                                <option value="">Alege...</option>
                                {participants.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button type="submit">Adaugă restricție</button>
                    </form>

                    <ul className="list">
                        {restrictions.map((r) => (
                            <li key={r.id} className="row between">
                                <span>{r.label}</span>
                                <button
                                    type="button"
                                    className="danger"
                                    onClick={() => deleteRestriction(r.id)}
                                >
                                    Șterge
                                </button>
                            </li>
                        ))}
                        {restrictions.length === 0 && (
                            <li className="muted">Nicio restricție.</li>
                        )}
                    </ul>
                </div>
            </div>
        </section>
    );
}
