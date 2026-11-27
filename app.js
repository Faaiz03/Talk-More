/* ---- Supabase setup ---- */
const SUPABASE_URL = 'https://epetjjagenqmezgbdyxk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Nrs1bv1Hz9g_G3j0R5zBdA_JiTkx-8Z';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ---- Toast notifications ---- */
const toastContainer = document.getElementById('toastContainer');

function showToast(text, isErr) {
  if (!text) return;
  const el = document.createElement('div');
  el.className = 'toast' + (isErr ? ' err' : '');
  el.textContent = text;
  toastContainer.appendChild(el);
  const dismiss = () => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 200);
  };
  const timer = setTimeout(dismiss, 3400);
  el.addEventListener('click', () => { clearTimeout(timer); dismiss(); });
}

/* ---- Custom confirm modal (replaces window.confirm) ---- */
const confirmOverlay = document.getElementById('confirmOverlay');
const confirmText = document.getElementById('confirmText');
const confirmCancelBtn = document.getElementById('confirmCancelBtn');
const confirmOkBtn = document.getElementById('confirmOkBtn');
let confirmResolver = null;

function customConfirm(message) {
  confirmText.textContent = message;
  confirmOverlay.classList.remove('hidden');
  return new Promise(resolve => { confirmResolver = resolve; });
}
function closeConfirm(result) {
  confirmOverlay.classList.add('hidden');
  if (confirmResolver) { confirmResolver(result); confirmResolver = null; }
}
confirmCancelBtn.addEventListener('click', () => closeConfirm(false));
confirmOkBtn.addEventListener('click', () => closeConfirm(true));
confirmOverlay.addEventListener('click', (e) => { if (e.target === confirmOverlay) closeConfirm(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !confirmOverlay.classList.contains('hidden')) closeConfirm(false);
});

/* ---- Skeleton loading helpers ---- */
function skeletonListHTML(count, widths) {
  let html = '';
  for (let i = 0; i < count; i++) {
    const w = widths[i % widths.length];
    html += '<li class="skel-item"><span class="skel skel-line" style="width:' + w + '"></span></li>';
  }
  return html;
}

let authMode = 'login'; // 'login' | 'signup' | 'recovery' | 'update'
let passwordRecoveryActive = false;
let currentUser = null;

const landingStage = document.getElementById('landingStage');
const authStage = document.getElementById('authStage');
const appStage = document.getElementById('appStage');
const authBackBtn = document.getElementById('authBackBtn');
const authTitle = document.getElementById('authTitle');
const authSub = document.getElementById('authSub');
const authEmail = document.getElementById('authEmail');
const authEmailField = document.getElementById('authEmailField');
const authPassword = document.getElementById('authPassword');
const authPasswordField = document.getElementById('authPasswordField');
const authConfirmField = document.getElementById('authConfirmField');
const authConfirmPassword = document.getElementById('authConfirmPassword');
const passwordHint = document.getElementById('passwordHint');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authGoogleBtn = document.getElementById('authGoogleBtn');
const socialAuthSection = document.getElementById('socialAuthSection');
const authLoginOptions = document.getElementById('authLoginOptions');
const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');
const authSwitch = document.getElementById('authSwitch');
const authSwitchText = document.getElementById('authSwitchText');
const authSwitchBtn = document.getElementById('authSwitchBtn');
const authMsg = document.getElementById('authMsg');
const userEmail = document.getElementById('userEmail');
const logoutBtn = document.getElementById('logoutBtn');

function setAuthMsg(text, type) {
  authMsg.textContent = text || '';
  authMsg.classList.remove('err', 'ok');
  if (type) authMsg.classList.add(type);
}

function setAuthMode(mode) {
  authMode = mode;
  setAuthMsg('');

  const needsConfirmation = mode === 'signup' || mode === 'update';
  const usesEmail = mode !== 'update';
  const usesPassword = mode !== 'recovery';
  socialAuthSection.classList.toggle('hidden', mode === 'recovery' || mode === 'update');
  authEmailField.classList.toggle('hidden', !usesEmail);
  authPasswordField.classList.toggle('hidden', !usesPassword);
  authConfirmField.classList.toggle('hidden', !needsConfirmation);
  passwordHint.classList.toggle('hidden', !needsConfirmation);
  authLoginOptions.classList.toggle('hidden', mode !== 'login');
  authSwitch.classList.toggle('hidden', mode === 'update');
  authPassword.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  authBackBtn.textContent = mode === 'update' ? '← Cancel' : '← Back';

  if (mode === 'login') {
    authTitle.textContent = 'Welcome back';
    authSub.textContent = 'Log in to save your practice history and decks.';
    authSubmitBtn.textContent = 'Log in';
    authSwitchText.textContent = "Don't have an account?";
    authSwitchBtn.textContent = 'Sign up';
  } else if (mode === 'signup') {
    authTitle.textContent = 'Create an account';
    authSub.textContent = 'Create your account to save decks and track progress.';
    authSubmitBtn.textContent = 'Sign up';
    authSwitchText.textContent = 'Already have an account?';
    authSwitchBtn.textContent = 'Log in';
  } else if (mode === 'recovery') {
    authTitle.textContent = 'Reset your password';
    authSub.textContent = 'Enter your email and we’ll send you a secure reset link.';
    authSubmitBtn.textContent = 'Send reset link';
    authSwitchText.textContent = 'Remembered your password?';
    authSwitchBtn.textContent = 'Back to login';
  } else {
    authTitle.textContent = 'Choose a new password';
    authSub.textContent = 'Enter and confirm the new password for your account.';
    authSubmitBtn.textContent = 'Update password';
  }
}

authSwitchBtn.addEventListener('click', () => {
  setAuthMode(authMode === 'login' ? 'signup' : 'login');
});

forgotPasswordBtn.addEventListener('click', () => setAuthMode('recovery'));

function authRedirectUrl() {
  return window.location.origin + window.location.pathname;
}

authGoogleBtn.addEventListener('click', async () => {
  authGoogleBtn.disabled = true;
  setAuthMsg('Redirecting to Google…');

  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: authRedirectUrl() }
  });

  // A successful OAuth call redirects away. This branch is reached only if
  // Supabase could not start the Google flow.
  if (error) {
    authGoogleBtn.disabled = false;
    setAuthMsg(error.message, 'err');
  }
});

