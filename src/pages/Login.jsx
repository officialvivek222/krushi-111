import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Sprout,
  Package,
  ShieldCheck,
  HandHeart,
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Info,
  CheckCircle2,
  Leaf,
  Minus,
  Square,
  X,
  Tractor,
  Languages,
} from 'lucide-react';
import { DEMO_USERS, useAppStore } from '../store/useAppStore';

export default function Login() {
  const navigate = useNavigate();
  const { login, language, toggleLanguage, addToast } = useAppStore();

  const [selectedUserId, setSelectedUserId] = useState(DEMO_USERS[0].id);
  const [password, setPassword] = useState('1234');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [showForgotHint, setShowForgotHint] = useState(false);
  const showWindowBar =
    typeof window !== 'undefined' &&
    (Boolean(window.electronAPI) || navigator.userAgent.toLowerCase().includes('electron'));

  const handleSubmit = (e) => {
    e.preventDefault();
    const userObj = DEMO_USERS.find((u) => u.id === selectedUserId);
    if (!userObj) return;

    if (!password.trim()) {
      setError('Please enter your password / PIN.');
      return;
    }

    // Allow demo PIN '1234' or 'admin123'
    if (password !== userObj.pin && password !== 'admin123') {
      setError('Invalid password. Demo PIN is 1234.');
      return;
    }

    setError('');
    login(userObj, rememberMe);
    addToast(`Welcome back, ${userObj.name}!`);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EDF6EF] text-[#1A2E22] overflow-x-hidden">
      {/* Electron-only Windows Title Bar (hidden in browser & on mobile) */}
      {showWindowBar ? (
        <div className="hidden lg:flex h-8 bg-white border-b border-[#DDE8E0] items-center justify-between px-3 select-none">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span className="w-4 h-4 rounded bg-[#1B5E32] text-white flex items-center justify-center text-[9px] font-bold">
              NA
            </span>
            <span>Nisarg Agro - Krushi Seva Kendra</span>
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-[#1B5E32] text-[11px] font-medium mr-2 cursor-pointer"
            >
              <Languages className="w-3 h-3" />
              <span>{language === 'en' ? 'मराठी' : 'English'}</span>
            </button>
            <span className="w-7 h-6 flex items-center justify-center hover:bg-slate-100 rounded">
              <Minus className="w-3.5 h-3.5" />
            </span>
            <span className="w-7 h-6 flex items-center justify-center hover:bg-slate-100 rounded">
              <Square className="w-3 h-3" />
            </span>
            <span className="w-7 h-6 flex items-center justify-center hover:bg-red-500 hover:text-white rounded">
              <X className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-end px-4 pt-3 bg-gradient-to-r from-[#F4FAF5] to-[#E8F4EB]">
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white border border-[#DCE8DF] hover:bg-emerald-50 text-[#1B5E32] text-xs font-bold cursor-pointer shadow-2xs"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'मराठी' : 'English'}</span>
          </button>
        </div>
      )}

      {/* Main Split Content */}
      <div className="flex-1 relative overflow-hidden flex flex-col justify-between bg-gradient-to-br from-[#F4FAF5] via-[#E8F4EB] to-[#D8ECD9]">
        {/* Decorative top-right leaves */}
        <div className="pointer-events-none absolute -top-6 right-0 opacity-20 text-emerald-700">
          <Leaf className="w-44 h-44 rotate-45" />
        </div>

        {/* Center Grid */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Branding Hero */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-5">
              <div className="w-24 h-24 rounded-2xl bg-[#1E5B35] text-white flex flex-col items-center justify-center shadow-lg relative shrink-0">
                <Leaf className="w-6 h-6 text-lime-300 absolute top-2.5" />
                <span className="text-4xl font-extrabold tracking-tight mt-4">NA</span>
              </div>
              <div className="h-20 w-[2px] bg-[#1E5B35]/30 hidden sm:block" />
              <div>
                <h1 className="text-4xl sm:text-5xl font-extrabold text-[#19542E] tracking-tight">
                  {language === 'mr' ? 'निसर्ग अ‍ॅग्रो' : 'Nisarg Agro'}
                </h1>
                <p className="text-2xl font-bold text-[#1E5B35] mt-0.5">
                  {language === 'mr' ? 'कृषी सेवा केंद्र' : 'Krushi Seva Kendra'}
                </p>
                <p className="flex items-center gap-1.5 text-sm font-medium text-slate-600 mt-1">
                  <MapPin className="w-4 h-4 text-[#1E5B35]" />
                  <span>{language === 'mr' ? 'भडगाव, जळगाव' : 'Bhadgaon, Jalgaon'}</span>
                </p>
              </div>
            </div>

            <div className="border-t border-[#1E5B35]/20 pt-4 max-w-lg">
              <p className="text-xl italic font-semibold text-[#19542E] text-center sm:text-left">
                Kisan ki Pragati... Hamari Zimmedari...
              </p>
              <div className="h-0.5 w-64 bg-gradient-to-r from-amber-500 to-transparent mt-1 rounded-full" />
            </div>

            {/* 4 Agricultural Category Circles */}
            <div className="grid grid-cols-4 gap-4 max-w-lg pt-2">
              {[
                { label: language === 'mr' ? 'बियाणे' : 'Seeds', icon: Sprout },
                { label: language === 'mr' ? 'खते' : 'Fertilizers', icon: Package },
                { label: language === 'mr' ? 'कीटकनाशके' : 'Pesticides', icon: ShieldCheck },
                { label: language === 'mr' ? 'कृषी निविष्ठा' : 'Agri Inputs', icon: HandHeart },
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <div key={cat.label} className="flex flex-col items-center gap-2">
                    <div className="w-16 h-16 rounded-full bg-[#D9EEDC] border border-[#BFE2C6] flex items-center justify-center text-[#19542E] shadow-xs">
                      <Icon className="w-7 h-7" />
                    </div>
                    <span className="text-xs font-semibold text-slate-800 text-center">
                      {cat.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Login Card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[410px] bg-white rounded-2xl shadow-2xl border border-[#DCE8DF] p-7">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-16 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#1B5E32] mb-2">
                  <Tractor className="w-9 h-9" />
                </div>
                <h2 className="text-2xl font-extrabold text-[#112A1B]">
                  {language === 'mr' ? 'कृषी सेवा केंद्र' : 'Krushi Seva Kendra'}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  Billing &amp; Stock Software
                </p>
                <div className="w-full h-px bg-emerald-100 mt-4" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* User Select */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 ml-1">
                    Select User
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B5E32]/30 focus:border-[#1B5E32]"
                    >
                      {DEMO_USERS.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter Password"
                      className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B5E32]/30 focus:border-[#1B5E32]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                {showForgotHint && (
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    Demo PIN for all accounts is <strong>1234</strong>.
                  </p>
                )}

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 accent-[#1B5E32] rounded cursor-pointer"
                    />
                    <span>Remember Me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotHint((s) => !s)}
                    className="text-[#1B5E32] font-semibold hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] py-3 bg-[#1E5B35] hover:bg-[#164728] text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login (Enter)</span>
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-500">
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>Nisarg Agro &nbsp;|&nbsp; Bhadgaon, Jalgaon</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stylized Crop Field Vector Backdrop at bottom */}
        <div className="pointer-events-none relative h-24 overflow-hidden">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <path
              d="M0,40 C260,90 520,10 820,55 C1060,90 1280,25 1440,50 L1440,120 L0,120 Z"
              fill="#2E7D32"
              opacity="0.25"
            />
            <path
              d="M0,65 C340,20 680,100 1040,55 C1240,30 1360,65 1440,75 L1440,120 L0,120 Z"
              fill="#1E5B35"
              opacity="0.35"
            />
            <path
              d="M0,85 C420,50 860,115 1440,70 L1440,120 L0,120 Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        {/* Bottom Footer Bar */}
        <div className="relative z-10 bg-white border-t border-[#E2ECE5] px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>Powered by</span>
            <span className="h-4 w-px bg-slate-300" />
            <span className="font-bold text-[#1B5E32] flex items-center gap-1.5 text-sm">
              <span className="w-5 h-5 rounded bg-[#1B5E32] text-white text-[11px] font-extrabold flex items-center justify-center">
                R
              </span>
              Rootmile Technologies
            </span>
          </div>

          <div className="flex items-center gap-2 bg-[#E6F4EA] text-[#1B5E32] px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#C6E6CE]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Works Offline &nbsp;|&nbsp; Non-GST</span>
          </div>
        </div>
      </div>
    </div>
  );
}
