/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// What each button does (called from index.html).

'use strict';

/* MAIN */

const Main = {

  /* ---- NAVIGATION ---- */

  onClickHome() {
    if (state.role === 'pick' && !(state.rx.conn && state.rx.conn.open)) keepPiece(); // not left on purpose
    Main.stopPeer();
    if (state.role === 'pick') resetReceiver();
    showScreen('home');
  },

  onClickBack() {
    if (currentScreen() === 'learn' && learnFrom === 'settings') { showScreen('settings'); renderSettings(); return; }
    // Settings and Chat sit on top of an open room, so closing them must not close the room.
    const back = sessionScreen();
    if (back && ['settings', 'chat', 'learn', 'album', 'board'].includes(currentScreen())) {
      if (back === 'drop') renderDropList();
      else renderRxList();
      showScreen(back);
      return;
    }
    Main.onClickHome();
  },

  /* ---- CHAT ---- */

  onClickChat() {
    if (!sessionScreen()) return;
    if (openSideChat()) { $('chat-input').focus(); return; }
    state.chatUnread = 0;
    showScreen('chat');
    renderChat();
    $('chat-input').focus();
  },

  onReplyText(text) {
    state.chatQuote = String(text).slice(0, 200);
    Main.onClickChat();
  },

  onClearQuote() {
    state.chatQuote = '';
    renderChatQuote();
  },

  onClickLearn(part) {
    openLearn(part || '');
  },

  onClickShowCode() {
    state.codeShown = true;
    showShareBar();
  },

  onClickTour() {
    startTour();
  },

  onStepTour(how) {
    stepTour(how);
  },

  onExitTour() {
    endTour();
  },

  onClickSpeed() {
    runSpeedTest();
  },

  onCloseSpeed() {
    closeSpeedTest();
  },

  onSendVoice() {
    endVoice(true);
  },

  onCancelVoice() {
    cancelVoice();
  },

  onSendChat() {
    sendChat();
  },

  onClickChatPhoto() {
    $('chat-photo-input').click();
  },

  onClickAlbum() {
    openAlbum();
  },

  onClickBoard() {
    openBoard();
  },

  onCopyChat() {
    if (!state.chat.length) { toast(t('No messages yet')); return; }
    copyText(state.chat.map((x) => (x.voice ? { ...x, text: `(${t('Voice message')} ${minutes(x.voice.secs)})` } : x.photo ? { ...x, text: `(${t('Photo')})` } : x)).map((x) => `[${chatTime(x.at)}] ${x.name}: ${x.quote ? '"' + x.quote + '" - ' : ''}${x.text}`).join('\n'), t('Chat copied'));
  },

  onClickReconnect() {
    reconnect();
  },

  onClickDrop() {
    if (dropIsGone()) return;
    state.role = 'drop';
    onNearbyReturn();
    renderNearby();
    showScreen('drop');
    state.filter = 'all';
    renderChips('drop-chips', state.files, state.filter);
    renderDropList();
  },

  onClickPick() {
    unlockAudio();
    state.role = 'pick';
    showScreen('pick');
    $('code-input').value = '';
    if (state.settings.rememberCode) {
      try {
        const last = localStorage.getItem('dropnet-last-code');
        if (last) $('code-input').value = last;
      } catch (err) { /* ignore */ }
    }
    $('name-input').value = myDevice();
    setPickStatus('');
  },

  onClickSettings() {
    state.settingsTab = 'menu';
    state.settingsSearch = '';
    showScreen('settings');
    renderSettings();
  },

  onClickSettingsTab(tab) {
    openSettingsPage(tab);
  },

  onClickShortcuts() {
    openSettingsPage('shortcuts');
  },

  onClickAppearance() {
    openSettingsPage('look', true);
  },

  onClickEditShortcut(actionId) {
    startShortcutCapture(actionId);
  },

  onChangeShortcut(actionId, key) {
    applyShortcut(actionId, key);
  },

  onClickResetShortcuts() {
    stopShortcutCapture();
    state.settings.shortcuts = { ...DEFAULT_SHORTCUTS };
    saveSettings();
    renderSettings();
    refreshShortcutHints();
    toast(t('Shortcuts reset to defaults'), true);
  },

  onSettingsSearch(value) {
    // keep spaces as typed for matching (e.g. "liquid glass")
    state.settingsSearch = String(value || '');
    renderSettings();
  },

  onCloseSettingInfo() {
    closeSettingInfo();
  },

  onAcceptJoin() {
    acceptJoinRequest();
  },

  onDeclineJoin() {
    declineJoinRequest();
  },

  /* ---- HOST: FILES ---- */

  onClickAddFiles() {
    chooseFiles();
  },

  onClickQr() {
    state.qrOpen = $('live-qr-box').hidden;
    refreshQr();
  },

  onClickCamera() {
    openCamera();
  },

  onCloseCamera() {
    closeCamera();
  },

  onTakePhoto() {
    takePhoto();
  },

  onRecordVideo() {
    startRecording();
  },

  onStopVideo() {
    stopRecording();
  },

  onFlipCamera() {
    flipCamera();
  },

  onAddFromCamera() {
    addFromCamera();
  },

  onClickPaste() {
    pasteFromButton();
  },

  onChangeShrink(on) {
    state.settings.shrinkPhotos = on;
    saveSettings();
    showShrinkSwitches();
  },

  onChangePhotos(what, on) {
    state.settings[what] = on;
    saveSettings();
  },

  onEditPhoto() { openTool(preview.file, 'photo'); },

  onStepPhoto(by) {
    stepPhoto(by);
  },

  onClickAddFolder() {
    $('folder-input').click();
  },

  async onFolderChosen(fileList) {
    const items = [...fileList].map((file) => ({ path: file.webkitRelativePath || file.name, file }));
    const groups = new Map();
    for (const it of items) {
      const root = it.path.split('/')[0];
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(it);
    }
    if (!groups.size) { toast(t('That folder is empty')); return; }
    for (const [root, list] of groups) await addFolder(root, list);
  },

  onClickAddText() {
    const box = $('text-composer');
    box.hidden = !box.hidden;
    $('btn-add-text').setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) $('text-draft').focus();
  },

  // A new note, with what was typed already. It opens, ready to be written in.
  onClickWriteNote() {
    if (isGuest() && !guestCanShare()) { toast(t('Not connected')); return; }
    const names = myShares().map((f) => f.name);
    let name = `${t('Note')}.md`;
    for (let n = 2; names.includes(name); n++) name = `${t('Note')} ${n}.md`;
    const file = new File([$('text-draft').value.trim() || `# ${t('Note')}\n\n`], name, { type: 'text/markdown', lastModified: Date.now() });
    Main.addFiles([file], true);
    const entry = myShares().find((f) => f.name === name);
    if (!entry) return;
    $('text-draft').value = '';
    Main.onClickAddText();
    openTool(entry).then(() => { if (tool.entry === entry) tool.on.click('write', $('tool')); });
  },

  onClickSaveText() {
    if (addText($('text-draft').value)) {
      $('text-draft').value = '';
      $('text-composer').hidden = true;
      $('btn-add-text').setAttribute('aria-expanded', 'false');
    }
  },

  onRemoveText(uid) {
    removeItem('texts', uid);
  },

  async onFilesChosen(fileList) {
    if (isGuest() && !guestCanShare()) { toast(t('Not connected')); return; }
    if ([...fileList].some((f) => needsReady(f))) {
      const chosen = [...fileList]; // the input is emptied meanwhile
      const guest = isGuest();
      const room = state.rx.token;
      toast(t('Getting photos ready\u2026'));
      const made = await readyPhotos(chosen);
      if (guest !== isGuest() || (guest && (!guestCanShare() || room !== state.rx.token))) return; // left meanwhile
      Main.addFiles(made.files);
      sayReady(made);
      return;
    }
    Main.addFiles(fileList);
  },

  addFiles(fileList, sure) {
    const size = [...fileList].reduce((sum, f) => sum + f.size, 0);
    if (!sure && (isGuest() || state.live) && mustAskData(size)) { // others can get them right away
      const list = [...fileList];
      mayUseData(size).then((ok) => { if (ok) Main.addFiles(list); });
      return;
    }
    if (!sure && [...fileList].some((f) => twins(f).length)) {
      withoutTwins([...fileList]).then((list) => { if (list.length) Main.addFiles(list, true); });
      return;
    }
    const target = myShares();
    const entries = [];
    let added = 0;
    for (const file of fileList) {
      const entry = {
        uid: ++state.uidSeq,
        to: '',
        name: file.name || 'unnamed',
        size: file.size,
        mime: typeOf(file),
        category: categorize(file),
        taken: DATED.test(typeOf(file)) ? file.lastModified || 0 : 0,
        file,
      };
      target.push(entry);
      entries.push(entry);
      added++;
    }
    if (added > 0) {
      toast(added === 1 ? t('Added 1 file') : t('Added {n} files', { n: added }));
      if (!isGuest()) state.filter = 'all';
      markShare(entries);
      if (!isGuest() && added >= pile.from) { pile.on = true; $('drop-pile').dataset.key = ''; }
      onSharesChanged();
      if (!isGuest() && added >= pile.from) renderPile(true);
      makeThumbs(entries);
      noteTaken(entries);
      deliverShare();
    }
  },

  onFileCategoryChange(uid, value) {
    const entry = state.files.find((f) => f.uid === uid);
    if (entry) {
      entry.category = value;
      onHostFilesChanged();
    }
  },

  onRemoveFile(uid) {
    removeItem('files', uid);
  },

  onClickFilter(catId) {
    if (state.role === 'drop') {
      state.filter = catId;
      renderChips('drop-chips', state.files, state.filter);
      renderDropList();
    } else {
      state.rx.filter = catId;
      renderChips('rx-chips', state.rx.files, state.rx.filter);
      renderRxList();
    }
  },

  onCancelSend(peerId) {
    const conn = state.conns.get(peerId);
    const job = conn && conn._jobs && conn._jobs.find((j) => !j.cancelled);
    if (job) job.cancelled = 'sender';
  },

  /* ---- HOST: NETWORK ---- */

  async onClickGoLive() {
    unlockAudio();
    if (state.live) {
      $('live-panel').hidden = false;
      return;
    }
    if (!window.Peer) {
      toast(t('Network library failed to load - check the connection'));
      return;
    }
    if (state.opening) return; // tapped twice
    state.opening = true;
    showBlob('go-blob', true);
    try { if (await mayUseData(state.files.reduce((sum, f) => sum + f.size, 0))) await Main.openRoom(); } finally { state.opening = false; showBlob('go-blob', false); }
  },

  async openRoom() {
    askNotifications();
    const waits = [1500, 4000, 8000];
    for (let attempt = 0; attempt < 8; attempt++) {
      const code = makeCode();
      try {
        await openHostPeer(code);
        state.code = code;
        state.live = true;
        state.locked = false;
        state.qrOpen = null;
        startLives();
        refreshLock();
        startHostReceiver();
        state.hostName = myDevice();
        watchLast = Date.now();
        clearInterval(state.watch);
        state.watch = setInterval(watchDevices, PING_MS);
        renderDropList();
        refreshChatButtons();
        refreshQr();
        $('live-panel').hidden = false;
        window.scrollTo({ top: 0, behavior: state.settings.bounce ? 'smooth' : 'auto' });
        showCode($('live-code'), code);
        fitCode();
        $('live-link').textContent = shareUrl();
        renderQr();
        try { localStorage.setItem('dropnet-last-code', state.code); } catch (err) { /* ignore */ }
        requestWakeLock();
        roomOpened(code);
        lastRoom.stored = null;
        countRoom();
        keepRoom();
        if (state.settings.autoCopyCode) {
          try { await navigator.clipboard.writeText(state.code); toast(t('Room is open - code copied')); }
          catch (err) { toast(t('Room is open - share the code or link')); }
        } else {
          toast(t('Room is open - share the code or link'));
        }
        return;
      } catch (err) {
        if (err && err.type === 'unavailable-id') continue; // code taken, retry
        if (serviceTrouble(err) && waits.length) {
          toast(t('Connecting\u2026'));
          await new Promise((r) => setTimeout(r, waits.shift()));
          if (currentScreen() !== 'drop') return; // they went on to something else
          continue;
        }
        if (serviceTrouble(err)) {
          askCard({ title: t('The room could not be opened'), text: describePeerError(err), yes: t('Check connection'), no: t('Close') }).then((answer) => { if (answer === 'yes') openCheck(); });
          return;
        }
        toast(describePeerError(err), true);
        return;
      }
    }
    toast(t('Could not find a free room code - try again'));
  },

  onClickCopyCode() {
    const code = state.code;
    if (!code) return;
    copyText(code, t('Code copied'), t('Code: ') + code);
  },

  onClickCopyLink() {
    if (!state.code) return;
    copyText(shareUrl(), t('Link copied'));
  },

  async onClickShare() {
    if (!state.code) return;
    const url = shareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('DropNet room'),
          text: t('Join my DropNet room with code {code}', { code: state.code }),
          url,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // fall through to copy
      }
    }
    copyText(url, t('Link copied'));
  },

  onClickStop() {
    Main.stopPeer();
    toast(t('Sharing stopped'));
  },


  /* ---- RECEIVER ---- */

  async onClickJoin() {
    unlockAudio();
    const code = $('code-input').value.trim().toUpperCase();
    if (isTicketWord(code)) return;
    const name = $('name-input').value.trim() || myDevice();
    state.settings.deviceName = name;
    saveSettings();
    if (!/^[A-Z0-9]{5}$/.test(code)) {
      setPickStatus(t('Enter the 5-character room code'), true);
      return;
    }
    if (!window.Peer) {
      setPickStatus(t('Network library failed to load - check the connection'), true);
      return;
    }
    askNotifications();
    setPickStatus(t('Connecting…'));
    $('btn-join').disabled = true;
    showBlob('pick-blob', true);
    state.code = code;
    try {
      await joinRoom(code, name, (msg) => setPickStatus(msg));
      showScreen('browse');
      $('browse-code').textContent = code;
      $('browse-devices').textContent = '';
      setBrowseStatus(t('Waiting for the sender to accept\u2026'));
      renderChips('rx-chips', state.rx.files, state.rx.filter);
      renderRxList();
    } catch (err) {
      hideJoinWaitOverlay();
      const apart = err && err.type === 'network' && !serviceTrouble(err);
      setPickStatus(describePeerError(err) + (apart ? '. ' + t('Ask the other person to tap More, then Share Wi-Fi') : ''), true);
    } finally {
      $('btn-join').disabled = false;
      showBlob('pick-blob', false);
    }
  },

  onCancelJoinWait() {
    hideJoinWaitOverlay();
    Main.stopPeer();
    resetReceiver();
    showScreen('pick');
    setPickStatus(t('Join cancelled'), false);
  },

  stopPeer,

  onClickLeave() {
    hideJoinWaitOverlay();
    Main.stopPeer();
    resetReceiver();
    showScreen('home');
  },

  onSaveFile(uid) {
    unlockAudio();
    const saved = state.rx.saves.get(uid);
    if (saved) {
      triggerDownload(saved.url, savedName(nameOf(uid), saved.from, saved.at));
      return;
    }
    if (!state.rx.reconnecting && (!state.rx.conn || !state.rx.conn.open)) {
      toast(t('Not connected - the sender may have left'));
      return;
    }
    if (state.rx.active && state.rx.active.uid === uid) return;
    if (state.rx.waiting === uid) return;
    if (state.rx.queue.some((q) => (q && q.uid ? q.uid : q) === uid)) return;
    state.rx.queue.push({ uid, manual: true });
    pumpQueue();
  },

  onClickSelect(on) {
    toggleSelecting(on);
  },

  onClickPickSelected(asZip) {
    unlockAudio();
    pickSelected(asZip);
  },

  onRemoveOffer(ref) {
    removeItem('offers', ref);
  },

  onCancelFile(uid) {
    cancelRxFile(uid);
  },

  onClickScan() {
    startScan();
  },

  onCancelScan() {
    stopScan();
  },

  onClickPickUpAll() {
    unlockAudio();
    if (!state.rx.reconnecting && (!state.rx.conn || !state.rx.conn.open)) {
      toast(t('Not connected - the sender may have left'));
      return;
    }
    const visible = sortFiles(state.rx.files.filter((f) => state.rx.filter === 'all' || f.category === state.rx.filter));
    let added = 0;
    for (const f of visible) {
      if (f.own) continue;
      if (state.rx.saves.has(f.uid)) continue;
      if (state.rx.active && state.rx.active.uid === f.uid) continue;
      if (state.rx.queue.some((q) => (q && q.uid ? q.uid : q) === f.uid)) continue;
      if (state.rx.waiting === f.uid) continue;
      state.rx.queue.push({ uid: f.uid, manual: true });
      added++;
    }
    if (!added) {
      toast(visible.length ? t('All files are already saved or queued') : t('No files to pick up'));
      return;
    }
    toast(t('Picking up {n} {files}…', { n: added, files: t(added === 1 ? 'file' : 'files') }));
    pumpQueue();
  },

  /* ---- SETTINGS ---- */

  onClickAccent(id) {
    state.settings.accent = id;
    state.settings.accentSource = 'manual';
    saveSettings();
    spreadColors(() => {
      applySettings(true);
      renderSettings();
    });
  },

  onClickTheme(value) {
    Main.onClickSetting('theme', value);
  },

  onClickSetting(prop, value) {
    state.settings[prop] = value;
    saveSettings();
    const show = () => {
      applySettings(prop !== 'lang');
      renderSettings();
    };
    if (['theme', 'style', 'power'].includes(prop)) spreadColors(show); else show();
    if (prop === 'sort' || prop.startsWith('tap')) {
      const screen = currentScreen();
      if (screen === 'drop') renderDropList();
      else if (screen === 'browse') renderRxList();
    }
  },

  onChangeMotion(on) {
    state.settings.bounce = on;
    saveSettings();
    applySettings(true);
    renderLooks();
  },

  onChangeIntro(on) {
    state.settings.intro = on;
    saveSettings();
  },

  onChangeIntroStyle(value) {
    if (!INTRO_STYLES[value]) return;
    state.settings.introStyle = value;
    state.settings.introDetail = introStyleDetail(value);
    saveSettings();
    renderSettings();
  },

  onClickWallpaper(id) {
    if (id === 'custom' && !state.wallpaperData) {
      Main.onClickChooseWallpaper();
      return;
    }
    state.settings.wallpaper = id;
    saveSettings();
    applySettings();
    renderSettings();
    followWallpaper();
    if (id !== 'none') toast(t('Wallpaper on - ambient flow is off'));
  },

  onClickMatchDeviceColor() {
    const hue = getDeviceAccentHue();
    state.noDeviceColor = hue == null;
    if (hue == null) {
      renderSettings();
      toast(t('Device color match is not available on this browser/OS'), true);
      return;
    }
    Main.matchAccent('device', hue, 'Matched device colors');
  },

  async onClickMatchWallpaper() {
    state.noDeviceColor = false;
    if (!wallpaperEnabled()) {
      toast(t('Pick a wallpaper first'), true);
      $('wallpaper-row').closest('.card').scrollIntoView({ block: 'center', behavior: motionOn() ? 'smooth' : 'auto' });
      return;
    }
    const hue = await getWallpaperHue();
    if (hue == null) toast(t('This picture has no color to match'), true);
    else Main.matchAccent('wallpaper', hue, 'Matched wallpaper colors');
  },

  matchAccent(source, hue, text) {
    state.settings.accentSource = source;
    state.settings.customAccentHue = hue;
    saveSettings();
    spreadColors(() => {
      applySettings(true);
      renderSettings();
    });
    toast(t(text));
  },

  onClickChooseWallpaper() {
    $('wallpaper-input').click();
  },

  async onWallpaperChosen(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      toast(t('Pick an image file'));
      return;
    }
    try {
      const dataUrl = await readImageAsWallpaper(file);
      state.wallpaperData = dataUrl;
      try { localStorage.setItem(WALLPAPER_KEY, dataUrl); }
      catch (err) {
        state.wallpaperData = '';
        toast(t('That image is too large to save as wallpaper'));
        return;
      }
      state.settings.wallpaper = 'custom';
      state.customWallpaperHue = await computeCustomWallpaperHue(dataUrl);
      saveSettings();
      applySettings();
      renderSettings();
      followWallpaper();
      toast(t('Wallpaper applied'));
    } catch (err) {
      toast(t('Could not load that image'));
    } finally {
      const inp = $('wallpaper-input');
      if (inp) inp.value = '';
    }
  },

  onClickClearWallpaper() {
    state.wallpaperData = '';
    try { localStorage.removeItem(WALLPAPER_KEY); } catch (err) { /* ignore */ }
    if (state.settings.wallpaper === 'custom') state.settings.wallpaper = 'none';
    saveSettings();
    applySettings();
    renderSettings();
    toast(t('Wallpaper image removed'));
  },

  onClickFlowSpeed(value) {
    if (wallpaperEnabled()) { toast(t('Turn off wallpaper to use ambient flow'), true); return; }
    Main.onClickSetting('flowSpeed', value);
  },

  onClickFlowSetting(prop, value) {
    if (wallpaperEnabled() && (prop === 'flowSpeed' || prop === 'glow')) {
      toast(t('Turn off wallpaper to use ambient flow'), true);
      return;
    }
    Main.onClickSetting(prop, value);
  },

  onChangeBlobs(on) {
    if (wallpaperEnabled()) {
      toast(t('Turn off wallpaper to use ambient flow'), true);
      renderSettings();
      return;
    }
    state.settings.blobs = on;
    saveSettings();
    applySettings();
    renderLooks();
  },

  onChangeAutoJoin(on) {
    state.settings.autoJoin = on;
    saveSettings();
  },

  onChangeToasts(on) {
    state.settings.toasts = on;
    saveSettings();
  },

  onChangeRememberCode(on) {
    state.settings.rememberCode = on;
    saveSettings();
  },

  onChangeRememberRoom(on) {
    state.settings.rememberRoom = on;
    saveSettings();
    if (on) keepRoom(); else forgetLastRoom();
  },

  onChangeDataWarning(on) {
    state.settings.dataWarning = on;
    saveSettings();
  },

  onChangeWake(on) {
    state.settings.wakeLock = on;
    saveSettings();
    if (!on) releaseWakeLock();
  },

  onChangeNotifyTransfers(on) {
    state.settings.notifyTransfers = on;
    saveSettings();
    askNotifications();
  },

  onChangeNotifyChat(on) {
    state.settings.notifyChat = on;
    saveSettings();
    askNotifications();
  },

  onChangeNotify(on) {
    state.settings.notifyFiles = on;
    saveSettings();
  },

  async onClickTestNotification() {
    const sent = await showSystemNotification(t('DropNet test'), {
      body: '\u{1F4E5} "photo.png" arrived from the network',
      tag: 'dropnet-test',
    }, true);
    toast(sent ? t('Test notification sent') : t('Notifications are blocked - check this site\'s browser settings'), true);
  },

  onChangeKeepHistory(on) {
    state.settings.keepHistory = on;
    saveSettings();
  },

  onClickClearHistory() {
    clearHistory();
  },

  onClosePreview() {
    closePreview();
  },

  onChangeFindable(on) {
    state.settings.findable = on;
    saveSettings();
    startNearby();
    renderNearby();
  },

  onAnswerInvite(yes) {
    unlockAudio();
    answerInvite(yes);
  },

  onChangeAutoTrusted(on) {
    state.settings.autoTrusted = on;
    saveSettings();
    if (on) autoSaveTrusted();
  },

  onAnswerTrust(yes) {
    answerTrustOffer(yes);
  },

  onClickLock() {
    state.locked = !state.locked;
    refreshLock();
    toast(t(state.locked ? 'Room locked - nobody new can join' : 'Room unlocked'));
  },

  onChangeAutoDownload(on) {
    state.settings.autoDownload = on;
    saveSettings();
  },

  onChangeAutoCopy(on) {
    state.settings.autoCopyCode = on;
    saveSettings();
  },

  onChangeCompact(on) {
    state.settings.compactList = on;
    saveSettings();
    applySettings();
  },

  onChangeName(value) {
    state.settings.deviceName = value.trim();
    onNameChanged();
  },

  async onClickCheckUpdates() {
    const btn = $('btn-check-updates');
    if (state.updateVersion) {
      location.href = location.pathname + '?v=' + encodeURIComponent(state.updateVersion);
      return;
    }
    btn.disabled = true;
    btn.textContent = t('Checking…');
    setAboutStatus('update-status', '');
    try {
      if (!/^https?:$/.test(location.protocol)) throw new Error('local file');
      const res = await fetch('version.json?check=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('bad response');
      const data = await res.json();
      const latest = String(data.version || '').trim();
      if (!/^\d+(\.\d+)*$/.test(latest)) throw new Error('bad version');
      if (compareVersions(latest, VERSION) > 0) {
        state.updateVersion = latest;
        btn.textContent = t('Update now');
        setAboutStatus('update-status', t('Version {latest} is available. Tap Update now to reload DropNet.', { latest }));
        toast(t('Version {latest} is available. Tap Update now to reload DropNet.', { latest }), true);
      } else {
        setAboutStatus('update-status', t("You're up to date - v{version}.", { version: VERSION }));
        toast(t("You're up to date - v{version}.", { version: VERSION }), true);
      }
    } catch (err) {
      const msg = location.protocol === 'file:'
        ? t('Updates can only be checked from the hosted app.')
        : t('Could not check for updates. Check your connection and try again.');
      setAboutStatus('update-status', msg);
      toast(msg, true);
    } finally {
      btn.disabled = false;
      if (!state.updateVersion) btn.textContent = t('Check for updates');
    }
  },

  onClickInstallApp() {
    if (isStandalone()) {
      setAboutStatus('install-status', t('DropNet is already installed on this device.'));
      toast(t('DropNet is already installed'), true);
      return;
    }
    if (state.installPrompt) {
      state.installPrompt.prompt();
      state.installPrompt.userChoice.then((choice) => {
        if (choice.outcome === 'accepted') {
          setAboutStatus('install-status', t('Installing DropNet\u2026'));
          toast(t('Installing DropNet\u2026'), true);
        } else {
          setAboutStatus('install-status', t('Install cancelled. You can try again any time.'));
        }
        state.installPrompt = null;
        refreshInstallButton();
      }).catch(() => {
        setAboutStatus('install-status', t('Install did not start. You can try again any time.'));
        state.installPrompt = null;
        refreshInstallButton();
      });
      return;
    }
    const msg = location.protocol === 'file:'
      ? t('Open DropNet from airovet.com to install it.')
      : t('Open your browser menu, then choose Install app or Add to Home screen.');
    setAboutStatus('install-status', msg);
    toast(msg, true);
  },

  async onChangeLang(value) {
    const lang = I18N_LANGS.some((l) => l.id === value) ? value : 'auto';
    if (!await I18N.load(I18N.resolve(lang))) { toast(t('Could not load this language - check your connection'), true); renderSettings(); return; }
    state.settings.lang = lang;
    saveSettings();
    applySettings();
    renderSettings();
    renderChips('drop-chips', state.files, state.filter);
    renderDropList();
    if (state.rx) {
      renderChips('rx-chips', state.rx.files, state.rx.filter);
      renderRxList();
    }
    renderDropList();
    showScreen(currentScreen());
    if (state.activeJoinRequest) showJoinRequest(state.activeJoinRequest);
  },

  onClickResetSettings() {
    const { deviceName, looks: kept } = state.settings; // the name for others and the saved looks are no settings to reset
    state.settings = { ...DEFAULT_SETTINGS, deviceName, looks: kept };
    saveSettings();
    applySettings();
    renderSettings();
    toast(t('Settings reset'));
  },
};
