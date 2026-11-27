import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CreativeGoogleButton from '../components/CreativeGoogleButton';

export default function Login() {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/rewards';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await login(credentials.username, credentials.password);
    if (result.success) {
      navigate(redirectTarget, { replace: true });
    } else {
      setError(result.error || 'Invalid credentials. Please verify your username and password.');
    }
    setLoading(false);
  };

  const handleGoogleSuccess = async (tokenResponse) => {
    setLoading(true);
    setError(null);
    const result = await googleLogin(tokenResponse);
    if (result.success) {
      navigate(redirectTarget, { replace: true });
    } else {
      setError(result.error || 'Google sign-in failed. Please try again.');
    }
    setLoading(false);
  };

  const handleGoogleError = () => {
    setError('Google authentication was closed or failed.');
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-28 px-4 bg-[#F5F2EB] text-[#1C1917] font-body">
      <div className="w-full max-w-md border border-[#1C1917]/15 p-8 sm:p-12 space-y-8">
        <div className="space-y-2 border-b border-[#1C1917]/12 pb-6">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#1C1917]/50">
            Patron Sign In
          </p>
          <h1 className="font-headline text-4xl font-normal">Welcome Back</h1>
          <p className="text-sm text-[#1C1917]/60">
            Sign in to view your orders, tokens, and saved blends.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
              Username
            </label>
            <input
              name="username"
              value={credentials.username}
              onChange={handleChange}
              required
              autoComplete="username"
              className="w-full bg-transparent border-b border-[#1C1917]/25 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:ring-0 outline-none"
              type="text"
            />
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
              Password
            </label>
            <input
              name="password"
              value={credentials.password}
              onChange={handleChange}
              required
              autoComplete="current-password"
              className="w-full bg-transparent border-b border-[#1C1917]/25 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:ring-0 outline-none"
              type="password"
            />
          </div>

          {error && <p className="text-xs text-[#1C1917] underline animate-shake">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1C1917] text-[#F5F2EB] py-3.5 text-[11px] uppercase tracking-[0.2em] font-medium hover:opacity-85 transition-opacity disabled:opacity-40"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#1C1917]/12" />
            <span className="flex-shrink-0 mx-3 text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/45">
              Or
            </span>
            <div className="flex-grow border-t border-[#1C1917]/12" />
          </div>

          <CreativeGoogleButton
            label="Continue with Google"
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
          />
        </form>

        <div className="pt-4 border-t border-[#1C1917]/12 text-center text-xs text-[#1C1917]/60 space-y-2">
          <p>New to Heritage Brews?</p>
          <Link
            to="/register"
            state={location.state}
            className="text-[#1C1917] uppercase tracking-[0.18em] underline underline-offset-4 decoration-[#1C1917]/30 hover:decoration-[#1C1917] inline-block"
          >
            Create an Account
          </Link>
        </div>
      </div>
    </div>
  );
}
