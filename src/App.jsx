// ╔══════════════════════════════════════════════════════════════════╗
// ║   Life Care — Meds Reminder, Test History & More               ║
// ║   100+ diseases · Real offline native alarms · Real Google sync ║
// ╚══════════════════════════════════════════════════════════════════╝

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Heart, Activity, Droplets, Scale, Pill, User, Calendar, Phone,
  MapPin, Plus, X, Check, ChevronRight, ChevronDown, ChevronLeft,
  Bell, AlertTriangle, Settings, Home, MoreHorizontal, ArrowLeft,
  FileText, Trash2, Clock, Shield, LogOut, BookOpen, CheckCircle,
  Search, RefreshCw, Edit2, Info, Zap, Star, Wifi, WifiOff, Cloud, CloudOff
} from "lucide-react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from "recharts";
import { FIREBASE_READY, signInGoogle, watchAuthState, signOutGoogle, pushToCloud, pullFromCloud, checkRedirectResult } from "./firebase.js";
import {
  requestAlarmPermission, checkAlarmPermission, scheduleMedAlarm, cancelMedAlarm,
  syncAllAlarms, createNotificationChannel, startWebAlarmPoller, fireWebNotification, isNative
} from "./alarms.js";
import { getNetworkStatus, watchNetworkStatus } from "./network.js";

// ═══════════════════════════════════════════════════════════════
// 🎨 DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════
const C = {
  primary: "#1A56DB",
  primaryDk: "#1E40AF",
  primaryLt: "#DBEAFE",
  primaryPale: "#EFF6FF",
  accent: "#059669",
  accentLt: "#D1FAE5",
  warn: "#D97706",
  warnLt: "#FEF3C7",
  danger: "#DC2626",
  dangerLt: "#FEE2E2",
  success: "#16A34A",
  successLt: "#DCFCE7",
  purple: "#7C3AED",
  purpleLt: "#EDE9FE",
  bg: "#F0F4FF",
  card: "#FFFFFF",
  text: "#1E293B",
  muted: "#64748B",
  border: "#E2E8F0",
};

// ═══════════════════════════════════════════════════════════════
// 🦠 ALL MAJOR DISEASES — 100+ across all categories
// ═══════════════════════════════════════════════════════════════
const DISEASE_CATEGORIES = [
  {
    cat: "Kidney", emoji: "🫘", color: "#0369A1",
    diseases: [
      { id: "ckd", label: "CKD (Chronic Kidney Disease)" },
      { id: "dialysis", label: "Dialysis Patient" },
      { id: "kidney_tx", label: "Kidney Transplant" },
      { id: "kidney_stone", label: "Kidney Stone" },
      { id: "pkd", label: "Polycystic Kidney Disease" },
      { id: "nephrotic", label: "Nephrotic Syndrome" },
      { id: "glomerulo", label: "Glomerulonephritis" },
    ],
  },
  {
    cat: "Heart & Blood Pressure", emoji: "❤️", color: "#DC2626",
    diseases: [
      { id: "hypertension", label: "Hypertension (High BP)" },
      { id: "heart_disease", label: "Heart Disease (IHD)" },
      { id: "heart_failure", label: "Heart Failure" },
      { id: "arrhythmia", label: "Arrhythmia / Irregular Heartbeat" },
      { id: "cad", label: "Coronary Artery Disease" },
      { id: "angina", label: "Angina" },
      { id: "valve", label: "Heart Valve Disease" },
      { id: "cardiomyopathy", label: "Cardiomyopathy" },
      { id: "dvt", label: "DVT / Blood Clot" },
    ],
  },
  {
    cat: "Diabetes", emoji: "🩸", color: "#D97706",
    diseases: [
      { id: "diabetes1", label: "Diabetes Type 1" },
      { id: "diabetes2", label: "Diabetes Type 2" },
      { id: "prediabetes", label: "Pre-diabetes" },
      { id: "gestational_dm", label: "Gestational Diabetes" },
      { id: "mody", label: "MODY Diabetes" },
    ],
  },
  {
    cat: "Cancer", emoji: "🎗️", color: "#7C3AED",
    diseases: [
      { id: "breast_cancer", label: "Breast Cancer" },
      { id: "lung_cancer", label: "Lung Cancer" },
      { id: "prostate_cancer", label: "Prostate Cancer" },
      { id: "blood_cancer", label: "Blood Cancer / Leukemia" },
      { id: "cervical_cancer", label: "Cervical Cancer" },
      { id: "colorectal", label: "Colorectal Cancer" },
      { id: "brain_tumor", label: "Brain Tumor" },
      { id: "thyroid_cancer", label: "Thyroid Cancer" },
      { id: "stomach_cancer", label: "Stomach / Gastric Cancer" },
      { id: "ovarian_cancer", label: "Ovarian Cancer" },
      { id: "pancreatic_cancer", label: "Pancreatic Cancer" },
      { id: "lymphoma", label: "Lymphoma" },
    ],
  },
  {
    cat: "Neurological & Brain", emoji: "🧠", color: "#9333EA",
    diseases: [
      { id: "parkinsons", label: "Parkinson's Disease" },
      { id: "alzheimers", label: "Alzheimer's Disease" },
      { id: "epilepsy", label: "Epilepsy / Seizures" },
      { id: "ms", label: "Multiple Sclerosis (MS)" },
      { id: "stroke", label: "Stroke / Paralysis" },
      { id: "migraine", label: "Chronic Migraine" },
      { id: "neuropathy", label: "Peripheral Neuropathy" },
      { id: "motor_neuron", label: "Motor Neuron Disease" },
    ],
  },
  {
    cat: "Respiratory / Lungs", emoji: "🫁", color: "#0891B2",
    diseases: [
      { id: "asthma", label: "Asthma" },
      { id: "copd", label: "COPD" },
      { id: "tb", label: "Tuberculosis (TB)" },
      { id: "sleep_apnea", label: "Sleep Apnea" },
      { id: "pulm_fibrosis", label: "Pulmonary Fibrosis" },
      { id: "pneumonia_chronic", label: "Recurrent Pneumonia" },
      { id: "bronchiectasis", label: "Bronchiectasis" },
    ],
  },
  {
    cat: "Liver & Digestive", emoji: "🟤", color: "#92400E",
    diseases: [
      { id: "hep_b", label: "Hepatitis B" },
      { id: "hep_c", label: "Hepatitis C" },
      { id: "cirrhosis", label: "Liver Cirrhosis" },
      { id: "nafld", label: "Fatty Liver (NAFLD/NASH)" },
      { id: "crohns", label: "Crohn's Disease" },
      { id: "ibs", label: "IBS (Irritable Bowel Syndrome)" },
      { id: "uc", label: "Ulcerative Colitis" },
      { id: "gerd", label: "GERD / Acid Reflux" },
      { id: "celiac", label: "Celiac Disease" },
      { id: "peptic_ulcer", label: "Peptic Ulcer Disease" },
    ],
  },
  {
    cat: "Blood Disorders", emoji: "💉", color: "#BE123C",
    diseases: [
      { id: "anemia", label: "Anemia (Iron Deficiency)" },
      { id: "thalassemia", label: "Thalassemia" },
      { id: "hemophilia", label: "Hemophilia" },
      { id: "sickle_cell", label: "Sickle Cell Disease" },
      { id: "itp", label: "ITP (Low Platelets)" },
      { id: "aplastic", label: "Aplastic Anemia" },
    ],
  },
  {
    cat: "Bone, Joint & Autoimmune", emoji: "🦴", color: "#B45309",
    diseases: [
      { id: "ra", label: "Rheumatoid Arthritis" },
      { id: "osteoarthritis", label: "Osteoarthritis" },
      { id: "osteoporosis", label: "Osteoporosis" },
      { id: "gout", label: "Gout" },
      { id: "lupus", label: "Lupus (SLE)" },
      { id: "ankylosing", label: "Ankylosing Spondylitis" },
      { id: "psoriatic_arthritis", label: "Psoriatic Arthritis" },
      { id: "sjogrens", label: "Sjögren's Syndrome" },
    ],
  },
  {
    cat: "Mental Health", emoji: "🧘", color: "#0D9488",
    diseases: [
      { id: "depression", label: "Depression" },
      { id: "anxiety", label: "Anxiety Disorder" },
      { id: "bipolar", label: "Bipolar Disorder" },
      { id: "schizophrenia", label: "Schizophrenia" },
      { id: "ocd", label: "OCD" },
      { id: "ptsd", label: "PTSD" },
      { id: "adhd", label: "ADHD" },
      { id: "autism", label: "Autism Spectrum" },
    ],
  },
  {
    cat: "Thyroid & Hormones", emoji: "🦋", color: "#0284C7",
    diseases: [
      { id: "hypothyroid", label: "Hypothyroidism" },
      { id: "hyperthyroid", label: "Hyperthyroidism" },
      { id: "hashimotos", label: "Hashimoto's Thyroiditis" },
      { id: "graves", label: "Graves' Disease" },
      { id: "pcos", label: "PCOS" },
      { id: "addisons", label: "Addison's Disease" },
      { id: "cushings", label: "Cushing's Syndrome" },
    ],
  },
  {
    cat: "Skin Conditions", emoji: "🧴", color: "#C2410C",
    diseases: [
      { id: "psoriasis", label: "Psoriasis" },
      { id: "eczema", label: "Eczema / Atopic Dermatitis" },
      { id: "vitiligo", label: "Vitiligo" },
      { id: "rosacea", label: "Rosacea" },
    ],
  },
  {
    cat: "Eye Conditions", emoji: "👁️", color: "#0891B2",
    diseases: [
      { id: "glaucoma", label: "Glaucoma" },
      { id: "diabetic_retino", label: "Diabetic Retinopathy" },
      { id: "macular_degen", label: "Macular Degeneration" },
      { id: "cataract_chronic", label: "Chronic Cataracts" },
    ],
  },
  {
    cat: "Other Chronic Conditions", emoji: "🏥", color: "#475569",
    diseases: [
      { id: "hiv", label: "HIV / AIDS" },
      { id: "sarcoidosis", label: "Sarcoidosis" },
      { id: "vasculitis", label: "Vasculitis" },
      { id: "myasthenia", label: "Myasthenia Gravis" },
      { id: "chronic_fatigue", label: "Chronic Fatigue Syndrome" },
      { id: "fibromyalgia", label: "Fibromyalgia" },
      { id: "hyperuricemia", label: "Hyperuricemia (High Uric Acid)" },
      { id: "hyperlipidemia", label: "High Cholesterol (Hyperlipidemia)" },
      { id: "obesity", label: "Obesity (Managed)" },
    ],
  },
];

// Flat disease lookup
const ALL_DISEASES = DISEASE_CATEGORIES.flatMap(c =>
  c.diseases.map(d => ({ ...d, cat: c.cat, catEmoji: c.emoji, catColor: c.color }))
);

// ═══════════════════════════════════════════════════════════════
// 🌍 LOCATION DATA
// ═══════════════════════════════════════════════════════════════
const COUNTRIES = [
  "India", "United States", "United Kingdom", "Canada", "Australia",
  "UAE", "Saudi Arabia", "Singapore", "Malaysia", "Bangladesh",
  "Pakistan", "Sri Lanka", "Nepal", "Germany", "France", "Italy",
  "Spain", "Netherlands", "Sweden", "New Zealand", "South Africa",
  "Nigeria", "Kenya", "Philippines", "Indonesia", "Other"
];

const INDIA_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh",
  "Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka",
  "Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram",
  "Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana",
  "Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Delhi (NCT)","Jammu & Kashmir","Ladakh","Chandigarh","Puducherry",
  "Andaman & Nicobar Islands","Dadra & Nagar Haveli","Lakshadweep"
];

const MED_CATS = [
  { id: "cardiac", label: "Heart / Cardiac", emoji: "❤️" },
  { id: "kidney", label: "Kidney / Nephro", emoji: "🫘" },
  { id: "diabetes", label: "Diabetes", emoji: "🩸" },
  { id: "cancer", label: "Cancer / Chemo", emoji: "🎗️" },
  { id: "neuro", label: "Neurological", emoji: "🧠" },
  { id: "respiratory", label: "Respiratory", emoji: "🫁" },
  { id: "pain", label: "Pain / Anti-inflammatory", emoji: "🩹" },
  { id: "antibiotic", label: "Antibiotic / Antiviral", emoji: "🦠" },
  { id: "vitamin", label: "Vitamin / Supplement", emoji: "💊" },
  { id: "thyroid", label: "Thyroid / Hormone", emoji: "🦋" },
  { id: "mental", label: "Mental Health", emoji: "🧘" },
  { id: "blood", label: "Blood / Hematology", emoji: "💉" },
  { id: "phosphate", label: "Phosphate Binder", emoji: "⚗️" },
  { id: "other", label: "Other", emoji: "💊" },
];

const SLOTS = [
  { id: "morning", label: "Morning", time: "8:00 AM", emoji: "🌅" },
  { id: "afternoon", label: "Afternoon", time: "1:00 PM", emoji: "☀️" },
  { id: "evening", label: "Evening", time: "7:00 PM", emoji: "🌆" },
  { id: "night", label: "Night", time: "10:00 PM", emoji: "🌙" },
];

