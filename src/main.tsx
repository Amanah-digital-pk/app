import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  BadgeCheck, BriefcaseBusiness, Building2, Car, CheckCircle2, ChevronRight,
  CircleUserRound, Clock3, Compass, HeartHandshake, Home, Languages, MapPin,
  Menu, MessageCircleQuestion, Search, ShieldCheck, Sparkles, Star, Stethoscope,
  UserRoundPlus, UsersRound, WalletCards, Wrench, X
} from 'lucide-react';
import './styles.css';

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
  verified: boolean;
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
  {name: 'Sadia R.', role: 'Household help', roleUr: 'گھریلو مدد', city: 'Lahore', cityUr: 'لاہور', score: 94, jobs: 128, repeat: 34, verified: true, available: true},
  {name: 'Imran A.', role: 'Electrician', roleUr: 'الیکٹریشن', city: 'Rawalpindi', cityUr: 'راولپنڈی', score: 91, jobs: 86, repeat: 22, verified: true, available: true},
  {name: 'Nadia K.', role: 'Caregiver', roleUr: 'نگہداشت', city: 'Faisalabad', cityUr: 'فیصل آباد', score: 89, jobs: 63, repeat: 19, verified: true, available: false},
  {name: 'Asif M.', role: 'Driver', roleUr: 'ڈرائیور', city: 'Multan', cityUr: 'ملتان', score: 87, jobs: 54, repeat: 16, verified: false, available: true}
];

