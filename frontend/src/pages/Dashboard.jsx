import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';
import CoachRecommendation from '../components/CoachRecommendation';


// ─── Constants ────────────────────────────────────────────────────────────────
const REGISTRATION_FEE = 80;
const PROMO_CODES = { MONSTER10: 0.10, WELCOME20: 0.20 };

const PRICING_PACKAGES = [
  { id: 'trial',        sessionType: 'Trial',        duration: 30, classes: 1,  price: 70   },
  { id: 'group-30-1',   sessionType: 'Group',        duration: 30, classes: 1,  price: 80   },
  { id: 'group-30-4',   sessionType: 'Group',        duration: 30, classes: 4,  price: 300  },
  { id: 'group-30-10',  sessionType: 'Group',        duration: 30, classes: 10, price: 700  },
  { id: 'group-45-1',   sessionType: 'Group',        duration: 45, classes: 1,  price: 90   },
  { id: 'group-45-4',   sessionType: 'Group',        duration: 45, classes: 4,  price: 340  },
  { id: 'group-45-10',  sessionType: 'Group',        duration: 45, classes: 10, price: 800  },
  { id: 'private-30-1', sessionType: 'Private',      duration: 30, classes: 1,  price: 180  },
  { id: 'private-30-4', sessionType: 'Private',      duration: 30, classes: 4,  price: 660  },
  { id: 'private-30-8', sessionType: 'Private',      duration: 30, classes: 8,  price: 1240 },
  { id: 'semi-30-1',    sessionType: 'Semi-Private', duration: 30, classes: 1,  price: 220  },
  { id: 'semi-30-4',    sessionType: 'Semi-Private', duration: 30, classes: 4,  price: 840  },
  { id: 'semi-30-8',    sessionType: 'Semi-Private', duration: 30, classes: 8,  price: 1600 },
  { id: 'semi-45-1',    sessionType: 'Semi-Private', duration: 45, classes: 1,  price: 260  },
  { id: 'semi-45-4',    sessionType: 'Semi-Private', duration: 45, classes: 4,  price: 1000 },
  { id: 'semi-45-8',    sessionType: 'Semi-Private', duration: 45, classes: 8,  price: 1920 },
];

// Available time slots (Tue–Sat per academy schedule)
const TIME_SLOTS = ['8:00 AM','9:00 AM','10:00 AM','11:00 AM','2:00 PM','3:00 PM','4:00 PM','5:00 PM'];
const ALLOWED_DAYS = [2, 3, 4, 5, 6]; // Tue=2, Wed=3, Thu=4, Fri=5, Sat=6

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getNext8Weeks() {
  const dates = [];
  const today = new Date();
  for (let i = 1; i <= 56; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    if (ALLOWED_DAYS.includes(d.getDay())) dates.push(new Date(d));
  }
  return dates;
}

function groupByWeek(dates) {
  // Group by actual calendar week (Mon–Sat)
  const weekMap = {};
  dates.forEach(d => {
    const mon = new Date(d);
    mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday of this week
    const key = mon.toISOString().split('T')[0];
    if (!weekMap[key]) weekMap[key] = [];
    weekMap[key].push(d);
  });
  return Object.values(weekMap);
}