const FOOD_TIMING = ["Before meal", "After meal", "With food", "Empty stomach", "Any time"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

// ═══════════════════════════════════════════════════════════════
// 🛠️ UTILITIES
// ═══════════════════════════════════════════════════════════════
const fmtDate = d => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const fmtDateS = d => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "—";
const getGreeting = () => { const h = new Date().getHours(); return h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening"; };
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayStr = () => new Date().toISOString().split("T")[0];

const bpStatus = (s, d) => {
  if (s < 120 && d < 80) return { label: "Normal", color: C.success, bg: C.successLt };
  if (s < 130) return { label: "Elevated", color: C.warn, bg: C.warnLt };
  if (s < 140 || d < 90) return { label: "High Stage 1", color: "#EA580C", bg: "#FEF3C7" };
  if (s >= 180 || d >= 120) return { label: "⚠️ Crisis", color: C.danger, bg: C.dangerLt };
  return { label: "High Stage 2", color: C.danger, bg: C.dangerLt };
};
const sugarStatus = (v, t) => {
  if (t === "fasting") { if (v < 100) return { label: "Normal", color: C.success, bg: C.successLt }; if (v < 126) return { label: "Pre-diabetic", color: C.warn, bg: C.warnLt }; }
  else { if (v < 140) return { label: "Normal", color: C.success, bg: C.successLt }; if (v < 200) return { label: "Pre-diabetic", color: C.warn, bg: C.warnLt }; }
  return { label: "High", color: C.danger, bg: C.dangerLt };
};
const spo2Status = v => v >= 95 ? { label: "Normal", color: C.success, bg: C.successLt } : v >= 90 ? { label: "Low", color: C.warn, bg: C.warnLt } : { label: "Very Low ⚠️", color: C.danger, bg: C.dangerLt };

// ═══════════════════════════════════════════════════════════════
// 💾 LOCAL STORAGE (real persistence — data never lost)
// ═══════════════════════════════════════════════════════════════
const LS = {
  save: (k, v) => { try { localStorage.setItem("lc2_" + k, JSON.stringify(v)); } catch (e) {} },
  load: (k) => { try { const v = localStorage.getItem("lc2_" + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  clear: () => { try { Object.keys(localStorage).filter(k => k.startsWith("lc2_")).forEach(k => localStorage.removeItem(k)); } catch (e) {} },
};

// ═══════════════════════════════════════════════════════════════
// 🌐 PINCODE AUTO-FILL (India Post API — real data)
// ═══════════════════════════════════════════════════════════════
async function lookupPincode(pin) {
  if (pin.length !== 6 || isNaN(pin)) return null;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    const data = await res.json();
    if (data[0]?.Status === "Success" && data[0].PostOffice?.length > 0) {
      const po = data[0].PostOffice[0];
      return { city: po.District, state: po.State, area: po.Name, country: "India" };
    }
  } catch (e) {}
  return null;
}

// ═══════════════════════════════════════════════════════════════
// 🧱 BASE COMPONENTS
// ═══════════════════════════════════════════════════════════════
const Card = ({ children, className = "", style = {}, onClick }) => (
  <div className={`bg-white rounded-2xl ${className}`}
    style={{ border: `1px solid ${C.border}`, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", ...style }}
    onClick={onClick}>
    {children}
  </div>
);

const Badge = ({ label, color, bg, small }) => (
  <span className={`font-bold rounded-full ${small ? "text-xs px-2 py-0.5" : "text-xs px-2.5 py-1"}`}
    style={{ color, backgroundColor: bg }}>
    {label}
  </span>
);

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ backgroundColor: "rgba(15,23,42,0.65)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full rounded-t-3xl overflow-y-auto"
        style={{ maxHeight: "92vh", maxWidth: 480 }}>
        <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-5 py-4"
          style={{ borderBottom: `1px solid ${C.border}` }}>
          <h2 className="text-lg font-bold" style={{ color: C.text }}>{title}</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "#F1F5F9" }}>
            <X size={18} style={{ color: C.muted }} />
          </button>
        </div>
        <div className="p-5 pb-10">{children}</div>
      </div>
    </div>
  );
};

const Inp = ({ label, value, onChange, placeholder, type = "text", required, textarea, note }) => (
  <div className="mb-4">
    <label className="block text-sm font-semibold mb-1.5" style={{ color: C.text }}>
      {label}{required && <span style={{ color: C.danger }}> *</span>}
    </label>
    {textarea
      ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3}
          className="w-full px-3.5 py-3 text-base rounded-xl outline-none resize-none"
          style={{ border: `2px solid ${C.border}`, color: C.text }} />
      : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
          className="w-full px-3.5 py-3.5 text-base rounded-xl outline-none"
          style={{ border: `2px solid ${C.border}`, color: C.text }} />}
    {note && <p className="text-xs mt-1" style={{ color: C.muted }}>{note}</p>}
  </div>
);

const Sel = ({ label, value, onChange, options, required }) => (
  <div className="mb-4">
    <label className="block text-sm font-semibold mb-1.5" style={{ color: C.text }}>
      {label}{required && <span style={{ color: C.danger }}> *</span>}
    </label>
    <div className="relative" style={{ border: `2px solid ${C.border}`, borderRadius: 12 }}>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-3.5 py-3.5 text-base appearance-none outline-none rounded-xl bg-transparent"
        style={{ color: value ? C.text : C.muted }}>
        <option value="">Select…</option>
        {options.map(o => <option key={typeof o === "string" ? o : o.value} value={typeof o === "string" ? o : o.value}>
          {typeof o === "string" ? o : o.label}
        </option>)}
      </select>
      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.muted }} />
    </div>
  </div>
);

const Btn = ({ children, onClick, variant = "primary", full, disabled, sm, style: s = {} }) => {
  const vars = {
    primary: { backgroundColor: C.primary, color: "white" },
    secondary: { backgroundColor: C.primaryLt, color: C.primary },
    danger: { backgroundColor: C.dangerLt, color: C.danger },
    ghost: { backgroundColor: "#F1F5F9", color: C.muted },
    success: { backgroundColor: C.accentLt, color: C.accent },
    google: { backgroundColor: "white", color: C.text, border: `2px solid ${C.border}` },
  };
  return (
    <button onClick={onClick} disabled={disabled}
      className={`${full ? "w-full" : ""} ${sm ? "py-2 px-4 text-sm" : "py-3.5 px-5 text-base"} rounded-xl font-semibold flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50`}
      style={{ ...vars[variant], ...s }}>
      {children}
    </button>
  );
};

const EmptyState = ({ emoji, title, subtitle, onAction, actionLabel }) => (
  <div className="py-12 text-center">
    <div className="text-5xl mb-3">{emoji}</div>
    <p className="font-bold text-base mb-1" style={{ color: C.text }}>{title}</p>
    <p className="text-sm mb-4" style={{ color: C.muted }}>{subtitle}</p>
    {onAction && <Btn onClick={onAction} sm>{actionLabel}</Btn>}
  </div>
);

