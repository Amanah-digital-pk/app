import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  BriefcaseBusiness, Building2, Car, CheckCircle2, ChevronRight,
  CircleUserRound, Clock3, Compass, HeartHandshake, Home, Languages, MapPin,
  Menu, MessageCircleQuestion, Search, ShieldCheck, Sparkles, Star, Stethoscope,
  UserRoundPlus, UsersRound, WalletCards, Wrench, X
} from 'lucide-react';
import './styles.css';
import { DevelopmentWorkspace } from './development-workspace';
import { AmanahAuthProvider } from './auth-session';
import { developmentBackendEnabled } from './amanah-backend';

type Lang = 'en' | 'ur';
type Tab = 'home' | 'discover' | 'trust' | 'profile';
type Audience = 'household' | 'professional';

type Service = {
  name: string;
  ur: string;
  group: string;
  groupUr: string;
  icon: React.ReactNode;
};

type Worker = {
  name: string;
  role: string;
  roleUr: string;
  city: string;
  cityUr: string;
  score: number;
  jobs: number;
  repeat: number;
  available: boolean;
};

const services: Service[] = [
  {name: 'Household help', ur: 'گھریلو مدد', group: 'Home', groupUr: 'گھر', icon: <Home/>},
  {name: 'Cleaning', ur: 'صفائی', group: 'Home', groupUr: 'گھر', icon: <Sparkles/>},
  {name: 'Cooking', ur: 'کھانا پکانا', group: 'Home', groupUr: 'گھر', icon: <BriefcaseBusiness/>},
  {name: 'Electrician', ur: 'الیکٹریشن', group: 'Repairs', groupUr: 'مرمت', icon: <Wrench/>},
  {name: 'Plumber', ur: 'پلمبر', group: 'Repairs', groupUr: 'مرمت', icon: <Wrench/>},
  {name: 'Carpenter', ur: 'بڑھئی', group: 'Repairs', groupUr: 'مرمت', icon: <Wrench/>},
  {name: 'Driver', ur: 'ڈرائیور', group: 'Mobility', groupUr: 'سفر', icon: <Car/>},
  {name: 'Caregiver', ur: 'تیماردار', group: 'Care', groupUr: 'دیکھ بھال', icon: <HeartHandshake/>},
  {name: 'Nurse', ur: 'نرس', group: 'Care', groupUr: 'دیکھ بھال', icon: <Stethoscope/>}
];

const workers: Worker[] = [
  {name: 'Sadia R.', role: 'Household help', roleUr: 'گھریلو مدد', city: 'Lahore', cityUr: 'لاہور', score: 94, jobs: 128, repeat: 34, available: true},
  {name: 'Imran A.', role: 'Electrician', roleUr: 'الیکٹریشن', city: 'Rawalpindi', cityUr: 'راولپنڈی', score: 91, jobs: 86, repeat: 22, available: true},
  {name: 'Nadia K.', role: 'Caregiver', roleUr: 'نگہداشت', city: 'Faisalabad', cityUr: 'فیصل آباد', score: 89, jobs: 63, repeat: 19, available: false},
  {name: 'Asif M.', role: 'Driver', roleUr: 'ڈرائیور', city: 'Multan', cityUr: 'ملتان', score: 87, jobs: 54, repeat: 16, available: true}
];

