import React from 'react';
import { motion } from 'framer-motion';
import { useGoogleLogin } from '@react-oauth/google';
import { FcGoogle } from 'react-icons/fc';

const CreativeGoogleButton = ({ label = 'Sign in with Google', onSuccess, onError }) => {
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
    <motion.button
      type="button"
      whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(244, 196, 48, 0.3)' }}
      whileTap={{ scale: 0.98 }}
      onClick={() => login()}
      className="group relative flex items-center justify-center gap-3 w-full bg-[#1a1510] border border-[#F4C430]/30 py-3.5 px-6 overflow-hidden transition-all duration-300"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#F4C430]/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
      <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#F4C430]/50" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#F4C430]/50" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-[#F4C430]/50" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#F4C430]/50" />

      <div className="relative z-10 flex items-center gap-3">
        <div className="bg-white p-1.5 rounded-sm shadow-inner group-hover:rotate-[360deg] transition-transform duration-700">
          <FcGoogle className="text-xl" />
        </div>
        <span className="text-[#fcf9ee] font-headline text-sm uppercase tracking-[0.15em] font-medium group-hover:text-[#F4C430] transition-colors">
          {label}
        </span>
      </div>
    </motion.button>
  );
};

export default CreativeGoogleButton;
