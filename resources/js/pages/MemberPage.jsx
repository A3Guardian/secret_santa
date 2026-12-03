import { useState } from 'react';
import { api } from '../api';

export default function MemberPage() {
    const [key, setKey] = useState('');
    const [session, setSession] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [drawing, setDrawing] = useState(false);

    async function handleEnter(e) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await api('/member/enter', {
                method: 'POST',
                body: { private_key: key },
            });
            setSession(res.data);
        } catch (err) {
            setSession(null);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleDraw() {
        setError('');
        setDrawing(true);
        try {
            const res = await api('/member/draw', {
                method: 'POST',
                body: { private_key: key },
            });
            setSession(res.data);
        } catch (err) {
            setError(err.message);
        } finally {
            setDrawing(false);
        }
    }

    function handleLogout() {
        setSession(null);
        setKey('');
        setError('');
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
                    <button type="submit" disabled={loading}>
                        {loading ? 'Se verifică...' : 'Intră'}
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
                <button type="button" className="secondary" onClick={handleLogout}>
                    Ieși
                </button>
            </div>

            {me.has_drawn ? (
                <div className="result">
                    <p>Persoana ta pentru Secret Santa este:</p>
                    <strong>{me.assigned_to}</strong>
                </div>
            ) : (
                <div className="stack">
                    <p>Nu ai extras încă. Apasă butonul pentru a alege aleatoriu pe cineva disponibil.</p>
                    <button type="button" onClick={handleDraw} disabled={drawing}>
                        {drawing ? 'Se extrage...' : 'Extrage acum'}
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