authSubmitBtn.addEventListener('click', async () => {
  const email = authEmail.value.trim();
  const password = authPassword.value;
  const confirmation = authConfirmPassword.value;

  if (authMode === 'recovery') {
    if (!email) {
      setAuthMsg('Enter the email address for your account.', 'err');
      authEmail.focus();
      return;
    }
    authSubmitBtn.disabled = true;
    setAuthMsg('Sending reset link…');
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirectUrl()
    });
    authSubmitBtn.disabled = false;
    if (error) { setAuthMsg(error.message, 'err'); return; }
    setAuthMsg('Check your inbox for the password reset link.', 'ok');
    return;
  }

  if (authMode === 'update') {
    if (!password || !confirmation) {
      setAuthMsg('Enter and retype your new password.', 'err');
      return;
    }
    if (password.length < 8) {
      setAuthMsg('Use at least 8 characters for your password.', 'err');
      return;
    }
    if (password !== confirmation) {
      setAuthMsg('The passwords do not match.', 'err');
      authConfirmPassword.focus();
      return;
    }
    authSubmitBtn.disabled = true;
    setAuthMsg('Updating password…');
    const { data, error } = await sb.auth.updateUser({ password });
    authSubmitBtn.disabled = false;
    if (error) { setAuthMsg(error.message, 'err'); return; }
    passwordRecoveryActive = false;
    window.history.replaceState({}, document.title, window.location.pathname);
    showToast('Password updated successfully.');
    if (data.user) showAppScreen(data.user);
    return;
  }

  if (!email || !password) {
    setAuthMsg('Enter both email and password.', 'err');
    return;
  }
  if (authMode === 'signup' && password.length < 8) {
    setAuthMsg('Use at least 8 characters for your password.', 'err');
    return;
  }
  if (authMode === 'signup' && password !== confirmation) {
    setAuthMsg('The passwords do not match.', 'err');
    authConfirmPassword.focus();
    return;
  }

  authSubmitBtn.disabled = true;
  setAuthMsg(authMode === 'login' ? 'Logging in…' : 'Creating account…');

  if (authMode === 'login') {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    authSubmitBtn.disabled = false;
    if (error) { setAuthMsg(error.message, 'err'); return; }
    // onAuthStateChange will handle showing the app
  } else {
    const { error } = await sb.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: authRedirectUrl() }
    });
    authSubmitBtn.disabled = false;
    if (error) { setAuthMsg(error.message, 'err'); return; }
    setAuthMode('login');
    setAuthMsg('Account created. Check your email to confirm, then log in.', 'ok');
  }
});

[authEmail, authPassword, authConfirmPassword].forEach(input => {
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !authSubmitBtn.disabled) authSubmitBtn.click();
  });
});

logoutBtn.addEventListener('click', async () => {
  await sb.auth.signOut();
});

function showLandingScreen() {
  landingStage.classList.remove('hidden');
  authStage.classList.add('hidden');
  appStage.classList.add('hidden');
  initDemo();
}

function showAuthScreen() {
  landingStage.classList.add('hidden');
  authStage.classList.remove('hidden');
  appStage.classList.add('hidden');
}

function showAppScreen(user) {
  // iOS Safari zooms the visual viewport when a focused form control uses
  // text smaller than 16px. Blur the login field before hiding the auth view
  // so that zoom is not carried into the authenticated application screen.
  const focusedElement = document.activeElement;
  if (focusedElement instanceof HTMLElement) focusedElement.blur();

  landingStage.classList.add('hidden');
  authStage.classList.add('hidden');
  appStage.classList.remove('hidden');
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  userEmail.textContent = user.email;
  currentUser = user;
  loadUserDecks();
  if (topics.length === 0) loadActiveDeckTopics();
}

authBackBtn.addEventListener('click', async () => {
  if (authMode === 'recovery') {
    setAuthMode('login');
    return;
  }
  if (authMode === 'update') {
    passwordRecoveryActive = false;
    await sb.auth.signOut();
    setAuthMode('login');
    showAuthScreen();
    return;
  }
  showLandingScreen();
});

sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') {
    passwordRecoveryActive = true;
    currentUser = session && session.user ? session.user : null;
    setAuthMode('update');
    showAuthScreen();
    return;
  }
  if (passwordRecoveryActive) return;
  if (session && session.user) {
    showAppScreen(session.user);
  } else {
    showLandingScreen();
  }
});

/* ---- Landing page: live demo card (no auth, no persistence) ---- */
const landingLoginBtn = document.getElementById('landingLoginBtn');
const landingSignupBtn = document.getElementById('landingSignupBtn');
const landingTryBtn = document.getElementById('landingTryBtn');
const landingDemo = document.getElementById('landingDemo');
const demoCard = document.getElementById('demoCard');
const demoTopicText = document.getElementById('demoTopicText');
const demoCategoryLabel = document.getElementById('demoCategoryLabel');
const demoClock = document.getElementById('demoClock');
const demoBarFill = document.getElementById('demoBarFill');
const demoStartBtn = document.getElementById('demoStartBtn');
const demoDrawBtn = document.getElementById('demoDrawBtn');
const demoTimerWrap = document.getElementById('demoTimerWrap');

landingLoginBtn.addEventListener('click', () => { setAuthMode('login'); showAuthScreen(); });
landingSignupBtn.addEventListener('click', () => { setAuthMode('signup'); showAuthScreen(); });
landingTryBtn.addEventListener('click', () => {
  landingDemo.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

let demoTopics = [];
let demoDeck = [];
let demoDeckIndex = 0;
const demoDuration = 180;
let demoRemaining = demoDuration;
let demoTimerId = null;
let demoRunning = false;
let demoInitialized = false;

async function initDemo() {
  if (demoInitialized) return;
  demoInitialized = true;
  try {
    const res = await fetch('topics.json', { cache: 'no-store' });
    const data = await res.json();
    demoTopics = data.map(([category, text]) => ({ category, text }));
    demoDeck = shuffle(demoTopics);
    demoDeckIndex = 0;
    drawDemoTopic();
  } catch (err) {
    demoTopicText.textContent = "Couldn't load a preview topic — sign up to use the full app.";
  }
}

function drawDemoTopic() {
  if (demoDeck.length === 0) return;
  if (demoDeckIndex >= demoDeck.length) { demoDeck = shuffle(demoTopics); demoDeckIndex = 0; }
  const t = demoDeck[demoDeckIndex++];
  demoCategoryLabel.textContent = t.category;
  demoTopicText.textContent = t.text;
  demoCard.classList.remove('animate');
  void demoCard.offsetWidth;
  demoCard.classList.add('animate');
  stopDemoTimer();
  demoRemaining = demoDuration;
  updateDemoClock();
}

function updateDemoClock() {
  demoClock.textContent = formatTime(demoRemaining);
  const pct = 100 - (demoRemaining / demoDuration) * 100;
  demoBarFill.style.width = pct + '%';
  demoTimerWrap.classList.toggle('warn', demoRemaining <= 10 && demoRemaining > 0);
}

function stopDemoTimer() {
  demoRunning = false;
  clearInterval(demoTimerId);
  demoStartBtn.textContent = 'Start';
}

function startDemoTimer() {
  if (demoRunning) { stopDemoTimer(); return; }
  if (demoRemaining <= 0) demoRemaining = demoDuration;
  demoRunning = true;
  demoStartBtn.textContent = 'Pause';
  demoTimerId = setInterval(() => {
    demoRemaining--;
    updateDemoClock();
    if (demoRemaining <= 0) {
      stopDemoTimer();
      showToast("Time's up! Sign up to save attempts and get AI feedback.");
    }
  }, 1000);
}

demoStartBtn.addEventListener('click', startDemoTimer);
demoDrawBtn.addEventListener('click', drawDemoTopic);

/* ---- Decks ---- */
let userDecks = [];          // [{id, name}]
let selectedDeckId = 'default';
let panelSelectedDeckId = null;

const deckSelect = document.getElementById('deckSelect');
const manageDecksBtn = document.getElementById('manageDecksBtn');
const decksPanel = document.getElementById('decksPanel');
const deckList = document.getElementById('deckList');
const newDeckName = document.getElementById('newDeckName');
const createDeckBtn = document.getElementById('createDeckBtn');
const deckTopicsSection = document.getElementById('deckTopicsSection');
const deckTopicsTitle = document.getElementById('deckTopicsTitle');
const deckTopicList = document.getElementById('deckTopicList');
const newTopicText = document.getElementById('newTopicText');
const newTopicCategory = document.getElementById('newTopicCategory');
const addTopicBtn = document.getElementById('addTopicBtn');
const aiDeckTheme = document.getElementById('aiDeckTheme');
const aiDeckCount = document.getElementById('aiDeckCount');
const generateDeckTopicsBtn = document.getElementById('generateDeckTopicsBtn');
const aiDeckStatus = document.getElementById('aiDeckStatus');

function setPanelMsg(text, isErr) {
  showToast(text, isErr);
}

async function loadUserDecks() {
  if (!decksPanel.classList.contains('hidden')) {
    deckList.innerHTML = skeletonListHTML(3, ['60%', '45%', '70%']);
  }
  const { data, error } = await sb
    .from('decks')
    .select('id, name')
    .order('created_at', { ascending: true });
  if (error) { setPanelMsg(error.message, true); return; }
  userDecks = data || [];
  renderDeckSelect();
  renderDeckList();
}

function renderDeckSelect() {
  const prev = deckSelect.value;
  deckSelect.innerHTML = '<option value="default">Default deck</option>';
  userDecks.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    deckSelect.appendChild(opt);
  });
  const stillExists = prev === 'default' || userDecks.some(d => d.id === prev);
  deckSelect.value = stillExists ? prev : 'default';
  selectedDeckId = deckSelect.value;
}