const copy = {
  en: {
    hello: 'Assalam-o-Alaikum',
    title: 'Trusted help for everyday life',
    subtitle: 'Explore a demonstration of service discovery and professional profiles. Real services are not available yet.',
    search: 'Search service categories',
    home: 'Home', discover: 'Discover', trust: 'Trust', profile: 'Demo views',
    near: 'Popular services', verified: 'Illustrative professional profiles', view: 'View all',
    available: 'Available', unavailable: 'Currently busy', jobs: 'jobs', repeat: 'repeat clients',
    visionEyebrow: 'Our purpose',
    visionTitle: "Building Pakistan's trusted workforce network.",
    visionText: 'Amanah aims to help people access reliable services while giving professionals a fair way to build trust, recognition, and opportunity through real work.',
    learn: 'Learn about Amanah',
    phase: 'Planned: trust grows in stages',
    phaseText: 'Future onboarding would begin with email registration. Phone and identity checks, verified work, recommendations and complaint handling are planned; none is active in this demo.',
    step1: 'Email registration', step2: 'Work and recommendations',
    joinTitle: 'Choose a demonstration view',
    household: 'I need a service', professional: 'I provide services',
    discoverTitle: 'Explore demonstration services',
    discoverText: 'Search service categories in this demo. City filtering, real availability, messaging and bookings are planned.',
    trustTitle: 'Amanah Trust Passport',
    trustText: 'A planned professional record of identity checks, work history, recommendations and skills. The passport below is fictional; no checks have been completed.',
    passport: 'Example trust passport', mobile: 'Phone check: planned', identity: 'Identity check: planned', completed: 'completed jobs', repeatHouseholds: 'repeat households',
    profileTitle: 'Service provider demonstration',
    profileText: 'Explore an example professional profile, experience and trust record. Registration, profile editing and verification are planned.',
    customerTitle: 'Customer demonstration',
    customerText: 'Browse service categories and illustrative professional profiles. Service booking and messaging are planned.',
    demoOnly: 'Demonstration only: registration, identity verification and service booking are not available.',
    create: 'Start demonstration',
    demo: 'Public prototype — all professionals, availability, ratings, work history and trust scores shown are fictional.',
    menu: 'Menu', close: 'Close',
    quick: 'Quick actions',
    assistance: 'Need onboarding support?', assistanceText: 'Amanah is designed to support people with limited smartphone or digital-payment experience.',
    askHelp: 'Request guidance',
    contact: 'Contact',
    selected: 'Selected',
    showing: 'Showing services for',
    noResults: 'No matching services found. Try another service category.',
    onboardingTitle: 'How onboarding will work',
    onboardingText: 'The public prototype demonstrates the planned flow. No identity document is collected or verified in this release.',
    onboard1: 'Register by email', onboard1Text: 'Planned: confirm an email address. Phone OTP is a later option and will initially be disabled.',
    onboard2: 'Submit identity details', onboard2Text: 'Later, if authorised: provide only necessary details with consent for an approved identity check. No documents are accepted in this demo.',
    onboard3: 'Build a professional profile', onboard3Text: 'Add services, city, experience, availability, and optional skills.',
    onboard4: 'Add references and work history', onboard4Text: 'Invite previous households or organisations to confirm completed work.',
    verificationPlan: 'Planned verification levels',
    verificationBasic: 'Registration: email and profile (not identity verification)',
    verificationIdentity: 'Identity: approved identity check',
    verificationEnhanced: 'Enhanced: references, work history, certificates, and permitted background checks',
    partnerNote: 'NADRA, police, or third-party verification will only be activated after formal agreements, legal review, consent design, and secure data-processing controls.',
    fictionalFacts: 'Fictional professional; availability, ratings and work statistics are illustrative.',
    fictionalScore: 'Fictional trust score',
    futureStates: 'Future real-profile states — not active',
    registeredState: 'Registered — unverified',
    registeredText: 'Registration and manual approval to appear in the directory will not mean identity verification.',
    verifiedState: 'Verified — only after actual verification',
    verifiedText: 'A verified label would identify only checks actually completed and reviewed by authorised staff. No demo profile is verified.',
    navigation: 'Primary navigation', mobileNavigation: 'Mobile navigation', language: 'Language selector',
    continueHousehold: 'Customer demonstration',
    continueProfessional: 'Service provider demonstration',
    previewBadge: 'Preview · آزمائشی ورژن', searchEntry: 'Find a service', category: 'Service category', city: 'City', area: 'Area (optional)', keyword: 'Keyword (optional)',
    chooseCategory: 'Choose a category', locationNote: 'Location matching is not available yet. Sample profiles below are illustrative and are not search results.', sampleProfiles: 'Sample profiles', sampleNotice: 'Sample profile. Not available for booking.',
    searchRequest: 'Sample categories are filtered locally. City and area are saved as search selections but do not match providers yet.', becomeProvider: 'Become a service provider',
    bookingUnavailable: 'Booking is not available yet.'
  },
  ur: {
    hello: 'السلام علیکم',
    title: 'روزمرہ زندگی کے لیے قابلِ اعتماد مدد',
    subtitle: 'خدمات کی تلاش اور پیشہ ورانہ تعارف کا نمونہ دیکھیں۔ حقیقی خدمات ابھی دستیاب نہیں۔',
    search: 'خدمات کی اقسام تلاش کریں',
    home: 'ہوم', discover: 'تلاش', trust: 'اعتماد', profile: 'نمونے',
    near: 'مقبول خدمات', verified: 'خدمت گاروں کے نمونہ تعارف', view: 'سب دیکھیں',
    available: 'دستیاب', unavailable: 'فی الحال مصروف', jobs: 'کام', repeat: 'دوبارہ رابطے',
    visionEyebrow: 'ہمارا مقصد',
    visionTitle: 'پاکستان کا قابلِ اعتماد افرادی قوت کا نیٹ ورک بنانا',
    visionText: 'أمانة کا مقصد لوگوں کو قابلِ اعتماد خدمات تک رسائی دینا اور خدمت گاروں کو حقیقی کام کے ذریعے اعتماد، عزت اور نئے مواقع بنانے میں مدد دینا ہے۔',
    learn: 'أمانة کے بارے میں جانیں',
    phase: 'مجوزہ طریقہ: اعتماد مرحلہ وار مضبوط ہوگا',
    phaseText: 'آئندہ اندراج ای میل سے شروع ہوگا۔ موبائل اور شناخت کی جانچ، تصدیق شدہ کام، سفارشات اور شکایتی عمل مجوزہ ہیں؛ اس نمونے میں ان میں سے کوئی سہولت فعال نہیں۔',
    step1: 'ای میل سے اندراج', step2: 'کام اور سفارشات',
    joinTitle: 'نمونہ دیکھنے کا طریقہ منتخب کریں',
    household: 'مجھے خدمت چاہیے', professional: 'میں خدمات فراہم کرتا/کرتی ہوں',
    discoverTitle: 'خدمات کا نمونہ دیکھیں',
    discoverText: 'اس نمونے میں خدمات کی اقسام تلاش کریں۔ شہر کے مطابق تلاش، حقیقی دستیابی، پیغام رسانی اور بکنگ مجوزہ ہیں۔',
    trustTitle: 'أمانة اعتماد پاسپورٹ',
    trustText: 'شناخت کی جانچ، کام، سفارشات اور مہارتوں کا مجوزہ پیشہ ورانہ ریکارڈ۔ نیچے دیا گیا پاسپورٹ فرضی ہے؛ کوئی جانچ مکمل نہیں ہوئی۔',
    passport: 'نمونہ اعتماد پاسپورٹ', mobile: 'موبائل کی جانچ: مجوزہ', identity: 'شناخت کی جانچ: مجوزہ', completed: 'مکمل کام', repeatHouseholds: 'دوبارہ خدمات لینے والے گھرانے',
    profileTitle: 'خدمت گار کا نمونہ',
    profileText: 'پیشہ ورانہ تعارف، تجربے اور اعتماد کے ریکارڈ کا نمونہ دیکھیں۔ اندراج، تعارف میں تبدیلی اور تصدیق آئندہ کے لیے مجوزہ ہیں۔',
    customerTitle: 'گاہک کا نمونہ',
    customerText: 'خدمات کی اقسام اور خدمت گاروں کے نمونہ تعارف دیکھیں۔ خدمت کی بکنگ اور پیغام رسانی آئندہ کے لیے مجوزہ ہیں۔',
    demoOnly: 'یہ صرف نمونہ ہے: اندراج، شناختی تصدیق اور خدمت کی بکنگ دستیاب نہیں۔',
    create: 'نمونہ شروع کریں',
    demo: 'عوامی نمونہ — دکھائے گئے تمام خدمت گار، دستیابی، درجہ بندیاں، کام کا ریکارڈ اور اعتماد نمبر فرضی ہیں۔',
    menu: 'مینو', close: 'بند کریں',
    quick: 'فوری اقدامات',
    assistance: 'اندراج میں مدد چاہیے؟', assistanceText: 'أمانة ایسے افراد کی مدد کے لیے بنایا گیا ہے جنہیں اسمارٹ فون یا ڈیجیٹل ادائیگی کا محدود تجربہ ہو۔',
    askHelp: 'رہنمائی طلب کریں',
    contact: 'رابطہ',
    selected: 'منتخب',
    showing: 'خدمات دکھائی جا رہی ہیں:',
    noResults: 'کوئی متعلقہ خدمت نہیں ملی۔ خدمات کی دوسری قسم تلاش کریں۔',
    onboardingTitle: 'اندراج کیسے ہوگا',
    onboardingText: 'یہ عوامی نمونہ مجوزہ طریقہ دکھاتا ہے۔ اس ورژن میں کوئی شناختی دستاویز جمع یا تصدیق نہیں کی جاتی۔',
    onboard1: 'ای میل سے اندراج', onboard1Text: 'مجوزہ: ای میل کی تصدیق۔ موبائل پر یک وقتی کوڈ بعد کی سہولت ہے اور ابتدا میں بند رہے گا۔',
    onboard2: 'شناختی معلومات فراہم کریں', onboard2Text: 'بعد میں، قانونی اجازت پر: منظور شدہ شناختی جانچ کے لیے رضامندی کے ساتھ صرف ضروری معلومات دیں۔ اس نمونے میں دستاویزات قبول نہیں کی جاتیں۔',
    onboard3: 'پیشہ ورانہ تعارف بنائیں', onboard3Text: 'خدمات، شہر، تجربہ، دستیابی اور اختیاری مہارتیں شامل کریں۔',
    onboard4: 'سفارشات اور کام کا ریکارڈ شامل کریں', onboard4Text: 'سابق گھرانوں یا اداروں سے مکمل کام کی تصدیق کی درخواست کریں۔',
    verificationPlan: 'مجوزہ تصدیقی مراحل',
    verificationBasic: 'اندراج: ای میل اور تعارف (شناخت کی تصدیق نہیں)',
    verificationIdentity: 'شناخت: منظور شدہ شناختی جانچ',
    verificationEnhanced: 'اضافی: سفارشات، کام کا ریکارڈ، اسناد اور قانونی طور پر مجاز پس منظر کی جانچ',
    partnerNote: 'نادرا، پولیس یا کسی تیسرے فریق کی تصدیق صرف باضابطہ معاہدوں، قانونی جائزے، واضح رضامندی اور محفوظ ڈیٹا نظام کے بعد فعال ہوگی۔',
    fictionalFacts: 'فرضی خدمت گار؛ دستیابی، درجہ بندیاں اور کام کے اعداد و شمار صرف نمونہ ہیں۔',
    fictionalScore: 'فرضی اعتماد نمبر',
    futureStates: 'حقیقی تعارف کی آئندہ حیثیتیں — ابھی فعال نہیں',
    registeredState: 'اندراج شدہ — غیر تصدیق شدہ',
    registeredText: 'اندراج اور فہرست میں شامل ہونے کی دستی منظوری کا مطلب شناخت کی تصدیق نہیں ہوگا۔',
    verifiedState: 'تصدیق شدہ — صرف حقیقی جانچ کے بعد',
    verifiedText: 'تصدیقی نشان صرف مجاز عملے کی نگرانی میں مکمل ہونے والی جانچ ظاہر کرے گا۔ کوئی نمونہ تعارف تصدیق شدہ نہیں۔',
    navigation: 'مرکزی رہنمائی', mobileNavigation: 'موبائل رہنمائی', language: 'زبان کا انتخاب',
    continueHousehold: 'گاہک کا نمونہ',
    continueProfessional: 'خدمت گار کا نمونہ',
    previewBadge: 'Preview · آزمائشی ورژن', searchEntry: 'خدمت تلاش کریں', category: 'خدمت کی قسم', city: 'شہر', area: 'علاقہ (اختیاری)', keyword: 'لفظ (اختیاری)',
    chooseCategory: 'قسم منتخب کریں', locationNote: 'شہر کے مطابق تلاش ابھی دستیاب نہیں۔ نیچے نمونہ تعارف صرف مثالیں ہیں، تلاش کے نتائج نہیں۔', sampleProfiles: 'نمونہ تعارف', sampleNotice: 'نمونہ تعارف۔ بکنگ کے لیے دستیاب نہیں۔',
    searchRequest: 'نمونہ اقسام مقامی طور پر فلٹر ہوتی ہیں۔ شہر اور علاقہ تلاش کے انتخاب کے طور پر محفوظ ہیں، مگر ابھی خدمت گاروں سے نہیں ملائے جاتے۔', becomeProvider: 'خدمت فراہم کرنے والے بنیں',
    bookingUnavailable: 'بکنگ ابھی دستیاب نہیں۔'
  }
};