const copy = {
  en: {
    hello: 'Assalam-o-Alaikum',
    title: 'Trusted help for everyday life',
    subtitle: 'Find services with confidence, or build a respected professional identity through Amanah.',
    search: 'Search service or city',
    home: 'Home', discover: 'Discover', trust: 'Trust', profile: 'Profile',
    near: 'Popular services', verified: 'Trusted professionals', view: 'View all',
    available: 'Available', unavailable: 'Currently busy', jobs: 'jobs', repeat: 'repeat clients',
    visionEyebrow: 'Our purpose',
    visionTitle: "Building Pakistan's trusted workforce network.",
    visionText: 'Amanah helps people access reliable services while giving professionals a fair way to build trust, recognition, and opportunity through real work.',
    learn: 'Learn about Amanah',
    phase: 'Trust grows in stages',
    phaseText: 'Start with phone and identity checks, then strengthen the record through verified work, recommendations, skills, and transparent complaint handling.',
    step1: 'Mobile and identity', step2: 'Work and recommendations',
    joinTitle: 'Choose how you want to use Amanah',
    household: 'I need a service', professional: 'I provide services',
    discoverTitle: 'Discover trusted services',
    discoverText: 'Search by service and city. Future releases will add availability, secure messaging, filters, and assisted onboarding.',
    trustTitle: 'Amanah Trust Passport',
    trustText: 'A portable professional profile built from verified identity, work history, recommendations, skills, and accountable platform activity.',
    passport: 'Example trust passport', mobile: 'Mobile verified', identity: 'Identity check complete', completed: 'completed jobs', repeatHouseholds: 'repeat households',
    profileTitle: 'Create your Amanah profile',
    profileText: 'Households and professionals will have separate, secure onboarding paths. This public version demonstrates the intended experience.',
    create: 'Start demonstration',
    demo: 'Public prototype — profiles, availability, and trust scores are illustrative.',
    menu: 'Menu', close: 'Close',
    quick: 'Quick actions',
    assistance: 'Need onboarding support?', assistanceText: 'Amanah is designed to support people with limited smartphone or digital-payment experience.',
    askHelp: 'Request guidance',
    contact: 'Contact',
    selected: 'Selected',
    showing: 'Showing services for',
    noResults: 'No matching services found. Try another service or city.',
    onboardingTitle: 'How onboarding will work',
    onboardingText: 'The public prototype demonstrates the planned flow. No identity document is collected or verified in this release.',
    onboard1: 'Verify phone number', onboard1Text: 'Confirm a mobile number using a one-time code.',
    onboard2: 'Submit identity details', onboard2Text: 'Provide CNIC details and consent for an approved identity check.',
    onboard3: 'Build a professional profile', onboard3Text: 'Add services, city, experience, availability, and optional skills.',
    onboard4: 'Add references and work history', onboard4Text: 'Invite previous households or organisations to confirm completed work.',
    verificationPlan: 'Planned verification levels',
    verificationBasic: 'Basic: phone and profile',
    verificationIdentity: 'Identity: approved identity check',
    verificationEnhanced: 'Enhanced: references, work history, certificates, and permitted background checks',
    partnerNote: 'NADRA, police, or third-party verification will only be activated after formal agreements, legal review, consent design, and secure data-processing controls.',
    continueHousehold: 'Preview household onboarding',
    continueProfessional: 'Preview professional onboarding' 
  },
  ur: {
    hello: 'السلام علیکم',
    title: 'روزمرہ زندگی کے لیے قابلِ اعتماد مدد',
    subtitle: 'اعتماد کے ساتھ خدمات تلاش کریں، یا أمانة کے ذریعے اپنا باوقار پیشہ ورانہ تعارف بنائیں۔',
    search: 'خدمت یا شہر تلاش کریں',
    home: 'ہوم', discover: 'تلاش', trust: 'اعتماد', profile: 'تعارف',
    near: 'مقبول خدمات', verified: 'قابلِ اعتماد خدمت گار', view: 'سب دیکھیں',
    available: 'دستیاب', unavailable: 'فی الحال مصروف', jobs: 'کام', repeat: 'دوبارہ رابطے',
    visionEyebrow: 'ہمارا مقصد',
    visionTitle: 'پاکستان کا قابلِ اعتماد افرادی قوت کا نیٹ ورک بنانا',
    visionText: 'أمانة لوگوں کو قابلِ اعتماد خدمات تک رسائی دیتا ہے اور خدمت گاروں کو حقیقی کام کے ذریعے اعتماد، عزت اور نئے مواقع بنانے میں مدد کرتا ہے۔',
    learn: 'أمانة کے بارے میں جانیں',
    phase: 'اعتماد مرحلہ وار مضبوط ہوتا ہے',
    phaseText: 'موبائل اور شناخت سے آغاز کریں، پھر تصدیق شدہ کام، سفارشات، مہارتوں اور شکایات کے واضح طریقۂ کار سے اپنا ریکارڈ مضبوط بنائیں۔',
    step1: 'موبائل اور شناخت', step2: 'کام اور سفارشات',
    joinTitle: 'أمانة کو استعمال کرنے کا طریقہ منتخب کریں',
    household: 'مجھے خدمت چاہیے', professional: 'میں خدمات فراہم کرتا/کرتی ہوں',
    discoverTitle: 'قابلِ اعتماد خدمات تلاش کریں',
    discoverText: 'خدمت اور شہر کے ذریعے تلاش کریں۔ آئندہ ورژن میں دستیابی، محفوظ پیغام رسانی، فلٹرز اور معاون اندراج شامل ہوں گے۔',
    trustTitle: 'أمانة اعتماد پاسپورٹ',
    trustText: 'ایک قابلِ استعمال پیشہ ورانہ تعارف جو تصدیق شدہ شناخت، کام کے ریکارڈ، سفارشات، مہارتوں اور ذمہ دار پلیٹ فارم سرگرمی سے بنتا ہے۔',
    passport: 'نمونہ اعتماد پاسپورٹ', mobile: 'موبائل تصدیق شدہ', identity: 'شناخت کی جانچ مکمل', completed: 'مکمل کام', repeatHouseholds: 'دوبارہ خدمات لینے والے گھرانے',
    profileTitle: 'اپنا أمانة تعارف بنائیں',
    profileText: 'گھرانوں اور خدمت گاروں کے لیے الگ اور محفوظ اندراج ہوگا۔ یہ عوامی ورژن مجوزہ تجربے کا نمونہ ہے۔',
    create: 'نمونہ شروع کریں',
    demo: 'عوامی نمونہ — تعارف، دستیابی اور اعتماد نمبر فرضی ہیں۔',
    menu: 'مینو', close: 'بند کریں',
    quick: 'فوری اقدامات',
    assistance: 'اندراج میں مدد چاہیے؟', assistanceText: 'أمانة ایسے افراد کی مدد کے لیے بنایا گیا ہے جنہیں اسمارٹ فون یا ڈیجیٹل ادائیگی کا محدود تجربہ ہو۔',
    askHelp: 'رہنمائی طلب کریں',
    contact: 'رابطہ',
    selected: 'منتخب',
    showing: 'خدمات دکھائی جا رہی ہیں:',
    noResults: 'کوئی متعلقہ خدمت نہیں ملی۔ دوسری خدمت یا شہر تلاش کریں۔',
    onboardingTitle: 'اندراج کیسے ہوگا',
    onboardingText: 'یہ عوامی نمونہ مجوزہ طریقہ دکھاتا ہے۔ اس ورژن میں کوئی شناختی دستاویز جمع یا تصدیق نہیں کی جاتی۔',
    onboard1: 'موبائل نمبر کی تصدیق', onboard1Text: 'ایک مرتبہ استعمال ہونے والے کوڈ سے موبائل نمبر کی تصدیق کریں۔',
    onboard2: 'شناختی معلومات فراہم کریں', onboard2Text: 'شناختی کارڈ کی معلومات اور منظور شدہ شناختی جانچ کے لیے رضامندی دیں۔',
    onboard3: 'پیشہ ورانہ تعارف بنائیں', onboard3Text: 'خدمات، شہر، تجربہ، دستیابی اور اختیاری مہارتیں شامل کریں۔',
    onboard4: 'سفارشات اور کام کا ریکارڈ شامل کریں', onboard4Text: 'سابق گھرانوں یا اداروں سے مکمل کام کی تصدیق کی درخواست کریں۔',
    verificationPlan: 'مجوزہ تصدیقی مراحل',
    verificationBasic: 'بنیادی: موبائل اور تعارف',
    verificationIdentity: 'شناخت: منظور شدہ شناختی جانچ',
    verificationEnhanced: 'اضافی: سفارشات، کام کا ریکارڈ، اسناد اور قانونی طور پر مجاز پس منظر کی جانچ',
    partnerNote: 'نادرا، پولیس یا کسی تیسرے فریق کی تصدیق صرف باضابطہ معاہدوں، قانونی جائزے، واضح رضامندی اور محفوظ ڈیٹا نظام کے بعد فعال ہوگی۔',
    continueHousehold: 'گھرانے کے اندراج کا نمونہ',
    continueProfessional: 'خدمت گار کے اندراج کا نمونہ' 
  }
};

