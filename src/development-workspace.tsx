import React, { FormEvent, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, CircleHelp, LogIn, LogOut, RefreshCw, Save, Send, ShieldCheck } from 'lucide-react';
import {
  AmanahDevelopmentBackend, AuthSession, BackendConfig, BackendError, ProviderApplication, ReviewItem,
  backendConfigFrom, developmentBackendEnabled,
} from './amanah-backend';

type Lang = 'en' | 'ur';
type Workspace = 'provider' | 'reviewer' | 'discovery';
type Props = { lang: Lang; env: Parameters<typeof developmentBackendEnabled>[0] };

const text = {
  en: {
    heading: 'Development pilot access', label: 'DEVELOPMENT ONLY',
    disabled: 'The invite-only development backend is disabled in this build. The demonstration remains available.',
    config: 'Development backend configuration is incomplete or invalid. Check the local development environment values.',
    email: 'Email', password: 'Password', signIn: 'Sign in', signingIn: 'Signing in…', signOut: 'Sign out',
    inviteOnly: 'Invite-only email and password access. Public registration, magic links and SMS are disabled.',
    checkAccess: 'Check workspace access',
    roleChecking: 'Checking allowed workspace…', session: 'Signed in', provider: 'Provider workspace', reviewer: 'Reviewer console', discovery: 'Account and discovery',
    roleNote: 'Workspace access is established by successful server-authorized reads. No role is inferred from the demo view selector.',
    customerGap: 'The current backend has no customer-role read endpoint. This view only provides discovery; it does not claim a customer role.',
    appTitle: 'Provider application', name: 'Proposed professional name', bio: 'Short professional introduction',
    save: 'Save draft', submit: 'Submit for review', saving: 'Saving…', submitting: 'Submitting…',
    noDraft: 'No application exists yet. Save a draft to begin.', draft: 'Draft', pending: 'Pending review', approved: 'Approved', rejected: 'Rejected',
    contactGate: 'Submission requires confirmed email and a confirmed Pakistani mobile number. SMS verification is not available in this pilot. A denial does not prove which contact is unconfirmed.',
    draftSaved: 'Draft saved and read back from the server.', submitDone: 'Submission is pending review.',
    saveUncertain: 'The save may have reached the server, but read-back did not confirm it. Refresh before deciding what to do; no retry was sent.',
    submitUncertain: 'Submission outcome is uncertain. Refresh the application state before taking another action; no retry was sent.',
    queue: 'Review queue', refresh: 'Refresh queue', emptyQueue: 'No pending or approved applications.',
    approve: 'Approve', reject: 'Reject', publish: 'Publish profile', revoke: 'Revoke approval',
    actionDone: 'Server accepted the action and the result was checked.', actionUncertain: 'The action outcome is uncertain. Refresh state before acting again; no retry was sent.',
    publicPublished: 'Published · identity unverified', publicHidden: 'No public profile is visible.',
    bookingDisabled: 'Booking and payment are unavailable in this pilot.',
    expired: 'Your session expired. Sign in again.', signInError: 'Sign-in failed. Check the invitation, password and email confirmation.',
    denied: 'The server denied this operation. Check the account role and current application state.',
    failed: 'The request failed. Refresh state before deciding whether another action is needed.',
    signedOut: 'Signed out on this device.', signedOutUnconfirmed: 'Local session cleared; server sign-out could not be confirmed.',
    loadFailed: 'Could not load a trusted workspace. Try a read-only refresh or sign in again.',
    discoveryTitle: 'Account and service discovery',
  },
  ur: {
    heading: 'ترقیاتی پائلٹ تک رسائی', label: 'صرف ترقیاتی ماحول',
    disabled: 'اس تعمیر میں دعوتی ترقیاتی بیک اینڈ بند ہے۔ نمونہ بدستور دستیاب ہے۔',
    config: 'ترقیاتی بیک اینڈ کی مقامی ترتیب نامکمل یا غلط ہے۔ ماحول کی اقدار دیکھیں۔',
    email: 'ای میل', password: 'پاس ورڈ', signIn: 'سائن اِن', signingIn: 'سائن اِن ہو رہا ہے…', signOut: 'سائن آؤٹ',
    inviteOnly: 'صرف دعوت پر ای میل اور پاس ورڈ سے رسائی۔ عوامی اندراج، میجک لنک اور ایس ایم ایس بند ہیں۔',
    checkAccess: 'ورک اسپیس کی اجازت دیکھیں',
    roleChecking: 'مجاز ورک اسپیس کی جانچ…', session: 'سائن اِن ہیں', provider: 'فراہم کنندہ ورک اسپیس', reviewer: 'جائزہ کار پینل', discovery: 'اکاؤنٹ اور تلاش',
    roleNote: 'ورک اسپیس کی اجازت سرور کی تصدیق شدہ پڑھائی سے طے ہوتی ہے۔ نمونہ منتخب کرنے سے کردار نہیں ملتا۔',
    customerGap: 'موجودہ بیک اینڈ میں گاہک کے کردار کی پڑھائی موجود نہیں۔ یہ منظر صرف تلاش فراہم کرتا ہے اور گاہک کے کردار کا دعویٰ نہیں کرتا۔',
    appTitle: 'فراہم کنندہ کی درخواست', name: 'مجوزہ پیشہ ورانہ نام', bio: 'مختصر پیشہ ورانہ تعارف',
    save: 'مسودہ محفوظ کریں', submit: 'جائزے کے لیے بھیجیں', saving: 'محفوظ ہو رہا ہے…', submitting: 'جمع ہو رہا ہے…',
    noDraft: 'ابھی درخواست موجود نہیں۔ شروع کرنے کے لیے مسودہ محفوظ کریں۔', draft: 'مسودہ', pending: 'جائزے کے انتظار میں', approved: 'منظور شدہ', rejected: 'مسترد',
    contactGate: 'جمع کرانے کے لیے تصدیق شدہ ای میل اور پاکستانی موبائل کی تصدیق ضروری ہے۔ اس پائلٹ میں ایس ایم ایس دستیاب نہیں۔ انکار سے یہ ثابت نہیں ہوتا کہ کون سا رابطہ غیر مصدقہ ہے۔',
    draftSaved: 'مسودہ محفوظ ہوا اور سرور سے دوبارہ پڑھا گیا۔', submitDone: 'درخواست جائزے کے انتظار میں ہے۔',
    saveUncertain: 'مسودہ سرور تک پہنچا ہو سکتا ہے مگر پڑھ کر تصدیق نہیں ہوئی۔ دوبارہ فیصلہ کرنے سے پہلے تازہ حالت دیکھیں؛ کوئی خودکار کوشش نہیں ہوئی۔',
    submitUncertain: 'جمع کرانے کا نتیجہ غیر یقینی ہے۔ دوبارہ عمل سے پہلے درخواست کی حالت تازہ کریں؛ کوئی خودکار کوشش نہیں ہوئی۔',
    queue: 'جائزے کی فہرست', refresh: 'فہرست تازہ کریں', emptyQueue: 'زیرِ التوا یا منظور شدہ درخواست موجود نہیں۔',
    approve: 'منظور کریں', reject: 'مسترد کریں', publish: 'تعارف شائع کریں', revoke: 'منظوری واپس لیں',
    actionDone: 'سرور نے کارروائی قبول کی اور نتیجہ جانچا گیا۔', actionUncertain: 'کارروائی کا نتیجہ غیر یقینی ہے۔ دوبارہ عمل سے پہلے حالت تازہ کریں؛ کوئی خودکار کوشش نہیں ہوئی۔',
    publicPublished: 'شائع شدہ · شناخت غیر مصدقہ', publicHidden: 'عوامی تعارف نظر نہیں آ رہا۔',
    bookingDisabled: 'اس پائلٹ میں بکنگ اور ادائیگی دستیاب نہیں۔',
    expired: 'سیشن ختم ہو گیا۔ دوبارہ سائن اِن کریں۔', signInError: 'سائن اِن ناکام ہوا۔ دعوت، پاس ورڈ اور ای میل کی تصدیق دیکھیں۔',
    denied: 'سرور نے کارروائی مسترد کی۔ اکاؤنٹ کا کردار اور درخواست کی موجودہ حالت دیکھیں۔',
    failed: 'درخواست ناکام ہوئی۔ دوبارہ عمل سے پہلے حالت تازہ کریں۔',
    signedOut: 'اس آلے سے سائن آؤٹ ہو گیا۔', signedOutUnconfirmed: 'مقامی سیشن ختم کر دیا گیا؛ سرور سے سائن آؤٹ کی تصدیق نہیں ہوئی۔',
    loadFailed: 'مجاز ورک اسپیس نہیں کھل سکی۔ صرف پڑھنے کی تازہ کاری کریں یا دوبارہ سائن اِن کریں۔',
    discoveryTitle: 'اکاؤنٹ اور خدمات کی تلاش',
  },
} as const;

