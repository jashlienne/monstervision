import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { useAuth } from '../context/AuthContext';
import './PaymentPage.css';

// Load Stripe — use your publishable key from .env
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

// ─── Pricing Data (mirrors backend) ───────────────────────────────────────────
const PRICING = {
  trial: { id: 'trial', label: 'Trial Session', sessionType: 'Trial', duration: 30, classes: 1, price: 70 },
  packages: [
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
  ],
};
const REGISTRATION_FEE = 80;
const ALL_PACKAGES = [PRICING.trial, ...PRICING.packages];
const SESSION_TYPES = ['All', 'Trial', 'Group', 'Private', 'Semi-Private'];

// ─── Stripe Card Form ─────────────────────────────────────────────────────────
function CheckoutForm({ pkg, isNewStudent, promoDiscount, onSuccess, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const { user } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [cardError, setCardError] = useState('');
  const [cardComplete, setCardComplete] = useState({ number: false, expiry: false, cvc: false });

  const regFee    = isNewStudent ? REGISTRATION_FEE : 0;
  const subtotal  = pkg.price;
  const discount  = Math.round(subtotal * promoDiscount);
  const total     = subtotal + regFee - discount;
  const totalCents = total * 100;

  const CARD_STYLE = {
    style: {
      base: {
        fontSize: '14px',
        fontFamily: "'Inter', sans-serif",
        color: '#0f172a',
        '::placeholder': { color: '#94a3b8' },
      },
      invalid: { color: '#ef4444' },
    },
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    setCardError('');

    try {
      const token = localStorage.getItem('token');

      // 1. Create PaymentIntent on backend
      const intentRes = await fetch(`${process.env.REACT_APP_API_URL}/api/payments/create-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          packageId:    pkg.id,
          isNewStudent,
          promoDiscount,
          amountCents:  totalCents,
        }),
      });

      if (!intentRes.ok) {
        const err = await intentRes.json();
        throw new Error(err.message || 'Failed to create payment intent');
      }

      const { clientSecret } = await intentRes.json();

      // 2. Confirm card payment with Stripe
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardNumberElement),
          billing_details: {
            name: `${user.firstName} ${user.lastName}`,
            email: user.email,
          },
        },
      });

      if (error) {
        setCardError(error.message);
        setProcessing(false);
        return;
      }

      if (paymentIntent.status === 'succeeded') {
        // 3. Confirm booking on backend
        const confirmRes = await fetch(`${process.env.REACT_APP_API_URL}/api/payments/confirm`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            packageId:       pkg.id,
            isNewStudent,
          }),
        });

        if (!confirmRes.ok) throw new Error('Payment succeeded but booking confirmation failed');

        const data = await confirmRes.json();
        onSuccess({ paymentIntent, booking: data.booking, total, pkg });
      }
    } catch (err) {
      setCardError(err.message);
      onError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const allComplete = cardComplete.number && cardComplete.expiry && cardComplete.cvc;

  return (
    <form onSubmit={handleSubmit} className="checkout-form">
      {/* Order summary */}
      <div className="order-summary-box">
        <div className="os-row">
          <span>{pkg.sessionType} · {pkg.duration} min · {pkg.classes} {pkg.classes === 1 ? 'class' : 'classes'}</span>
          <span>RM {pkg.price.toLocaleString()}</span>
        </div>
        {isNewStudent && (
          <div className="os-row">
            <span>Registration fee <small>(one-time)</small></span>
            <span>RM {REGISTRATION_FEE}</span>
          </div>
        )}
        {discount > 0 && (
          <div className="os-row discount">
            <span>Promo discount</span>
            <span>−RM {discount}</span>
          </div>
        )}
        <div className="os-total">
          <span>Total</span>
          <strong>RM {total.toLocaleString()}</strong>
        </div>
      </div>

      {/* Card fields */}
      <div className="card-fields">
        <label className="field-label">Card Number</label>
        <div className="stripe-field">
          <CardNumberElement
            options={CARD_STYLE}
            onChange={e => setCardComplete(p => ({ ...p, number: e.complete }))}
          />
        </div>

        <div className="card-row-fields">
          <div className="field-half">
            <label className="field-label">Expiry</label>
            <div className="stripe-field">
              <CardExpiryElement
                options={CARD_STYLE}
                onChange={e => setCardComplete(p => ({ ...p, expiry: e.complete }))}
              />
            </div>
          </div>
          <div className="field-half">
            <label className="field-label">CVC</label>
            <div className="stripe-field">
              <CardCvcElement
                options={CARD_STYLE}
                onChange={e => setCardComplete(p => ({ ...p, cvc: e.complete }))}
              />
            </div>
          </div>
        </div>
      </div>

      {cardError && (
        <div className="card-error">
          <span>⚠️</span> {cardError}
        </div>
      )}

      <button
        type="submit"
        className="btn-pay-now"
        disabled={!stripe || processing || !allComplete}
      >
        {processing ? (
          <>
            <span className="pay-spinner" />
            Processing…
          </>
        ) : (
          <>
            🔒 Pay RM {total.toLocaleString()}
          </>
        )}
      </button>

      <p className="stripe-secure">Secured by Stripe · 256-bit SSL encryption</p>
    </form>
  );
}

// ─── Main Payment Page ────────────────────────────────────────────────────────
export default function PaymentPage() {
  const navigate   = useNavigate();
  const location   = useLocation();
  const { user }   = useAuth();

  // Step: 'select' | 'checkout' | 'success'
  const [step,          setStep]          = useState('select');
  const [selectedPkg,   setSelectedPkg]   = useState(null);
  const [filterType,    setFilterType]    = useState('All');
  const [promoCode,     setPromoCode]     = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoMsg,      setPromoMsg]      = useState('');
  const [isNewStudent,  setIsNewStudent]  = useState(false);
  const [successData,   setSuccessData]   = useState(null);
  const [payError,      setPayError]      = useState('');

  // Check if student already has a package
  useEffect(() => {
    const checkStudent = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${process.env.REACT_APP_API_URL}/api/payments/student-status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setIsNewStudent(!data.hasPackage);
        }
      } catch {
        setIsNewStudent(false);
      }
    };
    if (user) checkStudent();
  }, [user]);

  // Pre-select package if navigated from dashboard with state
  useEffect(() => {
    if (location.state?.packageId) {
      const pkg = ALL_PACKAGES.find(p => p.id === location.state.packageId);
      if (pkg) { setSelectedPkg(pkg); setStep('checkout'); }
    }
  }, [location.state]);

  const applyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (code === 'MONSTER10') {
      setPromoDiscount(0.10);
      setPromoMsg('✓ 10% discount applied!');
    } else if (code === 'WELCOME20') {
      setPromoDiscount(0.20);
      setPromoMsg('✓ 20% welcome discount applied!');
    } else {
      setPromoDiscount(0);
      setPromoMsg('✗ Invalid promo code');
    }
  };

  const filtered = filterType === 'All'
    ? ALL_PACKAGES
    : ALL_PACKAGES.filter(p => p.sessionType === filterType);

  if (!user) return null;

  return (
    <div className="payment-page">
      {/* Header */}
      <header className="pay-header">
        <button className="pay-back" onClick={() => step === 'checkout' ? setStep('select') : navigate('/dashboard')}>
          ← {step === 'checkout' ? 'Back to Packages' : 'Back to Dashboard'}
        </button>
        <div className="pay-logo">
          <span>🎾</span>
          <span>MonsterVision</span>
        </div>
        <div className="pay-header-right">
          <span className="pay-user">{user.firstName} {user.lastName}</span>
        </div>
      </header>

      {/* Step progress */}
      <div className="pay-steps">
        <div className={`pay-step ${step !== 'select' ? 'done' : 'active'}`}>
          <div className="pay-step-num">{step !== 'select' ? '✓' : '1'}</div>
          <span>Choose Package</span>
        </div>
        <div className="pay-step-line" />
        <div className={`pay-step ${step === 'checkout' ? 'active' : step === 'success' ? 'done' : ''}`}>
          <div className="pay-step-num">{step === 'success' ? '✓' : '2'}</div>
          <span>Payment</span>
        </div>
        <div className="pay-step-line" />
        <div className={`pay-step ${step === 'success' ? 'active' : ''}`}>
          <div className="pay-step-num">3</div>
          <span>Confirmed</span>
        </div>
      </div>

      <div className="pay-body">

        {/* ── STEP 1: Select Package ── */}
        {step === 'select' && (
          <div className="pay-select">
            <div className="pay-select-header">
              <h1>Choose Your Package</h1>
              <p>Sessions are scheduled once a week. You can switch packages anytime on renewal.</p>
            </div>

            {isNewStudent && (
              <div className="reg-fee-banner">
                <span>🎉</span>
                <div>
                  <strong>Welcome to Monster Tennis Academy!</strong>
                  <p>A one-time registration fee of <strong>RM 80</strong> will be added to your first purchase.</p>
                </div>
              </div>
            )}

            {/* Promo code */}
            <div className="promo-section">
              <div className="promo-row">
                <input
                  className="promo-input"
                  placeholder="Have a promo code?"
                  value={promoCode}
                  onChange={e => { setPromoCode(e.target.value); setPromoMsg(''); }}
                  onKeyDown={e => e.key === 'Enter' && applyPromo()}
                />
                <button className="promo-btn" onClick={applyPromo}>Apply</button>
              </div>
              {promoMsg && (
                <p className={`promo-msg ${promoDiscount > 0 ? 'success' : 'error'}`}>{promoMsg}</p>
              )}
            </div>

            {/* Filter tabs */}
            <div className="type-filter">
              {SESSION_TYPES.map(t => (
                <button
                  key={t}
                  className={`type-pill ${filterType === t ? 'active' : ''}`}
                  onClick={() => setFilterType(t)}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Package grid */}
            <div className="pkg-grid">
              {filtered.map(pkg => {
                const regFee   = isNewStudent ? REGISTRATION_FEE : 0;
                const discount = Math.round(pkg.price * promoDiscount);
                const total    = pkg.price + regFee - discount;
                const isSelected = selectedPkg?.id === pkg.id;

                return (
                  <div
                    key={pkg.id}
                    className={`pkg-tile ${isSelected ? 'selected' : ''} ${pkg.id === 'trial' ? 'trial' : ''}`}
                    onClick={() => setSelectedPkg(isSelected ? null : pkg)}
                  >
                    {pkg.id === 'trial' && <div className="tile-badge">TRY FIRST</div>}
                    {promoDiscount > 0 && <div className="tile-discount-badge">−{Math.round(promoDiscount * 100)}%</div>}
                    {isSelected && <div className="tile-check">✓</div>}

                    <div className="tile-type">{pkg.sessionType}</div>
                    <div className="tile-duration">{pkg.duration} min</div>
                    <div className="tile-classes">
                      {pkg.classes} {pkg.classes === 1 ? 'class' : 'classes'}
                    </div>
                    <div className="tile-price">
                      {promoDiscount > 0 && (
                        <span className="tile-price-original">RM {pkg.price.toLocaleString()}</span>
                      )}
                      <span className="tile-price-main">RM {(pkg.price - discount).toLocaleString()}</span>
                    </div>
                    {pkg.classes > 1 && (
                      <div className="tile-per-class">
                        RM {Math.round((pkg.price - discount) / pkg.classes)} / class
                      </div>
                    )}
                    {isNewStudent && (
                      <div className="tile-total">Total: RM {total.toLocaleString()} <small>(incl. reg)</small></div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pay-select-footer">
              <div className="footer-note">
                📅 Sessions are scheduled once per week &nbsp;·&nbsp;
                🔄 Packages can be renewed or upgraded &nbsp;·&nbsp;
                ❌ Cancel anytime before session
              </div>
              <button
                className="btn-continue"
                disabled={!selectedPkg}
                onClick={() => setStep('checkout')}
              >
                Continue to Payment →
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Checkout ── */}
        {step === 'checkout' && selectedPkg && (
          <div className="pay-checkout">
            <div className="checkout-left">
              <div className="checkout-pkg-summary">
                <h2>Order Summary</h2>
                <div className="summary-pkg-card">
                  <div className="spk-type">{selectedPkg.sessionType}</div>
                  <div className="spk-detail">{selectedPkg.duration} min · {selectedPkg.classes} {selectedPkg.classes === 1 ? 'class' : 'classes'}</div>
                  <div className="spk-schedule">📅 Once a week</div>
                  <div className="spk-divider" />
                  <div className="spk-row"><span>Package price</span><span>RM {selectedPkg.price.toLocaleString()}</span></div>
                  {isNewStudent && <div className="spk-row"><span>Registration (one-time)</span><span>RM {REGISTRATION_FEE}</span></div>}
                  {promoDiscount > 0 && (
                    <div className="spk-row discount">
                      <span>Promo ({Math.round(promoDiscount * 100)}% off)</span>
                      <span>−RM {Math.round(selectedPkg.price * promoDiscount)}</span>
                    </div>
                  )}
                  <div className="spk-total">
                    <span>Total due today</span>
                    <strong>RM {(selectedPkg.price + (isNewStudent ? REGISTRATION_FEE : 0) - Math.round(selectedPkg.price * promoDiscount)).toLocaleString()}</strong>
                  </div>
                </div>

                <div className="checkout-trust">
                  <div className="trust-item"><span>🔒</span><span>Secured by Stripe</span></div>
                  <div className="trust-item"><span>💳</span><span>Visa, Mastercard, Amex</span></div>
                  <div className="trust-item"><span>🔄</span><span>Cancel before next session</span></div>
                </div>
              </div>
            </div>

            <div className="checkout-right">
              <h2>Payment Details</h2>
              <p className="checkout-subtitle">Enter your card information below.</p>

              {payError && (
                <div className="pay-error-banner">⚠️ {payError}</div>
              )}

              <Elements stripe={stripePromise}>
                <CheckoutForm
                  pkg={selectedPkg}
                  isNewStudent={isNewStudent}
                  promoDiscount={promoDiscount}
                  onSuccess={(data) => { setSuccessData(data); setStep('success'); }}
                  onError={(msg) => setPayError(msg)}
                />
              </Elements>
            </div>
          </div>
        )}

        {/* ── STEP 3: Success ── */}
        {step === 'success' && successData && (
          <div className="pay-success">
            <div className="success-card">
              <div className="success-icon">✅</div>
              <h1>Payment Successful!</h1>
              <p className="success-sub">Your package has been activated. See you on the court!</p>

              <div className="success-details">
                <div className="sd-row">
                  <span>Package</span>
                  <strong>{successData.pkg.sessionType} · {successData.pkg.duration} min</strong>
                </div>
                <div className="sd-row">
                  <span>Sessions</span>
                  <strong>{successData.pkg.classes} {successData.pkg.classes === 1 ? 'class' : 'classes'}</strong>
                </div>
                <div className="sd-row">
                  <span>Amount paid</span>
                  <strong>RM {successData.total.toLocaleString()}</strong>
                </div>
                <div className="sd-row">
                  <span>Payment ID</span>
                  <strong className="pay-id">{successData.paymentIntent.id}</strong>
                </div>
                <div className="sd-row">
                  <span>Status</span>
                  <strong className="status-ok">✓ Confirmed</strong>
                </div>
              </div>

              <div className="success-actions">
                <button className="btn-go-dashboard" onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                </button>
                <button className="btn-book-session" onClick={() => navigate('/booking')}>
                  Schedule My Sessions
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}