function renderDeckList() {
  deckList.innerHTML = '';
  if (userDecks.length === 0) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="empty-note">No custom decks yet — create one below.</span>';
    deckList.appendChild(li);
  }
  userDecks.forEach(d => {
    const li = document.createElement('li');
    const nameSpan = document.createElement('span');
    nameSpan.className = 'deck-name' + (d.id === panelSelectedDeckId ? ' active' : '');
    nameSpan.textContent = d.name;
    nameSpan.style.cursor = 'pointer';
    nameSpan.addEventListener('click', () => openDeckTopics(d.id, d.name));

    const actions = document.createElement('span');
    actions.style.display = 'flex';
    actions.style.gap = '12px';

    const delLink = document.createElement('span');
    delLink.className = 'small-link danger';
    delLink.textContent = 'Delete';
    delLink.addEventListener('click', () => deleteDeck(d.id));

    actions.appendChild(delLink);
    li.appendChild(nameSpan);
    li.appendChild(actions);
    deckList.appendChild(li);
  });
}

async function createDeck() {
  const name = newDeckName.value.trim();
  if (!name) { setPanelMsg('Enter a deck name.', true); return; }
  createDeckBtn.disabled = true;
  const { data, error } = await sb
    .from('decks')
    .insert({ name, user_id: currentUser.id })
    .select('id, name')
    .single();
  createDeckBtn.disabled = false;
  if (error) { setPanelMsg(error.message, true); return; }
  newDeckName.value = '';
  setPanelMsg('Deck created.');
  await loadUserDecks();
  openDeckTopics(data.id, data.name);
}

async function deleteDeck(deckId) {
  const ok = await customConfirm('Delete this deck and all its topics?');
  if (!ok) return;
  const { error } = await sb.from('decks').delete().eq('id', deckId);
  if (error) { setPanelMsg(error.message, true); return; }
  if (panelSelectedDeckId === deckId) {
    panelSelectedDeckId = null;
    deckTopicsSection.classList.add('hidden');
  }
  await loadUserDecks();
  if (selectedDeckId === deckId) {
    selectedDeckId = 'default';
    deckSelect.value = 'default';
    loadActiveDeckTopics();
  }
}

async function openDeckTopics(deckId, name) {
  panelSelectedDeckId = deckId;
  deckTopicsTitle.textContent = 'Topics in "' + name + '"';
  deckTopicsSection.classList.remove('hidden');
  aiDeckStatus.textContent = '';
  renderDeckList();
  await renderDeckTopicList();
}

async function renderDeckTopicList() {
  deckTopicList.innerHTML = skeletonListHTML(3, ['78%', '55%', '65%']);
  const { data, error } = await sb
    .from('topics')
    .select('id, text, category')
    .eq('deck_id', panelSelectedDeckId)
    .order('created_at', { ascending: true });
  if (error) { setPanelMsg(error.message, true); return; }
  deckTopicList.innerHTML = '';
  if (!data || data.length === 0) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="empty-note">No topics yet — add one below.</span>';
    deckTopicList.appendChild(li);
    return;
  }
  data.forEach(t => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.className = 'topic-text';
    span.textContent = t.text + (t.category ? '  —  ' + t.category : '');
    const delLink = document.createElement('span');
    delLink.className = 'small-link danger';
    delLink.textContent = 'Remove';
    delLink.addEventListener('click', () => deleteTopic(t.id));
    li.appendChild(span);
    li.appendChild(delLink);
    deckTopicList.appendChild(li);
  });
}

async function addTopicToDeck() {
  const text = newTopicText.value.trim();
  const category = newTopicCategory.value.trim() || 'custom';
  if (!text) { setPanelMsg('Enter topic text.', true); return; }
  if (!panelSelectedDeckId) { setPanelMsg('Select a deck first.', true); return; }
  addTopicBtn.disabled = true;
  const { error } = await sb
    .from('topics')
    .insert({ deck_id: panelSelectedDeckId, text, category });
  addTopicBtn.disabled = false;
  if (error) { setPanelMsg(error.message, true); return; }
  newTopicText.value = '';
  newTopicCategory.value = '';
  setPanelMsg('Topic added.');
  await renderDeckTopicList();
  if (selectedDeckId === panelSelectedDeckId) loadActiveDeckTopics();
}

async function deleteTopic(topicId) {
  const { error } = await sb.from('topics').delete().eq('id', topicId);
  if (error) { setPanelMsg(error.message, true); return; }
  await renderDeckTopicList();
  if (selectedDeckId === panelSelectedDeckId) loadActiveDeckTopics();
}