// ═══════════════════════════════════════════════════════════════
// 🔐 LOGIN SCREEN
// ═══════════════════════════════════════════════════════════════
function LoginScreen({ onContinue, onGoogleSignedIn, existingProfile }) {
  const [notifStatus, setNotifStatus] = useState("default");
  const [online, setOnline] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    checkAlarmPermission().then(setNotifStatus);
    getNetworkStatus().then(setOnline);
    const unwatch = watchNetworkStatus(setOnline);
    return unwatch;
  }, []);

  const handleNotif = async () => {
    const ok = await requestAlarmPermission();
    setNotifStatus(ok ? "granted" : "denied");
  };

  const handleGoogle = async () => {
    if (!FIREBASE_READY) { onContinue("guest"); return; }
    if (!online) { setAuthError("⚠️ No internet — connect to WiFi/data to sign in with Google"); return; }
    setSigningIn(true);
    setAuthError("");
    try {
      // signInGoogle() now uses signInWithRedirect — it redirects the whole page to Google.
      // The page will reload when Google sends the user back, and
      // checkRedirectResult() in App.jsx catches the signed-in user automatically.
      await signInGoogle();
      // Code here does NOT run — the page has already navigated to Google.
    } catch (e) {
      setAuthError("Sign-in failed: " + (e.message || "please try again"));
      setSigningIn(false);
    }
    // Do NOT call setSigningIn(false) here — page is navigating away
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-between pb-8"
      style={{ background: "linear-gradient(160deg,#DBEAFE 0%,#EFF6FF 50%,#E0F2FE 100%)" }}>

      {/* Online/offline pill */}
      <div className="w-full px-5 pt-4 flex justify-end">
        <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full"
          style={{ backgroundColor: online ? C.successLt : "#F1F5F9", color: online ? C.success : C.muted }}>
          {online ? <Wifi size={12} /> : <WifiOff size={12} />} {online ? "Online" : "Offline mode"}
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center pt-4">
        <div className="w-28 h-28 rounded-3xl flex items-center justify-center mb-5 relative"
          style={{ background: `linear-gradient(145deg,${C.primary},#0EA5E9)`, boxShadow: "0 10px 40px rgba(26,86,219,0.35)" }}>
          <span style={{ fontSize: 52 }}>🏥</span>
          <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-xl"
            style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>❤️</div>
        </div>

        <h1 className="text-3xl font-black mb-1" style={{ color: C.text, letterSpacing: "-0.02em" }}>Life Care</h1>
        <p className="text-base font-semibold mb-1" style={{ color: C.primary }}>Meds Reminder, Test History & More</p>
        <p className="text-sm leading-relaxed max-w-xs" style={{ color: C.muted }}>
          Your complete health companion for all diseases — medicines, vitals, lab reports, doctors & more
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {["💊 Medicines", isNative ? "🔔 Native Alarms" : "🔔 Alarms", "🧪 Lab Tests", "❤️ Vitals", "📊 Analytics", "🆘 Emergency Card", "☁️ Google Sync"].map(f => (
            <span key={f} className="text-xs font-semibold px-3 py-1.5 rounded-full"
              style={{ backgroundColor: C.primaryLt, color: C.primary }}>{f}</span>
          ))}
        </div>
      </div>

      <div className="w-full px-6 space-y-3" style={{ maxWidth: 420 }}>
        {notifStatus !== "granted" && (
          <div className="p-4 rounded-2xl" style={{ backgroundColor: C.warnLt, border: `2px solid ${C.warn}` }}>
            <p className="text-sm font-bold mb-1" style={{ color: C.warn }}>🔔 Enable Medicine Alarms</p>
            <p className="text-xs mb-2" style={{ color: C.muted }}>
              {isNative ? "Allow notifications so alarms ring even when the app is closed" : "Allow notifications so reminders can ring while the app is open"}
            </p>
            <Btn onClick={handleNotif} sm style={{ backgroundColor: C.warn, color: "white" }}>
              {notifStatus === "denied" ? "⚠️ Blocked — enable in phone Settings" : "Allow Notifications (Recommended)"}
            </Btn>
          </div>
        )}
        {notifStatus === "granted" && (
          <div className="flex items-center gap-2 p-3 rounded-2xl" style={{ backgroundColor: C.successLt }}>
            <Check size={18} style={{ color: C.success }} />
            <p className="text-sm font-semibold" style={{ color: C.success }}>
              {isNative ? "Native alarms enabled — will ring even when offline! ✅" : "Notifications enabled ✅"}
            </p>
          </div>
        )}

        {authError && (
          <div className="p-3 rounded-xl" style={{ backgroundColor: C.dangerLt }}>
            <p className="text-xs font-semibold" style={{ color: C.danger }}>{authError}</p>
          </div>
        )}

        <button onClick={handleGoogle} disabled={signingIn}
          className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-3 disabled:opacity-60"
          style={{ backgroundColor: "white", color: C.text, border: `2px solid ${C.border}`, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          {signingIn ? "Signing in…" : FIREBASE_READY ? "Sign in with Google" : "Continue with Google (setup needed)"}
        </button>

        {/* Fast re-entry for returning users */}
        {existingProfile ? (
          <button onClick={() => onContinue("existing")}
            className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2"
            style={{ backgroundColor: C.primary, color: "white" }}>
            ▶️ Continue as {existingProfile.name}
          </button>
        ) : (
          <button onClick={() => onContinue("guest")}
            className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2"
            style={{ backgroundColor: C.primary, color: "white" }}>
            👤 Continue Without Account (offline only)
          </button>
        )}

        {!FIREBASE_READY && (
          <p className="text-xs text-center px-2" style={{ color: C.muted }}>
            💡 Google sign-in needs a one-time Firebase setup — see "Sync to Google" in More tab after you continue
          </p>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 👤 PROFILE SETUP — 3 STEPS with Pincode Auto-Fill
// ═══════════════════════════════════════════════════════════════
function ProfileSetup({ onComplete }) {
  const [step, setStep] = useState(1);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeMsg, setPincodeMsg] = useState("");
  const [form, setForm] = useState({
    name: "", email: "", age: "", gender: "", phone: "",
    country: "India", state: "", city: "", area: "", pincode: "",
    bloodGroup: "", emergencyContact: "", emergencyName: "",
    caregiverName: "", caregiverRelation: "",
    diseases: [],
  });

  const u = (k, v) => setForm(p => ({ ...p, [k]: v }));

  // Pincode auto-fill
  const handlePincode = async (val) => {
    u("pincode", val);
    if (val.length === 6 && form.country === "India") {
      setPincodeLoading(true);
      setPincodeMsg("🔍 Looking up pincode…");
      const result = await lookupPincode(val);
      if (result) {
        setForm(p => ({ ...p, pincode: val, city: result.city, state: result.state, country: "India", area: result.area }));
        setPincodeMsg(`✅ Found: ${result.area}, ${result.city}, ${result.state}`);
      } else {
        setPincodeMsg("⚠️ Pincode not found — please fill manually");
      }
      setPincodeLoading(false);
    } else { setPincodeMsg(""); }
  };

  const toggleDisease = id => setForm(p => ({
    ...p, diseases: p.diseases.includes(id) ? p.diseases.filter(d => d !== id) : [...p.diseases, id]
  }));

  const canNext = () => {
    if (step === 1) return form.name && form.age && form.gender && form.phone;
    if (step === 2) return form.country && form.state && form.city;
    return form.diseases.length > 0;
  };

  const next = () => step < 3 ? setStep(s => s + 1) : onComplete(form);

  return (
    <div className="min-h-screen" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-5" style={{ backgroundColor: C.primary }}>
        <div className="flex items-center gap-3 mb-3">
          {step > 1 && (
            <button onClick={() => setStep(s => s - 1)} className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
              <ArrowLeft size={18} color="white" />
            </button>
          )}
          <div>
            <p className="text-sm text-white opacity-75">Step {step} of 3</p>
            <h1 className="text-xl font-black text-white">
              {step === 1 ? "Your Details" : step === 2 ? "Location" : "Your Health Conditions"}
            </h1>
          </div>
        </div>
        <div className="h-2 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.25)" }}>
          <div className="h-2 rounded-full bg-white transition-all" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
      </div>

      <div className="px-5 py-5 overflow-y-auto pb-32">
        {/* ─ Step 1: Personal ─ */}
        {step === 1 && <>
          <Inp label="Full Name" value={form.name} onChange={v => u("name", v)} placeholder="e.g. Rajesh Sharma" required />
          <Inp label="Email / Gmail" value={form.email} onChange={v => u("email", v)} placeholder="your@gmail.com" type="email" />
          <Inp label="Age" value={form.age} onChange={v => u("age", v)} placeholder="e.g. 55" type="number" required />
          <div className="mb-4">
            <label className="block text-sm font-semibold mb-2" style={{ color: C.text }}>Gender <span style={{ color: C.danger }}>*</span></label>
            <div className="flex gap-2">
              {["Male", "Female", "Other"].map(g => (
                <button key={g} onClick={() => u("gender", g)} className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ backgroundColor: form.gender === g ? C.primary : C.primaryLt, color: form.gender === g ? "white" : C.primary }}>
                  {g === "Male" ? "👨 Male" : g === "Female" ? "👩 Female" : "🧑 Other"}
                </button>
              ))}
            </div>
          </div>
          <Inp label="Mobile Number" value={form.phone} onChange={v => u("phone", v)} placeholder="10-digit number" type="tel" required />
          <div className="mb-4">
            <label className="block text-sm font-semibold mb-2" style={{ color: C.text }}>Blood Group</label>
            <div className="grid grid-cols-5 gap-2">
              {BLOOD_GROUPS.map(bg => (
                <button key={bg} onClick={() => u("bloodGroup", bg)} className="py-2.5 rounded-xl font-bold text-sm"
                  style={{ backgroundColor: form.bloodGroup === bg ? C.danger : "#FEF2F2", color: form.bloodGroup === bg ? "white" : C.danger }}>
                  {bg}
                </button>
              ))}
            </div>
          </div>
          <Inp label="Emergency Contact Name" value={form.emergencyName} onChange={v => u("emergencyName", v)} placeholder="Family member name" />
          <Inp label="Emergency Contact Number" value={form.emergencyContact} onChange={v => u("emergencyContact", v)} placeholder="Their mobile number" type="tel" />
          <Inp label="Caregiver / Guardian" value={form.caregiverName} onChange={v => u("caregiverName", v)} placeholder="Who helps you?" />
          <Sel label="Caregiver Relationship" value={form.caregiverRelation} onChange={v => u("caregiverRelation", v)}
            options={["Spouse", "Son", "Daughter", "Parent", "Sibling", "Friend", "Professional Caregiver", "Other"]} />
        </>}

        {/* ─ Step 2: Location ─ */}
        {step === 2 && <>
          <div className="mb-4 p-4 rounded-2xl" style={{ backgroundColor: C.primaryLt }}>
            <p className="text-sm font-bold mb-1" style={{ color: C.primary }}>📍 Quick Fill with Pincode</p>
            <p className="text-xs" style={{ color: C.muted }}>For India: Enter 6-digit pincode → City & State auto-fill instantly</p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold mb-1.5" style={{ color: C.text }}>Area Pincode / ZIP</label>
            <input type="number" value={form.pincode} onChange={e => handlePincode(e.target.value)}
              placeholder="Enter 6-digit pincode (e.g. 411001)"
              className="w-full px-3.5 py-3.5 text-base rounded-xl outline-none"
              style={{ border: `2px solid ${pincodeMsg.startsWith("✅") ? C.success : C.border}`, color: C.text, fontSize: 18, fontWeight: 700 }} />
            {pincodeLoading && <p className="text-xs mt-1 animate-pulse" style={{ color: C.primary }}>🔍 Fetching location…</p>}
            {pincodeMsg && !pincodeLoading && (
              <p className="text-xs mt-1 font-semibold" style={{ color: pincodeMsg.startsWith("✅") ? C.success : C.warn }}>{pincodeMsg}</p>
            )}
          </div>

          <Sel label="Country" value={form.country} onChange={v => { u("country", v); u("state", ""); }} options={COUNTRIES} required />
          <Sel label="State / Province" value={form.state} onChange={v => u("state", v)}
            options={form.country === "India" ? INDIA_STATES : ["Please type your state below"]} required />
          {form.country !== "India" && (
            <Inp label="State / Province (type)" value={form.state} onChange={v => u("state", v)} placeholder="Enter your state" required />
          )}
          <Inp label="City / District" value={form.city} onChange={v => u("city", v)} placeholder="e.g. Pune" required />
          <Inp label="Area / Locality" value={form.area} onChange={v => u("area", v)} placeholder="e.g. Hadapsar" />
        </>}

        {/* ─ Step 3: Diseases ─ */}
        {step === 3 && <>
          <p className="text-sm mb-4" style={{ color: C.muted }}>Select all conditions that apply. You can update later.</p>
          {DISEASE_CATEGORIES.map(cat => (
            <div key={cat.cat} className="mb-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">{cat.emoji}</span>
                <h3 className="text-sm font-black" style={{ color: cat.color }}>{cat.cat}</h3>
              </div>
              <div className="space-y-1.5">
                {cat.diseases.map(d => {
                  const sel = form.diseases.includes(d.id);
                  return (
                    <button key={d.id} onClick={() => toggleDisease(d.id)}
                      className="w-full flex items-center gap-3 p-3.5 rounded-xl text-left"
                      style={{ backgroundColor: sel ? C.primaryLt : "white", border: `2px solid ${sel ? C.primary : C.border}` }}>
                      <span className="text-lg">{cat.emoji}</span>
                      <span className="flex-1 text-sm font-semibold" style={{ color: sel ? C.primary : C.text }}>{d.label}</span>
                      {sel && <Check size={16} style={{ color: C.primary }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </>}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white" style={{ borderTop: `1px solid ${C.border}`, maxWidth: 480, margin: "0 auto" }}>
        <Btn onClick={next} full disabled={!canNext()}>
          {step < 3 ? "Continue →" : "✅ Start Using Life Care"}
        </Btn>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 🏠 DASHBOARD
// ═══════════════════════════════════════════════════════════════
function Dashboard({ appData, setTab }) {
  const { profile, bp, sugar, weight, spo2, medicines, doctors } = appData;
  const latestBP = bp.at(-1), latestSugar = sugar.at(-1), latestWeight = weight.at(-1), latestSpo2 = spo2.at(-1);
  const activeMeds = medicines.filter(m => m.status === "active");
  const takenMeds = activeMeds.filter(m => m.takenToday).length;
  const bpS = latestBP ? bpStatus(latestBP.sys, latestBP.dia) : null;
  const sugarS = latestSugar ? sugarStatus(latestSugar.value, latestSugar.type) : null;
  const spo2S = latestSpo2 ? spo2Status(latestSpo2.value) : null;
  const weightChange = weight.length >= 2 ? +(latestWeight.morning - weight.at(-2).morning).toFixed(1) : null;

  const alerts = [];
  if (latestBP && latestBP.sys >= 140) alerts.push({ msg: `BP high: ${latestBP.sys}/${latestBP.dia} mmHg`, lvl: "warn" });
  if (latestSugar && latestSugar.value >= 140) alerts.push({ msg: `Blood sugar elevated: ${latestSugar.value} mg/dL`, lvl: "warn" });
  if (activeMeds.length > 0 && takenMeds < activeMeds.length) alerts.push({ msg: `${activeMeds.length - takenMeds} medicines not taken today`, lvl: "info" });

  const diseases = profile.diseases.map(id => ALL_DISEASES.find(d => d.id === id)).filter(Boolean);
  const upcomingDoc = [...doctors].filter(d => d.nextDate).sort((a, b) => new Date(a.nextDate) - new Date(b.nextDate))[0];

  return (
    <div className="pb-28 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      {/* Header */}
      <div className="px-5 pt-12 pb-4" style={{ background: `linear-gradient(135deg,${C.primary} 0%,#0EA5E9 100%)` }}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-sm font-medium text-white opacity-80">{getGreeting()} 👋</p>
            <h1 className="text-xl font-black text-white">{profile.name}</h1>
            <p className="text-xs text-white opacity-65">{profile.city}, {profile.state} {profile.country !== "India" ? `· ${profile.country}` : ""} {profile.bloodGroup ? `· 🩸 ${profile.bloodGroup}` : ""}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-black"
            style={{ backgroundColor: "rgba(255,255,255,0.25)", color: "white" }}>
            {profile.name[0]}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {diseases.slice(0, 4).map(d => (
            <span key={d.id} className="text-xs px-2.5 py-1 rounded-full font-semibold text-white"
              style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
              {d.catEmoji} {d.label}
            </span>
          ))}
          {diseases.length > 4 && (
            <span className="text-xs px-2.5 py-1 rounded-full font-semibold text-white" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
              +{diseases.length - 4} more
            </span>
          )}
        </div>
        <p className="text-xs text-white opacity-50 mt-1.5">
          {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
        </p>
      </div>

      <div className="px-4 py-4">
        {/* Alerts */}
        {alerts.map((a, i) => (
          <div key={i} className="flex items-start gap-2.5 p-3.5 rounded-2xl mb-2"
            style={{ backgroundColor: a.lvl === "warn" ? C.warnLt : C.primaryLt }}>
            <AlertTriangle size={17} style={{ color: a.lvl === "warn" ? C.warn : C.primary, flexShrink: 0 }} />
            <p className="text-sm font-semibold" style={{ color: a.lvl === "warn" ? C.warn : C.primary }}>{a.msg}</p>
          </div>
        ))}

        {/* Health Cards */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          {[
            { emoji: "❤️", title: "Blood Pressure", accent: "#EF4444", value: latestBP ? `${latestBP.sys}/${latestBP.dia}` : "—", unit: latestBP ? "mmHg" : "No data", status: bpS, sub: latestBP ? `Pulse: ${latestBP.pulse}` : "" },
            { emoji: "🩸", title: "Blood Sugar", accent: "#F97316", value: latestSugar ? String(latestSugar.value) : "—", unit: latestSugar ? "mg/dL" : "No data", status: sugarS, sub: latestSugar ? (latestSugar.type === "fasting" ? "Fasting" : "Post meal") : "" },
            { emoji: "⚖️", title: "Weight", accent: "#8B5CF6", value: latestWeight?.morning ? String(latestWeight.morning) : "—", unit: "kg", status: null, sub: weightChange !== null ? `${weightChange > 0 ? "↑ +" : "↓ "}${Math.abs(weightChange)} kg` : "" },
            { emoji: "🫁", title: "SpO₂ / Oxygen", accent: "#06B6D4", value: latestSpo2 ? `${latestSpo2.value}%` : "—", unit: latestSpo2 ? `Pulse: ${latestSpo2.pulse}` : "No data", status: spo2S, sub: "" },
          ].map(card => (
            <Card key={card.title} className="p-4 relative overflow-hidden" onClick={() => setTab("health")} style={{ cursor: "pointer" }}>
              <div className="absolute top-0 left-0 w-1 h-full rounded-l-2xl" style={{ backgroundColor: card.accent }} />
              <div className="flex items-start justify-between mb-1">
                <span className="text-2xl">{card.emoji}</span>
                <Plus size={14} style={{ color: C.muted }} />
              </div>
              <p className="text-xs font-semibold mb-0.5" style={{ color: C.muted }}>{card.title}</p>
              <p className="text-2xl font-black leading-tight" style={{ color: C.text }}>{card.value}</p>
              <p className="text-xs mt-0.5" style={{ color: C.muted }}>{card.unit}</p>
              {card.status && <div className="mt-1.5"><Badge label={card.status.label} color={card.status.color} bg={card.status.bg} small /></div>}
              {card.sub && <p className="text-xs mt-0.5 font-medium" style={{ color: C.muted }}>{card.sub}</p>}
            </Card>
          ))}
        </div>

        {/* Medicines progress */}
        <Card className="p-4 mb-3" onClick={() => setTab("meds")} style={{ cursor: "pointer" }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: "#FEF3C7" }}>💊</div>
              <div>
                <p className="font-bold text-sm" style={{ color: C.text }}>Today's Medicines</p>
                <p className="text-xs" style={{ color: C.muted }}>{takenMeds} of {activeMeds.length} taken</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-2xl font-black" style={{ color: takenMeds === activeMeds.length && activeMeds.length > 0 ? C.success : C.warn }}>
                {takenMeds}/{activeMeds.length}
              </span>
              <ChevronRight size={16} style={{ color: C.muted }} />
            </div>
          </div>
          {activeMeds.length > 0 && (
            <div className="h-2 rounded-full" style={{ backgroundColor: C.border }}>
              <div className="h-2 rounded-full transition-all"
                style={{ width: `${activeMeds.length ? (takenMeds / activeMeds.length) * 100 : 0}%`, backgroundColor: takenMeds === activeMeds.length ? C.success : C.warn }} />
            </div>
          )}
        </Card>

        {/* Upcoming Doctor */}
        {upcomingDoc && (
          <Card className="p-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: C.accentLt }}>🩺</div>
              <div className="flex-1">
                <p className="font-bold text-sm" style={{ color: C.text }}>📅 {upcomingDoc.name}</p>
                <p className="text-xs" style={{ color: C.muted }}>{upcomingDoc.specialty} · {upcomingDoc.hospital}</p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: C.accent }}>{fmtDate(upcomingDoc.nextDate)} at {upcomingDoc.nextTime}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Quick actions */}
        <p className="text-base font-bold mb-2" style={{ color: C.text }}>⚡ Quick Add</p>
        <div className="grid grid-cols-4 gap-2">
          {[{ e: "❤️", l: "BP", t: "health" }, { e: "🩸", l: "Sugar", t: "health" }, { e: "⚖️", l: "Weight", t: "health" }, { e: "💊", l: "Medicine", t: "meds" }].map(q => (
            <button key={q.l} onClick={() => setTab(q.t)} className="flex flex-col items-center p-3 rounded-2xl gap-1 bg-white"
              style={{ border: `1px solid ${C.border}` }}>
              <span className="text-2xl">{q.e}</span>
              <span className="text-xs font-semibold" style={{ color: C.muted }}>{q.l}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 💊 MEDICINES SCREEN — with REAL alarm scheduler
// ═══════════════════════════════════════════════════════════════
function MedicinesScreen({ appData, updateData }) {
  const [slot, setSlot] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [viewMed, setViewMed] = useState(null);
  const [editMed, setEditMed] = useState(null);   // ← NEW: medicine being edited
  const { medicines } = appData;
  const active = medicines.filter(m => m.status === "active");
  const slotMeds = id => active.filter(m => m.timing?.includes(id));
  const display = slot === "all" ? active : slotMeds(slot);
  const taken = active.filter(m => m.takenToday).length;

  const toggleTaken = id => {
    const updated = medicines.map(m => m.id === id ? { ...m, takenToday: !m.takenToday } : m);
    updateData("medicines", updated);
    const med = medicines.find(m => m.id === id);
    if (med && !med.takenToday) {
      fireWebNotification("✅ Medicine Taken — Life Care", `${med.name} marked as taken!`);
    }
  };

  const addMed = async med => {
    const newMed = { ...med, id: genId(), status: "active", takenToday: false };
    updateData("medicines", [...medicines, newMed]);
    if (newMed.reminderEnabled) await scheduleMedAlarm(newMed);
    setShowAdd(false);
  };

  // ── SAVE EDITS to an existing medicine ──
  const saveEdit = async updatedFields => {
    const updated = medicines.map(m =>
      m.id === editMed.id ? { ...m, ...updatedFields } : m
    );
    updateData("medicines", updated);
    // Re-schedule alarm with new time if reminder is enabled
    const merged = { ...editMed, ...updatedFields };
    if (merged.reminderEnabled) {
      await cancelMedAlarm(merged.id);
      await scheduleMedAlarm(merged);
    } else {
      await cancelMedAlarm(merged.id);
    }
    setEditMed(null);
    setViewMed(null);
  };

  const deleteMed = async id => {
    await cancelMedAlarm(id);
    updateData("medicines", medicines.map(m => m.id === id ? { ...m, status: "deleted" } : m));
    setViewMed(null);
  };

  return (
    <div className="pb-28 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ backgroundColor: C.primary }}>
        <div className="flex items-center justify-between mb-1">
          <div>
            <h1 className="text-2xl font-black text-white">My Medicines</h1>
            <p className="text-sm opacity-75 text-white">{taken} of {active.length} taken today</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
            <Plus size={24} color="white" />
          </button>
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {[{ id: "all", label: "All", emoji: "💊", count: active.length }, ...SLOTS.map(s => ({ ...s, count: slotMeds(s.id).length }))].map(s => (
            <button key={s.id} onClick={() => setSlot(s.id)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-sm whitespace-nowrap"
              style={{ backgroundColor: slot === s.id ? "white" : "rgba(255,255,255,0.2)", color: slot === s.id ? C.primary : "white" }}>
              {s.emoji} {s.label}
              {s.count > 0 && <span className="w-5 h-5 rounded-full text-xs flex items-center justify-center"
                style={{ backgroundColor: slot === s.id ? C.primaryLt : "rgba(255,255,255,0.3)", color: slot === s.id ? C.primary : "white" }}>
                {s.count}
              </span>}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4">
        {display.length === 0
          ? <EmptyState emoji="💊" title="No medicines here" subtitle="Add your prescription medicines to track and set reminders" onAction={() => setShowAdd(true)} actionLabel="+ Add Medicine" />
          : <div className="space-y-2">
            {display.map(med => {
              const cat = MED_CATS.find(c => c.id === med.category);
              return (
                <Card key={med.id} className="p-4" style={{ opacity: med.takenToday ? 0.75 : 1 }}>
                  <div className="flex items-center gap-3">
                    {/* Left: tap to mark taken */}
                    <button onClick={() => toggleTaken(med.id)}
                      className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl"
                      style={{ backgroundColor: med.takenToday ? C.successLt : C.primaryLt, border: `2px solid ${med.takenToday ? C.success : C.border}` }}>
                      {med.takenToday ? "✅" : med.emoji || cat?.emoji || "💊"}
                    </button>

                    {/* Middle: tap to view details */}
                    <div className="flex-1 min-w-0" onClick={() => setViewMed(med)} style={{ cursor: "pointer" }}>
                      <p className="font-bold text-sm" style={{ color: C.text, textDecoration: med.takenToday ? "line-through" : "none" }}>{med.name}</p>
                      <p className="text-xs" style={{ color: C.muted }}>{med.dose} · {med.foodTiming}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {med.timing?.map(t => { const s = SLOTS.find(sl => sl.id === t); return s ? (
                          <span key={t} className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: C.primaryLt, color: C.primary }}>{s.emoji} {s.label}</span>
                        ) : null; })}
                        {med.reminderEnabled && (
                          <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{ backgroundColor: C.warnLt, color: C.warn }}>
                            🔔 {med.reminderHour}:{med.reminderMin} {med.reminderAmPm}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: edit button */}
                    <button onClick={() => { setEditMed(med); setViewMed(null); }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: C.primaryLt }}>
                      <Edit2 size={15} style={{ color: C.primary }} />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>}
      </div>

      {/* ADD medicine modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Medicine">
        <AddMedForm onSave={addMed} onCancel={() => setShowAdd(false)} />
      </Modal>

      {/* VIEW medicine detail modal */}
      <Modal open={!!viewMed && !editMed} onClose={() => setViewMed(null)} title="Medicine Details">
        {viewMed && !editMed && (
          <div>
            <div className="text-center mb-4">
              <div className="text-5xl mb-2">{viewMed.emoji || "💊"}</div>
              <h3 className="text-xl font-black" style={{ color: C.text }}>{viewMed.name}</h3>
              <Badge label={MED_CATS.find(c => c.id === viewMed.category)?.label || "Medicine"} color={C.primary} bg={C.primaryLt} />
            </div>
            {[
              ["💊 Dose", viewMed.dose],
              ["🔄 Frequency", viewMed.frequency],
              ["🍽️ With Food", viewMed.foodTiming],
              ["🌅 Timing", viewMed.timing?.map(t => SLOTS.find(s => s.id === t)?.label).join(", ")],
              ["🩺 Doctor", viewMed.doctor],
              ["📅 Started", fmtDate(viewMed.startDate)],
              ["⏳ Duration", viewMed.duration],
              ["🔔 Alarm", viewMed.reminderEnabled ? `${viewMed.reminderHour}:${viewMed.reminderMin} ${viewMed.reminderAmPm}` : "Not set"],
            ].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between py-2.5" style={{ borderBottom: `1px solid ${C.border}` }}>
                <span className="text-sm" style={{ color: C.muted }}>{k}</span>
                <span className="text-sm font-semibold text-right ml-4" style={{ color: C.text }}>{v}</span>
              </div>
            ))}
            {viewMed.notes && <div className="mt-3 p-3 rounded-xl" style={{ backgroundColor: C.primaryLt }}><p className="text-sm" style={{ color: C.text }}>{viewMed.notes}</p></div>}
            <div className="flex gap-3 mt-4">
              <Btn onClick={() => { setEditMed(viewMed); setViewMed(null); }} variant="secondary" full>
                <Edit2 size={16} /> Edit Medicine
              </Btn>
              <Btn onClick={() => deleteMed(viewMed.id)} variant="danger" full>
                <Trash2 size={16} /> Delete
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* EDIT medicine modal */}
      <Modal open={!!editMed} onClose={() => setEditMed(null)} title="Edit Medicine">
        {editMed && (
          <AddMedForm
            initialValues={editMed}
            onSave={saveEdit}
            onCancel={() => setEditMed(null)}
            isEdit
          />
        )}
      </Modal>
    </div>
  );
}

function AddMedForm({ onSave, onCancel, initialValues, isEdit }) {
  const defaults = {
    name: "", category: "other", emoji: "💊", dose: "1 tablet",
    frequency: "Once daily", timing: ["morning"], foodTiming: "After meal",
    doctor: "", startDate: todayStr(), duration: "Permanent", notes: "",
    reminderEnabled: false, reminderHour: "8", reminderMin: "00", reminderAmPm: "AM",
  };
  // Pre-fill with existing values when editing
  const [f, setF] = useState(initialValues ? { ...defaults, ...initialValues } : defaults);
  const u = (k, v) => setF(p => ({ ...p, [k]: v }));
  const toggleT = t => setF(p => ({ ...p, timing: p.timing.includes(t) ? p.timing.filter(x => x !== t) : [...p.timing, t] }));

  const saveWithAlarm = async () => {
    if (!f.name) return;
    if (f.reminderEnabled) {
      const perm = await checkAlarmPermission();
      if (perm !== "granted") {
        const ok = await requestAlarmPermission();
        if (!ok) { alert("Please allow notifications in phone Settings to use medicine alarms"); return; }
      }
    }
    onSave(f);
  };

  // Test alarm immediately so user knows it's working
  const testAlarm = async () => {
    const perm = await checkAlarmPermission();
    if (perm !== "granted") await requestAlarmPermission();
    fireWebNotification(
      "🔔 Test Alarm — Life Care",
      `${f.name || "Medicine"} — this is what your alarm will look like!`
    );
  };

  return (
    <div>
      <Inp label="Medicine Name" value={f.name} onChange={v => u("name", v)} placeholder="e.g. Amlodipine 5mg" required />
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2" style={{ color: C.text }}>Category</label>
        <div className="grid grid-cols-2 gap-1.5">
          {MED_CATS.map(c => (
            <button key={c.id} onClick={() => { u("category", c.id); u("emoji", c.emoji); }}
              className="flex items-center gap-2 p-2.5 rounded-xl text-left"
              style={{ backgroundColor: f.category === c.id ? C.primaryLt : "white", border: `2px solid ${f.category === c.id ? C.primary : C.border}` }}>
              <span className="text-base">{c.emoji}</span>
              <span className="text-xs font-semibold" style={{ color: f.category === c.id ? C.primary : C.text }}>{c.label}</span>
            </button>
          ))}
        </div>
      </div>
      <Inp label="Dose" value={f.dose} onChange={v => u("dose", v)} placeholder="e.g. 1 tablet, 500mg" />
      <Sel label="Frequency" value={f.frequency} onChange={v => u("frequency", v)} options={["Once daily", "Twice daily", "Three times daily", "Four times daily", "As needed", "Weekly", "Alternate days"]} />
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2" style={{ color: C.text }}>Timing</label>
        <div className="grid grid-cols-2 gap-2">
          {SLOTS.map(s => (
            <button key={s.id} onClick={() => toggleT(s.id)}
              className="flex items-center gap-2 p-3 rounded-xl"
              style={{ backgroundColor: f.timing.includes(s.id) ? C.primaryLt : "white", border: `2px solid ${f.timing.includes(s.id) ? C.primary : C.border}` }}>
              <span>{s.emoji}</span>
              <div className="text-left">
                <p className="text-sm font-semibold" style={{ color: f.timing.includes(s.id) ? C.primary : C.text }}>{s.label}</p>
                <p className="text-xs" style={{ color: C.muted }}>{s.time}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
      <Sel label="Take With Food" value={f.foodTiming} onChange={v => u("foodTiming", v)} options={FOOD_TIMING} />
      <Inp label="Doctor Name" value={f.doctor} onChange={v => u("doctor", v)} placeholder="Prescribing doctor" />
      <Inp label="Start Date" value={f.startDate} onChange={v => u("startDate", v)} type="date" />
      <div className="mb-4">
        <label className="block text-sm font-semibold mb-2" style={{ color: C.text }}>Duration</label>
        <div className="flex gap-2">
          {["Permanent", "Temporary"].map(d => (
            <button key={d} onClick={() => u("duration", d)} className="flex-1 py-3 rounded-xl font-semibold text-sm"
              style={{ backgroundColor: f.duration === d ? C.primary : C.primaryLt, color: f.duration === d ? "white" : C.primary }}>
              {d === "Permanent" ? "♾️ Permanent" : "⏳ Temporary"}
            </button>
          ))}
        </div>
      </div>
      <Inp label="Notes" value={f.notes} onChange={v => u("notes", v)} textarea placeholder="Special instructions…" />

      {/* ── REAL ALARM SECTION ── */}
      <div className="mb-5 p-4 rounded-2xl" style={{ backgroundColor: f.reminderEnabled ? C.warnLt : "#F8FAFF", border: `2px solid ${f.reminderEnabled ? C.warn : C.border}` }}>
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-sm font-bold" style={{ color: C.text }}>🔔 Medicine Alarm</p>
            <p className="text-xs" style={{ color: C.muted }}>Rings on your phone at set time</p>
          </div>
          <button onClick={() => u("reminderEnabled", !f.reminderEnabled)}
            className="relative w-13 h-7 rounded-full transition-colors"
            style={{ backgroundColor: f.reminderEnabled ? C.warn : C.border, width: 52, height: 28, position: "relative" }}>
            <span className="absolute w-5 h-5 bg-white rounded-full shadow transition-all"
              style={{ top: 4, left: f.reminderEnabled ? 28 : 4, position: "absolute" }} />
          </button>
        </div>
        {f.reminderEnabled && (
          <div className="mt-3">
            <p className="text-xs font-semibold mb-2" style={{ color: C.warn }}>Set alarm time:</p>
            <div className="flex items-center gap-2">
              <div style={{ flex: 1 }}>
                <label className="block text-xs font-bold mb-1 text-center" style={{ color: C.text }}>Hour</label>
                <div style={{ border: `2px solid ${C.border}`, borderRadius: 10, backgroundColor: "white" }}>
                  <select value={f.reminderHour} onChange={e => u("reminderHour", e.target.value)}
                    className="w-full py-2.5 text-xl font-black text-center appearance-none outline-none rounded-xl bg-transparent"
                    style={{ color: C.text }}>
                    {["1","2","3","4","5","6","7","8","9","10","11","12"].map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              </div>
              <span className="text-2xl font-black mt-3" style={{ color: C.text }}>:</span>
              <div style={{ flex: 1 }}>
                <label className="block text-xs font-bold mb-1 text-center" style={{ color: C.text }}>Minute</label>
                <div style={{ border: `2px solid ${C.border}`, borderRadius: 10, backgroundColor: "white" }}>
                  <select value={f.reminderMin} onChange={e => u("reminderMin", e.target.value)}
                    className="w-full py-2.5 text-xl font-black text-center appearance-none outline-none rounded-xl bg-transparent"
                    style={{ color: C.text }}>
                    {["00","05","10","15","20","25","30","35","40","45","50","55"].map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 text-center" style={{ color: C.text }}>AM/PM</label>
                <div className="flex flex-col gap-1">
                  {["AM", "PM"].map(ap => (
                    <button key={ap} onClick={() => u("reminderAmPm", ap)}
                      className="px-3 py-2 rounded-lg font-black text-sm"
                      style={{ backgroundColor: f.reminderAmPm === ap ? C.warn : "white", color: f.reminderAmPm === ap ? "white" : C.muted, border: `2px solid ${f.reminderAmPm === ap ? C.warn : C.border}` }}>
                      {ap}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 p-2.5 rounded-xl bg-white text-center">
              <p className="text-xs" style={{ color: C.muted }}>Alarm will ring at:</p>
              <p className="text-2xl font-black" style={{ color: C.warn }}>{f.reminderHour}:{f.reminderMin} {f.reminderAmPm}</p>
            </div>
            {/* Test alarm button */}
            <button onClick={testAlarm}
              className="w-full mt-2 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
              style={{ backgroundColor: C.warnLt, color: C.warn }}>
              🔔 Test — ring alarm now to check it works
            </button>
            <p className="text-xs mt-2 text-center" style={{ color: C.muted }}>
              {isNative
                ? "✅ This will ring on time even if the app is closed and the phone has no internet"
                : "ℹ️ Alarm rings while app is open in browser. For alarms when app is closed, install the APK."}
            </p>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Btn onClick={onCancel} variant="ghost" full>Cancel</Btn>
        <Btn onClick={saveWithAlarm} full disabled={!f.name}>
          {isEdit ? <><Check size={16} /> Save Changes</> : <><Plus size={16} /> Add Medicine</>}
        </Btn>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ❤️ HEALTH SCREEN
// ═══════════════════════════════════════════════════════════════
function HealthScreen({ appData, updateData }) {
  const [tab, setTab] = useState("bp");
  const [showAdd, setShowAdd] = useState(false);
  const add = (type, data) => { updateData(type, [...appData[type], { ...data, id: genId() }]); setShowAdd(false); };
  const TABS = [{ id: "bp", e: "❤️", l: "BP" }, { id: "sugar", e: "🩸", l: "Sugar" }, { id: "weight", e: "⚖️", l: "Weight" }, { id: "spo2", e: "🫁", l: "SpO₂" }];

  return (
    <div className="pb-28 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ backgroundColor: C.primary }}>
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-2xl font-black text-white">Health Records</h1>
          <button onClick={() => setShowAdd(true)} className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
            <Plus size={24} color="white" />
          </button>
        </div>
        <div className="flex gap-2">
          {TABS.map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); setShowAdd(false); }}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-sm"
              style={{ backgroundColor: tab === t.id ? "white" : "rgba(255,255,255,0.2)", color: tab === t.id ? C.primary : "white" }}>
              {t.e} {t.l}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4">
        {tab === "bp" && <BPTab data={appData.bp} showAdd={showAdd} setShowAdd={setShowAdd} onAdd={r => add("bp", r)} />}
        {tab === "sugar" && <SugarTab data={appData.sugar} showAdd={showAdd} setShowAdd={setShowAdd} onAdd={r => add("sugar", r)} />}
        {tab === "weight" && <WeightTab data={appData.weight} showAdd={showAdd} setShowAdd={setShowAdd} onAdd={r => add("weight", r)} />}
        {tab === "spo2" && <SpO2Tab data={appData.spo2} showAdd={showAdd} setShowAdd={setShowAdd} onAdd={r => add("spo2", r)} />}
      </div>
    </div>
  );
}

function BPTab({ data, showAdd, setShowAdd, onAdd }) {
  const latest = data.at(-1); const st = latest ? bpStatus(latest.sys, latest.dia) : null;
  const chart = data.slice(-7).map(r => ({ d: fmtDateS(r.date), sys: r.sys, dia: r.dia }));
  return (<>
    {latest ? (<Card className="p-5 mb-4"><div className="flex items-start justify-between"><div>
      <p className="text-xs font-semibold mb-1" style={{ color: C.muted }}>Latest BP</p>
      <p className="text-5xl font-black" style={{ color: C.text }}>{latest.sys}<span className="text-2xl font-bold" style={{ color: C.muted }}>/{latest.dia}</span></p>
      <p className="text-sm mt-1" style={{ color: C.muted }}>mmHg · Pulse: {latest.pulse} · {fmtDate(latest.date)}</p>
    </div>{st && <Badge label={st.label} color={st.color} bg={st.bg} />}</div></Card>)
    : <EmptyState emoji="❤️" title="No BP readings" subtitle="Track your blood pressure daily" onAction={() => setShowAdd(true)} actionLabel="+ Add Reading" />}
    {chart.length > 1 && (<Card className="p-4 mb-4"><p className="text-sm font-bold mb-2" style={{ color: C.text }}>7-Day Trend</p>
      <ResponsiveContainer width="100%" height={170}><LineChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke={C.border} /><XAxis dataKey="d" tick={{ fontSize: 10 }} /><YAxis domain={[60, 180]} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ borderRadius: 12 }} /><ReferenceLine y={140} stroke={C.danger} strokeDasharray="4 4" /><Line type="monotone" dataKey="sys" stroke="#EF4444" strokeWidth={2.5} dot={{ r: 3 }} name="Systolic" /><Line type="monotone" dataKey="dia" stroke="#F97316" strokeWidth={2.5} dot={{ r: 3 }} name="Diastolic" /></LineChart></ResponsiveContainer>
    </Card>)}
    <div className="space-y-2">{[...data].reverse().map(r => { const s = bpStatus(r.sys, r.dia); return (
      <Card key={r.id} className="p-3.5"><div className="flex items-center justify-between">
        <div><p className="text-base font-bold" style={{ color: C.text }}>{r.sys}/{r.dia} <span className="text-xs font-normal" style={{ color: C.muted }}>mmHg · Pulse: {r.pulse}</span></p>
        <p className="text-xs" style={{ color: C.muted }}>{fmtDate(r.date)} at {r.time}</p></div>
        <Badge label={s.label} color={s.color} bg={s.bg} small />
      </div></Card>); })}</div>
    <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add BP Reading"><AddBPForm onSave={onAdd} /></Modal>
  </>);
}

const AddBPForm = ({ onSave }) => {
  const [f, setF] = useState({ date: todayStr(), time: new Date().toTimeString().slice(0, 5), sys: "", dia: "", pulse: "" });
  const u = (k, v) => setF(p => ({ ...p, [k]: v }));
  return (<div>
    <div className="grid grid-cols-3 gap-3 mb-4">{[["Systolic", "sys", "120"], ["Diastolic", "dia", "80"], ["Pulse", "pulse", "72"]].map(([l, k, ph]) => (
      <div key={k}><label className="block text-xs font-bold mb-1 text-center" style={{ color: C.text }}>{l}</label>
      <input value={f[k]} onChange={e => u(k, e.target.value)} type="number" placeholder={ph} className="w-full px-2 py-3 rounded-xl text-center text-xl font-black outline-none" style={{ border: `2px solid ${C.border}`, color: C.text }} /></div>))}
    </div>
    <Inp label="Date" value={f.date} onChange={v => u("date", v)} type="date" />
    <Inp label="Time" value={f.time} onChange={v => u("time", v)} type="time" />
    <Btn onClick={() => f.sys && f.dia && onSave({ ...f, sys: +f.sys, dia: +f.dia, pulse: +f.pulse || 0 })} full disabled={!f.sys || !f.dia}><Check size={16} /> Save Reading</Btn>
  </div>);
};

function SugarTab({ data, showAdd, setShowAdd, onAdd }) {
  const latest = data.at(-1); const st = latest ? sugarStatus(latest.value, latest.type) : null;
  const chart = data.slice(-7).map(r => ({ d: fmtDateS(r.date), v: r.value }));
  return (<>
    {latest ? (<Card className="p-5 mb-4"><div className="flex items-start justify-between"><div>
      <p className="text-xs font-semibold mb-1" style={{ color: C.muted }}>Latest Blood Sugar</p>
      <p className="text-5xl font-black" style={{ color: C.text }}>{latest.value}</p>
      <p className="text-sm mt-1" style={{ color: C.muted }}>mg/dL · {latest.type === "fasting" ? "Fasting" : "Post Meal"} · {fmtDate(latest.date)}</p>
    </div>{st && <Badge label={st.label} color={st.color} bg={st.bg} />}</div></Card>)
    : <EmptyState emoji="🩸" title="No sugar readings" subtitle="Track your blood glucose levels" onAction={() => setShowAdd(true)} actionLabel="+ Add Reading" />}
    {chart.length > 1 && (<Card className="p-4 mb-4"><p className="text-sm font-bold mb-2" style={{ color: C.text }}>Sugar Trend</p>
      <ResponsiveContainer width="100%" height={155}><AreaChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke={C.border} /><XAxis dataKey="d" tick={{ fontSize: 10 }} /><YAxis domain={[60, 280]} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ borderRadius: 12 }} /><ReferenceLine y={126} stroke={C.warn} strokeDasharray="4 4" /><Area type="monotone" dataKey="v" stroke="#F97316" fill="#FEF3C7" strokeWidth={2.5} name="Sugar" /></AreaChart></ResponsiveContainer>
    </Card>)}
    <div className="space-y-2">{[...data].reverse().map(r => { const s = sugarStatus(r.value, r.type); return (
      <Card key={r.id} className="p-3.5"><div className="flex items-center justify-between">
        <div><p className="text-base font-bold" style={{ color: C.text }}>{r.value} <span className="text-xs font-normal" style={{ color: C.muted }}>mg/dL · {r.type === "fasting" ? "Fasting" : "Post Meal"}</span></p><p className="text-xs" style={{ color: C.muted }}>{fmtDate(r.date)}</p></div>
        <Badge label={s.label} color={s.color} bg={s.bg} small />
      </div></Card>); })}</div>
    <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Sugar Reading">
      <SugarForm onSave={onAdd} />
    </Modal>
  </>);
}

const SugarForm = ({ onSave }) => {
  const [f, setF] = useState({ date: todayStr(), time: new Date().toTimeString().slice(0, 5), value: "", type: "fasting" });
  const u = (k, v) => setF(p => ({ ...p, [k]: v }));
  return (<div>
    <div className="flex gap-2 mb-4">{[{ id: "fasting", l: "🌙 Fasting" }, { id: "post_meal", l: "☀️ After Meal" }, { id: "random", l: "🔀 Random" }].map(t => (
      <button key={t.id} onClick={() => u("type", t.id)} className="flex-1 py-3 rounded-xl font-semibold text-xs"
        style={{ backgroundColor: f.type === t.id ? C.primary : C.primaryLt, color: f.type === t.id ? "white" : C.primary }}>{t.l}</button>))}
    </div>
    <Inp label="Blood Sugar (mg/dL)" value={f.value} onChange={v => u("value", v)} type="number" placeholder="e.g. 120" required />
    <Inp label="Date" value={f.date} onChange={v => u("date", v)} type="date" />
    <Inp label="Time" value={f.time} onChange={v => u("time", v)} type="time" />
    <Btn onClick={() => f.value && onSave({ ...f, value: +f.value })} full disabled={!f.value}><Check size={16} /> Save</Btn>
  </div>);
};

function WeightTab({ data, showAdd, setShowAdd, onAdd }) {
  const latest = data.at(-1); const change = data.length >= 2 ? +(latest.morning - data.at(-2).morning).toFixed(1) : null;
  const chart = data.slice(-7).map(r => ({ d: fmtDateS(r.date), m: r.morning }));
  return (<>
    {latest ? (<Card className="p-5 mb-4">
      <p className="text-xs font-semibold mb-1" style={{ color: C.muted }}>Today's Weight</p>
      <div className="flex items-end gap-3"><p className="text-5xl font-black" style={{ color: C.text }}>{latest.morning}</p>
        <div className="pb-1"><p className="text-lg" style={{ color: C.muted }}>kg</p>
          {change !== null && <p className="text-sm font-bold" style={{ color: change > 0 ? C.warn : C.success }}>{change > 0 ? "↑ +" : "↓ "}{Math.abs(change)} kg</p>}</div>
      </div>
      {latest.evening && <p className="text-sm mt-1" style={{ color: C.muted }}>Evening: {latest.evening} kg</p>}
    </Card>)
    : <EmptyState emoji="⚖️" title="No weight records" subtitle="Daily weight tracking is essential for managing chronic conditions" onAction={() => setShowAdd(true)} actionLabel="+ Add Weight" />}
    {chart.length > 1 && (<Card className="p-4 mb-4"><p className="text-sm font-bold mb-2" style={{ color: C.text }}>Weight Trend</p>
      <ResponsiveContainer width="100%" height={150}><AreaChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke={C.border} /><XAxis dataKey="d" tick={{ fontSize: 10 }} /><YAxis domain={["dataMin-2", "dataMax+2"]} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ borderRadius: 12 }} /><Area type="monotone" dataKey="m" stroke="#8B5CF6" fill="#EDE9FE" strokeWidth={2.5} name="kg" /></AreaChart></ResponsiveContainer>
    </Card>)}
    <div className="space-y-2">{[...data].reverse().map(r => (
      <Card key={r.id} className="p-3.5"><p className="text-base font-bold" style={{ color: C.text }}>Morning: {r.morning} kg {r.evening ? `· Evening: ${r.evening} kg` : ""}</p><p className="text-xs" style={{ color: C.muted }}>{fmtDate(r.date)}</p></Card>))}</div>
    <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Weight">
      <WeightForm onSave={onAdd} />
    </Modal>
  </>);
}
const WeightForm = ({ onSave }) => {
  const [f, setF] = useState({ date: todayStr(), morning: "", evening: "" });
  const u = (k, v) => setF(p => ({ ...p, [k]: v }));
  return (<div><Inp label="Date" value={f.date} onChange={v => u("date", v)} type="date" /><Inp label="Morning Weight (kg)" value={f.morning} onChange={v => u("morning", v)} type="number" placeholder="e.g. 72.5" required /><Inp label="Evening Weight (kg) — Optional" value={f.evening} onChange={v => u("evening", v)} type="number" placeholder="e.g. 73.1" /><Btn onClick={() => f.morning && onSave({ ...f, morning: +f.morning, evening: f.evening ? +f.evening : null })} full disabled={!f.morning}><Check size={16} /> Save Weight</Btn></div>);
};

function SpO2Tab({ data, showAdd, setShowAdd, onAdd }) {
  const latest = data.at(-1); const st = latest ? spo2Status(latest.value) : null;
  return (<>
    {latest ? (<Card className="p-5 mb-4"><div className="flex items-start justify-between"><div>
      <p className="text-xs font-semibold mb-1" style={{ color: C.muted }}>SpO₂ / Oxygen</p>
      <p className="text-5xl font-black" style={{ color: C.text }}>{latest.value}<span className="text-2xl">%</span></p>
      <p className="text-sm mt-1" style={{ color: C.muted }}>Pulse: {latest.pulse} bpm · {fmtDate(latest.date)}</p>
    </div>{st && <Badge label={st.label} color={st.color} bg={st.bg} />}</div></Card>)
    : <EmptyState emoji="🫁" title="No SpO₂ readings" subtitle="Track your oxygen saturation" onAction={() => setShowAdd(true)} actionLabel="+ Add Reading" />}
    <div className="space-y-2">{[...data].reverse().map(r => { const s = spo2Status(r.value); return (
      <Card key={r.id} className="p-3.5"><div className="flex items-center justify-between">
        <div><p className="text-base font-bold" style={{ color: C.text }}>{r.value}% <span className="text-xs font-normal" style={{ color: C.muted }}>Pulse: {r.pulse}</span></p><p className="text-xs" style={{ color: C.muted }}>{fmtDate(r.date)}</p></div>
        <Badge label={s.label} color={s.color} bg={s.bg} small />
      </div></Card>); })}</div>
    <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add SpO₂">
      <SpO2Form onSave={onAdd} />
    </Modal>
  </>);
}
const SpO2Form = ({ onSave }) => {
  const [f, setF] = useState({ date: todayStr(), value: "", pulse: "" });
  const u = (k, v) => setF(p => ({ ...p, [k]: v }));
  return (<div>
    <div className="grid grid-cols-2 gap-3 mb-4">{[["SpO₂ %", "value", "95-100"], ["Pulse (bpm)", "pulse", "72"]].map(([l, k, ph]) => (
      <div key={k}><label className="block text-sm font-semibold mb-1.5 text-center" style={{ color: C.text }}>{l}</label><input value={f[k]} onChange={e => u(k, e.target.value)} type="number" placeholder={ph} className="w-full py-3 rounded-xl text-center text-xl font-black outline-none" style={{ border: `2px solid ${C.border}`, color: C.text }} /></div>))}
    </div>
    <Inp label="Date" value={f.date} onChange={v => u("date", v)} type="date" />
    <Btn onClick={() => f.value && onSave({ ...f, value: +f.value, pulse: +f.pulse || 0 })} full disabled={!f.value}><Check size={16} /> Save SpO₂</Btn>
  </div>);
};

// ═══════════════════════════════════════════════════════════════
// 📊 MORE SCREEN (Analytics + Emergency + Labs + Doctors + Sync + Settings)
// ═══════════════════════════════════════════════════════════════
function MoreScreen({ appData, updateData, onLogout, onSignOut, user, onRestoreData, onSignInRequest }) {
  const [sub, setSub] = useState("list");

  if (sub === "analytics") return <AnalyticsScreen appData={appData} onBack={() => setSub("list")} />;
  if (sub === "emergency") return <EmergencyCard appData={appData} onBack={() => setSub("list")} />;
  if (sub === "labs") return <LabsScreen appData={appData} updateData={updateData} onBack={() => setSub("list")} />;
  if (sub === "doctors") return <DoctorsScreen appData={appData} updateData={updateData} onBack={() => setSub("list")} />;
  if (sub === "sync") return <SyncScreen appData={appData} user={user} onBack={() => setSub("list")} onRestoreData={onRestoreData} onSignInRequest={onSignInRequest} />;
  if (sub === "settings") return <SettingsScreen appData={appData} onBack={() => setSub("list")} onLogout={onLogout} onSignOut={onSignOut} user={user} />;

  return (
    <div className="pb-28 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ backgroundColor: C.primary }}>
        <h1 className="text-2xl font-black text-white">More</h1>
        <p className="text-sm opacity-75 text-white">Analytics, emergency, labs, sync & more</p>
      </div>
      <div className="px-4 py-4 space-y-3">
        {[
          { id: "analytics", emoji: "📊", title: "Analytics & Charts", sub: "Trends for all your health data", color: C.purple, bg: C.purpleLt },
          { id: "emergency", emoji: "🆘", title: "Emergency Medical Card", sub: "Show to any doctor instantly", color: C.danger, bg: C.dangerLt },
          { id: "labs", emoji: "🧪", title: "Lab Reports & Tests", sub: "All blood tests and lab results", color: C.primary, bg: C.primaryLt },
          { id: "doctors", emoji: "🩺", title: "Doctor Visits", sub: "Appointments and specialists", color: C.accent, bg: C.accentLt },
          { id: "sync", emoji: "☁️", title: "Sync to Google Account", sub: !FIREBASE_READY ? "Setup guide for real Google sync" : user ? "Connected — backup or restore data" : "Sign in to enable sync", color: "#1A73E8", bg: "#E8F0FE" },
          { id: "settings", emoji: "⚙️", title: "Settings & Profile", sub: "Account, preferences, sign out", color: C.muted, bg: "#F1F5F9" },
        ].map(item => (
          <Card key={item.id} className="p-4" onClick={() => setSub(item.id)} style={{ cursor: "pointer" }}>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0" style={{ backgroundColor: item.bg }}>{item.emoji}</div>
              <div className="flex-1">
                <p className="font-bold text-base" style={{ color: C.text }}>{item.title}</p>
                <p className="text-sm" style={{ color: C.muted }}>{item.sub}</p>
              </div>
              <ChevronRight size={20} style={{ color: C.muted }} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AnalyticsScreen({ appData, onBack }) {
  const [period, setPeriod] = useState("week");
  const n = period === "week" ? 7 : period === "month" ? 30 : 90;
  const bpD = appData.bp.slice(-n).map(r => ({ d: fmtDateS(r.date), sys: r.sys, dia: r.dia }));
  const sgD = appData.sugar.slice(-n).map(r => ({ d: fmtDateS(r.date), v: r.value }));
  const wtD = appData.weight.slice(-n).map(r => ({ d: fmtDateS(r.date), m: r.morning }));

  return (
    <div className="pb-10 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ background: `linear-gradient(135deg,${C.purple},#6D28D9)` }}>
        <div className="flex items-center gap-3 mb-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}><ArrowLeft size={18} color="white" /></button>
          <h1 className="text-2xl font-black text-white">Analytics</h1>
        </div>
        <div className="flex gap-2">
          {[{ id: "week", l: "1 Week" }, { id: "month", l: "1 Month" }, { id: "quarter", l: "3 Months" }].map(p => (
            <button key={p.id} onClick={() => setPeriod(p.id)} className="px-3.5 py-2 rounded-xl font-bold text-sm"
              style={{ backgroundColor: period === p.id ? "white" : "rgba(255,255,255,0.2)", color: period === p.id ? C.purple : "white" }}>{p.l}</button>
          ))}
        </div>
      </div>
      <div className="px-4 py-4 space-y-4">
        {bpD.length > 1 && (<Card className="p-4"><p className="text-sm font-bold mb-3" style={{ color: C.text }}>❤️ Blood Pressure</p>
          <ResponsiveContainer width="100%" height={175}><LineChart data={bpD}><CartesianGrid strokeDasharray="3 3" stroke={C.border} /><XAxis dataKey="d" tick={{ fontSize: 9 }} /><YAxis domain={[60, 180]} tick={{ fontSize: 9 }} /><Tooltip contentStyle={{ borderRadius: 12 }} /><ReferenceLine y={140} stroke={C.danger} strokeDasharray="4 4" /><Line type="monotone" dataKey="sys" stroke="#EF4444" strokeWidth={2.5} dot={false} name="Systolic" /><Line type="monotone" dataKey="dia" stroke="#F97316" strokeWidth={2.5} dot={false} name="Diastolic" /></LineChart></ResponsiveContainer>
        </Card>)}
        {sgD.length > 1 && (<Card className="p-4"><p className="text-sm font-bold mb-3" style={{ color: C.text }}>🩸 Blood Sugar</p>
          <ResponsiveContainer width="100%" height={155}><AreaChart data={sgD}><CartesianGrid strokeDasharray="3 3" stroke={C.border} /><XAxis dataKey="d" tick={{ fontSize: 9 }} /><YAxis domain={[60, 280]} tick={{ fontSize: 9 }} /><Tooltip contentStyle={{ borderRadius: 12 }} /><Area type="monotone" dataKey="v" stroke="#F97316" fill="#FEF3C7" strokeWidth={2.5} name="mg/dL" /></AreaChart></ResponsiveContainer>
        </Card>)}
        {wtD.length > 1 && (<Card className="p-4"><p className="text-sm font-bold mb-3" style={{ color: C.text }}>⚖️ Weight (kg)</p>
          <ResponsiveContainer width="100%" height={155}><AreaChart data={wtD}><CartesianGrid strokeDasharray="3 3" stroke={C.border} /><XAxis dataKey="d" tick={{ fontSize: 9 }} /><YAxis domain={["dataMin-2", "dataMax+2"]} tick={{ fontSize: 9 }} /><Tooltip contentStyle={{ borderRadius: 12 }} /><Area type="monotone" dataKey="m" stroke="#8B5CF6" fill="#EDE9FE" strokeWidth={2.5} name="kg" /></AreaChart></ResponsiveContainer>
        </Card>)}
        {bpD.length === 0 && sgD.length === 0 && wtD.length === 0 && <EmptyState emoji="📊" title="No data yet" subtitle="Add health readings to see your trend charts" />}
      </div>
    </div>
  );
}

function EmergencyCard({ appData, onBack }) {
  const { profile, medicines } = appData;
  const activeMeds = medicines.filter(m => m.status === "active");
  const diseases = profile.diseases.map(id => ALL_DISEASES.find(d => d.id === id)).filter(Boolean);
  return (
    <div className="pb-10 overflow-y-auto" style={{ backgroundColor: "#FFF1F2" }}>
      <div className="px-5 pt-12 pb-5" style={{ backgroundColor: C.danger }}>
        <div className="flex items-center gap-3 mb-2">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}><ArrowLeft size={18} color="white" /></button>
          <div><p className="text-xs font-bold text-white opacity-75">🆘 EMERGENCY MEDICAL CARD</p><h1 className="text-xl font-black text-white">Patient Information</h1></div>
        </div>
        <p className="text-xs text-white opacity-70">Show this to any doctor or emergency responder immediately</p>
      </div>
      <div className="px-4 py-4">
        <div className="p-5 rounded-2xl mb-4 bg-white" style={{ border: `3px solid ${C.danger}` }}>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black" style={{ backgroundColor: C.dangerLt, color: C.danger }}>{profile.name[0]}</div>
            <div><h2 className="text-2xl font-black" style={{ color: C.text }}>{profile.name}</h2>
              <p className="font-semibold" style={{ color: C.muted }}>{profile.age} yrs · {profile.gender}</p>
              <p className="text-lg font-black mt-0.5" style={{ color: C.danger }}>🩸 {profile.bloodGroup || "Blood group not set"}</p></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl" style={{ backgroundColor: "#FEF2F2" }}><p className="text-xs font-bold" style={{ color: C.danger }}>📍 Location</p><p className="font-semibold text-sm" style={{ color: C.text }}>{profile.city}, {profile.state}</p></div>
            <div className="p-3 rounded-xl" style={{ backgroundColor: "#FEF2F2" }}><p className="text-xs font-bold" style={{ color: C.danger }}>📞 Emergency</p><p className="font-semibold text-sm" style={{ color: C.text }}>{profile.emergencyName || "—"}</p><p className="text-sm" style={{ color: C.muted }}>{profile.emergencyContact || "—"}</p></div>
          </div>
        </div>
        {diseases.length > 0 && (<Card className="p-4 mb-3"><p className="text-sm font-black mb-2" style={{ color: C.danger }}>🏥 Medical Conditions</p>
          <div className="flex flex-wrap gap-2">{diseases.map(d => (<span key={d.id} className="px-3 py-1.5 rounded-full text-sm font-bold" style={{ backgroundColor: C.dangerLt, color: C.danger }}>{d.catEmoji} {d.label}</span>))}</div>
        </Card>)}
        <Card className="p-4 mb-3"><p className="text-sm font-black mb-2" style={{ color: C.primary }}>💊 Current Medicines ({activeMeds.length})</p>
          <div className="space-y-1.5">{activeMeds.map(m => (<div key={m.id} className="flex items-center justify-between py-1.5" style={{ borderBottom: `1px solid ${C.border}` }}>
            <div><p className="text-sm font-semibold" style={{ color: C.text }}>{m.name}</p><p className="text-xs" style={{ color: C.muted }}>{m.dose} · {m.frequency}</p></div>
            <span className="text-lg">{m.emoji}</span>
          </div>))}</div>
        </Card>
        <div className="p-3 rounded-xl text-center" style={{ backgroundColor: C.warnLt }}>
          <p className="text-xs font-semibold" style={{ color: C.warn }}>⚠️ For reference only. Consult a qualified medical professional for treatment decisions.</p>
        </div>
      </div>
    </div>
  );
}

function LabsScreen({ appData, updateData, onBack }) {
  const [showAdd, setShowAdd] = useState(false);
  const [selTest, setSelTest] = useState("");
  const [form, setForm] = useState({ date: todayStr(), name: "", value: "", unit: "", category: "blood", normal: "" });
  const u = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const { labs = [] } = appData;

  const QUICK_TESTS = [
    { name: "Creatinine", unit: "mg/dL", normal: "0.6–1.2", cat: "kidney" },
    { name: "eGFR", unit: "mL/min", normal: ">60", cat: "kidney" },
    { name: "Hemoglobin", unit: "g/dL", normal: "12–17", cat: "blood" },
    { name: "HbA1c", unit: "%", normal: "<5.7", cat: "diabetes" },
    { name: "Fasting Sugar", unit: "mg/dL", normal: "70–100", cat: "diabetes" },
    { name: "Potassium", unit: "mEq/L", normal: "3.5–5.0", cat: "kidney" },
    { name: "Urea / BUN", unit: "mg/dL", normal: "7–25", cat: "kidney" },
    { name: "Sodium", unit: "mEq/L", normal: "136–145", cat: "kidney" },
    { name: "Phosphorus", unit: "mg/dL", normal: "2.5–4.5", cat: "kidney" },
    { name: "Calcium", unit: "mg/dL", normal: "8.5–10.5", cat: "kidney" },
    { name: "Albumin", unit: "g/dL", normal: "3.5–5.0", cat: "blood" },
    { name: "Total Cholesterol", unit: "mg/dL", normal: "<200", cat: "lipid" },
    { name: "HDL Cholesterol", unit: "mg/dL", normal: ">40", cat: "lipid" },
    { name: "LDL Cholesterol", unit: "mg/dL", normal: "<100", cat: "lipid" },
    { name: "Triglycerides", unit: "mg/dL", normal: "<150", cat: "lipid" },
    { name: "TSH (Thyroid)", unit: "mIU/L", normal: "0.4–4.0", cat: "thyroid" },
    { name: "T3", unit: "ng/dL", normal: "80–200", cat: "thyroid" },
    { name: "T4 / Free T4", unit: "ng/dL", normal: "4.5–12.5", cat: "thyroid" },
    { name: "PSA (Prostate)", unit: "ng/mL", normal: "<4.0", cat: "cancer" },
    { name: "CEA (Cancer marker)", unit: "ng/mL", normal: "<3.0", cat: "cancer" },
    { name: "Ferritin", unit: "ng/mL", normal: "12–300", cat: "blood" },
    { name: "Vitamin B12", unit: "pg/mL", normal: "200–900", cat: "vitamin" },
    { name: "Vitamin D", unit: "ng/mL", normal: "30–100", cat: "vitamin" },
    { name: "Uric Acid", unit: "mg/dL", normal: "2.4–6.0", cat: "blood" },
    { name: "CRP (C-Reactive Protein)", unit: "mg/L", normal: "<5", cat: "blood" },
  ];

  const addLab = () => {
    if (!form.name || !form.value) return;
    updateData("labs", [...labs, { ...form, id: genId() }]);
    setForm({ date: todayStr(), name: "", value: "", unit: "", category: "blood", normal: "" });
    setSelTest("");
    setShowAdd(false);
  };

  const byDate = [...labs].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="pb-28 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ backgroundColor: C.primary }}>
        <div className="flex items-center gap-3 mb-2">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}><ArrowLeft size={18} color="white" /></button>
          <h1 className="text-2xl font-black text-white">Lab Reports</h1>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
          <Plus size={16} /> Add Test Result
        </button>
      </div>
      <div className="px-4 py-4">
        {byDate.length === 0
          ? <EmptyState emoji="🧪" title="No lab reports" subtitle="Add your blood test results to track your health over time" onAction={() => setShowAdd(true)} actionLabel="+ Add Result" />
          : <div className="space-y-2">{byDate.map(lab => (
            <Card key={lab.id} className="p-3.5">
              <div className="flex items-center justify-between">
                <div><p className="font-bold text-sm" style={{ color: C.text }}>{lab.name}</p><p className="text-xs" style={{ color: C.muted }}>{fmtDate(lab.date)} · Normal: {lab.normal}</p></div>
                <div className="text-right"><p className="text-xl font-black" style={{ color: C.text }}>{lab.value}</p><p className="text-xs" style={{ color: C.muted }}>{lab.unit}</p></div>
              </div>
            </Card>))}</div>}
      </div>
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Lab Result">
        <div>
          <p className="text-sm font-semibold mb-2" style={{ color: C.text }}>Quick select test:</p>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto mb-4 p-1">
            {QUICK_TESTS.map(t => (
              <button key={t.name} onClick={() => { u("name", t.name); u("unit", t.unit); u("normal", t.normal); u("category", t.cat); setSelTest(t.name); }}
                className="px-2.5 py-1.5 rounded-full text-xs font-semibold"
                style={{ backgroundColor: selTest === t.name ? C.primary : C.primaryLt, color: selTest === t.name ? "white" : C.primary }}>
                {t.name}
              </button>
            ))}
          </div>
          <Inp label="Test Name" value={form.name} onChange={v => u("name", v)} placeholder="e.g. Creatinine" required />
          <div className="grid grid-cols-2 gap-3">
            <Inp label="Result" value={form.value} onChange={v => u("value", v)} placeholder="4.2" required />
            <Inp label="Unit" value={form.unit} onChange={v => u("unit", v)} placeholder="mg/dL" />
          </div>
          <Inp label="Normal Range" value={form.normal} onChange={v => u("normal", v)} placeholder="e.g. 0.6–1.2" />
          <Inp label="Date" value={form.date} onChange={v => u("date", v)} type="date" />
          <Btn onClick={addLab} full disabled={!form.name || !form.value}><Plus size={16} /> Add Result</Btn>
        </div>
      </Modal>
    </div>
  );
}

function DoctorsScreen({ appData, updateData, onBack }) {
  const [showAdd, setShowAdd] = useState(false);
  const { doctors = [] } = appData;
  const [form, setForm] = useState({ name: "", specialty: "General Physician", hospital: "", phone: "", nextDate: "", nextTime: "", notes: "" });
  const u = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const addDoc = () => { if (!form.name) return; updateData("doctors", [...doctors, { ...form, id: genId() }]); setForm({ name: "", specialty: "General Physician", hospital: "", phone: "", nextDate: "", nextTime: "", notes: "" }); setShowAdd(false); };

  return (
    <div className="pb-28 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ backgroundColor: C.accent }}>
        <div className="flex items-center gap-3 mb-2">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}><ArrowLeft size={18} color="white" /></button>
          <h1 className="text-2xl font-black text-white">Doctor Visits</h1>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
          <Plus size={16} /> Add Doctor
        </button>
      </div>
      <div className="px-4 py-4">
        {doctors.length === 0 ? <EmptyState emoji="🩺" title="No doctors added" subtitle="Track your specialists and upcoming appointments" onAction={() => setShowAdd(true)} actionLabel="+ Add Doctor" />
          : <div className="space-y-3">{[...doctors].sort((a, b) => new Date(a.nextDate || "9999") - new Date(b.nextDate || "9999")).map(doc => (
            <Card key={doc.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl" style={{ backgroundColor: C.accentLt }}>🩺</div>
                <div className="flex-1">
                  <p className="font-bold text-base" style={{ color: C.text }}>{doc.name}</p>
                  <p className="text-sm" style={{ color: C.muted }}>{doc.specialty}</p>
                  {doc.hospital && <p className="text-sm" style={{ color: C.muted }}>🏥 {doc.hospital}</p>}
                  {doc.nextDate && <p className="text-sm font-semibold mt-0.5" style={{ color: C.accent }}>📅 {fmtDate(doc.nextDate)} {doc.nextTime && `at ${doc.nextTime}`}</p>}
                  {doc.phone && <p className="text-xs" style={{ color: C.muted }}>📞 {doc.phone}</p>}
                </div>
              </div>
            </Card>))}</div>}
      </div>
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Doctor">
        <div>
          <Inp label="Doctor Name" value={form.name} onChange={v => u("name", v)} placeholder="e.g. Dr. Ajay Sharma" required />
          <Sel label="Specialty" value={form.specialty} onChange={v => u("specialty", v)} options={["General Physician", "Nephrologist", "Cardiologist", "Diabetologist", "Oncologist", "Neurologist", "Pulmonologist", "Rheumatologist", "Endocrinologist", "Gastroenterologist", "Hepatologist", "Hematologist", "Psychiatrist", "Orthopedic", "Urologist", "Gynecologist", "Ophthalmologist", "Dermatologist", "Other"]} />
          <Inp label="Hospital / Clinic" value={form.hospital} onChange={v => u("hospital", v)} placeholder="Hospital name and city" />
          <Inp label="Phone / Contact" value={form.phone} onChange={v => u("phone", v)} type="tel" placeholder="Doctor's contact" />
          <Inp label="Next Appointment" value={form.nextDate} onChange={v => u("nextDate", v)} type="date" />
          <Inp label="Appointment Time" value={form.nextTime} onChange={v => u("nextTime", v)} type="time" />
          <Inp label="Purpose / Notes" value={form.notes} onChange={v => u("notes", v)} textarea placeholder="Reason for visit, tests needed…" />
          <Btn onClick={addDoc} full disabled={!form.name}><Plus size={16} /> Add Doctor</Btn>
        </div>
      </Modal>
    </div>
  );
}

function SyncScreen({ appData, user, onBack, onRestoreData, onSignInRequest }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [online, setOnline] = useState(true);
  const [lastSync, setLastSync] = useState(LS.load("lastSync"));
  const [tab, setTab] = useState("local"); // "local" | "google"

  useEffect(() => {
    getNetworkStatus().then(setOnline);
    return watchNetworkStatus(setOnline);
  }, []);

  // ── LOCAL BACKUP: Export all data as a JSON file ──
  const exportLocal = () => {
    const json = JSON.stringify(appData, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `LifeCare-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ type: "success", text: "✅ Backup file downloaded! Save it to Google Drive for safekeeping." });
  };

  // ── LOCAL RESTORE: Import from a JSON backup file ──
  const importLocal = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data.profile) { setMsg({ type: "error", text: "Invalid backup file — profile data missing." }); return; }
        onRestoreData(data);
        setMsg({ type: "success", text: "✅ Data restored from backup file!" });
      } catch (err) {
        setMsg({ type: "error", text: "Could not read file. Make sure it's a Life Care backup .json file." });
      }
    };
    reader.readAsText(file);
  };

  // ── GOOGLE SYNC: push ──
  const doPush = async () => {
    if (!online) { setMsg({ type: "error", text: "⚠️ Connect to WiFi or mobile data first." }); return; }
    if (!user) { setMsg({ type: "error", text: "Sign in with Google first." }); return; }
    setBusy(true); setMsg(null);
    try {
      await pushToCloud(user.uid, appData);
      const now = new Date().toLocaleString("en-IN");
      LS.save("lastSync", now); setLastSync(now);
      setMsg({ type: "success", text: "✅ All data backed up to your Google account!" });
    } catch (e) { setMsg({ type: "error", text: "Sync failed: " + e.message }); }
    setBusy(false);
  };

  // ── GOOGLE SYNC: pull ──
  const doPull = async () => {
    if (!online) { setMsg({ type: "error", text: "⚠️ Connect to internet first." }); return; }
    if (!user) { setMsg({ type: "error", text: "Sign in with Google first." }); return; }
    setBusy(true); setMsg(null);
    try {
      const cloud = await pullFromCloud(user.uid);
      if (cloud) { onRestoreData(cloud); setMsg({ type: "success", text: "✅ Data restored from your Google account!" }); }
      else { setMsg({ type: "error", text: "No backup found for this Google account yet. Do a backup first." }); }
    } catch (e) { setMsg({ type: "error", text: "Restore failed: " + e.message }); }
    setBusy(false);
  };

  // Summary stats
  const meds = (appData.medicines || []).filter(m => m.status === "active").length;
  const bpCount = (appData.bp || []).length;
  const labCount = (appData.labs || []).length;

  return (
    <div className="pb-10 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ background: "linear-gradient(135deg,#1A73E8,#4285F4)" }}>
        <div className="flex items-center gap-3 mb-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "rgba(255,255,255,0.2)" }}><ArrowLeft size={18} color="white" /></button>
          <div>
            <h1 className="text-2xl font-black text-white">Backup & Sync</h1>
            <p className="text-sm opacity-75 text-white">Your data is always saved locally on this phone</p>
          </div>
        </div>
        {/* Tab switcher */}
        <div className="flex gap-2">
          <button onClick={() => setTab("local")}
            className="flex-1 py-2.5 rounded-xl font-bold text-sm"
            style={{ backgroundColor: tab === "local" ? "white" : "rgba(255,255,255,0.2)", color: tab === "local" ? "#1A73E8" : "white" }}>
            📁 Local Backup
          </button>
          <button onClick={() => setTab("google")}
            className="flex-1 py-2.5 rounded-xl font-bold text-sm"
            style={{ backgroundColor: tab === "google" ? "white" : "rgba(255,255,255,0.2)", color: tab === "google" ? "#1A73E8" : "white" }}>
            ☁️ Google Sync
          </button>
        </div>
      </div>

      <div className="px-4 py-4">
        {/* Data Summary Card */}
        <Card className="p-4 mb-4">
          <p className="text-sm font-bold mb-2" style={{ color: C.text }}>📊 Your Saved Data</p>
          <div className="grid grid-cols-3 gap-2">
            {[["💊", meds, "Medicines"], ["❤️", bpCount, "BP Records"], ["🧪", labCount, "Lab Tests"]].map(([e, n, l]) => (
              <div key={l} className="text-center p-2 rounded-xl" style={{ backgroundColor: C.primaryLt }}>
                <p className="text-xl">{e}</p>
                <p className="text-lg font-black" style={{ color: C.primary }}>{n}</p>
                <p className="text-xs" style={{ color: C.muted }}>{l}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 p-2 rounded-xl text-center" style={{ backgroundColor: C.successLt }}>
            <p className="text-xs font-bold" style={{ color: C.success }}>✅ All data saved locally on this phone — works fully offline</p>
          </div>
        </Card>

        {msg && (
          <div className="p-3 rounded-xl mb-4" style={{ backgroundColor: msg.type === "success" ? C.successLt : C.dangerLt }}>
            <p className="text-sm font-semibold" style={{ color: msg.type === "success" ? C.success : C.danger }}>{msg.text}</p>
          </div>
        )}

        {/* ── LOCAL BACKUP TAB ── */}
        {tab === "local" && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl" style={{ backgroundColor: C.primaryLt, border: `2px solid ${C.primary}` }}>
              <p className="text-sm font-black mb-1" style={{ color: C.primary }}>📁 Local Backup — works without internet</p>
              <p className="text-xs" style={{ color: C.muted }}>Downloads all your data as a file. You can save it to Google Drive, WhatsApp, or email for safekeeping.</p>
            </div>

            <button onClick={exportLocal}
              className="w-full py-4 rounded-2xl font-bold text-base text-white flex items-center justify-center gap-2"
              style={{ backgroundColor: C.primary }}>
              ⬇️ Download Backup File
            </button>

            <div className="p-4 rounded-2xl" style={{ backgroundColor: "#F8FAFF", border: `1px solid ${C.border}` }}>
              <p className="text-sm font-bold mb-1" style={{ color: C.text }}>⬆️ Restore from Backup File</p>
              <p className="text-xs mb-3" style={{ color: C.muted }}>Select a Life Care backup .json file that you downloaded earlier</p>
              <label className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                style={{ backgroundColor: C.accentLt, color: C.accent }}>
                <input type="file" accept=".json" onChange={importLocal} style={{ display: "none" }} />
                📂 Choose Backup File to Restore
              </label>
            </div>

            <div className="p-3 rounded-xl" style={{ backgroundColor: C.warnLt }}>
              <p className="text-xs font-semibold" style={{ color: C.warn }}>
                💡 Tip: After downloading, upload the file to your Google Drive or send to yourself on WhatsApp so you always have a safe copy.
              </p>
            </div>
          </div>
        )}

        {/* ── GOOGLE SYNC TAB ── */}
        {tab === "google" && (
          <div className="space-y-3">
            {!FIREBASE_READY ? (
              <div>
                <div className="p-4 rounded-2xl mb-3" style={{ backgroundColor: C.warnLt, border: `2px solid ${C.warn}` }}>
                  <p className="text-base font-black mb-1" style={{ color: C.warn }}>⚙️ One-time setup needed</p>
                  <p className="text-sm mb-2" style={{ color: C.text }}>Google Sync requires a free Firebase project (5 minutes). Until then, use Local Backup above — it works without any setup.</p>
                  <p className="text-xs" style={{ color: C.muted }}>See the chat for step-by-step Firebase setup instructions.</p>
                </div>
                <div className="p-3 rounded-xl" style={{ backgroundColor: C.successLt }}>
                  <p className="text-xs font-bold mb-1" style={{ color: C.success }}>✅ Your data is safe right now</p>
                  <p className="text-xs" style={{ color: C.success }}>Everything is stored on this phone. Use the Local Backup tab to download a copy.</p>
                </div>
              </div>
            ) : (
              <>
                <Card className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: "#E8F0FE" }}>
                      {user?.photoURL ? <img src={user.photoURL} alt="" style={{ width: 56, height: 56, borderRadius: 16 }} /> : <span className="text-2xl">👤</span>}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold" style={{ color: C.text }}>{user ? user.displayName : "Not signed in"}</p>
                      <p className="text-sm" style={{ color: C.muted }}>{user ? user.email : "Sign in to enable sync"}</p>
                      {!user && <button onClick={onSignInRequest} className="mt-2 px-4 py-2 rounded-xl font-bold text-sm text-white" style={{ backgroundColor: C.primary }}>Sign in with Google</button>}
                      {user && <span className="text-xs font-bold px-2 py-1 rounded-full" style={{ backgroundColor: C.successLt, color: C.success }}>✅ Connected</span>}
                    </div>
                  </div>
                </Card>
                {lastSync && <p className="text-xs text-center" style={{ color: C.muted }}>Last synced: {lastSync}</p>}
                <button onClick={doPush} disabled={busy || !user || !online}
                  className="w-full py-4 rounded-2xl font-bold text-base text-white flex items-center justify-center gap-2 disabled:opacity-50"
                  style={{ backgroundColor: "#1A73E8" }}>
                  {busy ? "Working…" : <><Cloud size={18} /> Backup to Google Cloud</>}
                </button>
                <button onClick={doPull} disabled={busy || !user || !online}
                  className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 disabled:opacity-50"
                  style={{ backgroundColor: C.primaryLt, color: C.primary }}>
                  {busy ? "Working…" : <><RefreshCw size={18} /> Restore from Google Cloud</>}
                </button>
                <div className="p-3 rounded-xl" style={{ backgroundColor: C.warnLt }}>
                  <p className="text-xs font-semibold" style={{ color: C.warn }}>ℹ️ Sync needs internet. All other features work offline.</p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsScreen({ appData, onBack, onLogout, onSignOut }) {
  const { profile } = appData;
  const [confirmReset, setConfirmReset] = useState(false);
  const diseases = profile.diseases.map(id => ALL_DISEASES.find(d => d.id === id)).filter(Boolean);

  return (
    <div className="pb-10 overflow-y-auto" style={{ backgroundColor: C.bg }}>
      <div className="px-5 pt-12 pb-4" style={{ backgroundColor: "#475569" }}>
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}><ArrowLeft size={18} color="white" /></button>
          <h1 className="text-2xl font-black text-white">Settings & Profile</h1>
        </div>
      </div>
      <div className="px-4 py-4">
        <Card className="p-4 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black" style={{ backgroundColor: C.primaryLt, color: C.primary }}>{profile.name[0]}</div>
            <div>
              <p className="font-black text-lg" style={{ color: C.text }}>{profile.name}</p>
              <p className="text-sm" style={{ color: C.muted }}>{profile.email || "No email set"}</p>
              <p className="text-sm font-semibold" style={{ color: C.muted }}>{profile.age} yrs · {profile.gender} {profile.bloodGroup ? `· 🩸 ${profile.bloodGroup}` : ""}</p>
            </div>
          </div>
        </Card>
        <div className="space-y-2 mb-4">
          {[
            { e: "📍", l: "Location", v: `${profile.area ? profile.area + ", " : ""}${profile.city}, ${profile.state}, ${profile.country}${profile.pincode ? " — " + profile.pincode : ""}` },
            { e: "📞", l: "Mobile", v: profile.phone },
            { e: "🚨", l: "Emergency Contact", v: `${profile.emergencyName || "—"} · ${profile.emergencyContact || "—"}` },
            { e: "👨‍👩‍👧", l: "Caregiver", v: profile.caregiverName ? `${profile.caregiverName} (${profile.caregiverRelation})` : "—" },
          ].map(item => (<Card key={item.l} className="p-3.5"><div className="flex items-center gap-3">
            <span className="text-xl">{item.e}</span><div><p className="text-xs font-semibold" style={{ color: C.muted }}>{item.l}</p><p className="font-semibold text-sm" style={{ color: C.text }}>{item.v}</p></div>
          </div></Card>))}
        </div>
        {diseases.length > 0 && (<Card className="p-4 mb-4">
          <p className="text-sm font-bold mb-2" style={{ color: C.text }}>🏥 Health Conditions</p>
          <div className="flex flex-wrap gap-1.5">{diseases.map(d => (<span key={d.id} className="px-2.5 py-1.5 rounded-full text-xs font-semibold" style={{ backgroundColor: C.primaryLt, color: C.primary }}>{d.catEmoji} {d.label}</span>))}</div>
        </Card>)}
        <Card className="p-4 mb-5" style={{ backgroundColor: C.primaryLt }}>
          <p className="text-sm font-bold" style={{ color: C.primary }}>📱 Life Care v2.0</p>
          <p className="text-xs mt-1" style={{ color: C.muted }}>All diseases · 100+ conditions · Real alarms · Free forever</p>
        </Card>

        <button onClick={onSignOut} className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-base mb-3"
          style={{ backgroundColor: C.primaryLt, color: C.primary, border: `2px solid ${C.primary}` }}>
          <LogOut size={18} /> Sign Out
        </button>
        <p className="text-xs text-center mb-4" style={{ color: C.muted }}>Your data stays saved. Sign in again to restore it.</p>

        {!confirmReset
          ? (<><button onClick={() => setConfirmReset(true)} className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-base"
              style={{ backgroundColor: C.dangerLt, color: C.danger }}>
              <Trash2 size={18} /> Reset All Data
            </button><p className="text-xs text-center mt-2" style={{ color: C.muted }}>⚠️ Permanently deletes all health records</p></>)
          : (<div className="p-4 rounded-2xl" style={{ backgroundColor: C.dangerLt, border: `2px solid ${C.danger}` }}>
            <p className="text-sm font-black text-center mb-1" style={{ color: C.danger }}>⚠️ Are you sure?</p>
            <p className="text-xs text-center mb-3" style={{ color: C.danger }}>This will permanently delete ALL medicines, vitals, lab reports and doctor records.</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmReset(false)} className="flex-1 py-3 rounded-xl font-bold" style={{ backgroundColor: "#F1F5F9", color: C.muted }}>Cancel</button>
              <button onClick={onLogout} className="flex-1 py-3 rounded-xl font-bold text-white" style={{ backgroundColor: C.danger }}>Yes, Delete All</button>
            </div>
          </div>)}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ⬇️ BOTTOM NAVIGATION
// ═══════════════════════════════════════════════════════════════
function BottomNav({ active, setTab }) {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white flex items-center justify-around pt-2 pb-5 px-1"
      style={{ borderTop: `1px solid ${C.border}`, maxWidth: 480, margin: "0 auto", zIndex: 40, boxShadow: "0 -4px 20px rgba(0,0,0,0.07)" }}>
      {[{ id: "home", e: "🏠", l: "Home" }, { id: "meds", e: "💊", l: "Medicines" }, { id: "health", e: "❤️", l: "Health" }, { id: "more", e: "⋯", l: "More" }].map(t => (
        <button key={t.id} onClick={() => setTab(t.id)} className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl"
          style={{ backgroundColor: active === t.id ? C.primaryLt : "transparent", minWidth: 64 }}>
          <span className="text-2xl">{t.e}</span>
          <span className="text-xs font-semibold" style={{ color: active === t.id ? C.primary : C.muted }}>{t.l}</span>
        </button>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// 🚀 MAIN APP
// ═══════════════════════════════════════════════════════════════
const INIT = { profile: null, medicines: [], bp: [], sugar: [], weight: [], spo2: [], labs: [], doctors: [] };

export default function App() {
  const [screen, setScreen] = useState("login");
  const [tab, setTab] = useState("home");
  const [appData, setAppData] = useState(INIT);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null); // Firebase Google user, or null = offline/guest
  const medsRef = useRef([]);

  // ── Load locally saved data (offline source of truth) ──
  useEffect(() => {
    const profile = LS.load("profile");
    if (profile) {
      const keys = ["medicines", "bp", "sugar", "weight", "spo2", "labs", "doctors"];
      const data = { profile };
      keys.forEach(k => { data[k] = LS.load(k) || []; });
      setAppData(data);
      medsRef.current = data.medicines || [];
      // ← FIXED: Go to login/welcome screen even when profile exists.
      // LoginScreen shows a "Continue as [name]" button for fast re-entry.
      // This also handles the case where user wants to switch accounts.
      setScreen("login");
      if (isNative) { createNotificationChannel().then(() => syncAllAlarms(data.medicines || [])); }
    }
    setReady(true);
    requestAlarmPermission();

    // ── IMPORTANT: Check if user just came back from Google sign-in redirect ──
    // signInWithRedirect sends user to Google, then Google redirects them BACK to the app.
    // When the app reloads after that redirect, we catch the result here.
    if (FIREBASE_READY) {
      checkRedirectResult().then(async (googleUser) => {
        if (googleUser) {
          setUser(googleUser);
          // Try to restore existing cloud data for this user
          try {
            const cloudData = await pullFromCloud(googleUser.uid);
            if (cloudData && cloudData.profile) {
              setAppData(cloudData);
              medsRef.current = cloudData.medicines || [];
              if (isNative) syncAllAlarms(cloudData.medicines || []);
            }
          } catch (e) { /* no cloud data yet, that's fine */ }
          // Go to setup if no profile exists yet
          setScreen(prev => {
            const localProfile = LS.load("profile");
            return localProfile ? "main" : "setup";
          });
        }
      }).catch(() => {});
    }
  }, []);

  // ── Watch Firebase auth state (stays signed in across app restarts) ──
  useEffect(() => {
    if (!FIREBASE_READY) return;
    const unsub = watchAuthState((u) => setUser(u));
    return unsub;
  }, []);

  // ── Auto-save every change to local storage (works fully offline) ──
  useEffect(() => {
    if (!ready || !appData.profile) return;
    const keys = ["profile", "medicines", "bp", "sugar", "weight", "spo2", "labs", "doctors"];
    keys.forEach(k => LS.save(k, appData[k]));
    medsRef.current = appData.medicines || [];
  }, [appData, ready]);

  // ── Web-only fallback alarm poller (native handles this via OS instead) ──
  useEffect(() => {
    const timer = startWebAlarmPoller(() => medsRef.current);
    return () => clearInterval(timer);
  }, []);

  const updateData = useCallback((key, value) => {
    setAppData(prev => ({ ...prev, [key]: value }));
  }, []);

  // Guest / returning user path
  const handleContinueGuest = (mode) => {
    if (mode === "existing" && appData.profile) {
      setScreen("main"); // fast re-entry with existing local data
    } else {
      setScreen("setup"); // new user — collect profile details
    }
  };

  // Google sign-in succeeded on the login screen
  const handleGoogleSignedIn = (googleUser, cloudData) => {
    setUser(googleUser);
    if (cloudData && cloudData.profile) {
      // Returning user — restore everything from their last backup
      setAppData(cloudData);
      medsRef.current = cloudData.medicines || [];
      if (isNative) syncAllAlarms(cloudData.medicines || []);
      setScreen("main");
    } else {
      // New Google account — go through profile setup, then auto-backup once
      setScreen("setup");
    }
  };

  const handleSetup = async (form) => {
    const newData = { ...appData, profile: form };
    setAppData(newData);
    setScreen("main");
    // If already signed in with Google, silently create their first cloud backup
    if (user && FIREBASE_READY) {
      try { await pushToCloud(user.uid, newData); LS.save("lastSync", new Date().toLocaleString("en-IN")); } catch (e) {}
    }
  };

  // Sign in from inside the app (e.g. guest user later wants to enable sync)
  const handleSignInRequest = async () => {
    try {
      await signInGoogle(); // redirects the page; result caught on reload
    } catch (e) { /* user cancelled or offline */ }
  };

  // Pull-to-restore from the Sync screen
  const handleRestoreData = (cloudData) => {
    setAppData(cloudData);
    medsRef.current = cloudData.medicines || [];
    if (isNative) syncAllAlarms(cloudData.medicines || []);
  };

  // Sign out — keeps local data intact, just disconnects the Google session
  const handleSignOut = async () => {
    if (FIREBASE_READY) { try { await signOutGoogle(); } catch (e) {} }
    setUser(null);
    setScreen("login");
  };

  // Full reset — wipes everything locally (does not touch cloud backup)
  const handleReset = () => { LS.clear(); setAppData(INIT); medsRef.current = []; setScreen("login"); };

  if (!ready) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
      <div className="text-center"><div className="text-5xl mb-3">🏥</div><p className="font-bold text-lg" style={{ color: C.primary }}>Life Care</p><p className="text-sm" style={{ color: C.muted }}>Loading…</p></div>
    </div>
  );

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", position: "relative", backgroundColor: C.bg, fontFamily: "system-ui,-apple-system,sans-serif" }}>
      {screen === "login" && <LoginScreen onContinue={handleContinueGuest} onGoogleSignedIn={handleGoogleSignedIn} existingProfile={appData.profile} />}
      {screen === "setup" && <ProfileSetup onComplete={handleSetup} />}
      {screen === "main" && appData.profile && <>
        {tab === "home" && <Dashboard appData={appData} updateData={updateData} setTab={setTab} />}
        {tab === "meds" && <MedicinesScreen appData={appData} updateData={updateData} />}
        {tab === "health" && <HealthScreen appData={appData} updateData={updateData} />}
        {tab === "more" && <MoreScreen appData={appData} updateData={updateData} onLogout={handleReset} onSignOut={handleSignOut} user={user} onRestoreData={handleRestoreData} onSignInRequest={handleSignInRequest} />}
        <BottomNav active={tab} setTab={setTab} />
      </>}
    </div>
  );
}
