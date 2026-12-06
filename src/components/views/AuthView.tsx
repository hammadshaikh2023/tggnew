import React, { useState } from 'react';
import {
  School,
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Users2,
} from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { authService } from '../../services/auth/authService';
import { SEED_USERS } from '../../db/seeds';
import { RoleType } from '../../types/auth';

interface AuthViewProps {
  onSuccess: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('admin@thegreatgarden.edu');
  const [password, setPassword] = useState('SuperAdmin!2026');
  const [is2FAVisible, setIs2FAVisible] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    if (is2FAVisible) {
      const res = await authService.verifyTwoFactor(email, otpCode);
      setIsLoading(false);
      if (res.success) {
        onSuccess();
      } else {
        setErrorMsg(res.error || 'Invalid 2FA token');
      }
      return;
    }

    const res = await authService.loginWithCredentials(email, password);
    setIsLoading(false);

    if (res.requires2FA) {
      setIs2FAVisible(true);
      setErrorMsg(null);
      return;
    }

    if (res.success) {
      onSuccess();
    } else {
      setErrorMsg(res.error || 'Authentication failed');
    }
  };

  const handleSelectSeedUser = (seedEmail: string, seedPass: string) => {
    setEmail(seedEmail);
    setPassword(seedPass);
    setIs2FAVisible(false);
    setErrorMsg(null);
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    await authService.loginWithGoogle();
    setIsLoading(false);
    onSuccess();
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const res = await authService.requestPasswordReset(email);
    setIsLoading(false);
    setResetSuccess(res.message);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle Background Glows */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl z-10">
        {/* Left Side: Brand & Education Vision */}
        <div className="flex flex-col justify-between space-y-6 text-white p-4">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                <School className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg leading-tight">The Great Garden</h3>
                <p className="text-xs text-emerald-400 font-semibold tracking-wider uppercase">School OS Enterprise</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Secure multi-campus management operating system with real-time biometric roll calls, zero-trust RBAC scoping, and immutable financial ledgers.
            </p>

            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
                <span>Quick Seed Roles</span>
                <span className="text-emerald-400 font-mono">DEV ONLY</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {[
                  { role: 'Super Admin', email: 'admin@thegreatgarden.edu', pass: 'SuperAdmin!2026' },
                  { role: 'School Admin', email: 'director@thegreatgarden.edu', pass: 'Director!2026' },
                  { role: 'Principal', email: 'principal@thegreatgarden.edu', pass: 'Principal!2026' },
                  { role: 'Teacher', email: 'sarah.jenkins@thegreatgarden.edu', pass: 'Teacher!2026' },
                  { role: 'Parent', email: 'robert.lawrence@gmail.com', pass: 'Parent!2026' },
                  { role: 'Student', email: 'lucas.lawrence@student.tgg.edu', pass: 'Student!2026' },
                ].map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleSelectSeedUser(item.email, item.pass)}
                    className="p-2 text-left rounded-lg bg-slate-800/80 hover:bg-emerald-950/60 hover:border-emerald-700 border border-slate-700/60 transition-all text-[11px] group cursor-pointer"
                  >
                    <span className="font-semibold text-slate-200 group-hover:text-emerald-300 block">
                      {item.role}
                    </span>
                    <span className="text-[9px] text-slate-400 truncate block font-mono">
                      {item.email}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Encrypted with SHA-256 / JWT token validation</span>
          </div>
        </div>

        {/* Right Side: Authentication Form */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 flex flex-col justify-center space-y-4 shadow-xl">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isForgotPassword ? 'Reset Password' : is2FAVisible ? 'Two-Factor Authentication' : 'Account Sign In'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isForgotPassword
                ? 'Enter your institutional email to receive recovery instructions.'
                : is2FAVisible
                ? 'Enter the 6-digit code from your authenticator app.'
                : 'Authenticate securely to access your assigned school workspace.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resetSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{resetSuccess}</span>
            </div>
          )}

          {isForgotPassword ? (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <Input
                label="Registered Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
              />
              <Button type="submit" variant="primary" size="md" className="w-full" isLoading={isLoading}>
                Send Password Reset Link
              </Button>
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setResetSuccess(null);
                }}
                className="text-xs text-center w-full text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          ) : is2FAVisible ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="6-Digit 2FA Token"
                placeholder="123456"
                maxLength={6}
                autoFocus
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                leftIcon={<KeyRound className="w-4 h-4 text-emerald-600" />}
              />
              <Button type="submit" variant="primary" size="md" className="w-full" isLoading={isLoading}>
                Verify & Continue
              </Button>
              <button
                type="button"
                onClick={() => setIs2FAVisible(false)}
                className="text-xs text-center w-full text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel 2FA
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <Input
                label="Institutional Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
              />

              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
              />

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-1.5 text-slate-600 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded text-emerald-600" />
                  <span>Remember session</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(true)}
                  className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign In to School OS
              </Button>

              <div className="relative my-3 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <span className="relative bg-white px-2 text-[10px] uppercase font-bold text-slate-400">
                  Or Single Sign-On
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleGoogleSignIn}
                className="w-full border-slate-300 hover:bg-slate-50"
              >
                Sign in with Google Workspace
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