async function generateDeckTopics() {
  const theme = aiDeckTheme.value.trim();
  const count = Number.parseInt(aiDeckCount.value, 10);
  const targetDeckId = panelSelectedDeckId;

  if (!targetDeckId) {
    showToast('Select a custom deck first.', true);
    return;
  }
  if (!theme) {
    showToast('Describe the topics you want AI to create.', true);
    aiDeckTheme.focus();
    return;
  }
  if (!Number.isInteger(count) || count < 1 || count > 30) {
    showToast('Choose between 1 and 30 prompts.', true);
    aiDeckCount.focus();
    return;
  }

  generateDeckTopicsBtn.disabled = true;
  aiDeckTheme.disabled = true;
  aiDeckCount.disabled = true;
  aiDeckStatus.textContent = 'Creating ' + count + ' prompts…';

  try {
    const { data, error } = await sb.functions.invoke('generate-deck-topics', {
      body: { theme, count, deckId: targetDeckId }
    });
    if (error) {
      let message = error.message || 'Could not generate prompts.';
      try {
        const errorBody = await error.context.json();
        if (errorBody && errorBody.error) message = errorBody.error;
      } catch (e) { /* keep the SDK error message */ }
      throw new Error(message);
    }

    const addedCount = Number(data && data.addedCount);
    if (!Number.isInteger(addedCount) || addedCount < 1) {
      throw new Error('AI did not return any usable prompts.');
    }

    aiDeckTheme.value = '';
    aiDeckStatus.textContent = addedCount + ' prompt' + (addedCount === 1 ? '' : 's') + ' added.';
    showToast(aiDeckStatus.textContent);
    await renderDeckTopicList();
    if (selectedDeckId === targetDeckId) loadActiveDeckTopics();
  } catch (err) {
    const message = err && err.message ? err.message : 'Could not generate prompts.';
    aiDeckStatus.textContent = message;
    showToast(message, true);
  } finally {
    generateDeckTopicsBtn.disabled = false;
    aiDeckTheme.disabled = false;
    aiDeckCount.disabled = false;
  }
}

const practiceNavBtn = document.getElementById('practiceNavBtn');
if (practiceNavBtn) {
  practiceNavBtn.addEventListener('click', () => {
    decksPanel.classList.add('hidden');
    if (typeof historyPanel !== 'undefined') historyPanel.classList.add('hidden');
    if (typeof completedPanel !== 'undefined') completedPanel.classList.add('hidden');
    if (typeof progressPanel !== 'undefined') progressPanel.classList.add('hidden');
    document.getElementById('practiceSection').classList.remove('hidden');
    document.querySelectorAll('.main-nav .nav-link').forEach(n => n.classList.remove('active'));
    practiceNavBtn.classList.add('active');
  });
}

manageDecksBtn.addEventListener('click', () => {
  decksPanel.classList.remove('hidden');
  if (typeof historyPanel !== 'undefined') historyPanel.classList.add('hidden');
  if (typeof completedPanel !== 'undefined') completedPanel.classList.add('hidden');
  if (typeof progressPanel !== 'undefined') progressPanel.classList.add('hidden');
  document.getElementById('practiceSection').classList.add('hidden');
  document.querySelectorAll('.main-nav .nav-link').forEach(n => n.classList.remove('active'));
  manageDecksBtn.classList.add('active');
  loadUserDecks();
});
createDeckBtn.addEventListener('click', createDeck);
addTopicBtn.addEventListener('click', addTopicToDeck);
generateDeckTopicsBtn.addEventListener('click', generateDeckTopics);
aiDeckTheme.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generateDeckTopics();
});

deckSelect.addEventListener('change', () => {
  selectedDeckId = deckSelect.value;
  loadActiveDeckTopics();
  if (!completedPanel.classList.contains('hidden')) renderCompletedList();
});

/* ---- Completed topics ---- */
const completedBtn = document.getElementById('completedBtn');
const completedPanel = document.getElementById('completedPanel');
const completedDeckName = document.getElementById('completedDeckName');
const completedList = document.getElementById('completedList');

completedBtn.addEventListener('click', () => {
  completedPanel.classList.remove('hidden');
  decksPanel.classList.add('hidden');
  if (typeof historyPanel !== 'undefined') historyPanel.classList.add('hidden');
  if (typeof progressPanel !== 'undefined') progressPanel.classList.add('hidden');
  document.getElementById('practiceSection').classList.add('hidden');
  document.querySelectorAll('.main-nav .nav-link').forEach(n => n.classList.remove('active'));
  completedBtn.classList.add('active');
  renderCompletedList();
});

function setCompletedMsg(text, isErr) {
  showToast(text, isErr);
}

async function renderCompletedList() {
  const deckLabel = deckSelect.options[deckSelect.selectedIndex]
    ? deckSelect.options[deckSelect.selectedIndex].textContent
    : 'Default deck';
  completedDeckName.textContent = deckLabel;
  completedList.innerHTML = skeletonListHTML(4, ['70%', '85%', '60%', '75%']);
  setCompletedMsg('');

  let query = sb
    .from('completions')
    .select('id, text, category, completed_at')
    .order('completed_at', { ascending: false });
  query = selectedDeckId === 'default' ? query.is('deck_id', null) : query.eq('deck_id', selectedDeckId);

  const { data, error } = await query;
  if (error) { setCompletedMsg(error.message, true); completedList.innerHTML = ''; return; }

  completedList.innerHTML = '';
  if (!data || data.length === 0) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="empty-note">No completed topics in this deck yet.</span>';
    completedList.appendChild(li);
    return;
  }

  data.forEach(row => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.className = 'topic-text';
    span.textContent = row.text + (row.category ? '  —  ' + row.category : '');

    const dateSpan = document.createElement('span');
    dateSpan.className = 'completed-date';
    dateSpan.textContent = new Date(row.completed_at).toLocaleDateString();

    const undoLink = document.createElement('span');
    undoLink.className = 'small-link';
    undoLink.textContent = 'Uncomplete';
    undoLink.addEventListener('click', () => uncompleteTopic(row.id));

    const right = document.createElement('span');
    right.style.display = 'flex';
    right.style.alignItems = 'center';
    right.appendChild(dateSpan);
    right.appendChild(undoLink);

    li.appendChild(span);
    li.appendChild(right);
    completedList.appendChild(li);
  });
}

async function uncompleteTopic(completionId) {
  const { error } = await sb.from('completions').delete().eq('id', completionId);
  if (error) { setCompletedMsg(error.message, true); return; }
  setCompletedMsg('Moved back into rotation.');
  await renderCompletedList();
  loadActiveDeckTopics();
}

async function loadActiveDeckTopics() {
  if (selectedDeckId === 'default') {
    loadDefaultTopics();
    return;
  }
  statusText.textContent = 'loading';
  startBtn.disabled = true;
  drawBtn.disabled = true;
  completeBtn.disabled = true;
  resetSpeechBtn.disabled = true;
  showTopicSkeleton();
  const { data, error } = await sb
    .from('topics')
    .select('id, category, text')
    .eq('deck_id', selectedDeckId)
    .order('created_at', { ascending: true });
  if (error) {
    showError(error.message);
    return;
  }
  const mapped = (data || []).map(t => ({ id: t.id, category: t.category || 'custom', text: t.text, key: 't:' + t.id }));
  const completedKeys = await fetchCompletedKeys(selectedDeckId);
  topics = mapped.filter(t => !completedKeys.has(t.key));

  if (mapped.length === 0) {
    handleEmptyDeck('This deck has no topics yet. Add some via "Manage decks".');
    return;
  }
  if (topics.length === 0) {
    handleEmptyDeck("You've completed every topic in this deck. Add more via \"Manage decks\".");
    return;
  }
  finishLoadingTopics();
}