type DevCopy = { [Key in keyof typeof text.en]: string };

function displayError(error: unknown, copy: DevCopy): string {
  if (!(error instanceof BackendError)) return copy.failed;
  if (error.category === 'auth') return copy.expired;
  if (error.category === 'denied') return copy.denied;
  return error.uncertain ? copy.actionUncertain : copy.failed;
}

function stateLabel(state: ProviderApplication['state'], copy: DevCopy): string {
  return ({ draft: copy.draft, pending: copy.pending, approved: copy.approved, rejected: copy.rejected })[state];
}

export function DevelopmentWorkspace({ lang, env }: Props) {
  const c = text[lang];
  const enabled = developmentBackendEnabled(env);
  const config = useMemo<BackendConfig | null | 'invalid'>(() => {
    if (!enabled) return null;
    try { return backendConfigFrom(env); } catch { return 'invalid'; }
  }, [enabled, env]);
  const backend = useMemo(() => config && config !== 'invalid' ? new AmanahDevelopmentBackend(config) : null, [config]);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [application, setApplication] = useState<ProviderApplication | null>(null);
  const [queue, setQueue] = useState<ReviewItem[]>([]);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errorText, setErrorText] = useState('');
  const [published, setPublished] = useState<Record<string, boolean>>({});

  if (!enabled) return null;
  if (!backend) return <section className="devWorkspace" aria-labelledby="dev-heading"><p className="devPill">{c.label}</p><h2 id="dev-heading">{c.heading}</h2><p role="alert">{c.config}</p></section>;

  const clearSession = (notice?: string) => {
    setSession(null); setWorkspace(null); setApplication(null); setQueue([]); setPassword('');
    setPublished({}); setErrorText(''); setMessage(notice ?? '');
  };

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const enteredEmail = email.trim();
    const enteredPassword = password;
    setPassword(''); setBusy(true); setErrorText(''); setMessage(c.roleChecking);
    try {
      const current = await backend.signIn(enteredEmail, enteredPassword);
      setSession(current);
      const trusted = await backend.identifyWorkspace(current.accessToken);
      setWorkspace(trusted.kind);
      if (trusted.kind === 'provider') {
        setApplication(trusted.application);
        setName(trusted.application?.proposed_name ?? '');
        setBio(trusted.application?.proposed_bio ?? '');
      } else if (trusted.kind === 'reviewer') {
        setQueue(trusted.queue);
      }
      setMessage('');
      setEmail(current.email);
    } catch (error) {
      if (error instanceof BackendError && error.category === 'auth' && error.status !== 400) clearSession(c.expired);
      else { setMessage(''); setErrorText(error instanceof BackendError && (error.status === 400 || error.category === 'auth') ? c.signInError : displayError(error, c)); }
    } finally { setBusy(false); }
  };

  const signOut = async () => {
    if (!session || busy) return;
    setBusy(true);
    let confirmed = true;
    try { await backend.signOut(session.accessToken); } catch { confirmed = false; }
    clearSession(confirmed ? c.signedOut : c.signedOutUnconfirmed);
    setBusy(false);
  };

  const checkWorkspace = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage(c.roleChecking);
    try {
      const trusted = await backend.identifyWorkspace(session.accessToken);
      setWorkspace(trusted.kind);
      if (trusted.kind === 'provider') {
        setApplication(trusted.application);
        setName(trusted.application?.proposed_name ?? '');
        setBio(trusted.application?.proposed_bio ?? '');
      } else if (trusted.kind === 'reviewer') setQueue(trusted.queue);
      setMessage('');
    } catch (error) {
      if (error instanceof BackendError && error.category === 'auth') clearSession(c.expired);
      else { setMessage(''); setErrorText(c.loadFailed); }
    } finally { setBusy(false); }
  };

  const expiredOrError = (error: unknown) => {
    if (error instanceof BackendError && error.category === 'auth') {
      clearSession(error.uncertain ? `${c.expired} ${c.actionUncertain}` : c.expired);
    }
    else { setMessage(''); setErrorText(displayError(error, c)); }
  };

  const refreshProvider = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage('');
    try {
      const current = await backend.getProviderApplication(session.accessToken);
      setApplication(current); setName(current?.proposed_name ?? ''); setBio(current?.proposed_bio ?? '');
      setMessage('');
    } catch (error) { expiredOrError(error); }
    finally { setBusy(false); }
  };

  const saveDraft = async (event: FormEvent) => {
    event.preventDefault();
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage('');
    try {
      const checked = await backend.saveDraft(session.accessToken, name.trim(), bio.trim() || null);
      if (!checked || checked.proposed_name !== name.trim() || checked.proposed_bio !== (bio.trim() || null) || !['draft', 'rejected'].includes(checked.state)) {
        setErrorText(c.saveUncertain);
      } else { setApplication(checked); setMessage(c.draftSaved); }
    } catch (error) { expiredOrError(error); }
    finally { setBusy(false); }
  };

  const submitApplication = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage('');
    try {
      const checked = await backend.submitApplication(session.accessToken);
      if (!checked || checked.state !== 'pending' || !checked.submitted_at) setErrorText(c.submitUncertain);
      else { setApplication(checked); setMessage(c.submitDone); }
    } catch (error) {
      if (error instanceof BackendError && error.category === 'denied') setErrorText(`${c.denied} ${c.contactGate}`);
      else expiredOrError(error);
    }
    finally { setBusy(false); }
  };

  const refreshQueue = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText('');
    try { setQueue(await backend.getReviewQueue(session.accessToken)); setMessage(''); }
    catch (error) { expiredOrError(error); }
    finally { setBusy(false); }
  };

  const review = async (item: ReviewItem, decision: 'approve' | 'reject' | 'revoke') => {
    if (!session || busy) return;
    setBusy(true); setMessage(''); setErrorText('');
    let writeAccepted = false;
    try {
      await backend.decide(session.accessToken, item.provider_id, decision);
      writeAccepted = true;
      const checked = await backend.getReviewQueue(session.accessToken);
      setQueue(checked);
      if (decision === 'approve') {
        if (checked.some(row => row.provider_id === item.provider_id && row.state === 'approved')) setMessage(c.actionDone);
        else setErrorText(c.actionUncertain);
      } else if (checked.some(row => row.provider_id === item.provider_id)) setErrorText(c.actionUncertain);
      else if (decision === 'revoke') {
        const profile = await backend.getPublicProfile(session.accessToken, item.provider_id);
        if (!profile) { setPublished(previous => ({ ...previous, [item.provider_id]: false })); setMessage(c.publicHidden); }
        else setErrorText(c.actionUncertain);
      } else setMessage(c.actionDone);
    } catch (error) {
      if (writeAccepted && error instanceof BackendError && error.category === 'auth') clearSession(`${c.expired} ${c.actionUncertain}`);
      else if (writeAccepted) setErrorText(c.actionUncertain);
      else expiredOrError(error);
    }
    finally { setBusy(false); }
  };

  const publish = async (item: ReviewItem) => {
    if (!session || busy) return;
    setBusy(true); setMessage(''); setErrorText('');
    let writeAccepted = false;
    try {
      const before = await backend.getPublicProfile(session.accessToken, item.provider_id);
      if (before?.publication_status === 'published') {
        setPublished(previous => ({ ...previous, [item.provider_id]: true }));
        setMessage(before.verification_status === 'unverified' ? c.publicPublished : c.actionDone);
        return;
      }
      await backend.publish(session.accessToken, item.provider_id);
      writeAccepted = true;
      const after = await backend.getPublicProfile(session.accessToken, item.provider_id);
      if (after?.publication_status === 'published' && after.verification_status === 'unverified') {
        setPublished(previous => ({ ...previous, [item.provider_id]: true })); setMessage(c.publicPublished);
      } else setErrorText(c.actionUncertain);
    } catch (error) {
      if (writeAccepted && error instanceof BackendError && error.category === 'auth') clearSession(`${c.expired} ${c.actionUncertain}`);
      else if (writeAccepted) setErrorText(c.actionUncertain);
      else expiredOrError(error);
    }
    finally { setBusy(false); }
  };

  const statusText = workspace === 'provider' ? c.provider : workspace === 'reviewer' ? c.reviewer : c.discovery;

  return <section className="devWorkspace" aria-labelledby="dev-heading" dir={lang === 'ur' ? 'rtl' : 'ltr'}>
    <div className="devWorkspaceHeader"><div><p className="devPill">{c.label}</p><h2 id="dev-heading">{c.heading}</h2></div><ShieldCheck aria-hidden="true"/></div>
    {!session ? <>
      <p className="devHelp">{c.inviteOnly}</p>
      <form className="devSignIn" onSubmit={signIn}>
        <label>{c.email}<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} dir="ltr"/></label>
        <label>{c.password}<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} dir="ltr"/></label>
        <button className="primaryButton" type="submit" disabled={busy}><LogIn aria-hidden="true"/>{busy ? c.signingIn : c.signIn}</button>
      </form>
    </> : <>
      <div className="devSessionBar"><span><b>{statusText}</b><small dir="ltr">{session.email}</small></span><button className="secondaryButton" type="button" onClick={signOut} disabled={busy}><LogOut aria-hidden="true"/>{c.signOut}</button></div>
      <p className="devHelp"><CircleHelp aria-hidden="true"/>{c.roleNote}</p>
      {workspace === null && <button className="secondaryButton" type="button" onClick={checkWorkspace} disabled={busy}><RefreshCw aria-hidden="true"/>{c.checkAccess}</button>}
      {workspace === 'provider' && <>
        <div className="devPanelTitle"><h3>{c.appTitle}</h3><span className={`appState state-${application?.state ?? 'draft'}`}>{application ? stateLabel(application.state, c) : c.draft}</span></div>
        {application?.state === 'pending' || application?.state === 'approved' ? <div className="devReadback"><b>{stateLabel(application.state, c)}</b>{application.submitted_at && <time dateTime={application.submitted_at}>{new Date(application.submitted_at).toLocaleString(lang === 'ur' ? 'ur-PK' : 'en')}</time>}</div> : <>
          {!application && <p className="devHelp">{c.noDraft}</p>}
          <form className="devDraftForm" onSubmit={saveDraft}>
            <label>{c.name}<input maxLength={120} required value={name} onChange={event => setName(event.target.value)}/></label>
            <label>{c.bio}<textarea maxLength={2000} rows={4} value={bio} onChange={event => setBio(event.target.value)}/></label>
            <div className="devActions"><button className="secondaryButton" type="submit" disabled={busy}><Save aria-hidden="true"/>{busy ? c.saving : c.save}</button><button className="primaryButton" type="button" disabled={busy || !name.trim()} onClick={submitApplication}><Send aria-hidden="true"/>{busy ? c.submitting : c.submit}</button></div>
          </form>
          <p className="devHelp"><AlertCircle aria-hidden="true"/>{c.contactGate}</p>
        </>}
        {application?.state === 'rejected' && <button className="secondaryButton" type="button" disabled={busy} onClick={refreshProvider}><RefreshCw aria-hidden="true"/>{c.refresh}</button>}
      </>}
      {workspace === 'reviewer' && <>
        <div className="devPanelTitle"><h3>{c.queue}</h3><button className="secondaryButton" type="button" onClick={refreshQueue} disabled={busy}><RefreshCw aria-hidden="true"/>{c.refresh}</button></div>
        {queue.length === 0 ? <p className="devEmpty">{c.emptyQueue}</p> : <div className="reviewList">{queue.map(item => <article className="reviewCard" key={item.provider_id}>
          <div className="reviewMeta"><h4>{item.proposed_name}</h4><span className={`appState state-${item.state}`}>{stateLabel(item.state, c)}</span></div>
          {item.proposed_bio && <p>{item.proposed_bio}</p>}
          <small dir="ltr">{item.provider_id}</small>
          <div className="devActions">{item.state === 'pending' ? <><button className="primaryButton" type="button" disabled={busy} onClick={() => review(item, 'approve')}>{c.approve}</button><button className="secondaryButton" type="button" disabled={busy} onClick={() => review(item, 'reject')}>{c.reject}</button></> : <><button className="primaryButton" type="button" disabled={busy || published[item.provider_id]} onClick={() => publish(item)}>{published[item.provider_id] ? c.publicPublished : c.publish}</button><button className="secondaryButton" type="button" disabled={busy} onClick={() => review(item, 'revoke')}>{c.revoke}</button></>}</div>
        </article>)}</div>}
      </>}
      {workspace === 'discovery' && <div className="devReadback"><h3>{c.discoveryTitle}</h3><p>{c.customerGap}</p><p>{c.bookingDisabled}</p></div>}
    </>}
    {message && <p className="devMessage" role="status" aria-live="polite">{message}</p>}
    {errorText && <p className="devError" role="alert">{errorText}</p>}
  </section>;
}
