import React, { useState, useRef, useEffect } from 'react';
import api from '../api';
import {
  HiChevronLeft,
  HiChevronRight,
  HiCalendar,
  HiClock,
  HiArrowRight,
  HiArrowLeft,
  HiCheckCircle,
} from 'react-icons/hi';

function formatLocalYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableLocalDate(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function Reservation() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    patron_name: '',
    contact_number: '',
    scope: '',
    date: '',
    time: '',
    guests: '',
    occasion: '',
    notes: '',
  });

  const [status, setStatus] = useState({ loading: false, success: false, error: null, code: null });
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const handleLookupReservation = async (e) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const data = await api.get(`reservations/${cleaned}/`);
      setLookupResult(data);
    } catch (err) {
      setLookupError(err.message || 'Reservation not found.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancelByCode = async () => {
    if (!lookupResult?.confirmation_code) return;
    setLookupLoading(true);
    setLookupError('');
    try {
      const res = await api.put(`reservations/${lookupResult.confirmation_code}/cancel/`);
      setLookupResult(res.reservation || { ...lookupResult, status: 'cancelled' });
    } catch (err) {
      setLookupError(err.message || 'Unable to cancel reservation.');
    } finally {
      setLookupLoading(false);
    }
  };
  const [availability, setAvailability] = useState(null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [viewDate, setViewDate] = useState(new Date());
  const calendarRef = useRef(null);
  const timeRef = useRef(null);

  const [isScopeOpen, setIsScopeOpen] = useState(false);
  const [isOccasionOpen, setIsOccasionOpen] = useState(false);
  const [isGuestOpen, setIsGuestOpen] = useState(false);
  const scopeRef = useRef(null);
  const occasionRef = useRef(null);
  const guestRef = useRef(null);

  const steps = [
    { id: 'identity', title: 'The Patron', subtitle: 'Identity Archive' },
    { id: 'temporality', title: 'The Moment', subtitle: 'Temporal Ledger' },
    { id: 'sanctity', title: 'The Purpose', subtitle: 'Sanctuary Scope' },
    { id: 'review', title: 'The Induction', subtitle: 'Final Preview' },
  ];

  const scopeOptions = [
    { value: 'table', label: 'Standard Table Reservation' },
    { value: 'partial', label: 'Exclusive Sanctuary (Private)' },
    { value: 'full', label: 'The Grand Buyout (Full Day)' },
  ];

  const occasionOptions = [
    { value: 'casual', label: 'Casual / High Tea' },
    { value: 'birthday', label: 'Birthday Celebration' },
    { value: 'anniversary', label: 'Anniversary / Engagement' },
    { value: 'business', label: 'Corporate Meeting' },
    { value: 'wedding', label: 'Wedding / Ritual' },
    { value: 'other', label: 'Other Event' },
  ];

  const guestOptions = [
    { value: '1-2', label: '1–2 Connoisseurs' },
    { value: '3-5', label: '3–5 Patrons' },
    { value: '6-10', label: '6–10 Patrons' },
    { value: '10-25', label: '10–25 (Private Gathering)' },
    { value: '25+', label: '25+ (Grand Celebration)' },
  ];

  useEffect(() => {
    function handleClickOutside(event) {
      if (calendarRef.current && !calendarRef.current.contains(event.target)) setIsCalendarOpen(false);
      if (timeRef.current && !timeRef.current.contains(event.target)) setIsTimePickerOpen(false);
      if (scopeRef.current && !scopeRef.current.contains(event.target)) setIsScopeOpen(false);
      if (occasionRef.current && !occasionRef.current.contains(event.target)) setIsOccasionOpen(false);
      if (guestRef.current && !guestRef.current.contains(event.target)) setIsGuestOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!formData.date) {
      setAvailability(null);
      return;
    }
    let active = true;
    api
      .get(`reservations/availability/?date=${formData.date}`)
      .then((res) => {
        if (active) setAvailability(res);
      })
      .catch(() => {
        if (active) setAvailability(null);
      });
    return () => {
      active = false;
    };
  }, [formData.date]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectOption = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setIsScopeOpen(false);
    setIsOccasionOpen(false);
    setIsGuestOpen(false);
  };

  const handleDateSelect = (day) => {
    const selectedDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    setFormData((prev) => ({ ...prev, date: formatLocalYMD(selectedDate) }));
    setIsCalendarOpen(false);
  };

  const handleTimeSelect = (hour, minute, closeAfter = false) => {
    const formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    setFormData((prev) => ({ ...prev, time: formattedTime }));
    if (closeAfter) {
      setIsTimePickerOpen(false);
    }
  };

  const changeMonth = (offset) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  };

  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 0));

  const handleSubmit = async () => {
    setStatus({ loading: true, success: false, error: null, code: null });
    try {
      const payload = {
        patron_name: formData.patron_name,
        phone: formData.contact_number,
        scope: formData.scope,
        date: formData.date,
        time_or_duration: formData.time,
        guests: formData.guests,
        occasion: formData.occasion,
        special_instructions: formData.notes,
      };
      const res = await api.post('reservations/', payload);
      setStatus({
        loading: false,
        success: true,
        error: null,
        code: res.confirmation_code,
      });
    } catch (err) {
      console.error('Reservation failed:', err);
      setStatus({
        loading: false,
        success: false,
        error: err.message || 'Unable to confirm your reservation. Please review your details.',
        code: null,
      });
    }
  };

  const renderCalendar = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`pad-${i}`} className="w-full aspect-square max-h-10" />);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cur = new Date(year, month, d);
      const ymd = formatLocalYMD(cur);
      const isPast = cur < today;
      const isSel = formData.date === ymd;
      days.push(
        <button
          key={ymd}
          type="button"
          disabled={isPast}
          onClick={() => handleDateSelect(d)}
          className={`w-full aspect-square max-h-10 rounded-full flex items-center justify-center transition-all text-xs sm:text-sm font-bold ${isPast ? 'opacity-20 cursor-not-allowed' : 'hover:bg-[#D4AF37]/20 hover:text-white'
            } ${isSel ? 'bg-[#D4AF37] text-black shadow-[0_0_15px_rgba(212,175,55,0.5)]' : 'text-white/80'}`}
        >
          {d}
        </button>
      );
    }
    return days;
  };

  const renderTimePicker = () => {
    const hours = Array.from({ length: 14 }, (_, i) => i + 10); // 10:00 to 23:00 (operating hours)
    const minutes = [0, 15, 30, 45];
    const [curHour, curMin] = (formData.time || '12:00').split(':');
    return (
      <div className="flex gap-4 h-64">
        <div className="flex-1 overflow-y-auto pr-2">
          <span className="text-[10px] uppercase tracking-widest text-[#D4AF37]/60 block mb-3 font-black">
            Hour
          </span>
          <div className="space-y-1">
            {hours.map((h) => {
              const hh = String(h).padStart(2, '0');
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => handleTimeSelect(h, Number(curMin) || 0)}
                  className={`w-full py-2 rounded-lg text-sm font-bold transition-all ${formData.time.startsWith(`${hh}:`)
                      ? 'bg-[#D4AF37] text-black'
                      : 'text-white/60 hover:bg-[#D4AF37]/10 hover:text-white'
                    }`}
                >
                  {hh}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pr-2">
          <span className="text-[10px] uppercase tracking-widest text-[#D4AF37]/60 block mb-3 font-black">
            Minute
          </span>
          <div className="space-y-1">
            {minutes.map((m) => {
              const mm = String(m).padStart(2, '0');
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleTimeSelect(Number(curHour) || 12, m, true)}
                  className={`w-full py-2 rounded-lg text-sm font-bold transition-all ${formData.time.endsWith(`:${mm}`)
                      ? 'bg-[#D4AF37] text-black'
                      : 'text-white/60 hover:bg-[#D4AF37]/10 hover:text-white'
                    }`}
                >
                  {mm}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const isStepValid = () => {
    if (currentStep === 0) return Boolean(formData.patron_name.trim() && formData.contact_number.trim());
    if (currentStep === 1) {
      if (availability && !availability.is_available) return false;
      return Boolean(formData.date && formData.time);
    }
    if (currentStep === 2) return Boolean(formData.guests && formData.scope && formData.occasion);
    return true;
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-start pt-32 pb-24 px-4 overflow-x-hidden bg-[#0d0b08] font-serif">
      <style>{`
        .journey-card { background: rgba(26, 21, 16, 0.85); backdrop-filter: blur(16px); border: 1px solid rgba(212, 175, 55, 0.15); box-shadow: 0 20px 80px rgba(0,0,0,0.85); }
        .calendar-glass { background: rgba(13, 11, 8, 0.98); border: 1px solid rgba(212, 175, 55, 0.25); }
        .glow-text { text-shadow: 0 0 20px rgba(212, 175, 55, 0.4); }
      `}</style>

      <div className="fixed inset-0 z-0 bg-[#0d0b08] pointer-events-none">
        <img
          className="w-full h-full object-cover opacity-25 grayscale"
          src="/images/royal_haveli_courtyard.webp"
          alt="Heritage Brews Haveli"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black" />
      </div>

      {/* Progress Timeline */}
      {!status.success && (
        <div className="relative z-10 w-full max-w-2xl mb-14 px-4">
          <div className="flex justify-between items-center mb-4">
            {steps.map((s, idx) => (
              <div key={s.id} className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 font-bold text-xs ${idx <= currentStep
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-black'
                      : 'border-white/10 text-white/25'
                    }`}
                >
                  {idx < currentStep ? <HiCheckCircle className="text-xl" /> : idx + 1}
                </div>
                <span
                  className={`text-[10px] mt-2 uppercase tracking-widest font-black ${idx <= currentStep ? 'text-[#D4AF37]' : 'text-white/20'
                    }`}
                >
                  {s.title}
                </span>
              </div>
            ))}
          </div>
          <div className="h-[2px] w-full bg-white/10 relative">
            <div
              className="absolute h-full bg-[#D4AF37] transition-all duration-500"
              style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
            />
          </div>
        </div>
      )}

      {status.success ? (
        <div className="relative z-20 text-center py-16 animate-fade-in max-w-lg">
          <div className="w-28 h-28 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-[#D4AF37]/30">
            <HiCheckCircle className="text-6xl text-[#D4AF37]" />
          </div>
          <h2 className="text-5xl font-headline font-black text-white mb-6 tracking-tight">
            The Ledger is Etched
          </h2>
          <p className="text-white/70 italic text-xl mb-10">
            Your presence is now a part of our archival record. We await your journey to our sanctuary.
          </p>
          <div className="bg-white/5 border border-[#D4AF37]/20 p-8 rounded-2xl">
            <span className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 block mb-3 font-black">
              Confirmation Code
            </span>
            <span className="text-5xl font-headline font-black text-[#D4AF37] tracking-[0.35em]">
              {status.code}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatus({ loading: false, success: false, error: null, code: null });
              setCurrentStep(0);
            }}
            className="mt-12 text-[#D4AF37] border-b border-[#D4AF37]/30 pb-2 font-bold uppercase tracking-widest hover:text-white transition-all text-sm"
          >
            New Archival Entry
          </button>
        </div>
      ) : (
        <div className="relative z-20 w-full max-w-4xl">
          <div className="journey-card p-8 md:p-16 rounded-3xl animate-fade-in relative overflow-visible">
            <div className="mb-10">
              <span className="text-[#D4AF37] font-bold text-sm tracking-[0.4em] uppercase mb-2 block glow-text">
                {steps[currentStep].subtitle}
              </span>
              <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
                {steps[currentStep].title}
              </h1>
              <div className="w-12 h-[2px] bg-[#D4AF37]/40 mt-4" />
            </div>

            <div className="min-h-[280px]">
              {currentStep === 0 && (
                <div className="space-y-10 animate-fade-in">
                  <div className="space-y-3">
                    <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                      Patron Identification
                    </label>
                    <input
                      name="patron_name"
                      value={formData.patron_name}
                      onChange={handleChange}
                      className="w-full bg-transparent border-b border-[#D4AF37]/25 py-4 text-2xl font-body text-white focus:border-[#D4AF37] outline-none placeholder-white/20"
                      placeholder="Full Name of the Patron..."
                      required
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                      Numerical Contact
                    </label>
                    <input
                      name="contact_number"
                      value={formData.contact_number}
                      onChange={handleChange}
                      maxLength={15}
                      className="w-full bg-transparent border-b border-[#D4AF37]/25 py-4 text-2xl font-body text-white focus:border-[#D4AF37] outline-none placeholder-white/20"
                      placeholder="+91 98765 43210"
                      type="tel"
                      required
                    />
                  </div>
                </div>
              )}

              {currentStep === 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 animate-fade-in relative z-50">
                  <div className="space-y-4 relative" ref={calendarRef}>
                    <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                      Temporal Date
                    </label>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border-b border-[#D4AF37]/25 py-4 cursor-pointer hover:border-[#D4AF37]/60 text-left"
                      onClick={() => {
                        setIsCalendarOpen((o) => !o);
                        setIsTimePickerOpen(false);
                      }}
                    >
                      <span className={`text-2xl font-body ${formData.date ? 'text-white' : 'text-white/25'}`}>
                        {formData.date ? formatReadableLocalDate(formData.date) : 'Choose Date'}
                      </span>
                      <HiCalendar className="text-[#D4AF37] text-3xl" />
                    </button>
                    {availability && (
                      <p
                        className={`text-xs uppercase tracking-widest ${availability.is_available ? 'text-[#D4AF37]/80' : 'text-red-400'
                          }`}
                      >
                        {availability.is_available
                          ? `${availability.available} slots available for ${formatReadableLocalDate(formData.date)}`
                          : 'This date is fully booked. Please select another date.'}
                      </p>
                    )}
                    {isCalendarOpen && (
                      <div className="absolute top-full left-0 mt-4 w-full max-w-[320px] sm:w-80 calendar-glass p-4 sm:p-6 rounded-3xl shadow-2xl z-[100]">
                        <div className="flex items-center justify-between mb-6">
                          <button
                            type="button"
                            aria-label="Previous month"
                            onClick={() => changeMonth(-1)}
                            className="p-2 hover:bg-[#D4AF37]/20 rounded-full text-[#D4AF37]"
                          >
                            <HiChevronLeft />
                          </button>
                          <span className="text-white font-black text-xs uppercase tracking-widest">
                            {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                          </span>
                          <button
                            type="button"
                            aria-label="Next month"
                            onClick={() => changeMonth(1)}
                            className="p-2 hover:bg-[#D4AF37]/20 rounded-full text-[#D4AF37]"
                          >
                            <HiChevronRight />
                          </button>
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-center">
                          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                            <div key={idx} className="text-[10px] font-black text-[#D4AF37]/50 p-2">
                              {d}
                            </div>
                          ))}
                          {renderCalendar()}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 relative" ref={timeRef}>
                    <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                      Sanctuary Hour (10:00 — 23:00)
                    </label>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border-b border-[#D4AF37]/25 py-4 cursor-pointer hover:border-[#D4AF37]/60 text-left"
                      onClick={() => {
                        setIsTimePickerOpen((o) => !o);
                        setIsCalendarOpen(false);
                      }}
                    >
                      <span className={`text-2xl font-body ${formData.time ? 'text-white' : 'text-white/25'}`}>
                        {formData.time || 'Choose Hour'}
                      </span>
                      <HiClock className="text-[#D4AF37] text-3xl" />
                    </button>
                    {isTimePickerOpen && (
                      <div className="absolute top-full right-0 mt-4 w-full max-w-[288px] sm:w-72 calendar-glass p-4 sm:p-6 rounded-3xl shadow-2xl z-[100]">
                        {renderTimePicker()}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-8 animate-fade-in relative z-40">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-3 relative" ref={guestRef}>
                      <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                        Connoisseur Count
                      </label>
                      <button
                        type="button"
                        className="w-full flex items-center justify-between border-b border-[#D4AF37]/25 py-4 text-left"
                        onClick={() => setIsGuestOpen((o) => !o)}
                      >
                        <span className={`text-xl font-body ${formData.guests ? 'text-white' : 'text-white/25'}`}>
                          {formData.guests
                            ? guestOptions.find((o) => o.value === formData.guests)?.label
                            : 'Select Party Size'}
                        </span>
                        <HiChevronRight className={`text-[#D4AF37] text-2xl transition-transform ${isGuestOpen ? 'rotate-90' : ''}`} />
                      </button>
                      {isGuestOpen && (
                        <div className="absolute top-full left-0 right-0 mt-2 calendar-glass p-3 rounded-2xl z-[100] shadow-2xl">
                          {guestOptions.map((opt) => (
                            <button
                              type="button"
                              key={opt.value}
                              className="w-full text-left p-4 text-white/80 hover:bg-[#D4AF37]/15 hover:text-white rounded-xl font-body text-lg"
                              onClick={() => handleSelectOption('guests', opt.value)}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 relative" ref={scopeRef}>
                      <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                        Reservation Scope
                      </label>
                      <button
                        type="button"
                        className="w-full flex items-center justify-between border-b border-[#D4AF37]/25 py-4 text-left"
                        onClick={() => setIsScopeOpen((o) => !o)}
                      >
                        <span className={`text-xl font-body ${formData.scope ? 'text-white' : 'text-white/25'}`}>
                          {formData.scope
                            ? scopeOptions.find((o) => o.value === formData.scope)?.label
                            : 'Select Scope'}
                        </span>
                        <HiChevronRight className={`text-[#D4AF37] text-2xl transition-transform ${isScopeOpen ? 'rotate-90' : ''}`} />
                      </button>
                      {isScopeOpen && (
                        <div className="absolute top-full left-0 right-0 mt-2 calendar-glass p-3 rounded-2xl z-[100] shadow-2xl">
                          {scopeOptions.map((opt) => (
                            <button
                              type="button"
                              key={opt.value}
                              className="w-full text-left p-4 text-white/80 hover:bg-[#D4AF37]/15 hover:text-white rounded-xl font-body text-lg"
                              onClick={() => handleSelectOption('scope', opt.value)}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 relative" ref={occasionRef}>
                    <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                      The Occasion
                    </label>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border-b border-[#D4AF37]/25 py-4 text-left"
                      onClick={() => setIsOccasionOpen((o) => !o)}
                    >
                      <span className={`text-xl font-body ${formData.occasion ? 'text-white' : 'text-white/25'}`}>
                        {formData.occasion
                          ? occasionOptions.find((o) => o.value === formData.occasion)?.label
                          : 'Define Occasion'}
                      </span>
                      <HiChevronRight className={`text-[#D4AF37] text-2xl transition-transform ${isOccasionOpen ? 'rotate-90' : ''}`} />
                    </button>
                    {isOccasionOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 calendar-glass p-3 rounded-2xl z-[100] shadow-2xl">
                        {occasionOptions.map((opt) => (
                          <button
                            type="button"
                            key={opt.value}
                            className="w-full text-left p-4 text-white/80 hover:bg-[#D4AF37]/15 hover:text-white rounded-xl font-body text-lg"
                            onClick={() => handleSelectOption('occasion', opt.value)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]/70 font-black block">
                      Archival Notes
                    </label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      className="w-full bg-transparent border-b border-[#D4AF37]/25 py-3 text-xl font-body text-white focus:border-[#D4AF37] outline-none placeholder-white/20 resize-none"
                      placeholder="Special requirements..."
                      rows="2"
                    />
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-10 animate-fade-in">
                  <div className="flex flex-col md:flex-row gap-12">
                    <div className="flex-1 space-y-6 border-l border-[#D4AF37]/25 pl-6">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.4em] text-[#D4AF37]/60 font-black">
                          Authorized Patron
                        </span>
                        <h4 className="text-3xl font-headline font-black text-white mt-1">
                          {formData.patron_name || 'N/A'}
                        </h4>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.4em] text-[#D4AF37]/60 font-black">
                          Secure Line
                        </span>
                        <p className="text-xl font-body text-white/80 mt-1">
                          {formData.contact_number || 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 space-y-6 border-l border-[#D4AF37]/25 pl-6">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.4em] text-[#D4AF37]/60 font-black">
                          Chronological Slot
                        </span>
                        <h4 className="text-2xl font-body font-bold text-white uppercase tracking-wider mt-1">
                          {formatReadableLocalDate(formData.date) || 'N/A'}
                          <span className="text-[#D4AF37] mx-2">@</span>
                          {formData.time || 'N/A'}
                        </h4>
                      </div>
                      <p className="text-xl font-body text-white/80">
                        {guestOptions.find((o) => o.value === formData.guests)?.label || 'N/A'}
                        <span className="text-[#D4AF37]/40 mx-2">—</span>
                        {scopeOptions.find((o) => o.value === formData.scope)?.label || 'Standard'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-white/10">
                    <span className="text-[10px] uppercase tracking-[0.4em] text-[#D4AF37]/60 font-black block mb-3">
                      Purpose of the Visit
                    </span>
                    <div className="p-6 bg-white/[0.03] border border-white/10 rounded-2xl italic text-white/70 text-lg">
                      &quot;{formData.notes || 'Standard archival visit.'}&quot;
                    </div>
                  </div>

                  {status.error && (
                    <div className="p-4 bg-red-950/60 border border-red-500/40 text-red-200 text-sm text-center rounded-lg">
                      {status.error}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-12 pt-8 border-t border-white/10">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 0}
                className={`flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em] transition-all hover:text-[#D4AF37] disabled:opacity-0 ${currentStep === 0 ? 'pointer-events-none' : ''
                  }`}
              >
                <HiArrowLeft className="text-xl" /> Regress
              </button>

              {currentStep === steps.length - 1 ? (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={status.loading}
                  className="px-12 py-5 bg-[#D4AF37] text-black font-black text-xs uppercase tracking-[0.35em] hover:bg-white transition-all disabled:opacity-50"
                >
                  {status.loading ? 'Recording Entry...' : 'Etch Final Ledger'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!isStepValid()}
                  className={`flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em] transition-all ${isStepValid() ? 'text-[#D4AF37] hover:scale-105' : 'text-white/15 pointer-events-none'
                    }`}
                >
                  Next Phase <HiArrowRight className="text-xl" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Check or Cancel Existing Booking by Code */}
      <div className="relative z-20 w-full max-w-4xl mt-12">
        <div className="journey-card p-6 md:p-8 rounded-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-headline text-xl text-[#D4AF37] font-bold">
                Track or Modify an Existing Entry
              </h3>
              <p className="text-xs text-white/55 mt-1">
                Enter your confirmation code (e.g. HB1234) to check status or cancel.
              </p>
            </div>
            <form onSubmit={handleLookupReservation} className="flex gap-2 w-full md:w-auto">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="HB1234"
                aria-label="Reservation confirmation code"
                className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white uppercase tracking-widest focus:border-[#D4AF37] focus:outline-none w-40"
              />
              <button
                type="submit"
                disabled={lookupLoading || !lookupCode.trim()}
                className="px-5 py-2.5 bg-[#D4AF37] text-black text-xs font-black uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50"
              >
                {lookupLoading ? 'Checking...' : 'Lookup'}
              </button>
            </form>
          </div>
          {lookupError && <p className="text-red-400 text-xs mt-3">{lookupError}</p>}
          {lookupResult && (
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm">
              <div className="space-y-1">
                <p className="text-white font-bold">
                  {lookupResult.patron_name} •{' '}
                  <span className="text-[#D4AF37] uppercase">{lookupResult.status}</span>
                </p>
                <p className="text-white/60 text-xs">
                  {formatReadableLocalDate(lookupResult.date)} • {lookupResult.time_or_duration} • {lookupResult.guests} guests
                </p>
              </div>
              {lookupResult.status !== 'cancelled' && lookupResult.status !== 'completed' && (
                <button
                  type="button"
                  disabled={lookupLoading}
                  onClick={handleCancelByCode}
                  className="px-4 py-2 border border-red-500/40 text-red-300 hover:bg-red-900/30 text-xs uppercase tracking-widest font-bold"
                >
                  Cancel Reservation
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
