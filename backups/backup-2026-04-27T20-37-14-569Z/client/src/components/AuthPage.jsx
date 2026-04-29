import React, { useState } from 'react';
import { signInWithGoogle } from '../firebase';
import { LogIn, UserPlus, Zap, ArrowRight, ShieldCheck } from 'lucide-react';
import './AuthPage.css';

export default function AuthPage({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const user = await signInWithGoogle();
      onLogin(user);
    } catch (err) {
      setError('Authentication failed. Please try again.');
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

        <div className="auth-form">
          <div className="auth-input-group">
            <label>Email Address</label>
            <input type="email" placeholder="name@company.com" />
          </div>
          <div className="auth-input-group">
            <label>Password</label>
            <input type="password" placeholder="••••••••" />
          </div>

          <button className="auth-submit-btn">
            {isLogin ? 'Sign In' : 'Sign Up'}
            <ArrowRight size={18} />
          </button>

          <div className="auth-divider">
            <span>OR CONTINUE WITH</span>
          </div>

          <div className="auth-social-btns">
            <button className="auth-social-btn google" onClick={handleGoogleLogin} disabled={loading}>
              <img src="https://www.svgrepo.com/show/353817/google-icon.svg" alt="Google" />
              {loading ? 'Connecting...' : 'Login with Google'}
            </button>
            {/* <button className="auth-social-btn github">
              Other Options (Coming Soon)
            </button> */}
          </div>
        </div>

        <div className="auth-footer">
          <p>
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button onClick={() => setIsLogin(!isLogin)}>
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
