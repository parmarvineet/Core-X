import React, { useState, useEffect } from 'react';
import { signInWithGoogle, signUpWithEmail, loginWithEmail, sendPasswordReset } from '../firebase';
import { LogIn, UserPlus, Zap, ArrowRight, ShieldCheck, Mail, Lock, Loader2, CheckCircle2, Circle } from 'lucide-react';
import './AuthPage.css';

export default function AuthPage({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const [passwordMetrics, setPasswordMetrics] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  });

  useEffect(() => {
    setPasswordMetrics({
      length: password.length >= 6,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    });
  }, [password]);

  const strengthCount = Object.values(passwordMetrics).filter(Boolean).length;
  const isPasswordValid = strengthCount === 5;

  const getStrengthColor = () => {
    if (strengthCount <= 2) return '#ef4444'; // Red
    if (strengthCount <= 4) return '#f59e0b'; // Orange
    return '#22c55e'; // Green
  };

  const handleGoogleLogin = async () => {
    console.log("Google Login Clicked");
    setLoading(true);
    setError('');
    try {
      const user = await signInWithGoogle();
      console.log("Google Login Success:", user.email);
      onLogin(user);
    } catch (err) {
      console.error("Google Login Error:", err);
      setError('Google authentication failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    console.log("Email Auth Clicked", { isLogin, email });

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    if (!isLogin && strengthCount < 5) {
      setError('Please meet all password requirements.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      let user;
      if (isLogin) {
        console.log("Attempting Login...");
        user = await loginWithEmail(email, password);
      } else {
        console.log("Attempting Signup...");
        user = await signUpWithEmail(email, password);
      }
      console.log("Email Auth Success:", user.email);
      onLogin(user);
    } catch (err) {
      console.error("Email Auth Error:", err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Invalid email or password.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('This email is already registered.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters.');
      } else {
        setError('Auth Error: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Please enter your email address first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await sendPasswordReset(email);
      setResetSent(true);
      setError('');
    } catch (err) {
      setError('Could not send reset email. Verify your email address.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-visuals">
        <div className="auth-glow-1" />
        <div className="auth-glow-2" />
      </div>

      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Zap size={32} fill="#8b5cf6" color="#8b5cf6" />
            <span>Corex AI</span>
          </div>
          <h1 style={{ fontFamily: 'Inter' }}>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
          <p style={{ fontFamily: 'Inter' }}>{isLogin ? 'Sign in to continue your journey with Corex' : 'Join thousands of developers using Corex AI'}</p>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {resetSent && <div className="auth-error" style={{ background: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgba(34, 197, 94, 0.2)', color: '#4ade80' }}>Password reset email sent!</div>}

        <form className="auth-form" onSubmit={handleEmailAuth} noValidate>
          <div className="auth-input-group">
            <label htmlFor="email">Email Address</label>
            <div style={{ position: 'relative' }}>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="auth-input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="password">Password</label>
              {isLogin && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  style={{ background: 'none', border: 'none', color: '#8b5cf6', fontSize: '12px', cursor: 'pointer', marginBottom: '8px' }}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {!isLogin && password.length > 0 && (
              <div className="password-metrics">
                <div className="strength-meter">
                  <div
                    className="strength-bar"
                    style={{
                      width: `${(strengthCount / 5) * 100}%`,
                      backgroundColor: getStrengthColor()
                    }}
                  />
                </div>
                <div className="requirements-grid">
                  <div className={`requirement-item ${passwordMetrics.length ? 'met' : ''}`}>
                    {passwordMetrics.length ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                    6+ Characters
                  </div>
                  <div className={`requirement-item ${passwordMetrics.uppercase ? 'met' : ''}`}>
                    {passwordMetrics.uppercase ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                    Uppercase (A)
                  </div>
                  <div className={`requirement-item ${passwordMetrics.lowercase ? 'met' : ''}`}>
                    {passwordMetrics.lowercase ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                    Lowercase (a)
                  </div>
                  <div className={`requirement-item ${passwordMetrics.number ? 'met' : ''}`}>
                    {passwordMetrics.number ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                    Number (1)
                  </div>
                  <div className={`requirement-item ${passwordMetrics.special ? 'met' : ''}`}>
                    {passwordMetrics.special ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                    Symbol (@)
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            className="auth-submit-btn"
            type="submit"
            disabled={loading || (!isLogin && strengthCount < 5)}
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : (isLogin ? 'Sign In' : 'Sign Up')}
            {!loading && <ArrowRight size={18} />}
          </button>

          <div className="auth-divider">
            <span>OR CONTINUE WITH</span>
          </div>

          <div className="auth-social-btns">
            <button type="button" className="auth-social-btn google" onClick={handleGoogleLogin} disabled={loading}>
              <img src="https://www.svgrepo.com/show/353817/google-icon.svg" alt="Google" />
              {loading ? 'Connecting...' : 'Login with Google'}
            </button>
          </div>
        </form>

        <div className="auth-footer">
          <p>
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); setResetSent(false); }}>
              {isLogin ? 'Create one now' : 'Sign in here'}
            </button>
          </p>
        </div>

        <div className="auth-trust">
          <ShieldCheck size={14} />
          <span>Secure, encrypted authentication powered by Firebase</span>
        </div>
      </div>
    </div>
  );
}
