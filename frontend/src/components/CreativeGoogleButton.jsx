import React from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { FcGoogle } from 'react-icons/fc';

const CreativeGoogleButton = ({ label = 'Continue with Google', onSuccess, onError }) => {
  const login = useGoogleLogin({
    onSuccess: (tokenResponse) => {
      if (onSuccess) onSuccess(tokenResponse);
    },
    onError: (error) => {
      if (onError) onError(error);
    },
    flow: 'implicit',
  });

  return (
    <button
      type="button"
      onClick={() => login()}
      className="flex items-center justify-center gap-3 w-full bg-[#F5F2EB] border border-[#1C1917]/25 hover:border-[#1C1917] py-3.5 px-6 text-[#1C1917] transition-colors"
    >
      <FcGoogle className="text-lg flex-shrink-0" />
      <span className="font-body text-[11px] uppercase tracking-[0.18em] font-medium">
        {label}
      </span>
    </button>
  );
};

export default CreativeGoogleButton;