type Copy = typeof copy.en;

function AudienceSelector({audience, onSelect, t, controls}: {
  audience: Audience; onSelect: (next: Audience) => void; t: Copy; controls?: string;
}) {
  return <div className="audienceSwitch" role="group" aria-label={t.joinTitle}>
    <button type="button" className={audience === 'household' ? 'active' : ''} aria-pressed={audience === 'household'} aria-controls={controls} onClick={() => onSelect('household')}><UsersRound aria-hidden="true"/>{t.household}</button>
    <button type="button" className={audience === 'professional' ? 'active' : ''} aria-pressed={audience === 'professional'} aria-controls={controls} onClick={() => onSelect('professional')}><UserRoundPlus aria-hidden="true"/>{t.professional}</button>
  </div>;
}

function ServiceCards({items, lang, onSelect, showAction = false}: {
  items: Service[]; lang: Lang; onSelect: (service: Service) => void; showAction?: boolean;
}) {
  return <div className={showAction ? 'serviceGrid pageServices' : 'serviceGrid'}>
    {items.map((service) => <button className="serviceCard" key={service.name} onClick={() => onSelect(service)}>
      <span className="serviceIcon">{service.icon}</span>
      <b>{lang === 'en' ? service.name : service.ur}</b>
      <small>{lang === 'en' ? service.group : service.groupUr}</small>
      {showAction && <span className="cardAction"><ChevronRight/></span>}
    </button>)}
  </div>;
}