async function fetchCompletedKeys(deckId) {
  let query = sb.from('completions').select('topic_key');
  query = deckId === null ? query.is('deck_id', null) : query.eq('deck_id', deckId);
  const { data, error } = await query;
  if (error) return new Set();
  return new Set((data || []).map(r => r.topic_key));
}

function showTopicSkeleton() {
  categoryLabel.classList.add('skel');
  categoryLabel.textContent = '';
  cardEl.classList.remove('animate');
  topicText.classList.add('skel-topic');
  topicText.innerHTML = '<span class="skel"></span><span class="skel"></span>';
}

function hideTopicSkeleton() {
  categoryLabel.classList.remove('skel');
  topicText.classList.remove('skel-topic');
}

function handleEmptyDeck(message) {
  hideTopicSkeleton();
  errorMsg.classList.remove('show');
  categoryLabel.textContent = 'all done';
  topicText.textContent = message;
  deckCount.textContent = '0 remaining';
  statusText.textContent = 'ready';
  startBtn.disabled = true;
  drawBtn.disabled = true;
  completeBtn.disabled = true;
  resetSpeechBtn.disabled = true;
}

function finishLoadingTopics() {
  hideTopicSkeleton();
  newDeck();
  errorMsg.classList.remove('show');
  statusText.textContent = 'ready';
  enableControls();
  drawTopic();
}

/* ---- Speaking practice app ---- */
let topics = [];
let deck = [];
let deckIndex = 0;
let currentTopic = null;
let timerId = null;
let remaining = 180;
let duration = 180;
let running = false;

const cardEl = document.getElementById('card');
const topicText = document.getElementById('topicText');
const categoryLabel = document.getElementById('categoryLabel');
const liveCaption = document.getElementById('liveCaption');
const deckCount = document.getElementById('deckCount');
const clock = document.getElementById('clock');
const barFill = document.getElementById('barFill');
const startBtn = document.getElementById('startBtn');
const drawBtn = document.getElementById('drawBtn');
const completeBtn = document.getElementById('completeBtn');
const resetSpeechBtn = document.getElementById('resetSpeechBtn');
const resetBtn = document.getElementById('resetBtn');
const durationSelect = document.getElementById('durationSelect');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const timerWrap = document.getElementById('timerWrap');
const errorMsg = document.getElementById('errorMsg');

/* ---- Speech capture (MediaRecorder — records audio; transcription happens
   server-side via Groq in the evaluate-speech edge function) ---- */
const speechSupported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
let micDenied = false;
let mediaStream = null;
let mediaRecorder = null;
let recordedChunks = [];
let recordedMimeType = '';

function pickAudioMimeType() {
  // iOS Safari (through 18.3) only produces audio/mp4; 18.4+ and Chrome/Firefox
  // prefer webm/opus. Let the browser tell us what it actually supports rather
  // than assuming — Groq's API accepts both formats natively.
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/wav'];
  return candidates.find(t => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
}

function releaseMediaStream() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
  }
}

async function beginSpeechCapture() {
  if (!speechSupported) return;
  recordedChunks = [];
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    micDenied = true;
    showToast('Microphone access was blocked, so this attempt won\u2019t be scored.', true);
    return;
  }
  recordedMimeType = pickAudioMimeType();
  // 32kbps is plenty for voice and keeps the upload small — browsers otherwise
  // default to a much higher (music-quality) bitrate.
  const recorderOptions = { audioBitsPerSecond: 32000 };
  if (recordedMimeType) recorderOptions.mimeType = recordedMimeType;
  try {
    mediaRecorder = new MediaRecorder(mediaStream, recorderOptions);
  } catch (err) {
    micDenied = true;
    showToast('Could not start recording on this device.', true);
    releaseMediaStream();
    return;
  }
  mediaRecorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) recordedChunks.push(e.data);
  };
  // 1s timeslices so ondataavailable fires periodically instead of only at stop —
  // guards against losing everything if something crashes mid-recording.
  mediaRecorder.start(1000);
}

function pauseSpeechCapture() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    try { mediaRecorder.pause(); } catch (e) { /* ignore */ }
  }
}

function resumeOrBeginSpeechCapture() {
  if (mediaRecorder && mediaRecorder.state === 'paused') {
    try { mediaRecorder.resume(); return; } catch (e) { /* fall through to a fresh start */ }
  }
  beginSpeechCapture();
}

// Fully stops recording, releases the microphone, and resolves with the
// captured audio as a single Blob (or null if nothing was captured).
function finalizeSpeechCapture() {
  if (!speechSupported || !mediaRecorder || mediaRecorder.state === 'inactive') {
    releaseMediaStream();
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    mediaRecorder.onstop = () => {
      releaseMediaStream();
      const blob = recordedChunks.length
        ? new Blob(recordedChunks, { type: recordedMimeType || 'audio/webm' })
        : null;
      recordedChunks = [];
      resolve(blob);
    };
    try { mediaRecorder.stop(); } catch (e) { releaseMediaStream(); resolve(null); }
  });
}

/* ---- Live captions (cosmetic only — never used for scoring) ----
   This is a completely separate, best-effort SpeechRecognition instance
   running purely so there's something to look at on screen while you talk.
   The actual transcript used for evaluation comes from Groq transcribing
   the MediaRecorder audio above, so nothing here needs to be reliable —
   if it stutters, restarts, or isn't supported at all (Firefox, some older
   browsers), it just fails quietly and the card stays as it was. */
const CaptionRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
const captionsSupported = !!CaptionRecognitionCtor;
let captionRecognition = null;
let captionFinalText = '';
let captionsActive = false;
let captionRestartTimer = null;

if (captionsSupported) {
  captionRecognition = new CaptionRecognitionCtor();
  captionRecognition.continuous = true;
  captionRecognition.interimResults = true;
  captionRecognition.lang = 'en-US';

  captionRecognition.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const chunk = e.results[i][0].transcript;
      if (e.results[i].isFinal) {
        captionFinalText += (captionFinalText ? ' ' : '') + chunk.trim();
      } else {
        interim += chunk;
      }
    }
    renderCaption(interim);
  };

  captionRecognition.onerror = () => { /* silent — cosmetic only, no need to surface this */ };

  captionRecognition.onend = () => {
    if (!captionsActive) return;
    clearTimeout(captionRestartTimer);
    captionRestartTimer = setTimeout(() => {
      if (!captionsActive) return;
      try { captionRecognition.start(); } catch (e) { /* already running, ignore */ }
    }, 300);
  };
}

function renderCaption(interim) {
  const interimHtml = interim ? '<span class="interim">' + escapeHtml(interim) + '</span>' : '';
  const sep = (captionFinalText && interim) ? ' ' : '';
  liveCaption.innerHTML = escapeHtml(captionFinalText) + sep + interimHtml;
  liveCaption.classList.toggle('hidden', !captionFinalText && !interim);
}

function startCaptions() {
  if (!captionsSupported) return;
  captionsActive = true;
  try { captionRecognition.start(); } catch (e) { /* already running, ignore */ }
}

