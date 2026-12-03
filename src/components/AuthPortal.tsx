import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  LogIn,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  AUTH_I18N,
  DEMO_LOGIN_PRESETS,
  ROLE_LABELS,
  evaluatePasswordStrength,
  generateSaltDemo,
  hashPasswordDemo,
} from '../authData';
import { useApp } from '../context/AppContext';
import { Badge, Btn, Modal } from './UI';

export const REMEMBERED_ID_KEY = 'emahad_remembered_academy_id';

export const CredentialSlipModal: React.FC = () => {
  const { issuedCredentialSlip, setIssuedCredentialSlip, addToast, lang } = useApp();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!issuedCredentialSlip) return null;

  const copyValue = async (key: string, value: string) => {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, value.length);
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedKey(key);
      addToast(`Copied ${key}`);
      setTimeout(() => setCopiedKey(null), 1800);
    } else {
      addToast(`Copy manually — ${key}: ${value}`);
    }
  };

  const copyAll = () => {
    const lines = [
      `eMahad Account Credentials`,
      `Name: ${issuedCredentialSlip.name}`,
      `Role: ${ROLE_LABELS[issuedCredentialSlip.role][lang]}`,
      ...(issuedCredentialSlip.role === 'teacher' || issuedCredentialSlip.role === 'student'
        ? [`ID: ${issuedCredentialSlip.academyId}`]
        : []),
      `Username: ${issuedCredentialSlip.username}`,
      `Temporary Password: ${issuedCredentialSlip.temporaryPassword}`,
      issuedCredentialSlip.virtualEmail
        ? `Virtual Email: ${issuedCredentialSlip.virtualEmail}`
        : '',
      issuedCredentialSlip.mustChangePassword ? 'Note: Password change required on first login.' : '',
    ]
      .filter(Boolean)
      .join('\n');
    void copyValue('All Credentials', lines);
  };

  return (
    <Modal
      open={!!issuedCredentialSlip}
      onClose={() => setIssuedCredentialSlip(null)}
      title="Credentials Issued"
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-xs">
        <div className="p-3.5 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-brand-700 dark:text-brand-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-extrabold text-sm text-stone-900 dark:text-white">
              {issuedCredentialSlip.name}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="camel">{ROLE_LABELS[issuedCredentialSlip.role][lang]}</Badge>
              {issuedCredentialSlip.mustChangePassword && (
                <Badge variant="gold">First-Login Password Reset Enforced</Badge>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {[
            ...(issuedCredentialSlip.role === 'teacher' || issuedCredentialSlip.role === 'student'
              ? [{ key: 'ID', val: issuedCredentialSlip.academyId, mono: true }]
              : []),
            { key: 'Username', val: issuedCredentialSlip.username, mono: true },
            { key: 'Temporary Password', val: issuedCredentialSlip.temporaryPassword, mono: true, highlight: true },
            ...(issuedCredentialSlip.virtualEmail
              ? [{ key: 'Virtual Email', val: issuedCredentialSlip.virtualEmail, mono: false }]
              : []),
          ].map((row) => (
            <div
              key={row.key}
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                row.highlight
                  ? 'bg-[#F3EBDA] dark:bg-[#BC984E]/20 border-[#BC984E]/60 dark:border-[#BC984E]/50'
                  : 'bg-[#F5F2EB] dark:bg-[#3D3A36] border-[#C3C6BF] dark:border-[#524E49]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">{row.key}</div>
                <div className={`font-bold text-sm break-all select-all text-stone-900 dark:text-white ${row.mono ? 'font-mono' : ''}`}>
                  {row.val}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue(row.key, row.val)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 font-bold hover:border-brand-500 transition shrink-0"
              >
                {copiedKey === row.key ? <Check className="w-3.5 h-3.5 text-brand-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === row.key ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800/80 text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
          Sign in using <strong>ID</strong> or <strong>Username</strong> + Password.
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Btn type="button" size="sm" variant="outline" onClick={copyAll}>
            <Copy className="w-3.5 h-3.5" />
            Copy All Details
          </Btn>
          <Btn type="button" size="sm" onClick={() => setIssuedCredentialSlip(null)}>
            Done
          </Btn>
        </div>
      </div>
    </Modal>
  );
};

export const AuthPortal: React.FC = () => {
  const {
    lang,
    siteConfig,
    accounts,
    setAccounts,
    identityConfig,
    authenticateWithAcademyId,
    pendingPasswordAccountId,
    setPendingPasswordAccountId,
    completeForcedPasswordChange,
    recordSecurityLog,
    setEnrollDrawerOpen,
    addToast,
    connectGoogleCloudSync,
    syncAccountToCloud,
  } = useApp();

  const authT = AUTH_I18N[lang];
  const [mode, setMode] = useState<'sign_in' | 'force_change' | 'forgot_password'>('sign_in');

  // Sign-in form state
  const [identifier, setIdentifier] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_ID_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_ID_KEY));
    } catch {
      return false;
    }
  });
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    tone: 'warning' | 'danger';
  } | null>(null);
  const [demoExpanded, setDemoExpanded] = useState(false);

  // Forced First-Login Password Change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [forceError, setForceError] = useState<string | null>(null);

  // Forgot Password Recovery state
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('');
  const [recoveryStep, setRecoveryStep] = useState<'lookup' | 'verify' | 'reset' | 'done'>('lookup');
  const [recoveryAccountId, setRecoveryAccountId] = useState<string | null>(null);
  const [phoneLast4, setPhoneLast4] = useState('');
  const [recoveryNewPass, setRecoveryNewPass] = useState('');
  const [recoveryConfirmPass, setRecoveryConfirmPass] = useState('');
  const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);
  const [recoveryErr, setRecoveryErr] = useState<string | null>(null);

  useEffect(() => {
    if (pendingPasswordAccountId) {
      setMode('force_change');
      setForceError(null);
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [pendingPasswordAccountId]);

  const pendingAccount = pendingPasswordAccountId
    ? accounts.find((a) => a.id === pendingPasswordAccountId) || null
    : null;

  const recoveryAccount = recoveryAccountId
    ? accounts.find((a) => a.id === recoveryAccountId) || null
    : null;

  const strengthInfo = evaluatePasswordStrength(
    mode === 'force_change' ? newPassword : recoveryNewPass,
    identityConfig.minPasswordLength
  );

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);

    if (!identifier.trim() || !password) {
      setErrorBanner({
        message: 'Please enter both your ID / Username and Password.',
        tone: 'warning',
      });
      return;
    }

    const res = authenticateWithAcademyId(identifier.trim(), password, rememberMe);
    if (!res.ok) {
      setErrorBanner({
        message: res.reason || 'Authentication failed. Check your ID and password.',
        tone: res.lockedMinutes ? 'danger' : 'warning',
      });
      return;
    }

    if (res.requiresPasswordChange) {
      setMode('force_change');
    }
  };

  const handleForcedPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForceError(null);
    if (!pendingAccount) return;

    if (newPassword.length < identityConfig.minPasswordLength) {
      setForceError(`Password must be at least ${identityConfig.minPasswordLength} characters.`);
      return;
    }
    if (strengthInfo.score < 2) {
      setForceError('Please choose a stronger password combining letters and numbers.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForceError('Passwords do not match.');
      return;
    }

    const out = completeForcedPasswordChange(pendingAccount.id, newPassword);
    if (!out.ok) {
      setForceError(out.error || 'Could not update password.');
    }
  };

  const handleLookupRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryErr(null);
    const needle = recoveryIdentifier.trim().toLowerCase();
    if (!needle) {
      setRecoveryErr('Enter your ID or Username.');
      return;
    }
    const found = accounts.find(
      (a) => a.academyId.toLowerCase() === needle || a.username.toLowerCase() === needle
    );
    if (!found) {
      setRecoveryErr('No account matched that ID or Username.');
      return;
    }
    if (found.status === 'Deactivated' || found.status === 'Suspended') {
      setRecoveryErr(`Account ${found.academyId} is currently ${found.status}. Please contact Administration.`);
      return;
    }
    setRecoveryAccountId(found.id);
    setRecoveryStep('verify');
    setPhoneLast4('');
  };

  const handleVerifyPhoneLast4 = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryErr(null);
    if (!recoveryAccount) return;
    const digits = (recoveryAccount.phone || '').replace(/\D/g, '');
    const expectedLast4 = digits.slice(-4);
    if (!expectedLast4 || phoneLast4.trim() !== expectedLast4) {
      setRecoveryErr('The last 4 phone digits did not match our record. You can request an Admin Reset below.');
      return;
    }
    setRecoveryStep('reset');
  };

  const handleRequestAdminResetTicket = () => {
    if (!recoveryAccount) return;
    recordSecurityLog({
      academyId: recoveryAccount.academyId,
      username: recoveryAccount.username,
      actorName: recoveryAccount.name,
      role: recoveryAccount.role,
      eventType: 'PASSWORD_RESET',
      status: 'Warning',
      detail: 'Self-service recovery requested Admin temporary password reset',
    });
    setRecoveryMsg(
      `Reset request logged for ${recoveryAccount.academyId}. An Administrator can now issue a temporary password.`
    );
    setRecoveryStep('done');
    addToast(`Reset request sent to Admin for ${recoveryAccount.academyId}`);
  };

  const handleCompleteRecoveryReset = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryErr(null);
    if (!recoveryAccount) return;
    if (recoveryNewPass.length < identityConfig.minPasswordLength) {
      setRecoveryErr(`Password must be at least ${identityConfig.minPasswordLength} characters.`);
      return;
    }
    if (recoveryNewPass !== recoveryConfirmPass) {
      setRecoveryErr('Passwords do not match.');
      return;
    }
    const newSalt = generateSaltDemo(recoveryAccount.academyId);
    const newHash = hashPasswordDemo(newSalt, recoveryNewPass);
    const recoveredAcc = {
      ...recoveryAccount,
      passwordSalt: newSalt,
      passwordHash: newHash,
      mustChangePassword: false,
      failedAttempts: 0,
      lockedUntil: undefined,
      status:
        recoveryAccount.status === 'Locked' || recoveryAccount.status === 'Pending Activation'
          ? ('Active' as const)
          : recoveryAccount.status,
    };
    setAccounts((prev) =>
      prev.map((a) => (a.id === recoveryAccount.id ? recoveredAcc : a))
    );
    syncAccountToCloud(recoveredAcc, false);
    recordSecurityLog({
      academyId: recoveryAccount.academyId,
      username: recoveryAccount.username,
      actorName: recoveryAccount.name,
      role: recoveryAccount.role,
      eventType: 'PASSWORD_CHANGED',
      status: 'Success',
      detail: 'Password reset via ID + phone verification',
    });
    setRecoveryMsg(`Password updated for ${recoveryAccount.academyId}. You can now sign in.`);
    setRecoveryStep('done');
    setIdentifier(recoveryAccount.academyId);
    setPassword('');
    addToast('Password updated cleanly');
  };

  const renderStrengthMeter = (pwd: string) => {
    const info = evaluatePasswordStrength(pwd, identityConfig.minPasswordLength);
    const barColors = ['bg-[#ECE6D9]', 'bg-[#C8C1B4]', 'bg-[#DFC387]', 'bg-[#BC984E]', 'bg-brand-600'];
    return (
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#66625C] dark:text-[#C3C6BF] font-semibold">Password Strength</span>
          <span className="font-bold text-[#33312E] dark:text-[#ECE6D9]">{pwd ? info.label : '—'}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 h-1.5">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`rounded-full transition-colors ${
                info.score >= step ? barColors[info.score] : 'bg-[#ECE6D9] dark:bg-[#4D4A45]'
              }`}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1 text-[11px] text-[#66625C] dark:text-[#C3C6BF] pt-0.5">
          <div className={info.checks.minLength ? 'text-brand-600 dark:text-[#DFC387] font-semibold' : ''}>
            {info.checks.minLength ? '✓' : '○'} Min {identityConfig.minPasswordLength} chars
          </div>
          <div className={info.checks.hasUpper ? 'text-brand-600 dark:text-[#DFC387] font-semibold' : ''}>
            {info.checks.hasUpper ? '✓' : '○'} Uppercase letter
          </div>
          <div className={info.checks.hasDigit ? 'text-brand-600 dark:text-[#DFC387] font-semibold' : ''}>
            {info.checks.hasDigit ? '✓' : '○'} Number (0–9)
          </div>
          <div className={info.checks.hasSymbol ? 'text-brand-600 dark:text-[#DFC387] font-semibold' : ''}>
            {info.checks.hasSymbol ? '✓' : '○'} Symbol (!@#$...)
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg space-y-4">
        <div className="bg-white dark:bg-[#33312E] rounded-3xl border border-[#C3C6BF] dark:border-[#4D4A45] shadow-xl p-6 sm:p-8 space-y-6">
          {/* Brand Security Header */}
          <div className="text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#ECE6D9] dark:bg-[#BC984E]/20 text-brand-600 dark:text-[#DFC387] flex items-center justify-center mx-auto border border-[#C8C1B4] dark:border-[#BC984E]/40">
              {mode === 'force_change' ? (
                <KeyRound className="w-6 h-6" />
              ) : mode === 'forgot_password' ? (
                <ShieldAlert className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-[#33312E] dark:text-[#ECE6D9]">
              {mode === 'force_change'
                ? authT.firstLoginTitle
                : mode === 'forgot_password'
                ? authT.recoveryTitle
                : `${siteConfig.academyName} — ${authT.portalTitle}`}
            </h1>
            <p className="text-xs text-[#66625C] dark:text-[#C3C6BF] max-w-sm mx-auto leading-relaxed">
              {mode === 'force_change'
                ? authT.firstLoginDesc
                : mode === 'forgot_password'
                ? authT.recoveryDesc
                : authT.portalSubtitle}
            </p>
          </div>

          {/* MODE 1: SIGN IN */}
          {mode === 'sign_in' && (
            <form onSubmit={handleSignInSubmit} className="space-y-4 text-xs">
              {errorBanner && (
                <div
                  role="alert"
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                    errorBanner.tone === 'danger'
                      ? 'bg-[#FDECEC] dark:bg-[#4A2626] border-[#F4C4C4] dark:border-[#6E3838] text-[#B83B3E] dark:text-[#F5B7B7]'
                      : 'bg-[#F3EBDA] dark:bg-[#BC984E]/20 border-[#BC984E]/50 dark:border-[#BC984E]/40 text-[#7D6129] dark:text-[#E7CF9B]'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-relaxed">{errorBanner.message}</span>
                </div>
              )}

              <div>
                <label className="font-bold block mb-1.5 text-stone-700 dark:text-stone-200">
                  {authT.identifierLabel}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm outline-none focus:border-brand-600 font-medium"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-stone-700 dark:text-stone-200">{authT.passwordLabel}</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot_password');
                      setRecoveryStep('lookup');
                      setRecoveryIdentifier(identifier);
                      setRecoveryErr(null);
                      setRecoveryMsg(null);
                    }}
                    className="text-brand-700 dark:text-brand-300 font-bold hover:underline"
                  >
                    {authT.forgotPassword}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pe-11 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm outline-none focus:border-brand-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-500 hover:text-stone-800 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none text-stone-600 dark:text-stone-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-brand-700"
                />
                <span>{authT.rememberMe}</span>
              </label>

              <Btn type="submit" size="lg" className="w-full">
                <LogIn className="w-4 h-4" />
                <span>{authT.signInBtn}</span>
              </Btn>

              <Btn
                type="button"
                variant="outline"
                size="md"
                className="w-full"
                onClick={() => void connectGoogleCloudSync(true)}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Google Sign-In (Firebase Cloud)</span>
              </Btn>

              {identityConfig.allowStudentSelfEnrollment && (
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 text-center space-y-2">
                  <p className="text-[11px] text-stone-500">New student joining {siteConfig.academyName}?</p>
                  <Btn type="button" variant="gold" size="sm" className="w-full" onClick={() => setEnrollDrawerOpen(true)}>
                    <GraduationCap className="w-4 h-4" />
                    <span>Enroll as a New Student</span>
                  </Btn>
                </div>
              )}
            </form>
          )}

          {/* MODE 2: MANDATORY FIRST-LOGIN PASSWORD CHANGE */}
          {mode === 'force_change' && pendingAccount && (
            <form onSubmit={handleForcedPasswordSubmit} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#F3EBDA] dark:bg-[#BC984E]/20 border border-[#BC984E]/50 dark:border-[#BC984E]/40 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[#33312E] dark:text-[#ECE6D9]">{pendingAccount.name}</span>
                  <Badge variant="camel">{pendingAccount.academyId}</Badge>
                </div>
                <div className="text-[11px] text-[#5A5752] dark:text-[#C3C6BF]">
                  Username: <span className="font-mono font-bold">{pendingAccount.username}</span> · Role:{' '}
                  {ROLE_LABELS[pendingAccount.role][lang]}
                </div>
                {pendingAccount.virtualEmail && (
                  <div className="text-[11px] text-[#66625C] dark:text-[#C3C6BF] flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    <span>{pendingAccount.virtualEmail}</span>
                  </div>
                )}
              </div>

              {forceError && (
                <div className="p-3 rounded-xl bg-[#FDECEC] dark:bg-[#4A2626] border border-[#F4C4C4] dark:border-[#6E3838] text-[#B83B3E] dark:text-[#F5B7B7] font-semibold">
                  {forceError}
                </div>
              )}

              <div>
                <label className="font-bold block mb-1.5 text-stone-700 dark:text-stone-200">
                  {authT.newPasswordLabel}
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pe-11 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm outline-none focus:border-brand-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((s) => !s)}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-500"
                    aria-label="Toggle password visibility"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {renderStrengthMeter(newPassword)}
              </div>

              <div>
                <label className="font-bold block mb-1.5 text-stone-700 dark:text-stone-200">
                  {authT.confirmPasswordLabel}
                </label>
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Btn type="submit" size="lg" variant="gold" className="w-full">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{authT.saveNewPasswordBtn}</span>
                </Btn>
                <Btn
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPendingPasswordAccountId(null);
                    setMode('sign_in');
                  }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{authT.backToSignIn}</span>
                </Btn>
              </div>
            </form>
          )}

          {/* MODE 3: FORGOT PASSWORD RECOVERY */}
          {mode === 'forgot_password' && (
            <div className="space-y-4 text-xs">
              {recoveryErr && (
                <div className="p-3 rounded-xl bg-[#FDECEC] dark:bg-[#4A2626] border border-[#F4C4C4] dark:border-[#6E3838] text-[#B83B3E] dark:text-[#F5B7B7] font-semibold">
                  {recoveryErr}
                </div>
              )}

              {recoveryStep === 'lookup' && (
                <form onSubmit={handleLookupRecovery} className="space-y-3">
                  <div>
                    <label className="font-bold block mb-1.5">{authT.identifierLabel}</label>
                    <input
                      required
                      value={recoveryIdentifier}
                      onChange={(e) => setRecoveryIdentifier(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                    />
                  </div>
                  <Btn type="submit" size="lg" className="w-full">
                    Continue Recovery
                  </Btn>
                </form>
              )}

              {recoveryStep === 'verify' && recoveryAccount && (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-1">
                    <div className="font-bold text-stone-900 dark:text-white flex items-center justify-between">
                      <span>{recoveryAccount.name}</span>
                      <Badge variant="camel">{recoveryAccount.academyId}</Badge>
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Registered Phone Hint:{' '}
                      <span className="font-mono font-bold">
                        {recoveryAccount.phone
                          ? `•••• ${recoveryAccount.phone.replace(/\D/g, '').slice(-4) || '****'}`
                          : 'No phone on file — request Admin reset'}
                      </span>
                    </div>
                  </div>

                  {recoveryAccount.phone && (
                    <form onSubmit={handleVerifyPhoneLast4} className="space-y-2.5">
                      <div>
                        <label className="font-bold block mb-1">{authT.phoneLast4Label}</label>
                        <input
                          maxLength={4}
                          value={phoneLast4}
                          onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm font-mono tracking-widest"
                        />
                      </div>
                      <Btn type="submit" className="w-full">
                        {authT.verifyRecoverBtn}
                      </Btn>
                    </form>
                  )}

                  <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
                    <Btn type="button" variant="outline" className="w-full" onClick={handleRequestAdminResetTicket}>
                      {authT.requestAdminResetBtn}
                    </Btn>
                  </div>
                </div>
              )}

              {recoveryStep === 'reset' && recoveryAccount && (
                <form onSubmit={handleCompleteRecoveryReset} className="space-y-3">
                  <div>
                    <label className="font-bold block mb-1">{authT.newPasswordLabel}</label>
                    <input
                      type="password"
                      required
                      value={recoveryNewPass}
                      onChange={(e) => setRecoveryNewPass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                    />
                    {renderStrengthMeter(recoveryNewPass)}
                  </div>
                  <div>
                    <label className="font-bold block mb-1">{authT.confirmPasswordLabel}</label>
                    <input
                      type="password"
                      required
                      value={recoveryConfirmPass}
                      onChange={(e) => setRecoveryConfirmPass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
                    />
                  </div>
                  <Btn type="submit" variant="gold" size="lg" className="w-full">
                    Save New Password
                  </Btn>
                </form>
              )}

              {recoveryStep === 'done' && (
                <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 space-y-2 text-center">
                  <CheckCircle2 className="w-7 h-7 text-brand-700 dark:text-brand-300 mx-auto" />
                  <p className="font-semibold text-stone-800 dark:text-stone-100 leading-relaxed">{recoveryMsg}</p>
                </div>
              )}

              <Btn
                type="button"
                size="sm"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setMode('sign_in');
                  setErrorBanner(null);
                }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{authT.backToSignIn}</span>
              </Btn>
            </div>
          )}
        </div>

        {/* Collapsible Demo Accounts Card for Quick Interactive Evaluation */}
        {mode === 'sign_in' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setDemoExpanded((d) => !d)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 transition"
            >
              <span className="inline-flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-brand-700 dark:text-brand-300" />
                <span>{authT.demoQuickTitle}</span>
              </span>
              {demoExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {demoExpanded && (
              <div className="p-3 pt-0 space-y-2 border-t border-stone-100 dark:border-stone-800">
                <div className="grid sm:grid-cols-2 gap-2 pt-2">
                  {DEMO_LOGIN_PRESETS.map((preset) => (
                    <button
                      key={preset.academyId}
                      type="button"
                      onClick={() => {
                        setIdentifier(preset.academyId);
                        setPassword(preset.demoPass);
                        setErrorBanner(null);
                      }}
                      className="p-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/60 hover:border-brand-600 text-start transition space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono font-bold text-brand-700 dark:text-brand-300 tabular-nums">
                          {preset.academyId}
                        </span>
                        <Badge variant="neutral">{ROLE_LABELS[preset.role][lang]}</Badge>
                      </div>
                      <div className="text-[11px] font-semibold text-stone-800 dark:text-stone-200 truncate">
                        User: {preset.username}
                      </div>
                      <div className="text-[10px] text-stone-500 line-clamp-1">{preset.note}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
