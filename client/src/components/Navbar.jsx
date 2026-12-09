import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, LayoutDashboard, PlusCircle, Briefcase, LogOut, Menu, X, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
        : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060914]/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 via-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition">
            <Compass className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">TripMate</span>
            <span className="text-base font-bold tracking-tight bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent ml-1">
              AI
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5">
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                Dashboard
              </NavLink>
              <NavLink to="/plan" className={navLinkClass}>
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                Plan Trip
              </NavLink>
              <NavLink to="/trips" className={navLinkClass}>
                <Briefcase className="w-4 h-4" aria-hidden="true" />
                My Trips
              </NavLink>
            </>
          ) : (
            <>
              <a
                href="#agents"
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                AI Agents
              </a>
              <a
                href="#scenarios"
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                Scenarios
              </a>
              <a
                href="#how-it-works"
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition"
              >
                How It Works
              </a>
            </>
          )}
        </nav>

        {/* Right actions */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
                <User className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span className="font-medium max-w-[140px] truncate">{user?.name}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:brightness-110 shadow-lg shadow-blue-600/25 transition"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#080d1a] px-4 py-4 space-y-2">
          {isAuthenticated ? (
            <>
              <div className="px-3 py-2 text-xs text-slate-400">Signed in as {user?.name}</div>
              <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </NavLink>
              <NavLink to="/plan" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <PlusCircle className="w-4 h-4" /> Plan Trip
              </NavLink>
              <NavLink to="/trips" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <Briefcase className="w-4 h-4" /> My Trips
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-200 bg-white/5 text-center"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-center"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