function pauseCaptions() {
  captionsActive = false;
  clearTimeout(captionRestartTimer);
  if (captionRecognition) { try { captionRecognition.stop(); } catch (e) { /* ignore */ } }
}

function resetCaptions() {
  captionFinalText = '';
  liveCaption.innerHTML = '';
  liveCaption.classList.add('hidden');
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function newDeck() {
  deck = shuffle(topics);
  deckIndex = 0;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return m + ':' + s;
}

function updateClock() {
  clock.textContent = formatTime(remaining);
  const pct = 100 - (remaining / duration) * 100;
  barFill.style.width = pct + '%';
  timerWrap.classList.toggle('warn', remaining <= 10 && remaining > 0);
  timerWrap.classList.toggle('done', remaining === 0);
}

function drawTopic() {
  if (topics.length === 0) {
    handleEmptyDeck("You've completed every topic in this deck. Add more via \"Manage decks\".");
    resetCaptions();
    return;
  }
  if (deckIndex >= deck.length) newDeck();
  const t = deck[deckIndex];
  deckIndex++;
  currentTopic = t;
  categoryLabel.textContent = t.category;
  topicText.textContent = t.text;
  deckCount.textContent = topics.length + ' remaining';
  cardEl.classList.remove('animate');
  void cardEl.offsetWidth;
  cardEl.classList.add('animate');
  stopTimer();
  finalizeSpeechCapture(); // discard any in-progress recording — this is a new topic
  resetCaptions();
  remaining = duration;
  updateClock();
  enableControls();
  micDenied = false;
}

function stopTimer() {
  // Pauses (doesn't release the mic) — pressing Start again resumes the same
  // recording. drawTopic()/markComplete() are the ones that fully finalize it.
  running = false;
  clearInterval(timerId);
  startBtn.textContent = 'Start';
  statusDot.classList.remove('live');
  statusText.textContent = 'ready';
  pauseSpeechCapture();
  pauseCaptions();
}

function tick() {
  remaining--;
  updateClock();
  if (remaining <= 0) {
    stopTimer();
    statusText.textContent = "time's up";
  }
}

function startTimer() {
  if (running) {
    stopTimer();
    return;
  }
  if (remaining <= 0) remaining = duration;
  running = true;
  startBtn.textContent = 'Pause';
  statusDot.classList.add('live');
  statusText.textContent = 'speaking';
  timerId = setInterval(tick, 1000);
  startCaptions();
  resumeOrBeginSpeechCapture();
}

function enableControls() {
  startBtn.disabled = false;
  drawBtn.disabled = false;
  completeBtn.disabled = false;
  resetSpeechBtn.disabled = false;
}

async function resetSpeechAttempt() {
  if (!currentTopic) return;
  const restartImmediately = running;

  resetSpeechBtn.disabled = true;
  startBtn.disabled = true;
  completeBtn.disabled = true;
  drawBtn.disabled = true;
  stopTimer();

  // Fully stop and discard this take. A reset while actively speaking starts
  // a fresh recording immediately; a paused take returns to the ready state.
  await finalizeSpeechCapture();
  recordedChunks = [];
  resetCaptions();
  hideEvalPanel();
  micDenied = false;
  remaining = duration;
  updateClock();
  statusText.textContent = 'ready';

  startBtn.disabled = false;
  completeBtn.disabled = false;
  drawBtn.disabled = false;
  resetSpeechBtn.disabled = false;
  if (restartImmediately) {
    startTimer();
    showToast('Speech reset and restarted.');
  } else {
    showToast('Speech reset. Start again when you’re ready.');
  }
}

/* ---- Evaluation panel ---- */
const evalPanel = document.getElementById('evalPanel');
const evalBody = document.getElementById('evalBody');
const closeEvalBtn = document.getElementById('closeEvalBtn');

closeEvalBtn.addEventListener('click', hideEvalPanel);

function showEvalPanel() {
  evalPanel.classList.remove('hidden');
}
function hideEvalPanel() {
  evalPanel.classList.add('hidden');
}
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
function setEvalNote(text) {
  evalBody.innerHTML = '<p class="eval-note">' + escapeHtml(text) + '</p>';
}
function setEvalLoading() {
  evalBody.innerHTML = '<p class="eval-loading">Evaluating your response…</p>';
}
function renderEvalResult(scores, feedback, example, responseType) {
  const dims = [
    ['clarity', 'Clarity'],
    ['structure', 'Structure'],
    ['specificity', 'Specificity'],
    ['delivery_fluency', 'Delivery fluency'],
    ['filler_words', 'Filler words'],
    ['average_speaking_rate', 'Speaking rate']
  ];
  const rows = dims.map(([key, label]) => {
    // Older evaluations stored this metric as "pacing". Keep them readable
    // while all new evaluations use the more accurate name.
    const val = scores
      ? (key === 'average_speaking_rate'
          ? (scores.average_speaking_rate ?? scores.pacing)
          : scores[key])
      : null;
    if (val === null || val === undefined) {
      return '<div class="eval-row"><span class="eval-label">' + label +
        '</span><span></span><span class="eval-score">—</span></div>';
    }
    const pct = Math.max(0, Math.min(100, val * 10));
    return '<div class="eval-row"><span class="eval-label">' + label +
      '</span><div class="eval-bar"><div class="eval-bar-fill" style="width:' + pct + '%"></div></div>' +
      '<span class="eval-score">' + val + '/10</span></div>';
  }).join('');
  const exampleHtml = example && example.trim()
    ? '<div class="eval-example"><span class="eval-example-label">Try something like</span><p>' + escapeHtml(example) + '</p></div>'
    : '';
  const typeHtml = responseType
    ? '<p class="eval-response-type">Response type: ' + escapeHtml(responseType.replaceAll('_', ' ')) + '</p>'
    : '';
  evalBody.innerHTML = typeHtml + rows + '<p class="eval-feedback">' + escapeHtml(feedback || '') + '</p>' + exampleHtml;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      // reader.result looks like "data:audio/webm;base64,AAAA..." — strip the prefix
      const commaIdx = reader.result.indexOf(',');
      resolve(reader.result.slice(commaIdx + 1));
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function evaluateAttempt(topic, audioBlob, deckId, completionId, wasSpeechSupported, wasMicDenied, elapsedSeconds) {
  showEvalPanel();

  if (!wasSpeechSupported) {
    setEvalNote("Audio recording isn't supported in this browser — try a recent version of Chrome, Safari, or Edge to get feedback next time. Your completion was still saved.");
    return;
  }
  if (wasMicDenied) {
    setEvalNote("Microphone access was denied, so this attempt couldn't be evaluated. Your completion was still saved.");
    return;
  }
  if (!audioBlob || audioBlob.size === 0) {
    setEvalNote("No audio was captured for this attempt, so there's nothing to evaluate. Your completion was still saved.");
    return;
  }

  setEvalLoading();

  let audioBase64;
  try {
    audioBase64 = await blobToBase64(audioBlob);
  } catch (err) {
    setEvalNote('Could not process your recording for evaluation. Your completion was still saved.');
    return;
  }

  const { data, error } = await sb.functions.invoke('evaluate-speech', {
    body: {
      audioBase64,
      mimeType: audioBlob.type || 'audio/webm',
      topic: topic.text,
      category: topic.category,
      elapsedSeconds
    }
  });

  if (error || !data || !data.scores) {
    let detail = data && data.error ? data.error : '';
    if (error && !detail) {
      try {
        const errorBody = await error.context.json();
        detail = errorBody && errorBody.error ? errorBody.error : '';
      } catch (e) { /* keep the safe generic message */ }
    }
    const suffix = detail ? ' ' + detail + '.' : '';
    setEvalNote('Could not get feedback for this attempt.' + suffix + ' Your completion was still saved.');
    return;
  }

  renderEvalResult(data.scores, data.feedback, data.example, data.response_type);

  const evaluationRow = {
    user_id: currentUser.id,
    completion_id: completionId,
    deck_id: deckId,
    topic_key: topic.key,
    category: topic.category,
    topic_text: topic.text,
    transcript: data.transcript || '',
    scores: data.scores,
    feedback: data.feedback || '',
    example: data.example || '',
    response_type: data.response_type || 'general'
  };
  const { error: evaluationInsertError } = await sb.from('evaluations').insert(evaluationRow);
  if (evaluationInsertError && /response_type/i.test(evaluationInsertError.message || '')) {
    // Safe rollout for projects where the optional migration has not run yet.
    const { response_type, ...legacyRow } = evaluationRow;
    await sb.from('evaluations').insert(legacyRow);
  }
}

async function markComplete() {
  if (!currentTopic || !currentUser) return;
  startBtn.disabled = true;
  completeBtn.disabled = true;
  resetSpeechBtn.disabled = true;
  drawBtn.disabled = true;

  // Snapshot everything before state moves on to the next topic
  const topicSnapshot = { ...currentTopic };
  const deckIdSnapshot = selectedDeckId === 'default' ? null : selectedDeckId;
  const wasSpeechSupported = speechSupported;
  const wasMicDenied = micDenied;
  const elapsedSecondsSnapshot = Math.max(0, duration - remaining);

  stopTimer();
  const audioBlob = await finalizeSpeechCapture();

  const payload = {
    user_id: currentUser.id,
    deck_id: deckIdSnapshot,
    topic_id: topicSnapshot.id || null,
    topic_key: topicSnapshot.key,
    category: topicSnapshot.category,
    text: topicSnapshot.text
  };
  const { data: completionRow, error } = await sb
    .from('completions')
    .insert(payload)
    .select('id')
    .single();
  if (error) {
    statusText.textContent = 'error saving';
    enableControls();
    return;
  }
  const doneKey = topicSnapshot.key;
  topics = topics.filter(t => t.key !== doneKey);

  // Fire off evaluation in the background — don't block moving to the next topic
  evaluateAttempt(topicSnapshot, audioBlob, deckIdSnapshot, completionRow.id, wasSpeechSupported, wasMicDenied, elapsedSecondsSnapshot);

  // Keep the current card + transcription on screen so the user can review.
  // They must press "Draw topic" to move on to the next card.
  statusText.textContent = 'completed';
  startBtn.disabled = true;
  completeBtn.disabled = true;
  resetSpeechBtn.disabled = true;
  drawBtn.disabled = false;

  if (topics.length === 0) {
    // No more topics — the next Draw will show the empty-deck message
    newDeck();
  } else {
    newDeck();
  }
}

completeBtn.addEventListener('click', markComplete);
resetSpeechBtn.addEventListener('click', resetSpeechAttempt);

function showError(message) {
  hideTopicSkeleton();
  errorMsg.innerHTML = message;
  errorMsg.classList.add('show');
  topicText.textContent = 'Could not load topics';
  statusText.textContent = 'error';
}

async function loadDefaultTopics() {
  resetSpeechBtn.disabled = true;
  showTopicSkeleton();
  try {
    const res = await fetch('topics.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error('empty topics.json');
    const mapped = data.map(([category, text]) => ({ id: null, category, text, key: 'default:' + text }));
    const completedKeys = await fetchCompletedKeys(null);
    topics = mapped.filter(t => !completedKeys.has(t.key));
    if (topics.length === 0) {
      handleEmptyDeck("You've completed every topic in the default deck. Try a custom deck or create more topics.");
      return;
    }
    finishLoadingTopics();
  } catch (err) {
    showError(
      "Couldn't load <code>topics.json</code>. If you opened this file directly " +
      "(file://), browsers block local fetches — run a tiny local server instead, e.g. " +
      "<code>python3 -m http.server</code> in this folder, then open " +
      "<code>http://localhost:8000/index.html</code>."
    );
  }
}

drawBtn.addEventListener('click', () => {
  hideEvalPanel();
  drawTopic();
});
startBtn.addEventListener('click', startTimer);
resetBtn.addEventListener('click', () => {
  stopTimer();
  remaining = duration;
  updateClock();
});
durationSelect.addEventListener('change', (e) => {
  duration = parseInt(e.target.value, 10);
  stopTimer();
  remaining = duration;
  updateClock();
});

/* ---- History / calendar ---- */
let calYear, calMonth;
const historyBtn = document.getElementById('historyBtn');
const historyPanel = document.getElementById('historyPanel');
const prevMonthBtn = document.getElementById('prevMonthBtn');
const nextMonthBtn = document.getElementById('nextMonthBtn');
const calMonthLabel = document.getElementById('calMonthLabel');
const calGrid = document.getElementById('calGrid');
const calSummary = document.getElementById('calSummary');
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

historyBtn.addEventListener('click', () => {
  historyPanel.classList.remove('hidden');
  decksPanel.classList.add('hidden');
  completedPanel.classList.add('hidden');
  if (typeof progressPanel !== 'undefined') progressPanel.classList.add('hidden');
  document.getElementById('practiceSection').classList.add('hidden');
  document.querySelectorAll('.main-nav .nav-link').forEach(n => n.classList.remove('active'));
  historyBtn.classList.add('active');
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();
});
prevMonthBtn.addEventListener('click', () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
});
nextMonthBtn.addEventListener('click', () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
});

async function renderCalendar() {
  calMonthLabel.textContent = monthNames[calMonth] + ' ' + calYear;
  calGrid.innerHTML = Array.from({ length: 35 }).map(() =>
    '<div class="cal-day skel-day"><span class="skel"></span></div>'
  ).join('');

  const startOfMonth = new Date(calYear, calMonth, 1);
  const startOfNextMonth = new Date(calYear, calMonth + 1, 1);

  const { data, error } = await sb
    .from('completions')
    .select('completed_at')
    .gte('completed_at', startOfMonth.toISOString())
    .lt('completed_at', startOfNextMonth.toISOString());

  const counts = {};
  if (!error && data) {
    data.forEach(row => {
      const d = new Date(row.completed_at);
      const key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      counts[key] = (counts[key] || 0) + 1;
    });
  }

  calGrid.innerHTML = '';
  const firstWeekday = (startOfMonth.getDay() + 6) % 7; // Monday = 0
  for (let i = 0; i < firstWeekday; i++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day empty';
    calGrid.appendChild(cell);
  }

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date();
  let total = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const key = calYear + '-' + (calMonth + 1) + '-' + day;
    const count = counts[key] || 0;
    total += count;
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    if (today.getFullYear() === calYear && today.getMonth() === calMonth && today.getDate() === day) {
      cell.classList.add('today');
    }
    if (count > 0) {
      const alpha = Math.min(0.14 + count * 0.16, 0.92);
      cell.style.background = 'rgba(245,244,240,' + alpha + ')';
      cell.style.color = '#0a0a0a';
    }
    cell.innerHTML = '<span class="d-num">' + day + '</span>' +
      (count > 0 ? '<span class="d-count">' + count + '</span>' : '');
    calGrid.appendChild(cell);
  }

  calSummary.textContent = total + ' topic' + (total === 1 ? '' : 's') +
    ' completed in ' + monthNames[calMonth];
}

