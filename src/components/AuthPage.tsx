import { motion } from 'framer-motion';
import { ArrowRight, Building2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { type FormEvent, useState } from 'react';

type AuthMode = 'login' | 'signup';

interface AuthPageProps {
  onAuthenticate: (payload: { name: string; email: string }) => void;
}

const authTransition = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

export default function AuthPage({ onAuthenticate }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('Compliance Lead');
  const [email, setEmail] = useState('lead@enterprise.local');
  const [password, setPassword] = useState('demo123');

  const isSignup = mode === 'signup';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onAuthenticate({
      name: name.trim() || 'Compliance Lead',
      email: email.trim() || 'lead@enterprise.local',
    });
  };

  return (
    <div className="auth-shell">
      <motion.section className="auth-hero" initial="initial" animate="animate" variants={authTransition}>
        <div className="auth-badge">
          <ShieldCheck size={16} />
          Local-first compliance intelligence
        </div>
        <h1>Run regulatory operations like an internal enterprise platform.</h1>
        <p>
          Monitor circulars, review decision recommendations, inspect reports, explore company documents, and work
          with the AI assistant from one secure workspace.
        </p>
        <div className="auth-feature-grid">
          <div className="auth-feature-card">
            <Building2 size={18} />
            <div>
              <strong>Document Vault</strong>
              <span>Browse internal policies, contracts, and product specs directly in-app.</span>
            </div>
          </div>
          <div className="auth-feature-card">
            <ShieldCheck size={18} />
            <div>
              <strong>Regulatory Pipeline</strong>
              <span>Trigger dry scans, full analysis runs, and report generation from the frontend.</span>
            </div>
          </div>
          <div className="auth-feature-card">
            <Lock size={18} />
            <div>
              <strong>Dummy Access Mode</strong>
              <span>This sign-in is frontend-only so you can demo the workflow without backend auth.</span>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section className="auth-panel panel" initial="initial" animate="animate" variants={authTransition}>
        <div className="auth-panel-header">
          <div className="eyebrow">Workspace Access</div>
          <h2>{isSignup ? 'Create enterprise workspace' : 'Sign in to compliance hub'}</h2>
          <p>{isSignup ? 'Set up a demo operator account.' : 'Use the demo credentials or enter any values.'}</p>
        </div>

        <div className="auth-toggle">
          <button
            type="button"
            className={`auth-toggle-button ${!isSignup ? 'active' : ''}`}
            onClick={() => setMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-toggle-button ${isSignup ? 'active' : ''}`}
            onClick={() => setMode('signup')}
          >
            Sign Up
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>Operator name</span>
            <div className="auth-input">
              <User size={16} />
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Compliance Lead" />
            </div>
          </label>

          <label className="auth-field">
            <span>Work email</span>
            <div className="auth-input">
              <Mail size={16} />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="lead@enterprise.local"
              />
            </div>
          </label>

          <label className="auth-field">
            <span>Password</span>
            <div className="auth-input">
              <Lock size={16} />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="demo123"
              />
            </div>
          </label>

          <button type="submit" className="primary-button auth-submit">
            <span>{isSignup ? 'Create Demo Workspace' : 'Enter Workspace'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-footnote">
          Demo mode only. No backend user account is created and no credentials are persisted server-side.
        </div>
      </motion.section>
    </div>
  );
}