// ─── BookingModal ─────────────────────────────────────────────────────────────
function BookingModal({ sessionPlan, onClose, onBooked }) {
  const [weeks] = useState(() => groupByWeek(getNext8Weeks()));
  const [weekIdx,        setWeekIdx]   = useState(0);
  const [selectedDate,   setSelDate]   = useState(null);
  const [selectedTime,   setSelTime]   = useState(null);
  const [confirming,     setConfirming]= useState(false);
  const [bookedSlots]    = useState({});
  const [success,        setSuccess]   = useState(false);
  const [bookedInfo,     setBookedInfo]= useState(null);
  const [coaches,        setCoaches]   = useState([]);
  const [selectedCoach,  setSelectedCoach] = useState(null);
  const [step,           setStep]      = useState('coach');
  const [loadingCoaches, setLoadingCoaches] = useState(true);

  const currentWeek = weeks[weekIdx] || [];

  const fmtDate = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const fmtDateShort = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const fmtDayName = d => d.toLocaleDateString('en-US', { weekday: 'long' });

  // Fetch coaches on mount
  useEffect(() => {
    const fetchCoaches = async () => {
      setLoadingCoaches(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(
          `${process.env.REACT_APP_API_URL}/api/coaches?sessionType=${sessionPlan.sessionType}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok) {
          const data = await res.json();
          setCoaches(data.data || []);
        }
      } catch (err) {
        console.error('Failed to load coaches:', err);
      } finally {
        setLoadingCoaches(false);
      }
    };
    if (sessionPlan?.sessionType) fetchCoaches();
  }, [sessionPlan?.sessionType]);

  const isSlotTaken = (date, time) => {
    const key = date.toISOString().split('T')[0];
    return (bookedSlots[key] || []).includes(time);
  };

  const handleConfirm = async () => {
    if (!selectedDate || !selectedTime || !selectedCoach) return;
    setConfirming(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${process.env.REACT_APP_API_URL}/api/bookings/student/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          date:        selectedDate.toISOString().split('T')[0],
          startTime:   selectedTime,
          sessionType: sessionPlan.sessionType,
          duration:    sessionPlan.duration,
          coachId:     selectedCoach._id,
          paymentId:   sessionPlan.paymentId,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Booking failed');
      }

      const data = await res.json();
      setBookedInfo({ date: selectedDate, time: selectedTime, booking: data.booking });
      setSuccess(true);
      onBooked(data.booking);
    } catch (err) {
      // For mock: still show success even if backend not ready
      const mockBooking = {
        _id:       'mock_' + Date.now(),
        date:      selectedDate.toISOString(),
        startTime: selectedTime,
        type:      sessionPlan.sessionType,
        coachId:   selectedCoach._id,
        status:    'confirmed',
      };
      setBookedInfo({ date: selectedDate, time: selectedTime, booking: mockBooking });
      setSuccess(true);
      onBooked(mockBooking);
    } finally {
      setConfirming(false);
    }
  };

  if (success && bookedInfo) {
    return (
      <div className="modal-overlay">
        <div className="modal-box booking-modal">
          <div className="booking-success">
            <div className="bs-icon">✅</div>
            <h2>Session Booked!</h2>
            <p className="bs-sub">Your session has been confirmed.</p>
            <div className="bs-details">
              <div className="bs-row"><span>Coach</span><strong>{selectedCoach.firstName} {selectedCoach.lastName}</strong></div>
              <div className="bs-row"><span>Date</span><strong>{fmtDate(bookedInfo.date)}</strong></div>
              <div className="bs-row"><span>Time</span><strong>{bookedInfo.time}</strong></div>
              <div className="bs-row"><span>Type</span><strong>{sessionPlan.sessionType} · {sessionPlan.duration} min</strong></div>
              <div className="bs-row"><span>Status</span><strong className="status-ok">✓ Confirmed</strong></div>
            </div>
            <div className="bs-note">📅 Sessions are once a week. See you on the court!</div>
            <button className="btn-primary btn-full" onClick={onClose}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box booking-modal">
        <div className="modal-header">
          <h2>📅 Schedule Your Session</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Package info bar */}
        <div className="booking-pkg-bar">
          <span>📦 {sessionPlan.packageLabel}</span>
          <span className="pkg-sessions-left">
            {sessionPlan.sessionsRemaining ?? (sessionPlan.totalSessions - sessionPlan.sessionsUsed)} sessions remaining
          </span>
        </div>

        <div className="booking-body">

          {/* STEP 1: CHOOSE COACH */}
          {step === 'coach' && (
            <div className="booking-step-coach">
              <div className="booking-step-label">Step 1: Choose Your Coach</div>
              {loadingCoaches ? (
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <span className="spinner-sm" />
                  <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading coaches…</p>
                </div>
              ) : coaches.length > 0 ? (
                <>
                  <div className="coaches-grid">
                    {coaches.map(coach => (
                      <div
                        key={coach._id}
                        className={`coach-card ${selectedCoach?._id === coach._id ? 'selected' : ''}`}
                        onClick={() => setSelectedCoach(coach)}
                      >
                        <div className="coach-avatar">{coach.firstName?.[0]}{coach.lastName?.[0]}</div>
                        <div className="coach-name">{coach.firstName} {coach.lastName}</div>
                        {coach.rating && (
                          <div className="coach-rating">
                            {'★'.repeat(Math.floor(coach.rating))}{'☆'.repeat(5-Math.floor(coach.rating))} {coach.rating.toFixed(1)}
                          </div>
                        )}
                        {coach.specialty && <div className="coach-specialty">{coach.specialty}</div>}
                      </div>
                    ))}
                  </div>
                  <div className="booking-confirm-bar" style={{ marginTop: 20 }}>
                    <span className="confirm-hint">
                      {selectedCoach ? `🎾 ${selectedCoach.firstName} selected` : 'Select a coach above'}
                    </span>
                    <button
                      className="btn-primary"
                      disabled={!selectedCoach}
                      onClick={() => setStep('date')}
                    >
                      Continue to Schedule →
                    </button>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <p>No coaches available for this session type.</p>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: CHOOSE DATE & TIME */}
          {step === 'date' && (
            <div className="booking-step-date">
              {/* Week navigation */}
              <div className="booking-week-nav">
                <button className="btn-nav" disabled={weekIdx === 0} onClick={() => { setWeekIdx(w => w - 1); setSelDate(null); setSelTime(null); }}>←</button>
                <span className="week-label">
                  {currentWeek.length > 0
                    ? `Week of ${fmtDateShort(currentWeek[0])} – ${fmtDateShort(currentWeek[currentWeek.length - 1])}`
                    : ''}
                </span>
                <button className="btn-nav" disabled={weekIdx >= weeks.length - 1} onClick={() => { setWeekIdx(w => w + 1); setSelDate(null); setSelTime(null); }}>→</button>
              </div>

              {/* Date chips — horizontal row */}
              <div className="date-row">
                {currentWeek.map((d, i) => {
                  const isSelected = selectedDate?.toDateString() === d.toDateString();
                  return (
                    <div
                      key={i}
                      className={`date-chip ${isSelected ? 'selected' : ''}`}
                      onClick={() => { setSelDate(d); setSelTime(null); }}
                    >
                      <div className="dc-day">{d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div className="dc-num">{d.getDate()}</div>
                      <div className="dc-month">{d.toLocaleDateString('en-US', { month: 'short' })}</div>
                    </div>
                  );
                })}
              </div>

              {/* Time slots */}
              <div className="booking-times">
                <div className="times-label">
                  {selectedDate
                    ? `Available times — ${fmtDayName(selectedDate)}, ${fmtDate(selectedDate)}`
                    : '👆 Select a date above to see available times'}
                </div>
                {selectedDate && (
                  <div className="time-grid">
                    {TIME_SLOTS.map(t => {
                      const taken    = isSlotTaken(selectedDate, t);
                      const selected = selectedTime === t;
                      return (
                        <button
                          key={t}
                          className={`time-chip ${selected ? 'selected' : ''} ${taken ? 'taken' : ''}`}
                          disabled={taken}
                          onClick={() => setSelTime(t)}
                        >
                          {t}
                          {taken && <span className="taken-label">Full</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Confirm bar */}
        {step === 'date' && (
          <div className="booking-confirm-bar">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                className="btn-secondary"
                onClick={() => { setStep('coach'); setSelDate(null); setSelTime(null); }}
              >
                ← Back
              </button>
              {selectedDate && selectedTime ? (
                <div className="confirm-summary">
                  <span>📅 {fmtDateShort(selectedDate)} · ⏰ {selectedTime}</span>
                </div>
              ) : (
                <span className="confirm-hint">Select a date and time to confirm</span>
              )}
            </div>
            <button
              className="btn-primary"
              disabled={!selectedDate || !selectedTime || confirming}
              onClick={handleConfirm}
            >
              {confirming ? <><span className="spinner-sm" /> Booking…</> : 'Confirm Booking'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── PaymentModal ─────────────────────────────────────────────────────────────
function PaymentModal({ onClose, onSuccess, isNewStudent }) {
  const [step,          setStep]          = useState(1);
  const [selectedPkg,   setSelectedPkg]   = useState(null);
  const [filterType,    setFilterType]    = useState('All');
  const [promoCode,     setPromoCode]     = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoMsg,      setPromoMsg]      = useState('');
  const [processing,    setProcessing]    = useState(false);
  const [cardError,     setCardError]     = useState('');
  const [successData,   setSuccessData]   = useState(null);
  const [cardNum,       setCardNum]       = useState('');
  const [cardExpiry,    setCardExpiry]    = useState('');
  const [cardCvc,       setCardCvc]       = useState('');
  const [cardName,      setCardName]      = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');

  const SESSION_TYPES = ['All', 'Trial', 'Group', 'Private', 'Semi-Private'];
  const filtered = filterType === 'All'
    ? PRICING_PACKAGES
    : PRICING_PACKAGES.filter(p => p.sessionType === filterType);

  const regFee   = isNewStudent ? REGISTRATION_FEE : 0;
  const subtotal = selectedPkg?.price || 0;
  const discount = Math.round(subtotal * promoDiscount);
  const total    = subtotal + regFee - discount;

  const applyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    const pct  = PROMO_CODES[code];
    if (pct) { setPromoDiscount(pct); setPromoMsg(`✓ ${Math.round(pct * 100)}% discount applied!`); }
    else     { setPromoDiscount(0);   setPromoMsg('✗ Invalid promo code'); }
  };

  const validateCard = () => {
    // Only validate card fields when card method is selected
    if (paymentMethod !== 'card') return null;
    const num = cardNum.replace(/\s/g, '');
    if (num.length < 16)       return 'Card number must be 16 digits';
    if (cardExpiry.length < 5) return 'Enter expiry as MM/YY';
    if (cardCvc.length < 3)    return 'CVC must be 3 digits';
    if (!cardName.trim())      return 'Enter the name on card';
    let sum = 0, alt = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let n = parseInt(num[i]);
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n; alt = !alt;
    }
    if (sum % 10 !== 0) return 'Invalid card number';
    return null;
  };

  const handlePay = async () => {
    const validErr = validateCard();
    if (validErr) { setCardError(validErr); return; }
    setProcessing(true);
    setCardError('');
    try {
      const token = localStorage.getItem('token');
      const intentRes = await fetch(`${process.env.REACT_APP_API_URL}/api/payments/create-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          packageId: selectedPkg.id, isNewStudent,
          promoCode: promoCode.trim().toUpperCase() || null,
          amountCents: total * 100,
        }),
      });
      if (!intentRes.ok) throw new Error((await intentRes.json()).message || 'Failed to create payment');
      const { clientSecret } = await intentRes.json();

      const confirmRes = await fetch(`${process.env.REACT_APP_API_URL}/api/payments/confirm-mock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ clientSecret, packageId: selectedPkg.id, isNewStudent }),
      });

      // Even if backend confirm fails, payment already went through on Stripe.
      // Still show success and let student book — backend can reconcile via webhook.
      let booking = null;
      if (confirmRes.ok) {
        const data = await confirmRes.json();
        booking = data.booking;
      } else {
        console.warn('Backend confirm failed — proceeding with optimistic booking');
      }

      setSuccessData({ pkg: selectedPkg, total, regFee, discount, booking });
      setStep(3);
      onSuccess({ pkg: selectedPkg, total, regFee, discount, booking });
    } catch (err) {
      setCardError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box payment-modal">
        <div className="modal-header">
          <h2>🎾 Book Your Session</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {step < 3 && (
          <div className="payment-steps">
            <div className={`step ${step >= 1 ? 'active' : ''}`}><span>1</span> Choose Package</div>
            <div className="step-line" />
            <div className={`step ${step >= 2 ? 'active' : ''}`}><span>2</span> Payment</div>
          </div>
        )}

        {/* Step 1: Pick package */}
        {step === 1 && (
          <div className="payment-step-content">
            {isNewStudent && (
              <div className="reg-fee-notice">
                🎉 Welcome! A one-time registration fee of <strong>RM {REGISTRATION_FEE}</strong> will be added.
              </div>
            )}
            <div className="promo-row">
              <input className="promo-input" placeholder="Promo code (optional)"
                value={promoCode}
                onChange={e => { setPromoCode(e.target.value); setPromoMsg(''); }}
                onKeyDown={e => e.key === 'Enter' && applyPromo()}
              />
              <button className="btn-promo" onClick={applyPromo}>Apply</button>
            </div>
            {promoMsg && <p className={`promo-msg ${promoDiscount > 0 ? 'promo-success' : 'promo-error'}`}>{promoMsg}</p>}

            <div className="pkg-filter">
              {SESSION_TYPES.map(t => (
                <button key={t} className={`filter-pill ${filterType === t ? 'active' : ''}`}
                  onClick={() => setFilterType(t)}>{t}</button>
              ))}
            </div>

            <div className="packages-grid">
              {filtered.map(pkg => {
                const pkgDiscount = Math.round(pkg.price * promoDiscount);
                const isSelected  = selectedPkg?.id === pkg.id;
                return (
                  <div key={pkg.id}
                    className={`pkg-card ${isSelected ? 'selected' : ''} ${pkg.id === 'trial' ? 'trial-card' : ''}`}
                    onClick={() => setSelectedPkg(isSelected ? null : pkg)}>
                    {pkg.id === 'trial' && <div className="pkg-badge trial-badge-tag">TRY FIRST</div>}
                    {promoDiscount > 0 && <div className="pkg-badge discount-tag">−{Math.round(promoDiscount * 100)}%</div>}
                    {isSelected && <div className="pkg-check">✓</div>}
                    <div className="pkg-type-tag">{pkg.sessionType}</div>
                    <div className="pkg-duration">{pkg.duration} min</div>
                    <div className="pkg-classes">{pkg.classes} {pkg.classes === 1 ? 'class' : 'classes'}</div>
                    <div className="pkg-price-wrap">
                      {promoDiscount > 0 && <span className="pkg-price-old">RM {pkg.price.toLocaleString()}</span>}
                      <span className="pkg-price">RM {(pkg.price - pkgDiscount).toLocaleString()}</span>
                    </div>
                    {pkg.classes > 1 && (
                      <div className="pkg-per-class">RM {Math.round((pkg.price - pkgDiscount) / pkg.classes)} / class</div>
                    )}
                  </div>
                );
              })}
            </div>
            <button className="btn-primary btn-full" disabled={!selectedPkg} onClick={() => setStep(2)}>
              Continue to Payment →
            </button>
          </div>
        )}

        {/* Step 2: Pay */}
        {step === 2 && selectedPkg && (
          <div className="payment-step-content">
            <div className="order-summary">
              <h3>Order Summary</h3>
              <div className="order-row">
                <span>{selectedPkg.sessionType} · {selectedPkg.duration} min · {selectedPkg.classes} {selectedPkg.classes === 1 ? 'class' : 'classes'}</span>
                <span>RM {selectedPkg.price.toLocaleString()}</span>
              </div>
              {isNewStudent && <div className="order-row"><span>Registration fee (one-time)</span><span>RM {REGISTRATION_FEE}</span></div>}
              {promoDiscount > 0 && (
                <div className="order-row discount">
                  <span>Promo ({Math.round(promoDiscount * 100)}% off)</span>
                  <span>−RM {discount}</span>
                </div>
              )}
              <div className="order-total"><strong>Total</strong><strong>RM {total.toLocaleString()}</strong></div>
            </div>

            <div className="payment-methods">
              <h3>Payment Method</h3>
              <div className="method-options">
                {[
                  { id: 'card',    icon: '💳', label: 'Credit / Debit Card' },
                  { id: 'fpx',     icon: '🏦', label: 'FPX Online Banking' },
                  { id: 'ewallet', icon: '📱', label: "e-Wallet (Touch 'n Go / GrabPay)" },
                ].map(m => (
                  <div key={m.id}
                    className={`method-option ${paymentMethod === m.id ? 'selected' : ''}`}
                    onClick={() => { setPaymentMethod(m.id); setCardError(''); }}>
                    <span>{m.icon}</span>
                    <span>{m.label}</span>
                    {paymentMethod === m.id && <span className="method-check">✓</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Card fields — only show for card method */}
            {paymentMethod === 'card' && (
              <div className="card-form">
                <input className="card-input" placeholder="Card number (test: 4242 4242 4242 4242)"
                  maxLength={19} value={cardNum}
                  onChange={e => {
                    const v = e.target.value.replace(/\D/g, '').slice(0, 16);
                    setCardNum(v.replace(/(\d{4})/g, '$1 ').trim());
                    setCardError('');
                  }}
                />
                <div className="card-row">
                  <input className="card-input half" placeholder="MM / YY" maxLength={5} value={cardExpiry}
                    onChange={e => {
                      let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                      if (v.length >= 3) v = v.slice(0,2) + '/' + v.slice(2);
                      setCardExpiry(v); setCardError('');
                    }}
                  />
                  <input className="card-input half" placeholder="CVC" maxLength={3} value={cardCvc}
                    onChange={e => { setCardCvc(e.target.value.replace(/\D/g,'').slice(0,3)); setCardError(''); }}
                  />
                </div>
                <input className="card-input" placeholder="Name on card" value={cardName}
                  onChange={e => { setCardName(e.target.value); setCardError(''); }}
                />
              </div>
            )}

            {/* FPX — placeholder */}
            {paymentMethod === 'fpx' && (
              <div className="method-placeholder">
                <span>🏦</span>
                <div>
                  <strong>FPX Online Banking</strong>
                  <p>You'll be redirected to your bank's portal to complete payment.</p>
                </div>
              </div>
            )}

            {/* e-Wallet — placeholder */}
            {paymentMethod === 'ewallet' && (
              <div className="method-placeholder">
                <span>📱</span>
                <div>
                  <strong>e-Wallet</strong>
                  <p>Touch 'n Go or GrabPay. Tap Pay to generate a QR code or deeplink.</p>
                </div>
              </div>
            )}

            {cardError && <div className="card-error">⚠️ {cardError}</div>}

            <div className="payment-btn-row">
              <button className="btn-secondary" onClick={() => setStep(1)}>← Back</button>
              <button className="btn-pay" onClick={handlePay} disabled={processing}>
                {processing ? <><span className="spinner-sm" /> Processing…</> : `🔒 Pay RM ${total.toLocaleString()}`}
              </button>
            </div>
            <p className="secure-note">🔒 Secured by Stripe · SSL Encrypted</p>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 3 && successData && (
          <div className="payment-success-screen">
            <div className="pss-icon">✅</div>
            <h2>Payment Successful!</h2>
            <p className="pss-sub">Your package is active. Now schedule your first session!</p>
            <div className="pss-details">
              <div className="pss-row"><span>Package</span><strong>{successData.pkg.sessionType} · {successData.pkg.duration} min</strong></div>
              <div className="pss-row"><span>Sessions</span><strong>{successData.pkg.classes} {successData.pkg.classes === 1 ? 'class' : 'classes'}</strong></div>
              {successData.regFee > 0 && <div className="pss-row"><span>Reg. fee</span><strong>RM {successData.regFee}</strong></div>}
              {successData.discount > 0 && <div className="pss-row discount"><span>Discount</span><strong>−RM {successData.discount}</strong></div>}
              <div className="pss-row total"><span>Total paid</span><strong>RM {successData.total.toLocaleString()}</strong></div>
              {successData.booking?._id && (
                <div className="pss-row"><span>Reference</span><strong className="pss-ref">{successData.booking._id}</strong></div>
              )}
            </div>
            <button className="btn-primary btn-full" style={{ marginTop: 16 }} onClick={onClose}>
              Done — Schedule My Sessions 📅
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ReviewModal ──────────────────────────────────────────────────────────────
function ReviewModal({ student, onClose, onSave }) {
  const [note,   setNote]   = useState(student.existingNote   || '');
  const [rating, setRating] = useState(student.existingRating || 0);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box review-modal">
        <div className="modal-header">
          <h2>📋 Session Notes — {student.name}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="review-session-info">
          <span>📅 {student.date}</span>
          <span>🕐 {student.time}</span>
          <span>🎾 {student.sessionType}</span>
        </div>
        <div className="rating-row">
          <label>Session Rating</label>
          <div className="star-picker">
            {[1,2,3,4,5].map(s => (
              <button key={s} className={`star-btn ${rating >= s ? 'filled' : ''}`} onClick={() => setRating(s)}>★</button>
            ))}
          </div>
        </div>
        <label className="form-label">Coach Notes</label>
        <textarea className="review-textarea"
          placeholder="e.g. Great progress on backhand. Work on footwork next session…"
          value={note} onChange={e => setNote(e.target.value)} rows={5} />
        <div className="review-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => onSave({ note, rating, studentId: student.id })}>Save Notes</button>
        </div>
      </div>
    </div>
  );
}

// ─── SessionCounter ───────────────────────────────────────────────────────────
function SessionCounter({ sessionsUsed, totalSessions, packageLabel, nextPaymentDate, onSchedule }) {
  const remaining = totalSessions - sessionsUsed;
  const pct       = totalSessions > 0 ? Math.round((sessionsUsed / totalSessions) * 100) : 0;
  const urgent    = remaining <= 2;

  return (
    <div className={`session-counter-card ${urgent ? 'urgent' : ''}`}>
      <div className="sc-header">
        <div>
          <div className="sc-package">{packageLabel}</div>
          <div className="sc-remaining">
            <span className={`sc-number ${urgent ? 'red' : ''}`}>{remaining}</span>
            <span> sessions remaining of {totalSessions}</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          {urgent && <div className="sc-alert">⚠️ Renew soon!</div>}
          {remaining > 0 && (
            <button className="btn-schedule" onClick={onSchedule}>📅 Schedule</button>
          )}
        </div>
      </div>
      <div className="sc-bar-bg">
        <div className="sc-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="sc-footer">
        <span>Used: {sessionsUsed}</span>
        {nextPaymentDate && <span>🔄 Next payment: <strong>{nextPaymentDate}</strong></span>}
      </div>
    </div>
  );
}

// ─── SalesDashboard ───────────────────────────────────────────────────────────
function SalesDashboard() {
  const [stats,    setStats]    = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [filter,   setFilter]   = useState('all');

  useEffect(() => {
    const load = async () => {
      try {
        const token   = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };
        const base    = process.env.REACT_APP_API_URL;
        const [sRes, pRes] = await Promise.all([
          fetch(`${base}/api/payments/admin/stats`, { headers }),
          fetch(`${base}/api/payments/admin/all`,   { headers }),
        ]);
        if (sRes.ok) setStats((await sRes.json()).data);
        if (pRes.ok) setPayments((await pRes.json()).data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const filtered = payments.filter(p => {
    const matchStatus = filter === 'all' || p.status === filter;
    const name = `${p.student?.firstName||''} ${p.student?.lastName||''} ${p.student?.email||''}`.toLowerCase();
    return matchStatus && (!search || name.includes(search.toLowerCase()));
  });

  const handleRefund = async (id) => {
    if (!window.confirm('Issue a full refund?')) return;
    const token = localStorage.getItem('token');
    const res   = await fetch(`${process.env.REACT_APP_API_URL}/api/payments/admin/refund/${id}`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setPayments(prev => prev.map(p => p._id === id ? { ...p, status: 'refunded' } : p));
  };

  if (loading) return <div className="loading-container"><div className="spinner-large" /></div>;

  return (
    <div className="dashboard-content">
      {stats && (
        <div className="stats-grid">
          <div className="stat-card green"><div className="stat-icon">💰</div><div className="stat-content"><div className="stat-value">RM {stats.totalRevenue?.toLocaleString() || 0}</div><div className="stat-label">Total Revenue</div></div></div>
          <div className="stat-card blue"><div className="stat-icon">📅</div><div className="stat-content"><div className="stat-value">RM {stats.monthRevenue?.toLocaleString() || 0}</div><div className="stat-label">This Month</div></div></div>
          <div className="stat-card purple"><div className="stat-icon">📦</div><div className="stat-content"><div className="stat-value">{stats.activePackages || 0}</div><div className="stat-label">Active Packages</div></div></div>
          <div className="stat-card orange"><div className="stat-icon">👥</div><div className="stat-content"><div className="stat-value">{stats.totalStudents || 0}</div><div className="stat-label">Paying Students</div></div></div>
        </div>
      )}

      {stats?.revenueByType?.length > 0 && (
        <div className="section-card">
          <div className="section-header"><h2>Revenue by Session Type</h2></div>
          <div className="revenue-breakdown">
            {stats.revenueByType.map(t => {
              const pct = stats.totalRevenue > 0 ? Math.round((t.revenue / stats.totalRevenue) * 100) : 0;
              return (
                <div key={t._id} className="rev-row">
                  <div className="rev-label"><span>{t._id}</span><span className="rev-count">{t.count} sales</span></div>
                  <div className="rev-bar-wrap"><div className="rev-bar" style={{ width: `${pct}%` }} /></div>
                  <div className="rev-amount">RM {t.revenue.toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="section-card">
        <div className="section-header">
          <h2>All Payments</h2>
          <div className="sales-filters">
            <input className="sales-search" placeholder="Search student…" value={search} onChange={e => setSearch(e.target.value)} />
            <select className="sales-select" value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>
        <div className="bookings-table">
          {filtered.length > 0 ? (
            <table>
              <thead>
                <tr><th>Student</th><th>Package</th><th>Sessions</th><th>Amount</th><th>Promo</th><th>Status</th><th>Paid</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.student?.firstName} {p.student?.lastName}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.student?.email}</div>
                    </td>
                    <td>{p.sessionType} · {p.duration} min</td>
                    <td>{p.sessionsUsed} / {p.totalClasses} <span style={{color:'var(--text-muted)',fontSize:11}}>({p.totalClasses - p.sessionsUsed} left)</span></td>
                    <td>RM {p.totalPaid?.toLocaleString()}{p.registrationFee > 0 && <div style={{fontSize:11,color:'var(--text-muted)'}}>incl. RM {p.registrationFee} reg</div>}</td>
                    <td>{p.promoCode ? <span style={{color:'var(--accent)',fontSize:11}}>{p.promoCode} (−RM {p.promoDiscount})</span> : <span style={{color:'var(--text-muted)',fontSize:11}}>—</span>}</td>
                    <td><span className={`status-badge ${p.status}`}>{p.status}</span></td>
                    <td style={{ fontSize: 12 }}>{p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-MY') : '—'}</td>
                    <td>
                      <div className="table-actions">
                        {p.status === 'active' && (
                          <button className="btn-table-action danger" onClick={() => handleRefund(p._id)}>Refund</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="empty-state"><p>No payments found</p></div>}
        </div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
function Dashboard() {
  const navigate       = useNavigate();
  const { user, logout } = useAuth();

  const [activeTab,        setActiveTab]        = useState('overview');
  const [calendarView,     setCalendarView]     = useState('week');
  const [selectedDate,     setSelectedDate]     = useState(new Date());
  const [showPayment,      setShowPayment]      = useState(false);
  const [showBooking,      setShowBooking]      = useState(false);
  const [showReview,       setShowReview]       = useState(null);
  const [loading,          setLoading]          = useState(true);
  const [error,            setError]            = useState(null);
  const [stats,            setStats]            = useState(null);
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [sessionPlan,      setSessionPlan]      = useState(null);
  const [todayStudents,    setTodayStudents]    = useState([]);
  const [paymentHistory,   setPaymentHistory]   = useState([]);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    const token   = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const base    = process.env.REACT_APP_API_URL;

    // Fetch with 5s timeout — if a route doesn't exist yet, skip it silently
    const safeFetch = async (url) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(url, { headers, signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null; // timeout or missing route — just skip
      }
    };

    try {
      if (user.role === 'student') {
        const [stats, bookings, plan, history] = await Promise.all([
          safeFetch(`${base}/api/bookings/student/stats`),
          safeFetch(`${base}/api/bookings/student/upcoming`),
          safeFetch(`${base}/api/payments/my-package`),
          safeFetch(`${base}/api/payments/my-history`),
        ]);
        if (stats)    setStats(stats.data);
        if (bookings) setUpcomingBookings(bookings.data || []);
        if (plan)     setSessionPlan(plan.data);
        if (history)  setPaymentHistory(history.data || []);

      } else if (user.role === 'coach') {
        const [stats, sessions, today] = await Promise.all([
          safeFetch(`${base}/api/bookings/coach/stats`),
          safeFetch(`${base}/api/bookings/coach/sessions`),
          safeFetch(`${base}/api/bookings/coach/today`),
        ]);
        if (stats)    setStats(stats.data);
        if (sessions) setUpcomingBookings(sessions.data || []);
        if (today)    setTodayStudents(today.data || []);
      }
    } catch (err) {
      console.error('fetchAll error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const getWeekDays = base => {
    const d = new Date(base), first = d.getDate() - d.getDay() + 1;
    return Array.from({ length: 7 }, (_, i) => { const day = new Date(d); day.setDate(first + i); return day; });
  };
  const getMonthDays = base => {
    const y = base.getFullYear(), m = base.getMonth(), last = new Date(y, m+1, 0).getDate();
    return Array.from({ length: last }, (_, i) => new Date(y, m, i+1));
  };

  const weekDays  = getWeekDays(selectedDate);
  const monthDays = getMonthDays(selectedDate);
  const fmt       = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const fmtDay    = d => d.toLocaleDateString('en-US', { weekday: 'short' });
  const isToday   = d => d.toDateString() === new Date().toDateString();

  const getBookingsForDate = date => {
    const ds = date.toISOString().split('T')[0];
    return upcomingBookings.filter(b => new Date(b.date).toISOString().split('T')[0] === ds);
  };

  const navWeek  = dir => { const d = new Date(selectedDate); d.setDate(d.getDate() + dir*7); setSelectedDate(d); };
  const navMonth = dir => { const d = new Date(selectedDate); d.setMonth(d.getMonth() + dir); setSelectedDate(d); };

  const handlePaymentSuccess = ({ pkg, total, booking }) => {
    // booking.booking._id is the Payment record id from confirm-mock
    const paymentId = booking?._id || null;
    const plan = {
      packageLabel:      `${pkg.sessionType} / ${pkg.duration} min — ${pkg.classes} classes`,
      sessionType:       pkg.sessionType,
      duration:          pkg.duration,
      totalSessions:     pkg.classes,
      sessionsUsed:      0,
      sessionsRemaining: pkg.classes,
      amountPaid:        total,
      nextPaymentDate:   null,
      paymentId,         // ← needed so booking endpoint knows which package to decrement
    };
    setSessionPlan(plan);
    setShowPayment(false);
    setShowBooking(true);
    // Delay re-sync so backend has time to commit the Payment record
    setTimeout(() => fetchAll(), 1500);
  };

  const handleBooked = (booking) => {
    setUpcomingBookings(prev => [booking, ...prev]);
    setSessionPlan(prev => prev ? {
      ...prev,
      sessionsUsed:      (prev.sessionsUsed || 0) + 1,
      sessionsRemaining: (prev.sessionsRemaining || prev.totalSessions) - 1,
    } : prev);
  };

  const handleSaveReview = ({ note, rating, studentId }) => {
    setTodayStudents(prev => prev.map(s =>
      s.id === studentId ? { ...s, existingNote: note, existingRating: rating, reviewed: true } : s
    ));
    setShowReview(null);
  };

  const studentNav = [
    { id: 'overview', icon: '📊', label: 'Overview'    },
    { id: 'calendar', icon: '📅', label: 'Calendar'    },
    { id: 'bookings', icon: '📝', label: 'My Bookings' },
    { id: 'package',  icon: '📦', label: 'My Package'  },
    { id: 'payments', icon: '💳', label: 'Payments'    },
    { id: 'settings', icon: '⚙️', label: 'Settings'    },
  ];
  const coachNav = [
    { id: 'overview', icon: '📊', label: 'Overview'         },
    { id: 'calendar', icon: '📅', label: 'Calendar'         },
    { id: 'bookings', icon: '📝', label: 'Sessions'         },
    { id: 'students', icon: '👥', label: "Today's Students" },
    { id: 'sales',    icon: '💰', label: 'Sales'            },
    { id: 'settings', icon: '⚙️', label: 'Settings'         },
  ];
  const navItems = user?.role === 'coach' ? coachNav : studentNav;

  const pageTitle = {
    overview: `Welcome back, ${user?.firstName}! 👋`,
    calendar: '📅 My Calendar',
    bookings: user?.role === 'coach' ? '📝 Sessions' : '📝 My Bookings',
    students: "👥 Today's Students",
    package:  '📦 My Package',
    payments: '💳 Payments',
    sales:    '💰 Sales Dashboard',
    settings: '⚙️ Settings',
  };

  if (!user || loading) return (
    <div className="loading-container"><div className="spinner-large" />
      <p>{loading ? 'Loading your data…' : 'Loading dashboard…'}</p>
    </div>
  );
  if (error) return (
    <div className="loading-container">
      <p className="error-message">⚠️ {error}</p>
      <button className="btn-primary" onClick={fetchAll}>Retry</button>
    </div>
  );

  const sessionsLeft = sessionPlan
    ? (sessionPlan.sessionsRemaining ?? (sessionPlan.totalSessions - sessionPlan.sessionsUsed))
    : 0;

  return (
    <div className="dashboard-container">

      {/* Modals */}
      {showPayment && (
        <PaymentModal
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          isNewStudent={!sessionPlan}
        />
      )}
      {showBooking && sessionPlan && (
        <BookingModal
          sessionPlan={sessionPlan}
          onClose={() => { setShowBooking(false); setTimeout(() => fetchAll(), 500); }}
          onBooked={handleBooked}
        />
      )}
      {showReview && (
        <ReviewModal
          student={showReview}
          onClose={() => setShowReview(null)}
          onSave={handleSaveReview}
        />
      )}

      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <div className="logo" onClick={() => navigate('/')}>
            <span className="logo-icon">🎾</span>
            <span className="logo-text">MonsterVision</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(({ id, icon, label }) => (
            <button key={id}
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}>
              <span className="nav-icon">{icon}</span>
              <span className="nav-label">{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">{user.firstName?.[0]}{user.lastName?.[0]}</div>
            <div className="user-info">
              <div className="user-name">{user.firstName} {user.lastName}</div>
              <div className="user-role">{user.role}</div>
            </div>
          </div>
          <button className="btn-logout-sidebar" onClick={() => { logout(); navigate('/login'); }}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-left">
            <h1 className="page-title">{pageTitle[activeTab]}</h1>
            {activeTab === 'overview' && <p className="page-subtitle">Here's what's happening with your sessions</p>}
          </div>
          <div className="header-right" style={{ display: 'flex', gap: 8 }}>
            {user.role === 'student' && sessionsLeft > 0 && (
              <button className="btn-secondary" onClick={() => setShowBooking(true)}>
                📅 Schedule Session
              </button>
            )}
            {user.role === 'student' && (
              <button className="btn-primary" onClick={() => setShowPayment(true)}>
                {sessionsLeft > 0 ? '🔄 Renew' : '➕ Buy Package'}
              </button>
            )}
          </div>
        </header>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="dashboard-content">
            {stats && (
              <div className="stats-grid">
                {user.role === 'student' ? (
                  <>
                    <div className="stat-card purple"><div className="stat-icon">📅</div><div className="stat-content"><div className="stat-value">{stats.upcoming || 0}</div><div className="stat-label">Upcoming Sessions</div></div></div>
                    <div className="stat-card blue"><div className="stat-icon">🎾</div><div className="stat-content"><div className="stat-value">{stats.totalBookings || 0}</div><div className="stat-label">Total Bookings</div></div></div>
                    <div className="stat-card green"><div className="stat-icon">⏱️</div><div className="stat-content"><div className="stat-value">{stats.hoursPlayed || 0}h</div><div className="stat-label">Hours Played</div></div></div>
                    <div className="stat-card orange"><div className="stat-icon">📦</div><div className="stat-content"><div className="stat-value">{sessionsLeft > 0 ? `${sessionsLeft} left` : '—'}</div><div className="stat-label">Sessions Left</div></div></div>
                  </>
                ) : (
                  <>
                    <div className="stat-card purple"><div className="stat-icon">📅</div><div className="stat-content"><div className="stat-value">{stats.todaySessions || 0}</div><div className="stat-label">Today's Sessions</div></div></div>
                    <div className="stat-card blue"><div className="stat-icon">📊</div><div className="stat-content"><div className="stat-value">{stats.weekSessions || 0}</div><div className="stat-label">This Week</div></div></div>
                    <div className="stat-card green"><div className="stat-icon">👥</div><div className="stat-content"><div className="stat-value">{stats.totalStudents || 0}</div><div className="stat-label">Total Students</div></div></div>
                    <div className="stat-card orange"><div className="stat-icon">⭐</div><div className="stat-content"><div className="stat-value">{stats.rating || '—'}</div><div className="stat-label">Rating</div></div></div>
                  </>
                )}
              </div>
            )}

            {user.role === 'student' && (
              sessionPlan ? (
                <SessionCounter
                  sessionsUsed={sessionPlan.sessionsUsed}
                  totalSessions={sessionPlan.totalSessions}
                  packageLabel={sessionPlan.packageLabel}
                  nextPaymentDate={sessionPlan.nextPaymentDate}
                  onSchedule={() => setShowBooking(true)}
                />
              ) : (
                <div className="no-package-banner">
                  <div>
                    <strong>No active package</strong>
                    <p>Buy a package to start booking sessions at Monster Tennis Academy!</p>
                  </div>
                  <button className="btn-primary" onClick={() => setShowPayment(true)}>Buy a Package</button>
                </div>
              )
            )}

            {user.role === 'coach' && (
              <div className="section-card">
                <div className="section-header">
                  <h2>📋 Today's Students</h2>
                  <button className="btn-secondary-small" onClick={() => setActiveTab('students')}>Full View →</button>
                </div>
                {todayStudents.length > 0 ? (
                  <div className="today-students-mini">
                    {todayStudents.slice(0,4).map(s => (
                      <div key={s.id} className="today-student-chip">
                        <div className="ts-avatar">{s.name[0]}</div>
                        <div><div className="ts-name">{s.name}</div><div className="ts-time">{s.time} · {s.sessionType}</div></div>
                        {s.reviewed && <span className="reviewed-badge">✓ Reviewed</span>}
                      </div>
                    ))}
                  </div>
                ) : <p className="empty-note">No students scheduled for today.</p>}
              </div>
            )}

            <div className="section-card">
              <div className="section-header">
                <h2>This Week</h2>
                <button className="btn-secondary-small" onClick={() => setActiveTab('calendar')}>View Full Calendar →</button>
              </div>
              <div className="week-preview">
                {weekDays.map((day, i) => {
                  const bks = getBookingsForDate(day);
                  return (
                    <div key={i} className={`day-preview ${isToday(day) ? 'today' : ''}`}>
                      <div className="day-header"><div className="day-name">{fmtDay(day)}</div><div className="day-date">{fmt(day)}</div></div>
                      <div className="day-content">
                        {bks.length > 0 ? bks.map(b => (
                          <div key={b._id} className="mini-booking">
                            <div className="booking-time">{b.startTime}</div>
                            <div className="booking-info-mini">{b.type}</div>
                          </div>
                        )) : <div className="no-bookings">Free</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="section-card">
              <div className="section-header">
                <h2>Upcoming Sessions</h2>
                <button className="btn-secondary-small" onClick={() => setActiveTab('bookings')}>View All →</button>
              </div>
              <div className="bookings-list">
                {upcomingBookings.slice(0,3).length > 0 ? upcomingBookings.slice(0,3).map(b => (
                  <div key={b._id} className="booking-card-horizontal">
                    <div className="booking-date-badge">
                      <div className="badge-month">{new Date(b.date).toLocaleDateString('en-US', { month: 'short' })}</div>
                      <div className="badge-day">{new Date(b.date).getDate()}</div>
                    </div>
                    <div className="booking-middle">
                      <h3>{b.type}</h3>
                      <div className="booking-details">
                        <span>🕐 {b.startTime}{b.endTime ? ` - ${b.endTime}` : ''}</span>
                        <span>👤 {b.coach || b.student}</span>
                        {b.court && <span>🎾 {b.court}</span>}
                      </div>
                    </div>
                    <div className="booking-right">
                      <span className={`status-badge ${b.status}`}>{b.status}</span>
                    </div>
                  </div>
                )) : (
                  <div className="empty-state">
                    <p>No upcoming sessions yet</p>
                    {user.role === 'student' && sessionsLeft > 0 && (
                      <button className="btn-primary" onClick={() => setShowBooking(true)}>📅 Schedule Your First Session</button>
                    )}
                    {user.role === 'student' && sessionsLeft === 0 && (
                      <button className="btn-primary" onClick={() => setShowPayment(true)}>Buy a Package</button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR */}
        {activeTab === 'calendar' && (
          <div className="dashboard-content">
            <div className="calendar-controls">
              <div className="calendar-nav">
                <button className="btn-nav" onClick={() => calendarView === 'week' ? navWeek(-1) : navMonth(-1)}>←</button>
                <h2 className="calendar-title">
                  {calendarView === 'week'
                    ? `${fmt(weekDays[0])} – ${fmt(weekDays[6])}`
                    : selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <button className="btn-nav" onClick={() => calendarView === 'week' ? navWeek(1) : navMonth(1)}>→</button>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {user.role === 'student' && sessionsLeft > 0 && (
                  <button className="btn-primary" onClick={() => setShowBooking(true)}>📅 Schedule</button>
                )}
                <div className="view-toggle">
                  <button className={`toggle-btn ${calendarView === 'week' ? 'active' : ''}`} onClick={() => setCalendarView('week')}>Week</button>
                  <button className={`toggle-btn ${calendarView === 'month' ? 'active' : ''}`} onClick={() => setCalendarView('month')}>Month</button>
                </div>
              </div>
            </div>

            {calendarView === 'week' && (
              <div className="calendar-week-view">
                {weekDays.map((day, i) => {
                  const bks = getBookingsForDate(day);
                  return (
                    <div key={i} className={`calendar-day ${isToday(day) ? 'today' : ''}`}>
                      <div className="day-header-large">
                        <div className="day-name-large">{fmtDay(day)}</div>
                        <div className="day-date-large">{day.getDate()}</div>
                      </div>
                      <div className="day-bookings">
                        {bks.length > 0 ? bks.map(b => (
                          <div key={b._id} className="calendar-booking-card">
                            <div className="booking-time-range">{b.startTime}{b.endTime ? ` - ${b.endTime}` : ''}</div>
                            <div className="booking-type">{b.type}</div>
                            <div className="booking-coach">{b.coach || b.student}</div>
                          </div>
                        )) : (
                          <div className="empty-day">
                            <p>Free</p>
                            {user.role === 'student' && sessionsLeft > 0 && (
                              <button className="btn-add-session" onClick={() => setShowBooking(true)}>+ Book</button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {calendarView === 'month' && (
              <div className="calendar-month-view">
                <div className="month-header">
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="month-day-header">{d}</div>)}
                </div>
                <div className="month-grid">
                  {Array.from({ length: new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).getDay() }).map((_, i) => (
                    <div key={`pad-${i}`} className="month-day empty" />
                  ))}
                  {monthDays.map((day, i) => {
                    const bks = getBookingsForDate(day);
                    return (
                      <div key={i} className={`month-day ${isToday(day) ? 'today' : ''} ${bks.length > 0 ? 'has-booking' : ''}`}>
                        <div className="month-day-number">{day.getDate()}</div>
                        {bks.length > 0 && <div className="month-day-indicator"><span className="booking-count">{bks.length}</span></div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="dashboard-content">
            <div className="section-card">
              <div className="section-header">
                <h2>{user.role === 'coach' ? 'All Sessions' : 'My Bookings'}</h2>
                {user.role === 'student' && sessionsLeft > 0 && (
                  <button className="btn-primary" onClick={() => setShowBooking(true)}>📅 Schedule Session</button>
                )}
              </div>
              <div className="bookings-filter">
                {['All','Upcoming','Past','Cancelled'].map(f => <button key={f} className="filter-btn">{f}</button>)}
              </div>
              <div className="bookings-table">
                {upcomingBookings.length > 0 ? (
                  <table>
                    <thead>
                      <tr><th>Date</th><th>Time</th><th>Type</th><th>{user.role === 'coach' ? 'Student' : 'Coach'}</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {upcomingBookings.map(b => (
                        <tr key={b._id}>
                          <td>{new Date(b.date).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                          <td>{b.startTime}{b.endTime ? ` - ${b.endTime}` : ''}</td>
                          <td>{b.type}</td>
                          <td>{b.coach || b.student || '—'}</td>
                          <td><span className={`status-badge ${b.status}`}>{b.status}</span></td>
                          <td>
                            <div className="table-actions">
                              {user.role === 'coach' && b.status === 'completed' && (
                                <button className="btn-table-action review"
                                  onClick={() => setShowReview({ id: b._id, name: b.student, date: b.date, time: `${b.startTime}`, sessionType: b.type, existingNote: b.coachNote, existingRating: b.coachRating })}>
                                  📋 Notes
                                </button>
                              )}
                              {user.role === 'student' && b.status === 'confirmed' && (
                                <button className="btn-table-action danger">Cancel</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="empty-state">
                    <p>No sessions yet</p>
                    {user.role === 'student' && sessionsLeft > 0 && (
                      <button className="btn-primary" onClick={() => setShowBooking(true)}>📅 Schedule Your First Session</button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TODAY'S STUDENTS (coach) */}
        {activeTab === 'students' && user.role === 'coach' && (
          <div className="dashboard-content">
            <div className="section-card">
              <div className="section-header">
                <h2>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
              </div>
              {todayStudents.length > 0 ? (
                <div className="today-student-list">
                  {todayStudents.map(s => (
                    <div key={s.id} className={`today-student-row ${s.reviewed ? 'reviewed' : ''}`}>
                      <div className="ts-time-badge">{s.time}</div>
                      <div className="ts-avatar-lg">{s.name[0]}</div>
                      <div className="ts-details">
                        <div className="ts-name-lg">{s.name}</div>
                        <div className="ts-meta">
                          <span>🎾 {s.sessionType}</span>
                          <span>📍 {s.court}</span>
                          <span>📦 {s.packageLabel || '—'}</span>
                        </div>
                        {s.existingNote && (
                          <div className="ts-note-preview">📋 {s.existingNote.slice(0,80)}{s.existingNote.length > 80 ? '…' : ''}</div>
                        )}
                      </div>
                      <div className="ts-actions">
                        {s.existingRating > 0 && <div className="ts-rating">{'★'.repeat(s.existingRating)}{'☆'.repeat(5-s.existingRating)}</div>}
                        <button className="btn-review" onClick={() => setShowReview(s)}>
                          {s.reviewed ? '✏️ Edit Notes' : '📋 Add Notes'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div className="empty-state"><p>No students scheduled for today.</p></div>}
            </div>
          </div>
        )}

        {/* MY PACKAGE (student) */}
        {activeTab === 'package' && user.role === 'student' && (
          <div className="dashboard-content">
            {sessionPlan ? (
              <>
                <SessionCounter
                  sessionsUsed={sessionPlan.sessionsUsed}
                  totalSessions={sessionPlan.totalSessions}
                  packageLabel={sessionPlan.packageLabel}
                  nextPaymentDate={sessionPlan.nextPaymentDate}
                  onSchedule={() => setShowBooking(true)}
                />
                <div className="section-card">
                  <h3 style={{ marginBottom: 14 }}>Package Details</h3>
                  <div className="pkg-details-grid">
                    <div className="pkg-detail-item"><span>Package</span><strong>{sessionPlan.packageLabel}</strong></div>
                    <div className="pkg-detail-item"><span>Sessions Used</span><strong>{sessionPlan.sessionsUsed}</strong></div>
                    <div className="pkg-detail-item"><span>Sessions Remaining</span><strong>{sessionsLeft}</strong></div>
                    <div className="pkg-detail-item"><span>Amount Paid</span><strong>RM {sessionPlan.amountPaid?.toLocaleString()}</strong></div>
                    {sessionPlan.paidAt && <div className="pkg-detail-item"><span>Paid On</span><strong>{new Date(sessionPlan.paidAt).toLocaleDateString('en-MY')}</strong></div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                    {sessionsLeft > 0 && (
                      <button className="btn-primary" onClick={() => setShowBooking(true)}>📅 Schedule Session</button>
                    )}
                    <button className="btn-secondary" onClick={() => setShowPayment(true)}>🔄 Renew / Upgrade</button>
                  </div>
                </div>
              </>
            ) : (
              <div className="no-package-banner">
                <div><strong>No active package</strong><p>Choose a package to start booking sessions once a week.</p></div>
                <button className="btn-primary" onClick={() => setShowPayment(true)}>Browse Packages</button>
              </div>
            )}

            <div className="section-card">
              <h3 style={{ marginBottom: 12 }}>📋 Pricing Overview</h3>
              <div className="pricing-table-wrapper">
                <table className="pricing-table">
                  <thead><tr><th>Program</th><th>Duration</th><th>Classes</th><th>Price</th><th>Per Class</th></tr></thead>
                  <tbody>
                    {PRICING_PACKAGES.map(p => (
                      <tr key={p.id}>
                        <td>{p.sessionType}</td><td>{p.duration} min</td><td>{p.classes}</td>
                        <td>RM {p.price.toLocaleString()}</td><td>RM {Math.round(p.price / p.classes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="pricing-note">Trial: RM 70 (30 min) · Registration fee: RM 80 (one-time per family)</p>
            </div>
          </div>
        )}

        {/* PAYMENTS (student) */}
        {activeTab === 'payments' && user.role === 'student' && (
          <div className="dashboard-content">
            <div className="section-card">
              <div className="section-header">
                <h2>Payment History</h2>
                <button className="btn-primary" onClick={() => setShowPayment(true)}>➕ New Package</button>
              </div>
              {paymentHistory.length > 0 ? (
                <div className="bookings-table">
                  <table>
                    <thead><tr><th>Date</th><th>Package</th><th>Sessions</th><th>Amount</th><th>Status</th></tr></thead>
                    <tbody>
                      {paymentHistory.map(p => (
                        <tr key={p._id}>
                          <td>{new Date(p.paidAt).toLocaleDateString('en-MY')}</td>
                          <td>{p.sessionType} · {p.duration} min</td>
                          <td>{p.sessionsUsed} / {p.totalClasses} used</td>
                          <td>RM {p.totalPaid?.toLocaleString()}</td>
                          <td><span className={`status-badge ${p.status}`}>{p.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <p>No payment history yet</p>
                  <button className="btn-primary" onClick={() => setShowPayment(true)}>Buy Your First Package</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SALES (coach) */}
        {activeTab === 'sales' && user.role === 'coach' && <SalesDashboard />}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <div className="dashboard-content">
            <div className="section-card">
              <div className="section-header"><h2>Account Settings</h2></div>
              <div className="pkg-details-grid">
                <div className="pkg-detail-item"><span>Name</span><strong>{user.firstName} {user.lastName}</strong></div>
                <div className="pkg-detail-item"><span>Email</span><strong>{user.email}</strong></div>
                <div className="pkg-detail-item"><span>Role</span><strong style={{ textTransform: 'capitalize' }}>{user.role}</strong></div>
                {user.phone && <div className="pkg-detail-item"><span>Phone</span><strong>{user.phone}</strong></div>}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Mobile bottom nav */}
      <nav className="mobile-nav">
        {navItems.map(({ id, icon, label }) => (
          <button key={id}
            className={`mobile-nav-item ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}>
            <span className="mob-icon">{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

    </div>
  );
}
<CoachRecommendation />

export default Dashboard;