function App() {
  const initial = (localStorage.getItem('amanah-app-language') as Lang) || 'ur';
  const [lang, setLangState] = useState<Lang>(initial);
  const [tab, setTab] = useState<Tab>('home');
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [audience, setAudience] = useState<Audience>('household');
  const [selectedService, setSelectedService] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const t = copy[lang];
  const contactLink = (<a className="contactEmail" href="mailto:contact@amanahdigital.pk" dir="ltr">contact@amanahdigital.pk</a>);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem('amanah-app-language', next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ur' ? 'rtl' : 'ltr';
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return services;
    return services.filter((service) => `${service.name} ${service.ur} ${service.group} ${service.groupUr}`.toLowerCase().includes(needle));
  }, [query]);

  const visionUrl = `https://amanah-digital-pk.github.io/vision.html?lang=${lang}`;

  const changeTab = (next: Tab) => {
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

  const previewOnboarding = (next: Audience) => {
    setAudience(next);
    setTab('profile');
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
        <button className="menuButton" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? t.close : t.menu}>
          {menuOpen ? <X/> : <Menu/>}
        </button>
        <button className="brandButton" onClick={() => changeTab('home')} aria-label="Amanah Digital home">
          <img src={lang === 'ur' ? './assets/amanah-navbar-ur.svg' : './assets/amanah-navbar-en.svg'} alt={lang === 'ur' ? 'أمانة ڈیجیٹل' : 'Amanah Digital'}/>
        </button>
        <div className="languageControl" aria-label="Language selector">
          <Languages size={18}/>
          <button className={lang === 'ur' ? 'active' : ''} onClick={() => setLang('ur')}>اردو</button>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>English</button>
        </div>
      </header>

      <div className="shell">
        <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
          <nav className="sideNav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => changeTab(item.id)}>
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
            <div><b>{t.assistance}</b><p>{t.assistanceText}</p><p>{t.askHelp}: {contactLink}</p></div>
          </div>
        </aside>

        <main className="content">
          {tab === 'home' && (
            <>
              <section className="heroPanel">
                <div className="heroCopy">
                  <p className="eyebrow">{t.hello}</p>
                  <h1>{t.title}</h1>
                  <p className="heroText">{t.subtitle}</p>
                  <div className="searchBox">
                    <Search/>
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search}/>
                  </div>
                </div>
                <div className="trustPreview" aria-label={t.passport}>
                  <div className="previewTop"><img src="./assets/amanah-mark.svg" alt=""/><span>{t.passport}</span></div>
                  <strong>92</strong>
                  <div className="trustLine"><CheckCircle2/> {t.mobile}</div>
                  <div className="trustLine"><CheckCircle2/> {t.identity}</div>
                  <div className="previewMetrics"><span>128<br/><small>{t.completed}</small></span><span>34<br/><small>{t.repeatHouseholds}</small></span></div>
                </div>
              </section>

              <section>
                <div className="sectionTitle"><h2>{t.near}</h2><button onClick={() => changeTab('discover')}>{t.view}</button></div>
                <div className="serviceGrid">
                  {filtered.map((service) => (
                    <button className="serviceCard" key={service.name} onClick={() => chooseService(service)}>
                      <span className="serviceIcon">{service.icon}</span>
                      <b>{lang === 'en' ? service.name : service.ur}</b>
                      <small>{lang === 'en' ? service.group : service.groupUr}</small>
                    </button>
                  ))}
                </div>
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
                <div className="workerGrid">
                  {workers.map((worker) => (
                    <article className="workerCard" key={worker.name}>
                      <div className="avatar">{worker.name.charAt(0)}</div>
                      <div className="workerBody">
                        <div className="workerName"><h3>{worker.name}</h3>{worker.verified && <BadgeCheck/>}</div>
                        <p className="workerMeta">{lang === 'ur' ? worker.roleUr : worker.role} · <MapPin/>{lang === 'ur' ? worker.cityUr : worker.city}</p>
                        <span className={worker.available ? 'availability yes' : 'availability no'}><Clock3/>{worker.available ? t.available : t.unavailable}</span>
                        <div className="metrics"><span><Star/> {worker.score}</span><span>{worker.jobs} {t.jobs}</span><span>{worker.repeat} {t.repeat}</span></div>
                      </div>
                      <ChevronRight className="workerArrow"/>
                    </article>
                  ))}
                </div>
              </section>

              <section className="joinPanel">
                <div><p className="eyebrow">{t.quick}</p><h2>{t.joinTitle}</h2></div>
                <div className="audienceSwitch" role="group" aria-label={t.joinTitle}>
                  <button className={audience === 'household' ? 'active' : ''} onClick={() => previewOnboarding('household')}><UsersRound/>{t.household}</button>
                  <button className={audience === 'professional' ? 'active' : ''} onClick={() => previewOnboarding('professional')}><UserRoundPlus/>{t.professional}</button>
                </div>
              </section>
            </>
          )}

          {tab === 'discover' && (
            <section className="pagePanel">
              <div className="pageIcon"><Search/></div><p className="eyebrow">Amanah</p><h1>{t.discoverTitle}</h1><p>{t.discoverText}</p>
              <div className="searchBox wide"><Search/><input value={query} onChange={(e) => {setQuery(e.target.value); setSelectedService('');}} placeholder={t.search}/></div>
              {selectedService && <div className="selectionStatus" role="status"><CheckCircle2/>{t.showing} <b>{selectedService}</b></div>}
              {filtered.length > 0 ? (
                <div className="serviceGrid pageServices">{filtered.map((service) => <button className="serviceCard" key={service.name} onClick={() => chooseService(service)}><span className="serviceIcon">{service.icon}</span><b>{lang === 'en' ? service.name : service.ur}</b><small>{lang === 'en' ? service.group : service.groupUr}</small><span className="cardAction"><ChevronRight/></span></button>)}</div>
              ) : <div className="emptyState"><Search/><p>{t.noResults}</p></div>}
            </section>
          )}

          {tab === 'trust' && (
            <section className="pagePanel trustPage">
              <img className="largeMark" src="./assets/amanah-mark.svg" alt="Amanah mark"/><p className="eyebrow">Amanah</p><h1>{t.trustTitle}</h1><p>{t.trustText}</p>
              <div className="passportCard"><div><b>{t.passport}</b><small>Amanah ID · PK-000128</small></div><strong>92</strong><span><CheckCircle2/>{t.mobile}</span><span><CheckCircle2/>{t.identity}</span><span><WalletCards/>{128} {t.completed}</span><span><Building2/>{34} {t.repeatHouseholds}</span></div>
              <div className="verificationRoadmap">
                <h2>{t.verificationPlan}</h2>
                <div className="levelGrid"><div><span>1</span><b>{t.verificationBasic}</b></div><div><span>2</span><b>{t.verificationIdentity}</b></div><div><span>3</span><b>{t.verificationEnhanced}</b></div></div>
                <p className="partnerNote"><ShieldCheck/>{t.partnerNote}</p>
              </div>
            </section>
          )}

          {tab === 'profile' && (
            <section className="pagePanel profilePage">
              <div className="pageIcon"><CircleUserRound/></div><p className="eyebrow">Amanah</p><h1>{t.profileTitle}</h1><p>{t.profileText}</p>
              <div className="profileChoices"><button className={audience === 'household' ? 'primaryButton' : 'secondaryButton'} onClick={() => setAudience('household')}><UsersRound/>{t.household}</button><button className={audience === 'professional' ? 'primaryButton' : 'secondaryButton'} onClick={() => setAudience('professional')}><UserRoundPlus/>{t.professional}</button></div>
              <div className="onboardingPanel">
                <div className="onboardingHeading"><div className="pageIcon small"><UserRoundPlus/></div><div><h2>{t.onboardingTitle}</h2><p>{t.onboardingText}</p></div></div>
                <div className="onboardingGrid">
                  <article><span>1</span><div><h3>{t.onboard1}</h3><p>{t.onboard1Text}</p></div></article>
                  <article><span>2</span><div><h3>{t.onboard2}</h3><p>{t.onboard2Text}</p></div></article>
                  <article><span>3</span><div><h3>{t.onboard3}</h3><p>{t.onboard3Text}</p></div></article>
                  <article><span>4</span><div><h3>{t.onboard4}</h3><p>{t.onboard4Text}</p></div></article>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {feedback && <div className="feedbackToast" role="status" aria-live="polite"><CheckCircle2/>{feedback}</div>}
      <div className="demoNotice">{t.demo}<p>{t.contact}: {contactLink}</p></div>
      <nav className="bottomNav" aria-label="Mobile navigation">
        {navItems.map((item) => <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => changeTab(item.id)}>{item.icon}<span>{item.label}</span></button>)}
      </nav>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
