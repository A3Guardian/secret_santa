import '../css/app.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import MemberPage from './pages/MemberPage';
import AdminPage from './pages/AdminPage';

function App() {
    return (
        <BrowserRouter>
            <div className="app-shell">
                <header className="app-header">
                    <a href="/" className="brand">
                        Secret Santa
                    </a>
                    <nav>
                        <a href="/">Participanți</a>
                        <a href="/admin">Admin</a>
                    </nav>
                </header>
                <main className="app-main">
                    <Routes>
                        <Route path="/" element={<MemberPage />} />
                        <Route path="/admin" element={<AdminPage />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </main>
            </div>
        </BrowserRouter>
    );
}

const container = document.getElementById('root');
const root = container._reactRoot ?? createRoot(container);
container._reactRoot = root;
root.render(<App />);
