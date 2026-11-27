import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CreativeGoogleButton from '../components/CreativeGoogleButton';

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/rewards';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);

    const result = await register({
      username: formData.username,
      email: formData.email,
      password: formData.password,
      password2: formData.confirmPassword,
    });

    if (result.success) {
      navigate(redirectTarget, { replace: true });
    } else {
      setError(result.error || 'Failed to create account. Please try another username.');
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
      setError(result.error || 'Google sign-up failed. Please try again.');
    }
    setLoading(false);
  };

  const handleGoogleError = () => {
    setError('Google authentication was closed or failed.');
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-28 px-4 bg-[#F5F2EB] text-[#1C1917] font-body">
      <div className="w-full max-w-lg border border-[#1C1917]/15 p-8 sm:p-12 space-y-8">
        <div className="space-y-2 border-b border-[#1C1917]/12 pb-6">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#1C1917]/50">
            Membership Registry
          </p>
          <h1 className="font-headline text-4xl font-normal">Create Account</h1>
          <p className="text-sm text-[#1C1917]/60">
            Join Heritage Brews to earn Tea Tokens and save custom blends.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                Username
              </label>
              <input
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                autoComplete="username"
                className="w-full bg-transparent border-b border-[#1C1917]/25 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:ring-0 outline-none"
                type="text"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                Email Address
              </label>
              <input
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
                className="w-full bg-transparent border-b border-[#1C1917]/25 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:ring-0 outline-none"
                type="email"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                Password
              </label>
              <input
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full bg-transparent border-b border-[#1C1917]/25 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:ring-0 outline-none"
                type="password"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                Confirm Password
              </label>
              <input
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full bg-transparent border-b border-[#1C1917]/25 py-2.5 text-sm text-[#1C1917] focus:border-[#1C1917] focus:ring-0 outline-none"
                type="password"
              />
            </div>
          </div>

          {error && <p className="text-xs text-[#1C1917] underline animate-shake">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1C1917] text-[#F5F2EB] py-3.5 text-[11px] uppercase tracking-[0.2em] font-medium hover:opacity-85 transition-opacity disabled:opacity-40"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#1C1917]/12" />
            <span className="flex-shrink-0 mx-3 text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/45">
              Or
            </span>
            <div className="flex-grow border-t border-[#1C1917]/12" />
          </div>

          <CreativeGoogleButton
            label="Sign up with Google"
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
          />
        </form>

        <div className="pt-4 border-t border-[#1C1917]/12 text-center text-xs text-[#1C1917]/60 space-y-2">
          <p>Already registered?</p>
          <Link
            to="/login"
            state={location.state}
            className="text-[#1C1917] uppercase tracking-[0.18em] underline underline-offset-4 decoration-[#1C1917]/30 hover:decoration-[#1C1917] inline-block"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