function DemoLabel() {
  return <span className="demoBadge" dir="ltr">DEMO · AA</span>;
}

function ProfessionalProfiles({lang, t}: {lang: Lang; t: Copy}) {
  return <div className="workerGrid">
    {workers.map((worker) => (
      <article className="workerCard demoCard" key={worker.name}>
        <div className="avatar">{worker.name.charAt(0)}</div>
        <div className="workerBody">
          <DemoLabel/>
          <div className="workerName"><h3>{worker.name}</h3></div>
          <p className="fictionalNote">{t.fictionalFacts}</p>
          <p className="fictionalNote">{lang === 'en' ? copy.en.sampleNotice : copy.ur.sampleNotice}</p>
          <p className="workerMeta">{lang === 'ur' ? worker.roleUr : worker.role} · <MapPin/>{lang === 'ur' ? worker.cityUr : worker.city}</p>
          <span className={worker.available ? 'availability yes' : 'availability no'}><Clock3/>{worker.available ? t.available : t.unavailable}</span>
          <div className="metrics"><span><Star/> {worker.score}</span><span>{worker.jobs} {t.jobs}</span><span>{worker.repeat} {t.repeat}</span></div>
        </div>
      </article>
    ))}
  </div>;
}

function TrustPassport({t}: {t: Copy}) {
  return <div className="passportCard demoCard">
    <div><DemoLabel/><b>{t.passport}</b><small dir="ltr">DEMO ID · PK-000128</small></div>
    <div><strong>92</strong><small>{t.fictionalScore}</small></div>
    <p className="fictionalNote">{t.fictionalFacts}</p>
    <span><Clock3 aria-hidden="true"/>{t.mobile}</span><span><Clock3 aria-hidden="true"/>{t.identity}</span>
    <span><WalletCards aria-hidden="true"/>{128} {t.completed}</span><span><Building2 aria-hidden="true"/>{34} {t.repeatHouseholds}</span>
  </div>;
}