/* ---- Progress panel: streaks + score trend chart ---- */
const progressBtn = document.getElementById('progressBtn');
const progressPanel = document.getElementById('progressPanel');
const currentStreakNum = document.getElementById('currentStreakNum');
const longestStreakNum = document.getElementById('longestStreakNum');
const totalSessionsNum = document.getElementById('totalSessionsNum');
const chartWrap = document.getElementById('chartWrap');
const chartLegend = document.getElementById('chartLegend');

const CHART_METRICS = [
  { key: 'clarity', label: 'Clarity' },
  { key: 'structure', label: 'Structure' },
  { key: 'specificity', label: 'Specificity' },
  { key: 'delivery_fluency', label: 'Delivery fluency' },
  { key: 'average_speaking_rate', label: 'Speaking rate' },
  { key: 'filler_words', label: 'Filler words' }
];
const chartHiddenMetrics = new Set();
let lastProgressRows = [];

progressBtn.addEventListener('click', () => {
  progressPanel.classList.remove('hidden');
  decksPanel.classList.add('hidden');
  historyPanel.classList.add('hidden');
  completedPanel.classList.add('hidden');
  document.getElementById('practiceSection').classList.add('hidden');
  document.querySelectorAll('.main-nav .nav-link').forEach(n => n.classList.remove('active'));
  progressBtn.classList.add('active');
  loadProgress();
});

