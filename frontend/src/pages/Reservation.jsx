import React, { useState, useRef, useEffect } from 'react';
import api from '../api';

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
    { id: 'identity', title: 'Patron Details' },
    { id: 'temporality', title: 'Date & Time' },
    { id: 'sanctity', title: 'Seating & Occasion' },
    { id: 'review', title: 'Confirmation' },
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
    { value: '1-2', label: '1–2 Guests' },
    { value: '3-5', label: '3–5 Guests' },
    { value: '6-10', label: '6–10 Guests' },
    { value: '10-25', label: '10–25 (Private Gathering)' },
    { value: '25+', label: '25+ (Full Salon)' },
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
      days.push(<div key={`pad-${i}`} className="w-full aspect-square max-h-9" />);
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
          className={`w-full aspect-square max-h-9 flex items-center justify-center text-xs tabular-nums transition-colors ${
            isPast
              ? 'opacity-25 cursor-not-allowed'
              : isSel
                ? 'hb-btn-gold font-semibold'
                : 'text-[#F3E6D2] hover:bg-[#D5A044]/15'
          }`}
        >
          {d}
        </button>
      );
    }
    return days;
  };

  const renderTimePicker = () => {
    const hours = Array.from({ length: 14 }, (_, i) => i + 10);
    const minutes = [0, 15, 30, 45];
    const [curHour, curMin] = (formData.time || '12:00').split(':');
    return (
      <div className="flex gap-4 h-56">
        <div className="flex-1 overflow-y-auto pr-1">
          <span className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/65 block mb-2">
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
                  className={`w-full py-1.5 text-xs tabular-nums ${
                    formData.time.startsWith(`${hh}:`)
                      ? 'hb-btn-gold font-semibold'
                      : 'text-[#F3E6D2]/75 hover:bg-[#D5A044]/15'
                  }`}
                >
                  {hh}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pr-1">
          <span className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/65 block mb-2">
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
                  className={`w-full py-1.5 text-xs tabular-nums ${
                    formData.time.endsWith(`:${mm}`)
                      ? 'hb-btn-gold font-semibold'
                      : 'text-[#F3E6D2]/75 hover:bg-[#D5A044]/15'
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
    <div className="min-h-screen text-[#F3E6D2] font-body pt-32 pb-28">
      <div className="max-w-3xl mx-auto px-6">
        <header className="pb-10 border-b border-[#D5A044]/20 mb-12">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/75 mb-3">
            12 Old Haveli Row · Jaipur
          </p>
          <h1 className="font-headline text-5xl sm:text-6xl font-normal tracking-tight">
            Reserve a <span className="italic text-[#D5A044]">Table</span>
          </h1>
        </header>

        {!status.success && (
          <div className="mb-10">
            <div className="flex justify-between text-[11px] uppercase tracking-[0.14em] mb-3">
              {steps.map((s, idx) => (
                <span
                  key={s.id}
                  className={idx <= currentStep ? 'text-[#D5A044] font-medium' : 'text-[#F3E6D2]/35'}
                >
                  0{idx + 1} · {s.title}
                </span>
              ))}
            </div>
            <div className="h-[2px] w-full bg-[#D5A044]/18">
              <div
                className="h-full bg-[#D5A044] transition-all duration-300"
                style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
              />
            </div>
          </div>
        )}

        {status.success ? (
          <div className="hb-frame p-10 text-center space-y-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#D5A044]/75">
              Ledger Entry Confirmed
            </p>
            <h2 className="font-headline text-4xl font-normal">Your Table is Reserved</h2>
            <p className="text-sm text-[#F3E6D2]/72">
              Present this confirmation code upon arrival at the Jaipur Courtyard.
            </p>
            <div className="border-y border-[#D5A044]/20 py-6">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#D5A044]/65 block mb-2">
                Confirmation Code
              </span>
              <span className="font-headline text-4xl text-[#D5A044] tracking-[0.25em]">{status.code}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatus({ loading: false, success: false, error: null, code: null });
                setCurrentStep(0);
              }}
              className="px-8 py-3 border border-[#D5A044]/50 text-[#D5A044] text-[11px] uppercase tracking-[0.18em] hover:bg-[#D5A044] hover:text-[#180407] transition-colors"
            >
              Make Another Reservation
            </button>
          </div>
        ) : (
          <div className="hb-frame p-7 sm:p-10 space-y-8">
            <h2 className="font-headline text-3xl font-normal text-[#D5A044] border-b border-[#D5A044]/16 pb-4">
              {steps[currentStep].title}
            </h2>

            {currentStep === 0 && (
              <div className="space-y-6">
                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block mb-2">
                    Full Name
                  </label>
                  <input
                    name="patron_name"
                    value={formData.patron_name}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#D5A044]/30 py-3 text-base text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none placeholder-[#F3E6D2]/30"
                    placeholder="Guest full name"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block mb-2">
                    Phone Number
                  </label>
                  <input
                    name="contact_number"
                    value={formData.contact_number}
                    onChange={handleChange}
                    maxLength={15}
                    className="w-full bg-transparent border-b border-[#D5A044]/30 py-3 text-base text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none tabular-nums placeholder-[#F3E6D2]/30"
                    placeholder="+91 98765 43210"
                    type="tel"
                    required
                  />
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-50">
                <div className="space-y-2 relative" ref={calendarRef}>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block">
                    Date
                  </label>
                  <button
                    type="button"
                    className="w-full flex items-center justify-between border-b border-[#D5A044]/30 py-3 text-left"
                    onClick={() => {
                      setIsCalendarOpen((o) => !o);
                      setIsTimePickerOpen(false);
                    }}
                  >
                    <span className={formData.date ? 'text-[#F3E6D2]' : 'text-[#F3E6D2]/40'}>
                      {formData.date ? formatReadableLocalDate(formData.date) : 'Choose Date'}
                    </span>
                    <span className="material-symbols-outlined text-lg text-[#D5A044]/75">calendar_today</span>
                  </button>
                  {availability && (
                    <p className="text-[11px] text-[#D5A044]/80 pt-1">
                      {availability.is_available
                        ? `${availability.available} tables available`
                        : 'This date is fully booked. Choose another date.'}
                    </p>
                  )}
                  {isCalendarOpen && (
                    <div className="absolute top-full left-0 mt-2 w-full max-w-[300px] sm:w-72 bg-[#180407] border border-[#D5A044]/35 p-4 z-[100]">
                      <div className="flex items-center justify-between mb-4">
                        <button
                          type="button"
                          aria-label="Previous month"
                          onClick={() => changeMonth(-1)}
                          className="p-1 text-[#D5A044]"
                        >
                          <span className="material-symbols-outlined text-lg">chevron_left</span>
                        </button>
                        <span className="text-xs uppercase tracking-[0.16em] text-[#D5A044]">
                          {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </span>
                        <button
                          type="button"
                          aria-label="Next month"
                          onClick={() => changeMonth(1)}
                          className="p-1 text-[#D5A044]"
                        >
                          <span className="material-symbols-outlined text-lg">chevron_right</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                          <div key={idx} className="text-[10px] text-[#D5A044]/55 p-1">
                            {d}
                          </div>
                        ))}
                        {renderCalendar()}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 relative" ref={timeRef}>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block">
                    Time (10:00 – 23:00)
                  </label>
                  <button
                    type="button"
                    className="w-full flex items-center justify-between border-b border-[#D5A044]/30 py-3 text-left"
                    onClick={() => {
                      setIsTimePickerOpen((o) => !o);
                      setIsCalendarOpen(false);
                    }}
                  >
                    <span className={formData.time ? 'text-[#F3E6D2]' : 'text-[#F3E6D2]/40'}>
                      {formData.time || 'Choose Time'}
                    </span>
                    <span className="material-symbols-outlined text-lg text-[#D5A044]/75">schedule</span>
                  </button>
                  {isTimePickerOpen && (
                    <div className="absolute top-full right-0 mt-2 w-full max-w-[260px] sm:w-64 bg-[#180407] border border-[#D5A044]/35 p-4 z-[100]">
                      {renderTimePicker()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6 relative z-40">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="relative" ref={guestRef}>
                    <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block mb-2">
                      Party Size
                    </label>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border-b border-[#D5A044]/30 py-3 text-left"
                      onClick={() => setIsGuestOpen((o) => !o)}
                    >
                      <span className={formData.guests ? 'text-[#F3E6D2]' : 'text-[#F3E6D2]/40'}>
                        {formData.guests
                          ? guestOptions.find((o) => o.value === formData.guests)?.label
                          : 'Select guests'}
                      </span>
                      <span className="material-symbols-outlined text-lg text-[#D5A044]/75">expand_more</span>
                    </button>
                    {isGuestOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-[#180407] border border-[#D5A044]/35 z-[100]">
                        {guestOptions.map((opt) => (
                          <button
                            type="button"
                            key={opt.value}
                            className="w-full text-left px-4 py-3 text-sm text-[#F3E6D2] hover:bg-[#D5A044]/15"
                            onClick={() => handleSelectOption('guests', opt.value)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative" ref={scopeRef}>
                    <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block mb-2">
                      Seating Scope
                    </label>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border-b border-[#D5A044]/30 py-3 text-left"
                      onClick={() => setIsScopeOpen((o) => !o)}
                    >
                      <span className={formData.scope ? 'text-[#F3E6D2]' : 'text-[#F3E6D2]/40'}>
                        {formData.scope
                          ? scopeOptions.find((o) => o.value === formData.scope)?.label
                          : 'Select seating'}
                      </span>
                      <span className="material-symbols-outlined text-lg text-[#D5A044]/75">expand_more</span>
                    </button>
                    {isScopeOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-[#180407] border border-[#D5A044]/35 z-[100]">
                        {scopeOptions.map((opt) => (
                          <button
                            type="button"
                            key={opt.value}
                            className="w-full text-left px-4 py-3 text-sm text-[#F3E6D2] hover:bg-[#D5A044]/15"
                            onClick={() => handleSelectOption('scope', opt.value)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative" ref={occasionRef}>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block mb-2">
                    Occasion
                  </label>
                  <button
                    type="button"
                    className="w-full flex items-center justify-between border-b border-[#D5A044]/30 py-3 text-left"
                    onClick={() => setIsOccasionOpen((o) => !o)}
                  >
                    <span className={formData.occasion ? 'text-[#F3E6D2]' : 'text-[#F3E6D2]/40'}>
                      {formData.occasion
                        ? occasionOptions.find((o) => o.value === formData.occasion)?.label
                        : 'Select occasion'}
                    </span>
                    <span className="material-symbols-outlined text-lg text-[#D5A044]/75">expand_more</span>
                  </button>
                  {isOccasionOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-[#180407] border border-[#D5A044]/35 z-[100]">
                      {occasionOptions.map((opt) => (
                        <button
                          type="button"
                          key={opt.value}
                          className="w-full text-left px-4 py-3 text-sm text-[#F3E6D2] hover:bg-[#D5A044]/15"
                          onClick={() => handleSelectOption('occasion', opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044]/70 block mb-2">
                    Dietary or Seating Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    className="w-full bg-[#180407] border border-[#D5A044]/25 p-3 text-sm text-[#F3E6D2] focus:border-[#D5A044] focus:ring-0 outline-none resize-none placeholder-[#F3E6D2]/30"
                    placeholder="Optional notes..."
                    rows="2"
                  />
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-b border-[#D5A044]/16 pb-6 text-sm">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/65 block">Patron</span>
                    <p className="font-headline text-2xl mt-1 text-[#F3E6D2]">{formData.patron_name}</p>
                    <p className="text-[#F3E6D2]/65 tabular-nums">{formData.contact_number}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/65 block">Appointment</span>
                    <p className="font-headline text-2xl mt-1 text-[#D5A044]">
                      {formatReadableLocalDate(formData.date)} · {formData.time}
                    </p>
                    <p className="text-[#F3E6D2]/65">
                      {guestOptions.find((o) => o.value === formData.guests)?.label} ·{' '}
                      {scopeOptions.find((o) => o.value === formData.scope)?.label}
                    </p>
                  </div>
                </div>
                {formData.notes && (
                  <p className="text-sm text-[#F3E6D2]/78">Notes: {formData.notes}</p>
                )}
                {status.error && (
                  <div className="p-4 border border-[#D5A044] text-xs">{status.error}</div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-6 border-t border-[#D5A044]/16">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 0}
                className="text-[11px] uppercase tracking-[0.18em] text-[#F3E6D2]/70 hover:text-[#D5A044] disabled:opacity-0"
              >
                ← Back
              </button>

              {currentStep === steps.length - 1 ? (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={status.loading}
                  className="px-8 py-3.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-40"
                >
                  {status.loading ? 'Recording Entry...' : 'Confirm Reservation'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!isStepValid()}
                  className="px-8 py-3.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-25"
                >
                  Continue →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Existing Reservation Lookup */}
        <section className="mt-14 hb-frame p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-headline text-2xl font-normal text-[#D5A044]">Manage Existing Booking</h3>
              <p className="text-xs text-[#F3E6D2]/60 mt-1">
                Enter your confirmation code (e.g. HB1234) to check status or cancel.
              </p>
            </div>
            <form onSubmit={handleLookupReservation} className="flex gap-2">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="HB1234"
                aria-label="Reservation confirmation code"
                className="bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm uppercase tracking-widest w-36 text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0"
              />
              <button
                type="submit"
                disabled={lookupLoading || !lookupCode.trim()}
                className="px-5 py-2 hb-btn-gold text-[11px] uppercase tracking-[0.16em] font-semibold disabled:opacity-40"
              >
                {lookupLoading ? 'Checking...' : 'Lookup'}
              </button>
            </form>
          </div>

          {lookupError && <p className="text-xs text-[#D5A044] underline mt-3">{lookupError}</p>}

          {lookupResult && (
            <div className="mt-5 pt-5 border-t border-[#D5A044]/16 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm">
              <div>
                <p className="font-medium text-[#F3E6D2]">
                  {lookupResult.patron_name} · <span className="uppercase text-[#D5A044]">{lookupResult.status}</span>
                </p>
                <p className="text-xs text-[#F3E6D2]/65 mt-0.5">
                  {formatReadableLocalDate(lookupResult.date)} · {lookupResult.time_or_duration} · {lookupResult.guests} guests
                </p>
              </div>
              {lookupResult.status !== 'cancelled' && lookupResult.status !== 'completed' && (
                <button
                  type="button"
                  disabled={lookupLoading}
                  onClick={handleCancelByCode}
                  className="px-4 py-2 border border-[#D5A044]/40 text-[#D5A044] hover:bg-[#D5A044] hover:text-[#180407] text-[10px] uppercase tracking-[0.16em] transition-colors"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