function FutureProfileStates({t}: {t: Copy}) {
  return <section className="futureStates">
    <h2>{t.futureStates}</h2>
    <dl><dt>{t.registeredState}</dt><dd>{t.registeredText}</dd><dt>{t.verifiedState}</dt><dd>{t.verifiedText}</dd></dl>
  </section>;
}

function App() {
  const initial: Lang = localStorage.getItem('amanah-app-language') === 'en' ? 'en' : 'ur';
  const [lang, setLangState] = useState<Lang>(initial);
  const [tab, setTab] = useState<Tab>('home');
  const [query, setQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [searchArea, setSearchArea] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [audience, setAudience] = useState<Audience>('household');
  const [selectedService, setSelectedService] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const t = copy[lang];
  const backendEnv = {
    DEV: import.meta.env.DEV,
    MODE: import.meta.env.MODE,
    VITE_AMANAH_DEV_BACKEND: import.meta.env.VITE_AMANAH_DEV_BACKEND,
    VITE_AMANAH_STATIC_PREVIEW: import.meta.env.VITE_AMANAH_STATIC_PREVIEW,
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  };
  const contactLink = (<a className="contactEmail" href="mailto:contact@amanahdigital.pk" dir="ltr">contact@amanahdigital.pk</a>);
  const backendEnabled = developmentBackendEnabled(backendEnv);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (tab === 'profile') document.getElementById('journey-heading')?.focus();
  }, [tab]);

  useEffect(() => {
    if (!menuOpen) return;
    document.querySelector<HTMLButtonElement>('#app-sidebar .sideNav button')?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        document.getElementById('app-menu-toggle')?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem('amanah-app-language', next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ur' ? 'rtl' : 'ltr';
  };

  const filtered = useMemo(() => {
    const needle = `${searchCategory} ${searchKeyword} ${query}`.trim().toLowerCase();
    if (!needle) return services;
    return services.filter((service) => `${service.name} ${service.ur} ${service.group} ${service.groupUr}`.toLowerCase().includes(needle));
  }, [query, searchCategory, searchKeyword]);

  const visionUrl = `https://amanahdigital.pk/vision.html?lang=${lang}`;

  const changeTab = (next: Tab) => {
    if (menuOpen) document.getElementById('app-menu-toggle')?.focus();
    setTab(next);
    setMenuOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const chooseService = (service: Service) => {
    const label = lang === 'en' ? service.name : service.ur;
    setSelectedService(label);
    setQuery(label);
    setFeedback(`${t.selected}: ${label}`);
    setTab('discover');
    setMenuOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
    window.setTimeout(() => setFeedback(''), 2600);
  };

  const previewJourney = (next: Audience) => {
    setAudience(next);
    setTab(backendEnabled && next === 'household' ? 'discover' : 'profile');
    setFeedback(next === 'household' ? t.continueHousehold : t.continueProfessional);
    window.scrollTo({top: 0, behavior: 'smooth'});
    window.setTimeout(() => setFeedback(''), 2600);
  };

  const navItems: Array<{id: Tab; icon: React.ReactNode; label: string}> = [
    {id: 'home', icon: <Home/>, label: t.home},
    {id: 'discover', icon: <Compass/>, label: t.discover},
    {id: 'trust', icon: <ShieldCheck/>, label: t.trust},
    {id: 'profile', icon: <CircleUserRound/>, label: t.profile}
  ];

  return (
    <div className={lang === 'ur' ? 'app rtl' : 'app'} lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <button id="app-menu-toggle" className="menuButton" aria-expanded={menuOpen} aria-controls="app-sidebar" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? t.close : t.menu}>
          {menuOpen ? <X/> : <Menu/>}
        </button>
        <button className="brandButton" onClick={() => changeTab('home')} aria-label={t.home}>
          <img src={lang === 'ur' ? './assets/amanah-navbar-ur.svg' : './assets/amanah-navbar-en.svg'} alt={lang === 'ur' ? 'أمانة ڈیجیٹل' : 'Amanah Digital'}/>
        </button>
        <div className="languageControl" role="group" aria-label={t.language}>
          <Languages size={18}/>
          <button className={lang === 'ur' ? 'active' : ''} aria-pressed={lang === 'ur'} onClick={() => setLang('ur')}>اردو</button>
          <button className={lang === 'en' ? 'active' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
        </div>
      </header>

      <div className="shell">
        <aside id="app-sidebar" className={menuOpen ? 'sidebar open' : 'sidebar'}>
          <nav className="sideNav" aria-label={t.navigation}>
            {navItems.map((item) => (
              <button key={item.id} className={tab === item.id ? 'active' : ''} aria-current={tab === item.id ? 'page' : undefined} onClick={() => changeTab(item.id)}>
                {item.icon}<span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="sideVision">
            <img src="./assets/amanah-mark.svg" alt=""/>
            <b>{t.visionTitle}</b>
            <p>{t.visionText}</p>
          </div>
          <div className="sideHelp">
            <MessageCircleQuestion/>
            <div><b>{t.assistance}</b><p>{t.assistanceText}</p><p>{t.contact}: {contactLink}</p></div>
          </div>
        </aside>

        <main className="content">
          <p className="demoStatus">{backendEnabled ? t.previewBadge : t.demoOnly}</p>
          {tab === 'home' && (
            <>
              <section className="heroPanel">
                <div className="heroCopy">
                  <p className="eyebrow">{t.hello}</p>
                  <h1>{t.title}</h1>
                  <p className="heroText">{t.subtitle}</p>
                  <div className="searchBox">
                    <Search/>
                    <input aria-label={t.search} value={query} onChange={(e) => {setQuery(e.target.value); setSearchKeyword(e.target.value);}} placeholder={t.search}/>
                  </div>
                </div>
                <div className="trustPreview demoCard" aria-label={t.passport}>
                  <DemoLabel/>
                  <p className="fictionalNote">{t.fictionalFacts}</p>
                  <div className="previewTop"><img src="./assets/amanah-mark.svg" alt=""/><span>{t.passport}</span></div>
                  <strong>92</strong><small>{t.fictionalScore}</small>
                  <div className="trustLine"><Clock3 aria-hidden="true"/> {t.mobile}</div>
                  <div className="trustLine"><Clock3 aria-hidden="true"/> {t.identity}</div>
                  <div className="previewMetrics"><span>128<br/><small>{t.completed}</small></span><span>34<br/><small>{t.repeatHouseholds}</small></span></div>
                </div>
              </section>

              <section>
                <div className="sectionTitle"><h2>{t.near}</h2><button onClick={() => changeTab('discover')}>{t.view}</button></div>
                <ServiceCards items={filtered} lang={lang} onSelect={chooseService}/>
              </section>

              <section className="visionPanel">
                <div><p className="eyebrow">{t.visionEyebrow}</p><h2>{t.visionTitle}</h2><p>{t.visionText}</p></div>
                <a className="secondaryButton" href={visionUrl} target="_blank" rel="noopener noreferrer">{t.learn}<ChevronRight/></a>
              </section>

              <section className="verificationPanel">
                <div className="verificationIcon"><ShieldCheck/></div>
                <div><h2>{t.phase}</h2><p>{t.phaseText}</p><div className="steps"><span>1 · {t.step1}</span><span>2 · {t.step2}</span></div></div>
                <ChevronRight className="panelArrow"/>
              </section>

              <section>
                <div className="sectionTitle"><h2>{t.verified}</h2><button onClick={() => changeTab('discover')}>{t.view}</button></div>
                <ProfessionalProfiles lang={lang} t={t}/>
              </section>

              <section className="joinPanel">
                <div><p className="eyebrow">{t.quick}</p><h2>{t.joinTitle}</h2></div>
                <AudienceSelector audience={audience} onSelect={previewJourney} t={t}/>
              </section>
            </>
          )}

          {tab === 'discover' && (
            <section className="pagePanel">
              <div className="pageIcon"><Search/></div><p className="eyebrow">Amanah</p><h1>{backendEnabled ? t.searchEntry : t.discoverTitle}</h1><p>{t.discoverText}</p>
              {backendEnabled ? <form className="customerSearchForm" onSubmit={event => {event.preventDefault(); setSelectedService('');}}>
                <label>{t.category}<select value={searchCategory} onChange={event => setSearchCategory(event.target.value)}><option value="">{t.chooseCategory}</option>{services.map(service => <option key={service.name} value={`${service.name} ${service.ur}`}>{lang === 'en' ? service.name : service.ur}</option>)}</select></label>
                <label>{t.city}<input value={searchCity} onChange={event => setSearchCity(event.target.value)} autoComplete="address-level2"/></label>
                <label>{t.area}<input value={searchArea} onChange={event => setSearchArea(event.target.value)}/></label>
                <label>{t.keyword}<input value={searchKeyword} onChange={event => {setSearchKeyword(event.target.value); setQuery('');}}/></label>
                <p className="searchLimitation">{t.searchRequest}</p>
              </form> : <div className="searchBox wide"><Search/><input aria-label={t.search} value={query} onChange={(e) => {setQuery(e.target.value); setSelectedService('');}} placeholder={t.search}/></div>}
              {selectedService && <div className="selectionStatus" role="status"><CheckCircle2/>{t.showing} <b>{selectedService}</b></div>}
              <h2>{backendEnabled ? t.sampleProfiles : t.near}</h2>
              {filtered.length > 0 ? <ServiceCards items={filtered} lang={lang} onSelect={chooseService} showAction/> : <div className="emptyState"><Search/><p>{t.noResults}</p></div>}
              {backendEnabled && <><p className="searchLimitation">{t.locationNote}</p><p className="searchLimitation">{t.bookingUnavailable}</p></>}
              {backendEnabled && <ProfessionalProfiles lang={lang} t={t}/>}
            </section>
          )}

          {tab === 'trust' && (
            <section className="pagePanel trustPage">
              <img className="largeMark" src="./assets/amanah-mark.svg" alt="Amanah mark"/><p className="eyebrow">Amanah</p><h1>{t.trustTitle}</h1><p>{t.trustText}</p>
              <TrustPassport t={t}/>
              <FutureProfileStates t={t}/>
              <div className="verificationRoadmap">
                <h2>{t.verificationPlan}</h2>
                <div className="levelGrid"><div><span>1</span><b>{t.verificationBasic}</b></div><div><span>2</span><b>{t.verificationIdentity}</b></div><div><span>3</span><b>{t.verificationEnhanced}</b></div></div>
                <p className="partnerNote"><ShieldCheck/>{t.partnerNote}</p>
              </div>
            </section>
          )}

          <section className="pagePanel profilePage" style={{display: tab === 'profile' ? undefined : 'none'}} aria-hidden={tab !== 'profile'}>
              {backendEnabled ? <>
                <div className="pageIcon"><CircleUserRound/></div><p className="eyebrow">Amanah</p><h1 id="journey-heading" tabIndex={-1}>{t.profile}</h1>
                <DevelopmentWorkspace lang={lang} env={backendEnv}/>
                <section className="sampleProfilesSection"><h2>{t.sampleProfiles}</h2><p>{t.locationNote}</p><ProfessionalProfiles lang={lang} t={t}/></section>
                <p className="previewLimit">{t.bookingUnavailable}</p>
              </> : <>
              <div className="pageIcon"><CircleUserRound/></div><p className="eyebrow">Amanah</p>
              <h1 id="journey-heading" tabIndex={-1}>{audience === 'household' ? t.customerTitle : t.profileTitle}</h1>
              <p>{audience === 'household' ? t.customerText : t.profileText}</p>
              <div className="profileChoices"><AudienceSelector audience={audience} onSelect={(next) => {setAudience(next); setFeedback('');}} t={t} controls="journey-panel"/></div>
              <div className="journeyContent" id="journey-panel" role="region" aria-labelledby="journey-heading">
                {audience === 'household' ? <>
                  <div className="sectionTitle"><h2>{t.near}</h2></div>
                  <ServiceCards items={services} lang={lang} onSelect={chooseService}/>
                  <div className="sectionTitle"><h2>{t.verified}</h2></div>
                  <ProfessionalProfiles lang={lang} t={t}/>
                </> : <>
                  <h2>{t.trustTitle}</h2>
                  <TrustPassport t={t}/>
                  <FutureProfileStates t={t}/>
                  <div className="onboardingPanel">
                    <div className="onboardingHeading"><div className="pageIcon small"><UserRoundPlus/></div><div><h2>{t.onboardingTitle}</h2><p>{t.onboardingText}</p></div></div>
                    <div className="onboardingGrid">
                      <article><span>1</span><div><h3>{t.onboard1}</h3><p>{t.onboard1Text}</p></div></article>
                      <article><span>2</span><div><h3>{t.onboard2}</h3><p>{t.onboard2Text}</p></div></article>
                      <article><span>3</span><div><h3>{t.onboard3}</h3><p>{t.onboard3Text}</p></div></article>
                      <article><span>4</span><div><h3>{t.onboard4}</h3><p>{t.onboard4Text}</p></div></article>
                    </div>
                  </div>
                </>}
              </div>
              </>}
          </section>
        </main>
      </div>

      {feedback && <div className="feedbackToast" role="status" aria-live="polite"><CheckCircle2/>{feedback}</div>}
      <div className="demoNotice">{t.demo}<p>{t.contact}: {contactLink}</p></div>
      <nav className="bottomNav" aria-label={t.mobileNavigation}>
        {navItems.map((item) => <button key={item.id} className={tab === item.id ? 'active' : ''} aria-current={tab === item.id ? 'page' : undefined} onClick={() => changeTab(item.id)}>{item.icon}<span>{item.label}</span></button>)}
      </nav>
    </div>
  );
}

const rootEnv = {
  DEV: import.meta.env.DEV, MODE: import.meta.env.MODE,
  VITE_AMANAH_DEV_BACKEND: import.meta.env.VITE_AMANAH_DEV_BACKEND,
  VITE_AMANAH_STATIC_PREVIEW: import.meta.env.VITE_AMANAH_STATIC_PREVIEW,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
};
createRoot(document.getElementById('root')!).render(<React.StrictMode><AmanahAuthProvider env={rootEnv}><App/></AmanahAuthProvider></React.StrictMode>);