function dateKey(d) {
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function computeStreaks(dates) {
  if (dates.length === 0) return { current: 0, longest: 0 };
  const daySet = new Set(dates.map(dateKey));
  const uniqueDays = Array.from(daySet).map(k => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  }).sort((a, b) => a - b);

  let longest = 1, run = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const diffDays = Math.round((uniqueDays[i] - uniqueDays[i - 1]) / 86400000);
    run = diffDays === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cursor = new Date(today);
  if (!daySet.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let current = 0;
  while (daySet.has(dateKey(cursor))) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { current, longest };
}

async function loadProgress() {
  chartWrap.innerHTML = '<div class="chart-skel skel"></div>';
  chartLegend.innerHTML = '';
  currentStreakNum.textContent = '—';
  longestStreakNum.textContent = '—';
  totalSessionsNum.textContent = '—';

  const [completionsRes, evaluationsRes] = await Promise.all([
    sb.from('completions').select('completed_at').order('completed_at', { ascending: true }),
    sb.from('evaluations').select('scores, created_at').order('created_at', { ascending: true })
  ]);

  if (completionsRes.error) {
    showToast(completionsRes.error.message, true);
  } else {
    const streaks = computeStreaks((completionsRes.data || []).map(r => new Date(r.completed_at)));
    currentStreakNum.textContent = streaks.current;
    longestStreakNum.textContent = streaks.longest;
  }

  if (evaluationsRes.error) {
    showToast(evaluationsRes.error.message, true);
    chartWrap.innerHTML = '<p class="empty-note">Could not load your progress.</p>';
    return;
  }

  const rows = (evaluationsRes.data || []).filter(r => r.scores);
  totalSessionsNum.textContent = rows.length;

  if (rows.length === 0) {
    chartWrap.innerHTML = '<p class="empty-note">Complete a few practice sessions to see your trend line here.</p>';
    return;
  }

  renderChartLegend();
  renderChart(rows);
}

function renderChartLegend() {
  chartLegend.innerHTML = CHART_METRICS.map(m => {
    const off = chartHiddenMetrics.has(m.key) ? ' off' : '';
    return '<span class="legend-item' + off + '" data-metric="' + m.key + '">' +
      '<span class="legend-swatch ' + m.key + '"></span>' + m.label + '</span>';
  }).join('');
  chartLegend.querySelectorAll('.legend-item').forEach(el => {
    el.addEventListener('click', () => {
      const key = el.dataset.metric;
      if (chartHiddenMetrics.has(key)) chartHiddenMetrics.delete(key);
      else chartHiddenMetrics.add(key);
      renderChartLegend();
      renderChart(lastProgressRows);
    });
  });
}

function renderChart(rows) {
  lastProgressRows = rows;
  const W = 640, H = 220, padL = 26, padR = 10, padT = 14, padB = 10;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const n = rows.length;
  const xFor = i => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const yFor = v => padT + innerH - (Math.max(0, Math.min(10, v)) / 10) * innerH;

  let gridLines = '';
  for (let g = 0; g <= 10; g += 2) {
    const y = yFor(g);
    gridLines += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#ffffff14" stroke-width="1"/>';
    gridLines += '<text x="' + (padL - 6) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="#8a8a85" font-family="IBM Plex Mono, monospace">' + g + '</text>';
  }

  const dashPatterns = {
    clarity: 'none',
    structure: '7,4',
    specificity: '3,3',
    delivery_fluency: '9,3',
    average_speaking_rate: '2,4',
    filler_words: '10,3,2,3'
  };
  const opacities = {
    clarity: 1,
    structure: 0.88,
    specificity: 0.76,
    delivery_fluency: 0.82,
    average_speaking_rate: 0.72,
    filler_words: 0.6
  };

  let paths = '';
  CHART_METRICS.forEach(m => {
    if (chartHiddenMetrics.has(m.key)) return;
    const pts = rows.map((r, i) => {
      const v = r.scores
        ? (m.key === 'average_speaking_rate'
            ? (r.scores.average_speaking_rate ?? r.scores.pacing)
            : r.scores[m.key])
        : null;
      return (v === null || v === undefined) ? null : [xFor(i), yFor(v)];
    });
    let d = '';
    let started = false;
    pts.forEach(p => {
      if (!p) { started = false; return; }
      d += (started ? ' L ' : 'M ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      started = true;
    });
    if (!d) return;
    paths += '<path d="' + d + '" fill="none" stroke="#f5f4f0" stroke-width="2" ' +
      'stroke-dasharray="' + dashPatterns[m.key] + '" opacity="' + opacities[m.key] + '" ' +
      'stroke-linecap="round" stroke-linejoin="round"/>';
    pts.forEach(p => {
      if (p) paths += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6" fill="#f5f4f0" opacity="' + opacities[m.key] + '"/>';
    });
  });

  chartWrap.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="progress-chart">' + gridLines + paths + '</svg>';
}

updateClock();
