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
    <div className="min-h-screen flex items-center justify-center py-28 px-4 text-[#F3E6D2] font-body">
      <div className="w-full max-w-lg hb-frame p-8 sm:p-12 space-y-8">
        <div className="space-y-2 border-b border-[#D5A044]/18 pb-6">
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#D5A044]/75">
            Membership Registry
          </p>
          <h1 className="font-headline text-4xl font-normal">
            Create Your <span className="italic text-[#D5A044]">Legacy</span>
          </h1>
          <p className="text-sm text-[#F3E6D2]/70">
            Join Heritage Brews to earn Tea Tokens and preserve custom formulations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-2">
                Username
              </label>
              <input
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                autoComplete="username"
                className="w-full bg-transparent border-b border-[#D5A044]/30 py-2.5 text-sm text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none"
                type="text"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-2">
                Email Address
              </label>
              <input
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
                className="w-full bg-transparent border-b border-[#D5A044]/30 py-2.5 text-sm text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none"
                type="email"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-2">
                Password
              </label>
              <input
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full bg-transparent border-b border-[#D5A044]/30 py-2.5 text-sm text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none"
                type="password"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-2">
                Confirm Password
              </label>
              <input
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full bg-transparent border-b border-[#D5A044]/30 py-2.5 text-sm text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none"
                type="password"
              />
            </div>
          </div>

          {error && <p className="text-xs text-[#D5A044] underline animate-shake">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full hb-btn-gold py-3.5 text-[11px] uppercase tracking-[0.2em] font-semibold disabled:opacity-40"
          >
            {loading ? 'Creating Account...' : 'Inscribe Name'}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#D5A044]/16" />
            <span className="flex-shrink-0 mx-3 text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/55">
              Or
            </span>
            <div className="flex-grow border-t border-[#D5A044]/16" />
          </div>

          <CreativeGoogleButton
            label="Sign up with Google"
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
          />
        </form>

        <div className="pt-4 border-t border-[#D5A044]/16 text-center text-xs text-[#F3E6D2]/65 space-y-2">
          <p>Already registered?</p>
          <Link
            to="/login"
            state={location.state}
            className="text-[#D5A044] uppercase tracking-[0.18em] underline underline-offset-4 decoration-[#D5A044]/40 hover:decoration-[#D5A044] inline-block"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
