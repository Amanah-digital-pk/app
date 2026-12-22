import React, { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, LogIn, LogOut, RefreshCw, Save, Send, ShieldCheck } from 'lucide-react';
import {
  AmanahDevelopmentBackend, BackendConfig, BackendError, ProviderApplication, ReviewItem,
  backendConfigFrom, developmentBackendEnabled,
} from './amanah-backend';
import { useAmanahAuth } from './auth-session';

type Lang = 'en' | 'ur';
type Workspace = 'provider' | 'reviewer' | 'discovery';
type Props = { lang: Lang; env: Parameters<typeof developmentBackendEnabled>[0] };

const text = {
  en: {
    heading: 'My account', signInTitle: 'Sign in to Amanah',
    config: 'Account access is temporarily unavailable. Please try again later.',
    email: 'Email', password: 'Password', signIn: 'Sign in', signingIn: 'Signing in…', signOut: 'Sign out',
    inviteOnly: 'Sign in with your invited account to continue.', checkAccess: 'Refresh account access',
    roleChecking: 'Checking account…', provider: 'My professional profile', reviewer: 'Application review', discovery: 'My account',
    providerApply: 'My professional profile', become: 'Become a service provider', becomeText: 'Provider access is arranged by Amanah. Contact us to request an invitation; choosing this option does not change your account access.',
    appTitle: 'Provider application', name: 'Proposed professional name', bio: 'Short professional introduction',
    save: 'Save draft', submit: 'Submit for review', saving: 'Saving…', submitting: 'Submitting…',
    noDraft: 'No application exists yet. Save a draft to begin.', draft: 'Draft', pending: 'Pending review', approved: 'Approved', rejected: 'Rejected',
    contactGate: 'Submission requires confirmed email and a confirmed Pakistani mobile number. Phone verification is not available in this preview.',
    draftSaved: 'Draft saved and read back from the server.', submitDone: 'Submission is pending review.',
    saveUncertain: 'The save may have reached the server, but read-back did not confirm it. Refresh before deciding what to do; no retry was sent.',
    submitUncertain: 'Submission outcome is uncertain. Refresh the application state before taking another action; no retry was sent.',
    queue: 'Review queue', refresh: 'Refresh', emptyQueue: 'No pending or approved applications.',
    approve: 'Approve', reject: 'Reject', publish: 'Publish profile', revoke: 'Revoke approval',
    actionDone: 'The action was accepted and its result was checked.', actionUncertain: 'The action outcome is uncertain. Refresh state before acting again; no retry was sent.',
    publicPublished: 'Published · identity unverified', publicHidden: 'No public profile is visible.',
    bookingDisabled: 'Booking and payment are not available yet.',
    expired: 'Your session expired. Sign in again.', signInError: 'Sign-in failed. Check your invitation, password and email confirmation.',
    denied: 'This account cannot perform that action.', failed: 'The request failed. Refresh state before deciding what to do.',
    signedOut: 'Signed out on this device.', signedOutUnconfirmed: 'This device was signed out; server sign-out could not be confirmed.',
    loadFailed: 'Could not load your account. Try refreshing or sign in again.', discoveryTitle: 'My account',
    sampleNotice: 'Sample profile. Not available for booking.',
  },
  ur: {
    heading: 'میرا اکاؤنٹ', signInTitle: 'أمانة میں سائن اِن کریں',
    config: 'اکاؤنٹ تک رسائی فی الحال دستیاب نہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔',
    email: 'ای میل', password: 'پاس ورڈ', signIn: 'سائن اِن', signingIn: 'سائن اِن ہو رہا ہے…', signOut: 'سائن آؤٹ',
    inviteOnly: 'جاری رکھنے کے لیے اپنے مدعو اکاؤنٹ سے سائن اِن کریں۔', checkAccess: 'اکاؤنٹ کی اجازت تازہ کریں',
    roleChecking: 'اکاؤنٹ کی جانچ ہو رہی ہے…', provider: 'میرا پیشہ ورانہ تعارف', reviewer: 'درخواستوں کا جائزہ', discovery: 'میرا اکاؤنٹ',
    providerApply: 'میرا پیشہ ورانہ تعارف', become: 'خدمت فراہم کرنے والے بنیں', becomeText: 'فراہم کنندہ کی رسائی أمانة کے ذریعے دی جاتی ہے۔ دعوت کی درخواست کے لیے ہم سے رابطہ کریں؛ اس انتخاب سے اکاؤنٹ کی اجازت تبدیل نہیں ہوتی۔',
    appTitle: 'فراہم کنندہ کی درخواست', name: 'مجوزہ پیشہ ورانہ نام', bio: 'مختصر پیشہ ورانہ تعارف',
    save: 'مسودہ محفوظ کریں', submit: 'جائزے کے لیے بھیجیں', saving: 'محفوظ ہو رہا ہے…', submitting: 'جمع ہو رہا ہے…',
    noDraft: 'ابھی درخواست موجود نہیں۔ شروع کرنے کے لیے مسودہ محفوظ کریں۔', draft: 'مسودہ', pending: 'جائزے کے انتظار میں', approved: 'منظور شدہ', rejected: 'مسترد',
    contactGate: 'جمع کرانے کے لیے تصدیق شدہ ای میل اور پاکستانی موبائل کی تصدیق ضروری ہے۔ اس پیش منظر میں فون کی تصدیق دستیاب نہیں۔',
    draftSaved: 'مسودہ محفوظ ہوا اور سرور سے دوبارہ پڑھا گیا۔', submitDone: 'درخواست جائزے کے انتظار میں ہے۔',
    saveUncertain: 'مسودہ سرور تک پہنچا ہو سکتا ہے مگر پڑھ کر تصدیق نہیں ہوئی۔ دوبارہ فیصلہ کرنے سے پہلے تازہ حالت دیکھیں؛ کوئی دوبارہ درخواست نہیں بھیجی گئی۔',
    submitUncertain: 'جمع کرانے کا نتیجہ غیر یقینی ہے۔ دوبارہ عمل سے پہلے درخواست کی حالت تازہ کریں؛ کوئی دوبارہ درخواست نہیں بھیجی گئی۔',
    queue: 'جائزے کی فہرست', refresh: 'تازہ کریں', emptyQueue: 'زیرِ التوا یا منظور شدہ درخواست موجود نہیں۔',
    approve: 'منظور کریں', reject: 'مسترد کریں', publish: 'تعارف شائع کریں', revoke: 'منظوری واپس لیں',
    actionDone: 'کارروائی قبول ہوئی اور نتیجہ جانچا گیا۔', actionUncertain: 'کارروائی کا نتیجہ غیر یقینی ہے۔ دوبارہ عمل سے پہلے حالت تازہ کریں؛ کوئی دوبارہ درخواست نہیں بھیجی گئی۔',
    publicPublished: 'شائع شدہ · شناخت غیر مصدقہ', publicHidden: 'عوامی تعارف نظر نہیں آ رہا۔',
    bookingDisabled: 'بکنگ اور ادائیگی ابھی دستیاب نہیں۔',
    expired: 'سیشن ختم ہو گیا۔ دوبارہ سائن اِن کریں۔', signInError: 'سائن اِن ناکام ہوا۔ دعوت، پاس ورڈ اور ای میل کی تصدیق دیکھیں۔',
    denied: 'یہ اکاؤنٹ اس کارروائی کی اجازت نہیں رکھتا۔', failed: 'درخواست ناکام ہوئی۔ دوبارہ عمل سے پہلے حالت تازہ کریں۔',
    signedOut: 'اس آلے سے سائن آؤٹ ہو گیا۔', signedOutUnconfirmed: 'اس آلے سے سائن آؤٹ ہو گیا؛ سرور سے تصدیق نہیں ہوئی۔',
    loadFailed: 'اکاؤنٹ نہیں کھل سکا۔ تازہ کریں یا دوبارہ سائن اِن کریں۔', discoveryTitle: 'میرا اکاؤنٹ',
    sampleNotice: 'نمونہ تعارف۔ بکنگ کے لیے دستیاب نہیں۔',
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
  const auth = useAmanahAuth();
  const config = useMemo<BackendConfig | null | 'invalid'>(() => {
    if (!enabled) return null;
    try { return backendConfigFrom(env); } catch { return 'invalid'; }
  }, [enabled, env.DEV, env.MODE, env.VITE_AMANAH_DEV_BACKEND, env.VITE_AMANAH_STATIC_PREVIEW, env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY]);
  const backend = useMemo(() => config && config !== 'invalid' ? new AmanahDevelopmentBackend(config) : null, [config]);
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
  const pendingSessionNotice = useRef('');
  const userId = auth.session?.user.id ?? '';
  const sessionRevision = auth.revision;
  const session = auth.session;

  const clearPrivateState = () => {
    setWorkspace(null); setApplication(null); setQueue([]); setName(''); setBio('');
    setPublished({}); setPassword(''); setEmail('');
  };

  useEffect(() => {
    const notice = pendingSessionNotice.current;
    pendingSessionNotice.current = '';
    clearPrivateState();
    setBusy(false); setErrorText(''); setMessage(notice);
    if (!session || !backend) return;
    let active = true;
    const token = session.access_token;
    const isCurrent = () => active && auth.isCurrentSession(sessionRevision, session.user.id);
    void backend.identifyWorkspace(token).then(trusted => {
      if (!isCurrent()) return;
      setWorkspace(trusted.kind);
      if (trusted.kind === 'provider') {
        setApplication(trusted.application);
        setName(trusted.application?.proposed_name ?? '');
        setBio(trusted.application?.proposed_bio ?? '');
      } else if (trusted.kind === 'reviewer') setQueue(trusted.queue);
    }).catch(error => {
      if (!isCurrent()) return;
      if (error instanceof BackendError && error.category === 'auth') void auth.invalidateIfCurrent(session.user.id, token);
      else setErrorText(c.loadFailed);
    });
    return () => { active = false; };
  }, [backend, userId, sessionRevision]);

  if (!enabled) return null;
  if (!backend || !auth.configured) return <section className="devWorkspace" aria-labelledby="dev-heading"><h2 id="dev-heading">{c.heading}</h2><p role="alert">{c.config}</p></section>;

  const isCurrent = () => !!session && auth.isCurrentSession(sessionRevision, session.user.id);
  const applyError = (error: unknown, requestToken?: string, writeMayHaveCompleted = false) => {
    if (!isCurrent()) return;
    if (error instanceof BackendError && error.category === 'auth') {
      const current = session;
      const requestStillCurrent = !!current && auth.isCurrentToken(current.user.id, requestToken ?? current.access_token);
      if (writeMayHaveCompleted && requestStillCurrent) pendingSessionNotice.current = `${c.expired} ${c.actionUncertain}`;
      if (current) void auth.invalidateIfCurrent(current.user.id, requestToken ?? current.access_token);
    } else { setMessage(''); setErrorText(displayError(error, c)); }
  };

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const enteredEmail = email.trim();
    const enteredPassword = password;
    setPassword(''); setBusy(true); setErrorText(''); setMessage(c.roleChecking);
    try {
      await auth.signIn(enteredEmail, enteredPassword);
      setEmail(enteredEmail);
      // Session change triggers trusted server-side workspace discovery.
    } catch (error) {
      setMessage('');
      setErrorText(error instanceof BackendError && error.category === 'auth' ? c.signInError : displayError(error, c));
    } finally { setBusy(false); }
  };

  const signOut = async () => {
    if (!session || busy) return;
    setBusy(true); clearPrivateState();
    try { await auth.signOut(); setMessage(c.signedOut); }
    catch { setMessage(c.signedOutUnconfirmed); }
    finally { setBusy(false); }
  };

  const refreshWorkspace = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage(c.roleChecking);
    try {
      const trusted = await backend.identifyWorkspace(session.access_token);
      if (!isCurrent()) return;
      clearPrivateState(); setWorkspace(trusted.kind);
      if (trusted.kind === 'provider') { setApplication(trusted.application); setName(trusted.application?.proposed_name ?? ''); setBio(trusted.application?.proposed_bio ?? ''); }
      if (trusted.kind === 'reviewer') setQueue(trusted.queue);
      setMessage('');
    } catch (error) { applyError(error, session.access_token); }
    finally { if (isCurrent()) setBusy(false); }
  };

  const refreshProvider = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage('');
    try {
      const current = await backend.getProviderApplication(session.access_token);
      if (!isCurrent()) return;
      setApplication(current); setName(current?.proposed_name ?? ''); setBio(current?.proposed_bio ?? '');
    } catch (error) { applyError(error, session.access_token); }
    finally { if (isCurrent()) setBusy(false); }
  };

  const saveDraft = async (event: FormEvent) => {
    event.preventDefault();
    if (!session || busy) return;
    const submittedName = name.trim(); const submittedBio = bio.trim() || null;
    setBusy(true); setErrorText(''); setMessage('');
    try {
      const checked = await backend.saveDraft(session.access_token, submittedName, submittedBio);
      if (!isCurrent()) return;
      if (!checked || checked.proposed_name !== submittedName || checked.proposed_bio !== submittedBio || !['draft', 'rejected'].includes(checked.state)) setErrorText(c.saveUncertain);
      else { setApplication(checked); setMessage(c.draftSaved); }
    } catch (error) { applyError(error, session.access_token); }
    finally { if (isCurrent()) setBusy(false); }
  };

  const submitApplication = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText(''); setMessage('');
    try {
      const checked = await backend.submitApplication(session.access_token);
      if (!isCurrent()) return;
      if (!checked || checked.state !== 'pending' || !checked.submitted_at) setErrorText(c.submitUncertain);
      else { setApplication(checked); setMessage(c.submitDone); }
    } catch (error) {
      if (error instanceof BackendError && error.category === 'denied' && isCurrent()) setErrorText(`${c.denied} ${c.contactGate}`);
      else applyError(error, session.access_token);
    } finally { if (isCurrent()) setBusy(false); }
  };

  const refreshQueue = async () => {
    if (!session || busy) return;
    setBusy(true); setErrorText('');
    try { const result = await backend.getReviewQueue(session.access_token); if (isCurrent()) setQueue(result); }
    catch (error) { applyError(error, session.access_token); }
    finally { if (isCurrent()) setBusy(false); }
  };

  const review = async (item: ReviewItem, decision: 'approve' | 'reject' | 'revoke') => {
    if (!session || busy) return;
    setBusy(true); setMessage(''); setErrorText(''); let writeAccepted = false;
    try {
      await backend.decide(session.access_token, item.provider_id, decision); writeAccepted = true;
      const checked = await backend.getReviewQueue(session.access_token);
      if (!isCurrent()) return;
      setQueue(checked);
      if (decision === 'approve') setMessage(checked.some(row => row.provider_id === item.provider_id && row.state === 'approved') ? c.actionDone : c.actionUncertain);
      else if (checked.some(row => row.provider_id === item.provider_id)) setErrorText(c.actionUncertain);
      else if (decision === 'revoke') {
        const profile = await backend.getPublicProfile(session.access_token, item.provider_id);
        if (!isCurrent()) return;
        if (!profile) { setPublished(previous => ({ ...previous, [item.provider_id]: false })); setMessage(c.publicHidden); }
        else setErrorText(c.actionUncertain);
      } else setMessage(c.actionDone);
    } catch (error) {
      if (!isCurrent()) return;
      if (writeAccepted && error instanceof BackendError && error.category === 'auth') applyError(error, session.access_token, true);
      else if (writeAccepted) setErrorText(c.actionUncertain); else applyError(error, session.access_token);
    } finally { if (isCurrent()) setBusy(false); }
  };

  const publish = async (item: ReviewItem) => {
    if (!session || busy) return;
    setBusy(true); setMessage(''); setErrorText(''); let writeAccepted = false;
    try {
      const before = await backend.getPublicProfile(session.access_token, item.provider_id);
      if (!isCurrent()) return;
      if (before?.publication_status === 'published') { setPublished(previous => ({ ...previous, [item.provider_id]: true })); setMessage(before.verification_status === 'unverified' ? c.publicPublished : c.actionDone); return; }
      await backend.publish(session.access_token, item.provider_id); writeAccepted = true;
      const after = await backend.getPublicProfile(session.access_token, item.provider_id);
      if (!isCurrent()) return;
      if (after?.publication_status === 'published' && after.verification_status === 'unverified') { setPublished(previous => ({ ...previous, [item.provider_id]: true })); setMessage(c.publicPublished); }
      else setErrorText(c.actionUncertain);
    } catch (error) {
      if (!isCurrent()) return;
      if (writeAccepted && error instanceof BackendError && error.category === 'auth') applyError(error, session.access_token, true);
      else if (writeAccepted) setErrorText(c.actionUncertain);
      else applyError(error, session.access_token);
    }
    finally { if (isCurrent()) setBusy(false); }
  };

  const statusText = workspace === 'provider' ? c.provider : workspace === 'reviewer' ? c.reviewer : c.discovery;
  return <section className="devWorkspace" aria-labelledby="dev-heading" dir={lang === 'ur' ? 'rtl' : 'ltr'}>
    <div className="devWorkspaceHeader"><h2 id="dev-heading">{auth.ready && !session ? c.signInTitle : c.heading}</h2><ShieldCheck aria-hidden="true"/></div>
    {!auth.ready ? <p className="devHelp">{c.roleChecking}</p> : !session ? <>
      <p className="devHelp">{c.inviteOnly}</p>
      <form className="devSignIn" onSubmit={signIn}>
        <label>{c.email}<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} dir="ltr"/></label>
        <label>{c.password}<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} dir="ltr"/></label>
        <button className="primaryButton" type="submit" disabled={busy}><LogIn aria-hidden="true"/>{busy ? c.signingIn : c.signIn}</button>
      </form>
    </> : <>
      <div className="devSessionBar"><span><b>{statusText}</b><small dir="ltr">{session.user.email}</small></span><button className="secondaryButton" type="button" onClick={signOut} disabled={busy}><LogOut aria-hidden="true"/>{c.signOut}</button></div>
      {workspace === null && <button className="secondaryButton" type="button" onClick={refreshWorkspace} disabled={busy}><RefreshCw aria-hidden="true"/>{c.checkAccess}</button>}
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
          {item.proposed_bio && <p>{item.proposed_bio}</p>}<small dir="ltr">{item.provider_id}</small>
          <div className="devActions">{item.state === 'pending' ? <><button className="primaryButton" type="button" disabled={busy} onClick={() => review(item, 'approve')}>{c.approve}</button><button className="secondaryButton" type="button" disabled={busy} onClick={() => review(item, 'reject')}>{c.reject}</button></> : <><button className="primaryButton" type="button" disabled={busy || published[item.provider_id]} onClick={() => publish(item)}>{published[item.provider_id] ? c.publicPublished : c.publish}</button><button className="secondaryButton" type="button" disabled={busy} onClick={() => review(item, 'revoke')}>{c.revoke}</button></>}</div>
        </article>)}</div>}
      </>}
      {workspace === 'discovery' && <div className="devReadback"><h3>{c.discoveryTitle}</h3><h4>{c.become}</h4><p>{c.becomeText}</p><p><a className="contactEmail" href="mailto:contact@amanahdigital.pk" dir="ltr">contact@amanahdigital.pk</a></p><p>{c.bookingDisabled}</p></div>}
    </>}
    {message && <p className="devMessage" role="status" aria-live="polite">{message}</p>}{errorText && <p className="devError" role="alert">{errorText}</p>}
  </section>;
}
