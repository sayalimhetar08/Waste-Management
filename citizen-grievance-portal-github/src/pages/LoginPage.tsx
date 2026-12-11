import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Phone,
  Mail,
  Lock,
  ShieldCheck,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ClipboardList,
  Camera,
  BarChart3,
  ChevronRight,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { authService, UserProfile } from '../services/authService';
import { complaintsService } from '../services/complaintsService';
import { isFirebaseConfigured } from '../services/firebase';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { GooglePreviewModal } from '../components/GooglePreviewModal';
import { ClayCard } from '../components/clay/ClayCard';
import { DepartmentType } from '../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();

  const [citizen, setCitizen] = useState<UserProfile>(authService.getUser());
  const [myCount, setMyCount] = useState<number>(0);

  const [portalRole, setPortalRole] = useState<'citizen' | 'officer'>('citizen');
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);

  const [phoneName, setPhoneName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [otpCode, setOtpCode] = useState<string>('');

  const [emailName, setEmailName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [officerName, setOfficerName] = useState<string>('Municipal Nodal Officer');
  const [officerEmail, setOfficerEmail] = useState<string>('officer@municipal.gov.in');
  const [officerDept, setOfficerDept] = useState<DepartmentType | 'All'>('All');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showGooglePreview, setShowGooglePreview] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => {
      const current = authService.getUser();
      setCitizen(current);
      setMyCount(complaintsService.getByUserId(current.uid).length);
    };
    sync();
    const unsubAuth = authService.subscribe(sync);
    const unsubComplaints = complaintsService.subscribe(sync);
    return () => {
      unsubAuth();
      unsubComplaints();
    };
  }, []);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (phoneName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setOtpSent(true);
    setOtpCode('');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (otpCode.trim().length < 4) {
      setError('Please enter the 6-digit verification code (use 123456 for demo).');
      return;
    }

    setIsLoading(true);
    try {
      await authService.loginAsCitizen(phoneName.trim(), phoneNumber.trim());
      setOtpSent(false);
      navigate('/complaints');
    } catch (err: any) {
      setError(err.message || 'Could not verify mobile number.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isRegisterMode && emailName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.loginWithEmailPassword(
        email.trim(),
        password,
        emailName.trim() || undefined,
        isRegisterMode
      );
      navigate('/complaints');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Check your email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!isFirebaseConfigured) {
      setShowGooglePreview(true);
      return;
    }

    setIsLoading(true);
    try {
      await authService.loginWithGoogle();
      navigate('/complaints');
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed or was cancelled.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOfficerSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    authService.loginAsAdmin(officerDept, officerEmail, officerName);
    navigate('/admin');
  };

  // Screen 9: Profile (Clay Avatar & Info Cards)
  if (citizen.isSignedIn) {
    return (
      <div className="flex-1 pb-28 px-4 pt-3 space-y-5">
        <div>
          <h1 className="text-xl font-black text-[#173B57]">Citizen Profile</h1>
          <p className="text-xs font-semibold text-[#4F7592] mt-0.5">
            Manage your municipal account and portal services
          </p>
        </div>

        <ClayCard index={0} className="p-4 space-y-4">
          <div className="flex items-center gap-3.5">
            {citizen.photoUrl ? (
              <img
                src={citizen.photoUrl}
                alt={citizen.name}
                className="w-16 h-16 rounded-[22px] object-cover shadow-clay-blob flex-shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-[22px] bg-[#38BDF8] text-[#0369A1] flex items-center justify-center font-black text-2xl shadow-clay-button flex-shrink-0">
                {citizen.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-extrabold text-base text-[#173B57] truncate">
                  {citizen.name}
                </h2>
                <span className="clay-badge bg-[#86EFAC] text-[#14532D] inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-extrabold">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </span>
              </div>
              <p className="text-xs font-semibold text-[#4F7592] truncate mt-0.5">
                {citizen.phone || citizen.email}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="clay-pressed p-3.5">
              <span className="text-[11px] font-bold text-[#4F7592] block">My Grievances</span>
              <span className="text-2xl font-black text-[#0369A1]">{myCount}</span>
            </div>
            <div className="clay-pressed p-3.5">
              <span className="text-[11px] font-bold text-[#4F7592] block">Account Role</span>
              <span className="text-base font-extrabold text-[#173B57] mt-1 block">Citizen</span>
            </div>
          </div>
        </ClayCard>

        {/* Quick Portal Info Cards */}
        <div className="space-y-2.5">
          <Link to="/report" className="block">
            <ClayCard index={1} interactive className="p-3.5 flex items-center justify-between min-h-[54px]">
              <div className="flex items-center gap-3">
                <div className="clay-icon-blob bg-[#BAE6FD] text-[#0284C7]">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-extrabold text-[#173B57] block">
                    Register a Complaint
                  </span>
                  <span className="text-[11px] font-semibold text-[#4F7592]">
                    Snap photo &amp; auto-route
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4F7592]" />
            </ClayCard>
          </Link>

          <Link to="/complaints" className="block">
            <ClayCard index={2} interactive className="p-3.5 flex items-center justify-between min-h-[54px]">
              <div className="flex items-center gap-3">
                <div className="clay-icon-blob bg-[#FDE68A] text-[#D97706]">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-extrabold text-[#173B57] block">My Complaints</span>
                  <span className="text-[11px] font-semibold text-[#4F7592]">
                    Track status timeline
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4F7592]" />
            </ClayCard>
          </Link>

          <Link to="/dashboard" className="block">
            <ClayCard index={3} interactive className="p-3.5 flex items-center justify-between min-h-[54px]">
              <div className="flex items-center gap-3">
                <div className="clay-icon-blob bg-[#C7D2FE] text-[#4F46E5]">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-extrabold text-[#173B57] block">
                    Transparency Dashboard
                  </span>
                  <span className="text-[11px] font-semibold text-[#4F7592]">
                    Public ward map &amp; metrics
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4F7592]" />
            </ClayCard>
          </Link>

          <Link to="/admin" className="block">
            <ClayCard index={4} interactive className="p-3.5 flex items-center justify-between min-h-[54px]">
              <div className="flex items-center gap-3">
                <div className="clay-icon-blob bg-[#DDD6FE] text-[#7C3AED]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-extrabold text-[#173B57] block">
                    Department Admin View
                  </span>
                  <span className="text-[11px] font-semibold text-[#4F7592]">
                    Municipal officer triage portal
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4F7592]" />
            </ClayCard>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => authService.logoutCitizen()}
          className="clay-badge w-full min-h-[48px] bg-[#FCA5A5] text-[#7F1D1D] font-extrabold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    );
  }

  // Screen 2: Login (Clay card form, clay inputs, puffy Google button)
  return (
    <div className="flex-1 pb-28 px-4 pt-3 space-y-5">
      <div>
        <h1 className="text-xl font-black text-[#173B57]">Sign In to Portal</h1>
        <p className="text-xs font-semibold text-[#4F7592] mt-0.5">
          Access citizen grievance tracking or municipal officer tools
        </p>
      </div>

      {/* Clay Segmented Control: Citizen vs Dept Officer */}
      <div className="clay-pressed p-1.5 rounded-[22px] grid grid-cols-2 gap-1.5 text-xs font-extrabold">
        <button
          type="button"
          onClick={() => {
            setPortalRole('citizen');
            setError(null);
          }}
          className={`min-h-[44px] rounded-[16px] flex items-center justify-center gap-1.5 transition-all ${
            portalRole === 'citizen'
              ? 'clay-card text-[#0369A1]'
              : 'text-[#4F7592] hover:text-[#173B57]'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Citizen Login</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPortalRole('officer');
            setError(null);
          }}
          className={`min-h-[44px] rounded-[16px] flex items-center justify-center gap-1.5 transition-all ${
            portalRole === 'officer'
              ? 'clay-card text-[#0369A1]'
              : 'text-[#4F7592] hover:text-[#173B57]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Dept Officer</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {portalRole === 'citizen' ? (
        <ClayCard index={0} className="p-4 space-y-4">
          <GoogleSignInButton onClick={handleGoogleSignIn} disabled={isLoading} />

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow h-0.5 bg-[#EAF6FF]" />
            <span className="flex-shrink mx-3 text-[11px] uppercase tracking-wider font-extrabold text-[#4F7592]">
              or continue with
            </span>
            <div className="flex-grow h-0.5 bg-[#EAF6FF]" />
          </div>

          <div className="clay-pressed p-1 rounded-[18px] grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('phone');
                setOtpSent(false);
                setError(null);
              }}
              className={`min-h-[40px] rounded-[14px] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                authMethod === 'phone'
                  ? 'clay-card text-[#0369A1]'
                  : 'text-[#4F7592]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Mobile OTP</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMethod('email');
                setError(null);
              }}
              className={`min-h-[40px] rounded-[14px] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                authMethod === 'email'
                  ? 'clay-card text-[#0369A1]'
                  : 'text-[#4F7592]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
          </div>

          {authMethod === 'phone' ? (
            !otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#173B57] block">Full Name</label>
                  <input
                    type="text"
                    value={phoneName}
                    onChange={(e) => setPhoneName(e.target.value)}
                    placeholder="Enter your full name"
                    className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#173B57] block">Mobile Number</label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="clay-button w-full min-h-[48px] text-white font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Send OTP</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <div className="clay-pressed p-3 text-xs font-semibold text-[#173B57]">
                  Enter the 6-digit code sent to <strong>{phoneNumber}</strong>.
                  <span className="block text-[11px] text-[#0369A1] font-extrabold mt-1">
                    Demo OTP code: 123456
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#173B57] block">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="clay-input w-full min-h-[48px] px-4 text-center font-mono text-lg tracking-widest font-bold"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="clay-button w-full min-h-[48px] text-white font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isLoading ? 'Verifying...' : 'Verify & Sign In'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="w-full text-xs font-extrabold text-[#0369A1] hover:underline flex items-center justify-center gap-1 pt-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change mobile number</span>
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleEmailAuth} className="space-y-3.5">
              {isRegisterMode && (
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#173B57] block">Full Name</label>
                  <input
                    type="text"
                    value={emailName}
                    onChange={(e) => setEmailName(e.target.value)}
                    placeholder="Enter your full name"
                    className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-[#173B57] block">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="citizen@example.com"
                  className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-[#173B57] block">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#4F7592] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="clay-input w-full min-h-[48px] pl-11 pr-11 text-sm font-semibold"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4F7592] hover:text-[#173B57]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="clay-button w-full min-h-[48px] text-white font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {isLoading
                    ? 'Please wait...'
                    : isRegisterMode
                    ? 'Create Citizen Account'
                    : 'Sign In with Email'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setError(null);
                }}
                className="w-full text-xs font-extrabold text-[#0369A1] hover:underline pt-1"
              >
                {isRegisterMode
                  ? 'Already have an account? Sign In'
                  : 'New citizen? Create an account'}
              </button>
            </form>
          )}
        </ClayCard>
      ) : (
        <ClayCard index={0} className="p-4">
          <form onSubmit={handleOfficerSignIn} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#173B57] block">Officer Name</label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#173B57] block">Official Email</label>
              <input
                type="email"
                value={officerEmail}
                onChange={(e) => setOfficerEmail(e.target.value)}
                className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#173B57] block">Department</label>
              <select
                value={officerDept}
                onChange={(e) => setOfficerDept(e.target.value as any)}
                className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
              >
                <option value="All">All Departments (Super Admin)</option>
                <option value="Solid Waste Management Dept">Solid Waste Management Dept</option>
                <option value="Roads">Roads (Potholes)</option>
                <option value="Sanitation">Sanitation (Garbage)</option>
                <option value="Water Supply">Water Supply</option>
                <option value="Drainage">Drainage (Manholes)</option>
              </select>
            </div>

            <button
              type="submit"
              className="clay-button w-full min-h-[48px] text-white font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign In to Department Portal</span>
            </button>
          </form>
        </ClayCard>
      )}

      <div className="text-center space-y-2.5 pt-1">
        <Link
          to="/"
          className="clay-button-secondary inline-flex items-center justify-center w-full min-h-[48px] text-[#173B57] font-extrabold text-xs"
        >
          Continue as Guest Citizen
        </Link>
        <Link
          to="/dashboard"
          className="text-xs font-extrabold text-[#0369A1] hover:underline inline-block"
        >
          View Public Transparency Dashboard
        </Link>
      </div>

      <GooglePreviewModal
        isOpen={showGooglePreview}
        onClose={() => setShowGooglePreview(false)}
        onSuccess={() => navigate('/complaints')}
      />
    </div>
  );
};
