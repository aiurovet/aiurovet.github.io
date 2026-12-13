function onId(id, event, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, handler);
}

// Boot diagnostics: capture any runtime error so a blank UI is never a mystery.
// Read back with window.__akErrors (e.g. after a failed startup, paste in a bug report).
window.__akErrors = [];
window.addEventListener('error', function (ev) {
  var m = (ev && ev.message) || 'error';
  if (ev && ev.filename) m += ' @' + String(ev.filename).split('/').pop() + (ev.lineno ? ':' + ev.lineno : '');
  try { window.__akErrors.push(m); } catch (e) {}
});
window.addEventListener('unhandledrejection', function (ev) {
  var r = (ev && ev.reason);
  var m = 'rejection: ' + ((r && r.message) || r);
  try { window.__akErrors.push(m); } catch (e) {}
});

const i18n = {
  en: {
    'action.workspace-switch': 'Switch Workspace',
    'action.activities-overview': 'Activities Overview',
    'action.screenshot-clipboard': 'Screenshot to Clipboard',
    'action.minimize-window': 'Minimize Window',
    'action.maximize-window': 'Maximize Window',
    'action.file-search': 'File Search',
    'action.terminal-launcher': 'Terminal Launcher',
    'action.system-monitor': 'System Monitor',
    'action.dictionary': 'Dictionary Lookup',
    'action.downloads': 'Downloads',
    'action.empty-trash': 'Empty Trash',
    'action.open-file-manager': 'Open File Manager',
    'action.switch-app': 'Switch App',
    'action.toggle-floating': 'Toggle Floating',
    'action.toggle-fullscreen': 'Toggle Fullscreen',
    'subtitle': 'Common shortcuts for every platform',
    'install.support.title': 'Install support by browser',
    'install.support.onetap': 'One-tap install',
    'install.support.manual': 'Manual \u2014 steps above',
    'install.support.no': 'Not supported',
    'install.support.other': 'Other browsers',
    'install.support.yours': 'Your browser',
    'setting.notifications': 'Notifications',
    'notify.label': 'Send me notifications',
    'notify.state.default': 'Click the switch and allow notifications in the browser prompt.',
    'notify.state.granted': 'On. Anthkeys can send you notifications.',
    'notify.state.denied': 'Blocked. Allow notifications for this site in your browser settings.',
    'notify.state.unsupported': 'This browser cannot show notifications.',
    'notify.state.off': 'Allowed, but switched off.',
    'notify.test': 'Send a test notification',
    'notify.checkNow': 'Check for updates now',
    'notify.check.upToDate': 'You are on the latest version.',
    'notify.check.newer': 'v{ver} is ready. Open Anthkeys to update.',
    'notify.check.working': 'Checking…',
    'notify.check.failed': 'Could not check just now. Try again later.',
    'notify.test.title': 'Test notification',
    'notify.test.body': 'Notifications are working.',
    'notify.rooms': 'Live room alerts',
    'notify.rooms-note': 'Tell me when a device joins or leaves your room, rings, runs low on battery, or sends a note.',
    'notify.room.join.title': 'Device joined',
    'notify.room.join.body': '{0} joined your room',
    'notify.room.ring.title': 'Ring',
    'notify.room.ring.body': '{0} is looking for you',
    'notify.room.leave.title': 'Device left',
    'notify.room.leave.body': '{0} left your room',
    'notify.room.batt.title': 'Battery low',
    'notify.room.batt.body': '{0} is on {1}%',
    'notify.room.note.title': 'Room note',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifier',
    'title': 'Shortcuts',
    'page.title': 'Shortcuts - Anthkeys',
    'btn.basic': 'Basic',
    'btn.advanced': 'Advanced',
    'cat.all': 'All',
    'filter.menu': 'Filters',

    'cat.favorites': 'Favorites',
    'cat.collapse': 'Collapse all',
    'cat.expand': 'Expand all',
    'btn.save': 'Save',
    'msg.saved': 'Settings saved!',
    'msg.copied': 'Copied!',
    'install.text': 'Install Anthkeys for offline access',
    'install.cta': 'Install',
    'search.placeholder': 'Search actions\u2026',
    'search.results': 'Results: {n}',
    'search.noresults': 'No results',
    'btn.basic': 'Basic',
    'btn.reset': 'Reset all',
    'btn.export': 'Export',
    'btn.import': 'Import',
    'settings.title': 'Settings',
    'settings.customization': 'Customize',
    'settings.general': 'General',
    'settings.search': 'Search settings\u2026',
    'accent.copy': 'Copy',
    'accent.match-device': 'Match my device',
    'accent.match-wallpaper': 'Match wallpaper',
    'accent.wallpaper-applied': 'Accent matched to your wallpaper',
    'accent.wallpaper-follow': 'Keeps your accent matched to your wallpaper',
    'accent.wallpaper-fail': 'Could not read your wallpaper',
    'accent.wallpaper-none': 'Set a wallpaper or design style first',    'setting.glass': 'Transparency',    'update.install': 'Install Anthkeys',
    'update.install-note': 'Installed apps can check for updates in the background.',

    'glass.normal': 'Normal',
    'glass.off': 'Flat',
    'glass.subtle': 'Subtle',
    'accent.device-applied': 'Device accent applied',
    'accent.device-fail': 'Device accent not available here \u2014 open the installed app',
    'linux.distro': 'Distribution',
    'linux.no-default': 'No default shortcut',
    'accent.gradient-title': 'Gradient accents',
    'setting.theme': 'Theme',
    'setting.presets': 'Style',
    'setting.accent': 'Accent color',
    'setting.wallpaper': 'Custom wallpaper',
    'setting.style': 'Design style',
    'setting.text-size': 'Text size',
    'setting.font': 'Font',
    'setting.language': 'Language',
    'setting.key-style': 'Key binding style',
    'setting.mod-style': 'OS modifier labels',
    'setting.blur': 'Background blur',
    'setting.compact': 'Compact mode',
    'setting.tip': 'Daily tip',
    'tip.label': 'Show a daily shortcut tip',
    'setting.animations': 'Animations',
    'animations.label': 'Reduce motion',
    'setting.performance': 'Performance',
    'perf.label': 'Performance mode (turns off blur & animations)',
    'perf.banner': 'Anthkeys feels slow. Turn on Performance mode?',
    'perf.banner.cta': 'Turn on',
    'setting.splash-details': 'Startup animation details',
    'splash.details.label': 'Show loading progress on startup',
    'splash.details.desc': 'When on, Anthkeys shows a loading bar and status while opening (adds a short delay).',
    'setting.splash-preset': 'Startup animation style',
    'splash.preset.desc': 'Choose how the startup key-press splash animates.',
    'apps.all': 'All apps',
    'setting.custom-anthkeys': 'Custom shortcuts',
    'setting.about': 'About',
    'setting.help-about': 'Help / About',
    'about.site': 'About the website',
    'about.site-desc': 'Anthkeys is a searchable keyboard-shortcut reference for Windows, macOS, Linux, ChromeOS and popular apps. It works offline as a PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s10.title': 'Refresh for updates',
    'tour.s10.text': "If the page isn't showing the latest version, tap this button to check for updates and reload. It applies any waiting update right away.",
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'compact.label': 'Compact display',
    'custom.none': 'No custom shortcuts yet',
    'custom.action-placeholder': 'Action name',
    'custom.anthkey-placeholder': 'Shortcut (e.g. Ctrl+Shift+Z)',
    'quiz.title': 'Shortcut Quiz',
    'quiz.start': 'Start Quiz',
    'quiz.correct': 'Correct!',
    'quiz.wrong': 'Wrong!',
    'quiz.score': 'Score: {0}/{1}',
    'quiz.highscore': 'Best: {0}',
    'quiz.next': 'Next',
    'quiz.done': 'Quiz Complete!',
    'quiz.streak': 'Streak',
    'quiz.best': 'Best',
    'quiz.accuracy': 'Accuracy',
    'quiz.games': 'Games',
    'quiz.restart': 'Restart',
    'quiz.close': 'Close',
    'quiz.choose': 'What does this shortcut do?',
    'quiz.no-data': 'No shortcuts available for quiz',
    'quiz.diff.easy': 'Easy',
    'quiz.diff.medium': 'Medium',
    'quiz.diff.hard': 'Hard',
    'quiz.type-action': 'Type the action name:',
    'quiz.type-shortcut': 'Type the shortcut:',
    'tip.label': 'Tip',
    'cloud.title': 'Cloud Sync',
    'cloud.token': 'GitHub Token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.gist-id': 'Gist ID',
    'cloud.gist-placeholder': 'Paste Gist ID or URL',
    'cloud.upload': 'Upload to Gist',
    'cloud.download': 'Download from Gist',
    'cloud.saved': 'Cloud settings saved!',
    'cloud.error': 'Sync error',
    'sync.title': 'Live rooms',
    'sync.join': 'Join room',
    'sync.host': 'Start a room',
    'sync.leave': 'Leave room',
    'sync.copy': 'Copy',
    'sync.share': 'Share',
    'sync.idle': 'Not connected',
    'sync.connecting': 'Connecting\u2026',
    'sync.online': 'Live sync on',
    'sync.peers': '{0} device(s) in room',
    'sync.linked': '{0} device(s) linked',
    'sync.self': 'This device',
    'sync.charging': 'charging',
    'sync.none': 'Only this device so far',
    'sync.join-placeholder': 'Room code (AK-XXX-YYY)',
    'sync.badcode': 'Enter a valid room code (AK-XXX-YYY)',
    'sync.error': 'Could not connect to the sync broker. Check your connection and try again.',
    'sync.updated': 'Settings synced from another device',
    'sync.leaving': 'Left the room',
    'sync.note': 'Start a room, share the code, and any device that enters it syncs settings and custom shortcuts automatically. Uses a free public MQTT broker - requires an internet connection.',
    'sync.manual-title': 'Offline sync code',
    'sync.manual-make': 'Create a code',
    'sync.manual-apply': 'Apply a code',
    'sync.manual-placeholder': 'Paste the code from the other device',
    'sync.manual-copied': 'Code copied',
    'sync.manual-applied': 'Settings imported from code',
    'sync.manual-bad': 'That does not look like a valid code',
    'sync.protected': 'protected',
    'sync.pass-placeholder': 'Room passphrase (optional)',
    'sync.lock-label': 'Protect this room with encryption',
    'sync.qr': 'QR',
    'sync.share': 'Share',
    'sync.scan': 'Scan',
    'sync.scan-bad': 'The QR did not contain a valid code',
    'sync.scan-fail': 'Could not read the QR',
    'sync.send': 'Send',
    'sync.note-placeholder': 'Send a note to the room',
    'sync.note-sent': 'Note sent',
    'sync.note-recv': '{0} shared: {1}',
    'sync.ping': 'Ring',
    'sync.ping-sent': 'Ringing {0}',
    'sync.ping-recv': 'Ring! You are being pinged',
    'sync.rename': 'Rename',
    'sync.rename-prompt': 'Device name in this room:',
    'sync.renamed': 'Device renamed',
    'sync.batt-warn': '{0} battery is low: {1}%',
    'sync.batt-ok': '{0} battery is back above 25%: {1}%',
    'sync.batt-toggle': 'Battery alerts',
    'sync.ping-prompt': 'Message to send with the ring (optional):',
    'sync.ping-recv-with': '{0} pinged you: {1}',
    'sync.to': 'To',
    'sync.to-all': 'Everyone',
    'sync.color-title': 'Room colour',
    'sync.color-clear': 'Clear',
    'sync.color-set': 'Room colour set',
    'sync.recent-title': 'Recent rooms',
    'sync.recent-clear': 'Clear',
    'sync.push-profile': 'Push my profile',
    'sync.profile-sent': 'Profile sent to the room',
    'sync.profile-recv': '{0}\u2019s profile applied',
    'recent.copied': 'Recently copied',
    'sync.chat-title': 'Chat',
    'sync.chat-clear': 'Clear',
    'sync.chat-empty': 'Say hello to the room',
    'sync.chat-cleared': 'Chat cleared',
    'sync.manual-preview': 'Import from {0} - {1}: {2} setting(s), {3} shortcut(s). Apply?',
    'sync.locked': 'This room is protected - enter the passphrase to view devices',
    'sync.notconnected': 'Join a room first',
    'sync.unknown': 'a device',
    'sync.justnow': 'now',
    'sync-help.title': 'Live rooms & offline sync',
    'sync-help.live-title': 'Live rooms (real-time sync across devices)',
    'sync-help.live-1': 'On the device with your settings, open Settings - Live rooms and tap Start a room. A room code like AK-ABC-123 appears (shown also as a QR).',
    'sync-help.live-2': 'Send the code to your other devices - copy it, share it, or let them scan the QR.',
    'sync-help.live-3': 'On each receiving device, open Settings - Live rooms, type the same code and tap Join room.',
    'sync-help.live-4': 'Connected devices sync settings and custom shortcuts automatically and stay linked for notes, ringing, battery level and last-seen.',
    'sync-help.off-title': 'Offline sync codes (no internet needed)',
    'sync-help.off-1': 'Open Settings - Offline sync code and tap Create a code.',
    'sync-help.off-2': 'Copy the code (or scan the QR it shows) to the other device.',
    'sync-help.off-3': 'On the other device, open Settings - Offline sync code, paste the code and tap Apply a code.',
    'sync-help.off-4': 'Everything merges: each setting keeps the newest value and new custom shortcuts are added.',
    'sync-help.tips-title': 'Tips',
    'sync-help.tip-1': 'In a live room, tap any device name to rename it. Tap Ring to make another device sound and vibrate.',
    'sync-help.tip-2': 'Tick Protect this room and set a passphrase to encrypt all room data - only devices with the passphrase can read it.',
    'sync-help.tip-3': 'Use the Scan button next to Join to read a room or sync code from a QR image.',
    'translate.summary': '+ Contribute a translation',
    'theme.light': '\u2600\ufe0f Light',
    'theme.dark': '\ud83c\udf19 Dark',
    'theme.device': '\ud83d\udcbb Device theme',
    'theme.auto': '\u23f0 Auto (time)',
    'theme.ocean': '\ud83c\udf0a Ocean',
    'theme.forest': '\ud83c\udf3f Forest',
    'theme.sunset': '\ud83c\udf05 Sunset',
    'theme.lavender': '\ud83d\udc9c Lavender',
    'theme.midnight': '\ud83c\udf19 Midnight',
    'theme.coral': '\ud83c\udf38 Coral',
    'theme.mint': '\ud83c\udf31 Mint',
    'theme.sky': '\ud83c\udf24 Sky',
    'theme.rose': '\ud83c\udf39 Rose',
    'theme.amber': '\u2b50 Amber',
    'theme.slate': '\ud83c\udfc1 Slate',
    'theme.cherry': '\ud83c\udf52 Cherry',
    'theme.tundra': '\ud83c\udf32 Tundra',
    'theme.nebula': '\u2728 Nebula',
    'theme.sakura': '\ud83c\udf38 Sakura',
    'theme.emerald': '\ud83d\udc8e Emerald',
    'theme.peach': '\ud83c\udf51 Peach',
    'theme.storm': '\ud83c\udf19 Storm',
    'theme.desert': '\ud83c\udfdc Desert',
    'theme.glade': '\ud83c\udf32 Glade',
    'theme.aurora': '\ud83c\udf0c Aurora',
    'theme.cocoa': '\u2615 Cocoa',
    'theme.twilight': '\ud83c\udf19 Twilight',
    'theme.arctic': '\ud83c\udf0a Arctic',
    'theme.meadow': '\ud83c\udf31 Meadow',
    'theme.volcano': '\ud83c\udf0b Volcano',
    'theme.lagoon': '\ud83c\udf0a Lagoon',
    'theme.autumn': '\ud83c\udf42 Autumn',
    'theme.blossom': '\ud83c\udf38 Blossom',
    'theme.canyon': '\ud83c\udfd4 Canyon',
    'theme.frost': '\u2744 Frost',
    'theme.galaxy': '\ud83c\udf0c Galaxy',
    'style.m3': 'Material 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE Plasma',
    'distro.cosmic': 'COSMIC',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Text',
    'mod.symbol': 'Symbols',
    'blur.label': 'Blur overlay background',
    'lang.auto': 'Device language',
    'lang.note': 'Not all translations are complete \u2014 missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Choose image',
    'wallpaper.drop': 'Drop an image here',
    'wallpaper.remove': 'Remove wallpaper',
    'offline.badge': 'Offline',
    'offline.toast': "You're offline \u2014 Anthkeys still works from its cache.",
    'net.label': 'Connection',
    'net.online': 'Online',
    'net.wifi': 'Open Wi-Fi settings',
    'net.toast': 'Open your device Wi-Fi settings to reconnect.',
    'net.android': 'Android doesn\'t let websites open system settings. Open the Wi-Fi settings from your device\'s Settings app.',
    'note.equals': '= Command', 'note.win': '= Windows key', 'note.super': '= Windows/Command key', 'note.search': '= Launcher key',
    'dict.toggle': '\u2328 Key Legend',
    'dict.head': 'Key Legend',
    'dict.key': 'Key',
    'tab.apps': 'Apps',
    'tab.windows': 'Windows',
    'tab.macos': 'macOS',
    'tab.linux': 'Linux',
    'tab.chromeos': 'ChromeOS',
    'whatsnew.title': "What's new",
    'whatsnew.sub': 'Recent changes to Anthkeys',
    'welcome.title': 'Welcome to Anthkeys!',
    'welcome.start': 'Get started',
    'setting.splash-details': 'Startup animation details',
    'setting.splash-preset': 'Startup animation style',
    'splash.details.label': 'Show loading progress on startup',
    'splash.details.desc': 'When on, Anthkeys shows a loading bar and status while opening (adds a short delay).',
    'splash.preset.desc': 'Choose how the startup key-press splash animates.',
    'splash.loading-font': 'Loading font…',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split Editor',
    'app.vscode-goto-def': 'Go to Definition',
    'app.vscode-peek-def': 'Peek Definition',
    'app.vscode-rename': 'Rename Symbol',
    'app.vscode-goto-line': 'Go to Line',
    'app.vscode-goto-symbol': 'Go to Symbol in File',
    'app.vscode-find-files': 'Find in Files',
    'app.vscode-quick-fix': 'Quick Fix',
    'app.vscode-go-back': 'Go Back',
    'app.vscode-zen': 'Zen Mode',
    'app.vscode-open-recent': 'Open Recent File',
    'app.vscode-trigger-suggest': 'Trigger Suggestion',
    'app.figma-move': 'Move Tool',
    'app.figma-rectangle': 'Rectangle',
    'app.figma-ellipse': 'Ellipse',
    'app.figma-text': 'Text',
    'app.figma-frame': 'Frame',
    'app.figma-zoom-fit': 'Zoom to Fit',
    'app.figma-group': 'Group',
    'app.figma-ungroup': 'Ungroup',
    'app.figma-toggle-ui': 'Toggle UI',
    'app.figma-export': 'Export',
    'app.figma-copy-props': 'Copy Properties',
    'app.figma-paste-props': 'Paste Properties',
    'app.ps-move': 'Move Tool',
    'app.ps-marquee': 'Marquee',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Brush',
    'app.ps-eraser': 'Eraser',
    'app.ps-zoom': 'Zoom Tool',
    'app.ps-new-layer': 'New Layer',
    'app.ps-merge-layers': 'Merge Layers',
    'app.ps-transform': 'Free Transform',
    'app.ps-deselect': 'Deselect',
    'app.ps-fill': 'Fill',
    'app.ps-levels': 'Levels',
        'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'New Tab',
    'app.terminal-close-tab': 'Close Tab',
    'app.terminal-next-tab': 'Next Tab',
    'app.terminal-prev-tab': 'Previous Tab',
    'app.terminal-search': 'Search',
    'app.terminal-clear': 'Clear',
    'app.slack-quick-switcher': 'Quick Switcher',
    'app.slack-mark-read': 'Mark All Read',
    'app.slack-sidebar': 'Toggle Sidebar',
    'app.slack-next-unread': 'Next Unread',
    'app.slack-prev-unread': 'Previous Unread',
    'app.slack-thread': 'Open Thread',
    'app.slack-search': 'Search',
    'app.slack-files': 'Browse Files',
    'app.devtools-inspect': 'Inspect Element',
    'app.devtools-console': 'Console Panel',
    'app.devtools-sources': 'Search All Files',
    'app.devtools-command': 'Command Menu',
    'app.devtools-device': 'Toggle Device Toolbar',
    'app.devtools-drawer': 'Toggle Drawer',
    'app.devtools-screenshot': 'Capture Screenshot',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Quick Switcher',
    'app.obsidian-back': 'Go Back',
    'app.obsidian-forward': 'Go Forward',
    'app.obsidian-search': 'Search Current File',
    'app.obsidian-command': 'Command Palette',
    'app.obsidian-graph': 'Open Graph View',
    'app.obsidian-new-note': 'New Note',
    'app.obsidian-preview': 'Toggle Preview',
    'app.obsidian-pin': 'Pin Note',
    'app.obsidian-tag-pane': 'Open Tag Pane',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Search Everywhere',
    'app.jb-goto-file': 'Go to File',
    'app.jb-recent-files': 'Recent Files',
    'app.jb-nav-back': 'Navigate Back',
    'app.jb-nav-forward': 'Navigate Forward',
    'app.jb-refactor-rename': 'Rename',
    'app.jb-extract-method': 'Extract Method',
    'app.jb-format-code': 'Reformat Code',
    'app.jb-goto-implementation': 'Go to Implementation',
    'app.jb-find-usage': 'Find Usages',
    'app.jb-run': 'Run',
    'app.jb-debug': 'Debug',
    'cat.gmail': 'Gmail',
    'app.gmail-compose': 'Compose New Message',
    'app.gmail-search': 'Search Mail',
    'app.gmail-archive': 'Archive',
    'app.gmail-reply': 'Reply',
    'app.gmail-reply-all': 'Reply All',
    'app.gmail-forward': 'Forward',
    'app.gmail-mark-read': 'Mark as Read',
    'app.gmail-inbox': 'Go to Inbox',
    'cat.youtube': 'YouTube',
    'app.yt-play-pause': 'Play / Pause',
    'app.yt-seek-back': 'Seek Back 10 Seconds',
    'app.yt-seek-fwd': 'Seek Forward 10 Seconds',
    'app.yt-mute': 'Mute',
    'app.yt-fullscreen': 'Fullscreen',
    'app.yt-captions': 'Toggle Captions',
    'app.yt-vol-up': 'Increase Volume',
    'app.yt-vol-down': 'Decrease Volume',
    'cat.editing': 'Editing',
    'cat.navigation': 'Navigation',
    'cat.system': 'System',
    'cat.browser': 'Browser',
    'cat.terminal': 'Terminal',
    'cat.code-editor': 'Code Editor',
    'cat.desktop': 'Desktop',
    'cat.screenshots': 'Screenshots',
    'cat.window': 'Window',
    'cat.power-user': 'Power User',
    'cat.advanced': 'Advanced',
    'ctx.copy': 'Copy shortcut',
    'ctx.copy-action': 'Copy action + shortcut',
    'help.title': 'Help',
    'help.search': 'Focus search',
    'help.help': 'Show this help',
    'help.close': 'Close',
    'help.click-copy': 'Click a shortcut to copy it',
    'help.legend': 'Collapse / expand categories',
    'help.whatsnew': 'Open What\u2019s new',
    'help.compare': 'Compare shortcuts with another platform',
    'help.settings': 'Open settings',
    'help.platform': 'Switch platform',
    'help.theme': 'Light or dark mode',
    'help.legend-open': 'Open the Key Legend',
    'help.expand': 'Expand or collapse all categories',
    'help.release': 'See what\u2019s new',
    'help.navigate': 'Move through results',
    'help.copy': 'Copy the highlighted shortcut',
    'help.search-escape': 'Clear the search and go back',
    'help.expand-all-done': 'All categories expanded',
    'help.collapse-all-done': 'All categories collapsed',
    'cmp.btn': '\u21c4 Compare',
    'cmp.with': 'with',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'New Page',
    'app.notion-quick-find': 'Quick Find',
    'app.notion-toggle-sidebar': 'Toggle Sidebar',
    'app.notion-bold': 'Bold',
    'app.notion-italic': 'Italic',
    'app.notion-duplicate': 'Duplicate',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'New Issue',
    'app.linear-search': 'Search',
    'app.linear-command': 'Command Menu',
    'app.linear-inbox': 'Inbox',
    'app.linear-active': 'Active Issues',
    'app.linear-projects': 'Projects',
    'cat.blender': 'Blender',
    'app.blender-add': 'Add Object',
    'app.blender-move': 'Move',
    'app.blender-rotate': 'Rotate',
    'app.blender-scale': 'Scale',
    'app.blender-extrude': 'Extrude',
    'app.blender-edit-mode': 'Toggle Edit Mode',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Import Media',
    'app.resolve-save': 'Save Project',
    'app.resolve-undo': 'Undo',
    'app.resolve-redo': 'Redo',
    'app.resolve-split': 'Split Clip',
    'app.resolve-play': 'Play / Pause',
    'cat.krita': 'Krita',
    'app.krita-new': 'New Document',
    'app.krita-save': 'Save',
    'app.krita-brush': 'Freehand Brush',
    'app.krita-eraser': 'Eraser',
    'app.krita-fill': 'Fill',
    'app.krita-mirror': 'Mirror View',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Play / Stop',
    'app.audacity-record': 'Record',
    'app.audacity-undo': 'Undo',
    'app.audacity-redo': 'Redo',
    'app.audacity-export': 'Export Audio',
    'app.audacity-select-all': 'Select All',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Quick Switcher',
    'app.discord-search': 'Search',
    'app.discord-mark-read': 'Mark All Read',
    'app.discord-settings': 'User Settings',
    'app.discord-pins': 'Pinned Messages',
    'app.discord-mute': 'Toggle Mute',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'New Email',
    'app.outlook-send': 'Send',
    'app.outlook-reply': 'Reply',
    'app.outlook-forward': 'Forward',
    'app.outlook-search': 'Search',
    'app.outlook-calendar': 'Go to Calendar',
    'search.didyoumean': 'Did you mean {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Merge Down',
    'app.gimp-duplicate-layer': 'Duplicate Layer',
    'app.gimp-quick-mask': 'Toggle Quick Mask',
    'app.gimp-new-layer': 'New Layer',
    'app.gimp-zoom-in': 'Zoom In',
    'app.gimp-toggle-guides': 'Toggle Guides',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Start / Stop Streaming',
    'app.obs-start-record': 'Start / Stop Recording',
    'app.obs-studio-mode': 'Studio Mode',
    'app.obs-mute': 'Toggle Mute',
    'app.obs-fullscreen': 'Fullscreen Projector',
    'app.obs-screenshot': 'Take Screenshot',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Start From Beginning',
    'app.ppt-from-current': 'Start From Current Slide',
    'app.ppt-new-slide': 'New Slide',
    'app.ppt-duplicate-slide': 'Duplicate Slide',
    'app.ppt-group': 'Group',
    'app.ppt-ungroup': 'Ungroup',
    'cat.excel': 'Excel',
    'app.xls-sum': 'AutoSum',
    'app.xls-fill-down': 'Fill Down',
    'app.xls-table': 'Insert Table',
    'app.xls-goto': 'Go To Cell',
    'app.xls-new-sheet': 'Insert New Sheet',
    'app.xls-filter': 'Toggle Filter',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Insert Comment',
    'app.gdocs-footnote': 'Insert Footnote',
    'app.gdocs-link': 'Insert Link',
    'app.gdocs-wordcount': 'Word Count',
    'app.gdocs-copy-format': 'Copy Formatting',
    'app.gdocs-paste-format': 'Paste Formatting',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Format as Currency',
    'app.gsheets-percent': 'Format as Percent',
    'app.gsheets-link': 'Insert Link',
    'app.gsheets-filter': 'Toggle Filter',
    'app.gsheets-explore': 'Explore',
    'app.gsheets-fill-down': 'Fill Down',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Selection Tool',
    'app.pr-razor': 'Razor Tool',
    'app.pr-cut': 'Cut At Playhead',
    'app.pr-sequence': 'New Sequence',
    'app.pr-match-frame': 'Match Frame',
    'app.pr-render': 'Render In to Out',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'New Composition',
    'app.ae-ram-preview': 'Preview RAM',
    'app.ae-split': 'Split Layer',
    'app.ae-precompose': 'Pre-compose',
    'app.ae-grid': 'Toggle Grid',
    'app.ae-purge': 'Purge All Memory',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Find Action',
    'app.as-run': 'Run',
    'app.as-debug': 'Debug',
    'app.as-generate': 'Generate Code',
    'app.as-reformat': 'Reformat Code',
    'app.as-rename': 'Rename',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Command Palette',
    'app.sub-goto-anything': 'Go to Anything',
    'app.sub-select-occurrence': 'Select Next Occurrence',
    'app.sub-toggle-sidebar': 'Toggle Sidebar',
    'app.sub-split-panes': 'Split Pane: 2 Columns',
    'app.sub-find-files': 'Find in Files',
    'custom-apps.title': 'Custom apps',
    'custom-apps.none': 'No custom apps yet',
    'custom-apps.name-placeholder': 'App name (e.g. ChatGPT)',
    'custom-apps.add-app': 'Add app',
    'custom-apps.add-shortcut': 'Add shortcut',
    'custom-apps.delete-app': 'Delete app',
    'search.everywhere': 'Search all platforms at once',
  }
}

i18n.ar = {
    'linux.no-default': 'لا يوجد اختصار افتراضي',
    'setting.notifications': 'الإشعارات',
    'notify.label': 'أرسل إليّ إشعارات',
    'notify.state.default': 'شغّل المفتاح واسمح بالإشعارات في نافذة المتصفح.',
    'notify.state.granted': 'مُفعّل. يمكن لـ Anthkeys إرسال إشعارات إليك.',
    'notify.state.denied': 'محظور. اسمح بإشعارات هذا الموقع من إعدادات المتصفح.',
    'notify.state.unsupported': 'لا يمكن لهذا المتصفح عرض الإشعارات.',
    'notify.state.off': 'مسموح، لكنه مُعطّل.',
    'notify.test': 'أرسل إشعارًا تجريبيًا',
    'notify.checkNow': 'افحص عن تحديثات الآن',
    'notify.check.upToDate': 'أنت على أحدث إصدار.',
    'notify.check.newer': 'الإصدار v{ver} جاهز. افتح Anthkeys للتحديث.',
    'notify.check.working': 'تجميع الفحص…',
    'notify.check.failed': 'تعذّر الفحص الآن. حاول لاحقًا.',
    'notify.test.title': 'إشعار تجريبي',
    'notify.test.body': 'الإشعارات تعمل.',
    'notify.rooms': 'تنبيهات الغرف المباشرة',
    'notify.rooms-note': 'أخبرني عندما ينضم جهاز إلى غرفتك أو يغادرها أو يرنّ أو تنخفض بطاريته أو يرسل لي ملاحظة.',
    'notify.room.join.title': 'انضم جهاز',
    'notify.room.join.body': 'انضم {0} إلى غرفتك',
    'notify.room.ring.title': 'رنّة',
    'notify.room.ring.body': '{0} يبحث عنك',
    'notify.room.leave.title': 'غادر جهاز',
    'notify.room.leave.body': 'غادر {0} غرفتك',
    'notify.room.batt.title': 'البطارية منخفضة',
    'notify.room.batt.body': 'بطارية {0} عند {1}%',
    'notify.room.note.title': 'ملاحظة في الغرفة',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'مُعدِّل',
    'title': 'اختصارات',
    'subtitle': 'اختصارات شائعة لكل منصة',
    'cat.editing': 'تحرير',
    'cat.navigation': 'تنقل',
    'cat.system': 'نظام',
    'cat.browser': 'متصفح',
    'cat.terminal': 'طرفية',
    'cat.desktop': 'سطح المكتب',
    'cat.screenshots': 'لقطات الشاشة',
    'cat.window': 'نافذة',
    'cat.power-user': 'مستخدم قوي',
    'cat.advanced': 'متقدم',
    'cat.code-editor': 'محرر الكود',
    'tab.linux': 'Linux',
    'tab.macos': 'ماك',
    'tab.windows': 'Windows',
    'tab.chromeos': 'نظام التشغيل Chrome',
    'th.action': 'الإجراء',
    'th.anthkey': 'الاختصار',
    'action.copy': 'نسخ',
    'action.cut': 'قص',
    'action.paste': 'لصق',
    'action.select-all': 'حدد الكل',
    'action.undo': 'تراجع',
    'action.redo': 'إعادة',
    'action.save': 'حفظ',
    'action.find': 'بحث',
    'action.new-tab': 'علامة تبويب جديدة',
    'action.close-tab': 'إغلاق علامة التبويب',
    'action.switch-window': 'نافذة التبديل',
    'action.lock-screen': 'قفل الشاشة',
    'action.screenshot': 'لقطة الشاشة',
    'action.open-terminal': 'افتح المحطة',
    'action.close-window': 'إغلاق النافذة',
    'action.show-file-manager': 'إظهار مدير الملفات',
    'action.switch-workspace': 'تبديل مساحة العمل',
    'action.show-desktop': 'عرض سطح المكتب',
    'action.app-menu': 'قائمة التطبيق',
    'action.switch-app': 'تبديل التطبيق',
    'action.spotlight-search': 'بحث الأضواء',
    'action.quit-app': 'قم بإنهاء التطبيق',
    'action.force-quit': 'فرض الإقلاع عن التدخين',
    'action.hide-app': 'إخفاء التطبيق',
    'action.mission-control': 'مراقبة المهمة',
    'action.minimize': 'تصغير',
    'action.task-view': 'عرض المهمة',
    'action.file-explorer': 'مستكشف الملفات',
    'action.settings': 'إعدادات',
    'action.minimize-all': 'تصغير الكل',
    'action.toggle-floating': 'تبديل العائمة',
    'action.toggle-fullscreen': 'تبديل ملء الشاشة',
    'action.app-launcher': 'مشغل التطبيقات',
    'action.open-file-manager': 'افتح مدير الملفات',
    'action.overview': 'ملخص',
    'action.caps-lock-toggle': 'تبديل قبعات القفل',
    'action.open-files': 'فتح الملفات',
    'action.run': 'يجري',
    'action.open-launcher': 'افتح المشغل',
    'action.emoji-picker': 'منتقي الرموز التعبيرية',
    'action.notifications': 'إشعارات',
    'action.clipboard-history': 'تاريخ الحافظة',
    'action.screenshot-area': 'منطقة لقطة الشاشة',
    'action.character-picker': 'منتقي الشخصيات',
    'action.screenshot-window': 'نافذة لقطة الشاشة',
    'action.dictionary': 'بحث القاموس',
    'action.downloads': 'مجلد التنزيلات',
    'action.empty-trash': 'سلة المهملات الفارغة',
    'action.virtual-desktop-new': 'سطح المكتب الافتراضي الجديد',
    'action.virtual-desktop-switch': 'تبديل سطح المكتب الافتراضي',
    'action.virtual-desktop-close': 'أغلق سطح المكتب الافتراضي',
    'action.quick-link-menu': 'قائمة الارتباط السريع',
    'action.project-pane': 'جزء المشروع',
    'action.show-files': 'إظهار الملفات',
    'action.switch-user': 'تبديل المستخدم',
    'action.record-screen': 'شاشة التسجيل',
    'action.status-area': 'منطقة الحالة',
    'action.browser-bookmarks': 'مدير الإشارات المرجعية',
    'action.browser-history': 'تاريخ',
    'action.browser-devtools': 'أدوات التطوير',
    'action.browser-zoom-in': 'تكبير',
    'action.browser-zoom-out': 'تصغير',
    'action.browser-zoom-reset': 'إعادة ضبط التكبير',
    'action.browser-fullscreen': 'ملء الشاشة',
    'action.browser-downloads': 'التنزيلات',
    'action.terminal-new-window': 'نافذة طرفية جديدة',
    'action.terminal-clear': 'مسح المحطة',
    'action.terminal-search': 'بحث المحطة الطرفية',
    'action.terminal-font-zoom': 'تكبير الخط الطرفي',
    'action.text-word-left': 'كلمة اليسار',
    'action.text-word-right': 'كلمة الحق',
    'action.text-line-start': 'بداية الخط',
    'action.text-line-end': 'نهاية الخط',
    'action.text-delete-word': 'حذف الكلمة',
    'action.paste-plain': 'لصق نص عادي',
    'action.duplicate': 'ينسخ',
    'action.reopen-tab': 'إعادة فتح علامة التبويب المغلقة',
    'action.next-tab': 'علامة التبويب التالية',
    'action.prev-tab': 'علامة التبويب السابقة',
    'action.browser-incognito': 'نافذة التصفح المتخفي الجديدة',
    'action.browser-clear-history': 'مسح التاريخ الحديث',
    'action.browser-address-bar': 'التركيز على شريط العناوين',
    'action.editor-quick-open': 'فتح سريع',
    'action.editor-command-palette': 'لوحة الأوامر',
    'action.editor-sidebar': 'تبديل الشريط الجانبي',
    'action.editor-terminal-toggle': 'تبديل اللوحة الطرفية',
    'action.editor-multicursor': 'متعدد المؤشرات',
    'action.editor-line-comment': 'تبديل تعليق الخط',
    'action.editor-format': 'تنسيق المستند',
    'action.dictation': 'الإملاء',
    'action.screen-recording': 'تسجيل الشاشة',
    'action.widgets': 'الحاجيات',
    'action.game-bar': 'شريط اللعبة',
    'action.browser-new-window': 'نافذة متصفح جديدة',
    'action.browser-save-page': 'حفظ الصفحة باسم',
    'btn.advanced': 'اختصارات متقدمة',
    'cat.all': 'الجميع',
    'cat.favorites': 'المفضلة',
    'cat.collapse': 'طي الكل',
    'cat.expand': 'قم بتوسيع الكل',
    'btn.save': 'يحفظ',
    'msg.saved': 'تم حفظ الإعدادات!',
    'msg.copied': 'منسوخ!',
    'search.placeholder': 'ابحث…',
    'search.results': 'النتائج: {n}',
    'search.noresults': 'لا توجد نتائج',
    'btn.basic': 'اختصارات أساسية',
    'btn.reset': 'إعادة تعيين',
    'btn.export': 'يصدّر',
    'btn.import': 'يستورد',
    'settings.customization': 'تخصيص',
    'settings.title': 'إعدادات',
    'settings.general': 'عام',
    'setting.theme': 'المظهر',
    'setting.presets': 'أسلوب',
    'setting.accent': 'لون مميز',
    'setting.wallpaper': 'خلفية مخصصة',
    'setting.style': 'أسلوب التصميم',
    'setting.text-size': 'حجم النص',
    'setting.font': 'الخط',
    'setting.language': 'اللغة',
    'setting.key-style': 'نمط ربط المفتاح',
    'setting.mod-style': 'تسميات تعديل نظام التشغيل',
    'setting.blur': 'طمس الخلفية',
    'setting.compact': 'وضع مضغوط',
    'setting.animations': 'الرسوم المتحركة',
    'animations.label': 'تقليل الحركة',
    'setting.custom-anthkeys': 'اختصارات مخصصة',
    'setting.about': 'حول',
    'compact.label': 'عرض مضغوط',
    'custom.none': 'لا توجد اختصارات مخصصة حتى الآن',
    'custom.action-placeholder': 'اسم الفعل',
    'custom.anthkey-placeholder': 'الاختصار (على سبيل المثال، Ctrl+Shift+Z)',
    'translate.summary': '+ المساهمة في الترجمة',
    'theme.light': 'فاتح',
    'theme.dark': 'داكن',
    'theme.device': 'موضوع الجهاز',
    'theme.ocean': 'محيط',
    'theme.forest': 'غابة',
    'theme.sunset': 'غروب',
    'theme.lavender': 'لافندر',
    'theme.midnight': 'منتصف الليل',
    'theme.coral': 'المرجان',
    'theme.mint': 'نعناع',
    'theme.sky': 'سماء',
    'theme.rose': 'وَردَة',
    'theme.amber': 'العنبر',
    'theme.slate': 'لائحة',
    'theme.cherry': 'الكرز',
    'theme.tundra': 'التندرا',
    'theme.nebula': 'سديم',
    'theme.sakura': 'ساكورا',
    'theme.emerald': 'الزمرد',
    'theme.peach': 'خَوخ',
    'theme.storm': 'عاصفة',
    'theme.desert': 'صحراء',
    'theme.glade': 'الفسحة',
    'theme.aurora': 'أورورا',
    'theme.cocoa': 'الكاكاو',
    'theme.twilight': 'الشفق',
    'theme.arctic': 'القطب الشمالي',
    'theme.meadow': 'مرج',
    'theme.volcano': 'بركان',
    'theme.lagoon': 'لاجون',
    'theme.autumn': 'خريف',
    'theme.blossom': 'زهر',
    'theme.canyon': 'كانيون',
    'theme.frost': 'الصقيع',
    'theme.galaxy': 'المجرة',
    'style.m3': 'المادة 3',
    'style.ios': 'دائرة الرقابة الداخلية',
    'style.windows': 'ويندوز',
    'style.linux': 'لينكس',
    'style.android': 'أندرويد',
    'style.macos': 'ماك',
    'style.chromeos': 'نظام التشغيل Chrome',
    'style.ubuntu': 'أوبونتو',
    'distro.gnome': 'جنوم',
    'distro.kde': 'كيدي بلازما',
    'distro.cosmic': 'كوني',
    'distro.hyprland': 'هايبرلاند',
    'size.small': 'أأ',
    'size.medium': 'أأ',
    'size.large': 'أأ',
    'size.xlarge': 'أأ',
    'size.huge': 'أأ',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'نص',
    'mod.symbol': 'الرموز',
    'blur.label': 'طمس تراكب الخلفية',
    'lang.auto': 'لغة الجهاز',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'اختر الصورة',
    'wallpaper.drop': 'أسقط صورة هنا',
    'note.equals': '= أمر',
    'note.win': '= مفتاح Windows',
    'note.super': '= مفتاح Windows/أمر',
    'note.search': '= مفتاح المشغل',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'تطبيقات',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'محرر الانقسام',
    'app.vscode-goto-def': 'انتقل إلى التعريف',
    'app.vscode-peek-def': 'تعريف نظرة خاطفة',
    'app.vscode-rename': 'إعادة تسمية الرمز',
    'app.vscode-goto-line': 'اذهب إلى الخط',
    'app.vscode-goto-symbol': 'انتقل إلى الرمز في الملف',
    'app.vscode-find-files': 'البحث في الملفات',
    'app.vscode-quick-fix': 'حل سريع',
    'app.vscode-go-back': 'عُد',
    'app.vscode-zen': 'وضع زين',
    'app.vscode-open-recent': 'افتح الملف الأخير',
    'app.vscode-trigger-suggest': 'اقتراح الزناد',
    'app.figma-move': 'أداة التحرك',
    'app.figma-rectangle': 'المستطيل',
    'app.figma-ellipse': 'القطع الناقص',
    'app.figma-text': 'نص',
    'app.figma-frame': 'إطار',
    'app.figma-zoom-fit': 'تكبير لتناسب',
    'app.figma-group': 'مجموعة',
    'app.figma-ungroup': 'فك التجميع',
    'app.figma-toggle-ui': 'تبديل واجهة المستخدم',
    'app.figma-export': 'يصدّر',
    'app.figma-copy-props': 'خصائص النسخ',
    'app.figma-paste-props': 'لصق الخصائص',
    'app.ps-move': 'أداة التحرك',
    'app.ps-marquee': 'سرادق',
    'app.ps-lasso': 'لاسو',
    'app.ps-brush': 'فرشاة',
    'app.ps-eraser': 'ممحاة',
    'app.ps-zoom': 'أداة التكبير',
    'app.ps-new-layer': 'طبقة جديدة',
    'app.ps-merge-layers': 'دمج الطبقات',
    'app.ps-transform': 'تحويل مجاني',
    'app.ps-deselect': 'قم بإلغاء التحديد',
    'app.ps-fill': 'يملأ',
    'app.ps-levels': 'المستويات',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'علامة تبويب جديدة',
    'app.terminal-close-tab': 'إغلاق علامة التبويب',
    'app.terminal-next-tab': 'علامة التبويب التالية',
    'app.terminal-prev-tab': 'علامة التبويب السابقة',
    'app.terminal-search': 'يبحث',
    'app.terminal-clear': 'واضح',
    'app.slack-quick-switcher': 'الجلاد السريع',
    'app.slack-mark-read': 'وضع علامة على الكل مقروءة',
    'app.slack-sidebar': 'تبديل الشريط الجانبي',
    'app.slack-next-unread': 'التالي غير مقروء',
    'app.slack-prev-unread': 'السابق غير المقروءة',
    'app.slack-thread': 'فتح الموضوع',
    'app.slack-search': 'يبحث',
    'app.slack-files': 'تصفح الملفات',
    'app.devtools-inspect': 'فحص العنصر',
    'app.devtools-console': 'لوحة التحكم',
    'app.devtools-sources': 'البحث في كافة الملفات',
    'app.devtools-command': 'قائمة الأوامر',
    'app.devtools-device': 'تبديل شريط أدوات الجهاز',
    'app.devtools-drawer': 'تبديل درج',
    'app.devtools-screenshot': 'التقاط لقطة للشاشة',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'الجلاد السريع',
    'app.obsidian-back': 'عُد',
    'app.obsidian-forward': 'المضي قدما',
    'app.obsidian-search': 'البحث في الملف الحالي',
    'app.obsidian-command': 'لوحة الأوامر',
    'app.obsidian-graph': 'افتح عرض الرسم البياني',
    'app.obsidian-new-note': 'ملاحظة جديدة',
    'app.obsidian-preview': 'تبديل المعاينة',
    'app.obsidian-pin': 'ملاحظة الدبوس',
    'app.obsidian-tag-pane': 'افتح جزء العلامات',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'البحث في كل مكان',
    'app.jb-goto-file': 'انتقل إلى ملف',
    'app.jb-recent-files': 'الملفات الأخيرة',
    'app.jb-nav-back': 'انتقل إلى الخلف',
    'app.jb-nav-forward': 'انتقل إلى الأمام',
    'app.jb-refactor-rename': 'إعادة تسمية',
    'app.jb-extract-method': 'طريقة الاستخراج',
    'app.jb-format-code': 'كود إعادة التنسيق',
    'app.jb-goto-implementation': 'انتقل إلى التنفيذ',
    'app.jb-find-usage': 'البحث عن الاستخدامات',
    'app.jb-run': 'يجري',
    'app.jb-debug': 'تصحيح',
    'ctx.copy': 'نسخ الاختصار',
    'ctx.copy-action': 'نسخ الإجراء + الاختصار',
    'about.site': 'حول الموقع',
    'about.site-desc': 'أنكييز مرجع قابل للبحث لاختصارات لوحة المفاتيح لأنظمة ويندوز وماك ولينكس وكروم أو إس والتطبيقات الشائعة. يعمل دون اتصال كتطبيق ويب.',
    'tour.prev': 'رجوع',
    'tour.next': 'التالي',
    'tour.done': 'تم',
    'tour.s1.title': 'أهلا بك!',
    'tour.s1.text': 'يعرض هذا الدليل أنثكيز. استخدم التالي أو أسهم الاتجاه أو النقاط.',
    'tour.s2.title': 'شريط البحث',
    'tour.s2.text': 'اكتب هنا لتصفية الاختصارات حسب الإجراء أو المفتاح.',
    'tour.s3.title': 'العوامل',
    'tour.s3.text': 'افتح قائمة العوامل للتحديد حسب الفئة أو المفتاح.',
    'tour.s4.title': 'التبويبات',
    'tour.s4.text': 'التبديل بين Windows وmacOS وLinux وChromeOS والتطبيقات.',
    'tour.s5.title': 'قائمة الاختصارات',
    'tour.s5.text': 'هذه هي القائمة الرئيسية.',
    'tour.s6.title': 'الاختبار',
    'tour.s6.text': 'اختبر نفسك مع اختبار الاختصارات.',
    'tour.s7.title': 'الإعدادات',
    'tour.s7.text': 'تغيير الثيمة والنمط وحجم النص واللغة والمزيد.',
    'tour.s8.title': 'طباعة / PDF',
    'tour.s8.text': 'اطبع الصفحة أو احفظها كـ PDF.',
    'tour.s9.title': 'تبديل الثيمة',
    'tour.s9.text': 'بدل بين الوضع الفاتح والداكن.',
    'tour.s11.title': 'مفتاح الرموز',
    'tour.s11.text': 'يشرح معنى كل مفتاح. شكرًا لاستخدامك أنثكيز!',
    'app.gmail-archive': 'أرشفة',
    'app.gmail-compose': 'إنشاء رسالة جديدة',
    'app.gmail-forward': 'إعادة توجيه',
    'app.gmail-inbox': 'الانتقال إلى صندوق الوارد',
    'app.gmail-mark-read': 'تحديد كمقروء',
    'app.gmail-reply': 'رد',
    'app.gmail-reply-all': 'الرد على الكل',
    'app.gmail-search': 'البحث في البريد',
    'app.yt-captions': 'تبديل الترجمة',
    'app.yt-fullscreen': 'ملء الشاشة',
    'app.yt-mute': 'كتم الصوت',
    'app.yt-play-pause': 'تشغيل / إيقاف',
    'app.yt-seek-back': 'رجوع 10 ثوانٍ',
    'app.yt-seek-fwd': 'تقدّم 10 ثوانٍ',
    'app.yt-vol-down': 'خفض الصوت',
    'app.yt-vol-up': 'رفع الصوت',
    'cat.gmail': 'جيميل',
    'cat.youtube': 'يوتيوب',
    'cloud.download': 'تنزيل من Gist',
    'cloud.error': 'خطأ في المزامنة',
    'cloud.gist-id': 'معرف Gist',
    'cloud.gist-placeholder': 'الصق معرف Gist أو الرابط',
    'cloud.saved': 'تم حفظ إعدادات السحابة!',
    'cloud.title': 'مزامنة سحابية',
    'cloud.token': 'رمز GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'رفع إلى Gist',
    'cmp.btn': '⇄ مقارنة',
    'cmp.with': 'مع',
    'dict.head': 'مفتاح الرموز',
    'dict.key': 'المفتاح',
    'filter.menu': 'عوامل التصفية',
    'help.click-copy': 'انقر على اختصار لنسخه',
    'help.close': 'إغلاق',
    'help.compare': 'مقارنة الاختصارات مع منصة أخرى',
    'help.help': 'إظهار هذه المساعدة',
    'help.legend': 'طي / توسيع التصنيفات',
    'help.search': 'التركيز على البحث',
    'help.settings': 'فتح الإعدادات',
    'help.platform': 'تبديل المنصة',
    'help.theme': 'الوضع الفاتح أو الداكن',
    'help.legend-open': 'فتح مفتاح الرموز',
    'help.expand': 'توسيع أو طي كل الفئات',
    'help.release': 'اطلع على الجديد',
    'help.navigate': 'التنقل بين النتائج',
    'help.copy': 'نسخ الاختصار المحدد',
    'help.search-escape': 'مسح البحث والعودة',
    'help.expand-all-done': 'تم توسيع كل الفئات',
    'help.collapse-all-done': 'تم طي كل الفئات',
    'help.title': 'مساعدة',
    'help.whatsnew': 'فتح ما هو جديد',
    'install.cta': 'تثبيت',
    'install.text': 'تثبيت أنكييز للوصول دون اتصال',
    'page.title': 'اختصارات - أنكييز',
    'quiz.choose': 'ماذا يفعل هذا الاختصار؟',
    'quiz.close': 'إغلاق',
    'quiz.correct': 'صحيح!',
    'quiz.diff.easy': 'سهل',
    'quiz.diff.hard': 'صعب',
    'quiz.diff.medium': 'متوسط',
    'quiz.done': 'اكتمل الاختبار!',
    'quiz.streak': 'التتابع',
    'quiz.best': 'الأفضل',
    'quiz.accuracy': 'الدقة',
    'quiz.games': 'المرات',
    'quiz.highscore': 'الأفضل: {0}',
    'quiz.next': 'التالي',
    'quiz.no-data': 'لا توجد اختصارات متاحة للاختبار',
    'quiz.restart': 'إعادة',
    'quiz.score': 'النتيجة: {0}/{1}',
    'quiz.start': 'بدء الاختبار',
    'quiz.title': 'اختبار الاختصارات',
    'quiz.type-action': 'اكتب اسم الإجراء:',
    'quiz.type-shortcut': 'اكتب الاختصار:',
    'quiz.wrong': 'خطأ!',
    'setting.tip': 'نصيحة يومية',
    'settings.search': 'بحث في الإعدادات…',
    'theme.auto': '⏰ تلقائي (حسب الوقت)',
    'tip.label': 'نصيحة',
    'wallpaper.remove': 'إزالة الخلفية',
    'offline.badge': 'غير متصل',
    'offline.toast': 'أنت غير متصل — يعمل Anthkeys من الملف المؤقت.',
    'net.label': 'الاتصال',
    'net.online': 'متصل',
    'net.wifi': 'إعدادات Wi-Fi',
    'net.toast': 'افتح إعدادات Wi-Fi بجهازك لإعادة الاتصال.',
    'net.android': 'لا يسمح Android لمواقع الويب بفتح إعدادات النظام. افتح إعدادات Wi-Fi من تطبيق الإعدادات بجهازك.',
    'whatsnew.sub': 'التغييرات الأخيرة في أنكييز',
    'whatsnew.title': 'ما الجديد',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'صفحة جديدة',
    'app.notion-quick-find': 'بحث سريع',
    'app.notion-toggle-sidebar': 'إظهار/إخفاء الشريط الجانبي',
    'app.notion-bold': 'غامق',
    'app.notion-italic': 'مائل',
    'app.notion-duplicate': 'تكرار',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'مشكلة جديدة',
    'app.linear-search': 'بحث',
    'app.linear-command': 'قائمة الأوامر',
    'app.linear-inbox': 'صندوق الوارد',
    'app.linear-active': 'المشكلات النشطة',
    'app.linear-projects': 'المشاريع',
    'cat.blender': 'Blender',
    'app.blender-add': 'إضافة كائن',
    'app.blender-move': 'نقل',
    'app.blender-rotate': 'تدوير',
    'app.blender-scale': 'تحجيم',
    'app.blender-extrude': 'بثق',
    'app.blender-edit-mode': 'تبديل وضع التحرير',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'استيراد الوسائط',
    'app.resolve-save': 'حفظ المشروع',
    'app.resolve-undo': 'تراجع',
    'app.resolve-redo': 'إعادة',
    'app.resolve-split': 'تقسيم المقطع',
    'app.resolve-play': 'تشغيل / إيقاف مؤقت',
    'cat.krita': 'Krita',
    'app.krita-new': 'مستند جديد',
    'app.krita-save': 'حفظ',
    'app.krita-brush': 'فرشاة يدوية',
    'app.krita-eraser': 'ممحاة',
    'app.krita-fill': 'تعبئة',
    'app.krita-mirror': 'عرض معكوس',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'تشغيل / إيقاف',
    'app.audacity-record': 'تسجيل',
    'app.audacity-undo': 'تراجع',
    'app.audacity-redo': 'إعادة',
    'app.audacity-export': 'تصدير الصوت',
    'app.audacity-select-all': 'تحديد الكل',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'تبديل سريع',
    'app.discord-search': 'بحث',
    'app.discord-mark-read': 'تحديد الكل كمقروء',
    'app.discord-settings': 'إعدادات المستخدم',
    'app.discord-pins': 'الرسائل المثبتة',
    'app.discord-mute': 'تبديل كتم الصوت',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'بريد جديد',
    'app.outlook-send': 'إرسال',
    'app.outlook-reply': 'رد',
    'app.outlook-forward': 'إعادة توجيه',
    'app.outlook-search': 'بحث',
    'app.outlook-calendar': 'الانتقال إلى التقويم',
    'search.didyoumean': 'هل تقصد {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'دمج للأسفل',
    'app.gimp-duplicate-layer': 'تكرار الطبقة',
    'app.gimp-quick-mask': 'تبديل القناع السريع',
    'app.gimp-new-layer': 'طبقة جديدة',
    'app.gimp-zoom-in': 'تكبير',
    'app.gimp-toggle-guides': 'إظهار/إخفاء الأدلة',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'بدء / إيقاف البث',
    'app.obs-start-record': 'بدء / إيقاف التسجيل',
    'app.obs-studio-mode': 'وضع الاستوديو',
    'app.obs-mute': 'تبديل كتم الصوت',
    'app.obs-fullscreen': 'عرض ملء الشاشة',
    'app.obs-screenshot': 'التقاط لقطة شاشة',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'بدء من البداية',
    'app.ppt-from-current': 'بدء من الشريحة الحالية',
    'app.ppt-new-slide': 'شريحة جديدة',
    'app.ppt-duplicate-slide': 'تكرار الشريحة',
    'app.ppt-group': 'تجميع',
    'app.ppt-ungroup': 'فك التجميع',
    'cat.excel': 'Excel',
    'app.xls-sum': 'مجموع تلقائي',
    'app.xls-fill-down': 'تعبئة لأسفل',
    'app.xls-table': 'إدراج جدول',
    'app.xls-goto': 'الانتقال إلى خلية',
    'app.xls-new-sheet': 'إدراج ورقة جديدة',
    'app.xls-filter': 'تبديل عامل التصفية',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'إدراج تعليق',
    'app.gdocs-footnote': 'إدراج حاشية سفلية',
    'app.gdocs-link': 'إدراج رابط',
    'app.gdocs-wordcount': 'عدد الكلمات',
    'app.gdocs-copy-format': 'نسخ التنسيق',
    'app.gdocs-paste-format': 'لصق التنسيق',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'تنسيق كعملة',
    'app.gsheets-percent': 'تنسيق كنسبة مئوية',
    'app.gsheets-link': 'إدراج رابط',
    'app.gsheets-filter': 'تبديل عامل التصفية',
    'app.gsheets-explore': 'استكشاف',
    'app.gsheets-fill-down': 'تعبئة لأسفل',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'أداة التحديد',
    'app.pr-razor': 'أداة الشفرة',
    'app.pr-cut': 'قص عند مؤشر التشغيل',
    'app.pr-sequence': 'تسلسل جديد',
    'app.pr-match-frame': 'مطابقة الإطار',
    'app.pr-render': 'عرض من الدخول إلى الخروج',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'تركيبة جديدة',
    'app.ae-ram-preview': 'معاينة RAM',
    'app.ae-split': 'تقسيم الطبقة',
    'app.ae-precompose': 'تركيب مسبق',
    'app.ae-grid': 'إظهار/إخفاء الشبكة',
    'app.ae-purge': 'مسح كل الذاكرة',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'العثور على إجراء',
    'app.as-run': 'تشغيل',
    'app.as-debug': 'تصحيح',
    'app.as-generate': 'توليد الكود',
    'app.as-reformat': 'إعادة تنسيق الكود',
    'app.as-rename': 'إعادة تسمية',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'لوحة الأوامر',
    'app.sub-goto-anything': 'الانتقال إلى أي شيء',
    'app.sub-select-occurrence': 'تحديد التواجد التالي',
    'app.sub-toggle-sidebar': 'إظهار/إخفاء الشريط الجانبي',
    'app.sub-split-panes': 'تقسيم: عمودان',
    'app.sub-find-files': 'البحث في الملفات',
    'custom-apps.title': 'تطبيقات مخصصة',
    'custom-apps.none': 'لا توجد تطبيقات مخصصة بعد',
    'custom-apps.name-placeholder': 'اسم التطبيق (مثل ChatGPT)',
    'custom-apps.add-app': 'إضافة تطبيق',
    'custom-apps.add-shortcut': 'إضافة اختصار',
    'custom-apps.delete-app': 'حذف التطبيق',
    'search.everywhere': 'ابحث في جميع المنصات دفعة واحدة',
};;

i18n.cs = {
    'linux.no-default': 'Výchozí zkratka není',
    'setting.notifications': 'Oznámení',
    'notify.label': 'Zasílat mi oznámení',
    'notify.state.default': 'Zapněte přepínač a v dotazu prohlížeče povolte oznámení.',
    'notify.state.granted': 'Zapnuto. Anthkeys vám může zasílat oznámení.',
    'notify.state.denied': 'Zablokováno. Povolte oznámení pro tento web v nastavení prohlížeče.',
    'notify.state.unsupported': 'Tento prohlížeč neumí zobrazovat oznámení.',
    'notify.state.off': 'Povoleno, ale vypnuto.',
    'notify.test': 'Odeslat zkušební oznámení',
    'notify.checkNow': 'Zkontrolovat aktualizace nyní',
    'notify.check.upToDate': 'Máte nejnovější verzi.',
    'notify.check.newer': 'Verze v{ver} je připravena. Otevřete Anthkeys pro aktualizaci.',
    'notify.check.working': 'Kontroluji…',
    'notify.check.failed': 'Kontrolu se nepodařilo provést. Zkuste to později.',
    'notify.test.title': 'Zkušební oznámení',
    'notify.test.body': 'Oznámení fungují.',
    'notify.rooms': 'Upozornění živých místností',
    'notify.rooms-note': 'Informujte mě, když se zařízení připojí k místnosti nebo odejde, zazvoní, má nízkou baterii nebo pošle poznámku.',
    'notify.room.join.title': 'Připojeno zařízení',
    'notify.room.join.body': '{0} se připojil k vaší místnosti',
    'notify.room.ring.title': 'Zvonění',
    'notify.room.ring.body': '{0} vás hledá',
    'notify.room.leave.title': 'Zařízení odešlo',
    'notify.room.leave.body': '{0} opustil vaši místnost',
    'notify.room.batt.title': 'Nízký stav baterie',
    'notify.room.batt.body': '{0} má {1} %',
    'notify.room.note.title': 'Poznámka v místnosti',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifikátor',
    'title': 'Zkratky',
    'subtitle': 'Vanliga genvägar för varje plattform',
    'cat.editing': 'Redigering',
    'cat.navigation': 'Navigering',
    'cat.system': 'Systém',
    'cat.browser': 'Webbläsare',
    'cat.terminal': 'Terminál',
    'cat.desktop': 'Skrivbord',
    'cat.screenshots': 'Skärmdumpar',
    'cat.window': 'Fönster',
    'cat.power-user': 'Pokročilý uživatel',
    'cat.advanced': 'Avancerat',
    'cat.code-editor': 'Editor kódu',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Åtgärd',
    'th.anthkey': 'Zkratka',
    'action.copy': 'Kopírovat',
    'action.cut': 'Řez',
    'action.paste': 'Vložit',
    'action.select-all': 'Vyberte Vše',
    'action.undo': 'Vrátit zpět',
    'action.redo': 'Znovu',
    'action.save': 'Uložit',
    'action.find': 'Najít',
    'action.new-tab': 'Nová karta',
    'action.close-tab': 'Zavřít kartu',
    'action.switch-window': 'Přepnout okno',
    'action.lock-screen': 'Uzamknout obrazovku',
    'action.screenshot': 'Snímek obrazovky',
    'action.open-terminal': 'Otevřete Terminál',
    'action.close-window': 'Zavřít okno',
    'action.show-file-manager': 'Zobrazit Správce souborů',
    'action.switch-workspace': 'Přepnout pracovní prostor',
    'action.show-desktop': 'Zobrazit plochu',
    'action.app-menu': 'Nabídka aplikací',
    'action.switch-app': 'Přepnout aplikaci',
    'action.spotlight-search': 'Spotlight Search',
    'action.quit-app': 'Ukončete aplikaci',
    'action.force-quit': 'Force Quit',
    'action.hide-app': 'Skrýt aplikaci',
    'action.mission-control': 'Řízení mise',
    'action.minimize': 'Minimalizovat',
    'action.task-view': 'Zobrazení úkolu',
    'action.file-explorer': 'Průzkumník souborů',
    'action.settings': 'Nastavení',
    'action.minimize-all': 'Minimalizovat vše',
    'action.toggle-floating': 'Přepnout plovoucí',
    'action.toggle-fullscreen': 'Přepnout na celou obrazovku',
    'action.app-launcher': 'Spouštěč aplikací',
    'action.open-file-manager': 'Otevřete Správce souborů',
    'action.overview': 'Přehled',
    'action.caps-lock-toggle': 'Přepínač Caps Lock',
    'action.open-files': 'Otevřete Soubory',
    'action.run': 'Spustit',
    'action.open-launcher': 'Otevřete Launcher',
    'action.emoji-picker': 'Výběr emodži',
    'action.notifications': 'Oznámení',
    'action.clipboard-history': 'Historie schránky',
    'action.screenshot-area': 'Oblast snímku obrazovky',
    'action.character-picker': 'Výběr postav',
    'action.screenshot-window': 'Okno snímku obrazovky',
    'action.dictionary': 'Vyhledávání ve slovníku',
    'action.downloads': 'Složka ke stažení',
    'action.empty-trash': 'Vyprázdnit koš',
    'action.virtual-desktop-new': 'Nová virtuální plocha',
    'action.virtual-desktop-switch': 'Přepnout virtuální plochu',
    'action.virtual-desktop-close': 'Zavřete virtuální plochu',
    'action.quick-link-menu': 'Nabídka rychlého odkazu',
    'action.project-pane': 'Podokno projektu',
    'action.show-files': 'Zobrazit soubory',
    'action.switch-user': 'Přepnout uživatele',
    'action.record-screen': 'Obrazovka záznamu',
    'action.status-area': 'Stavová oblast',
    'action.browser-bookmarks': 'Správce záložek',
    'action.browser-history': 'Historie',
    'action.browser-devtools': 'DevTools',
    'action.browser-zoom-in': 'Přiblížit',
    'action.browser-zoom-out': 'Oddálit',
    'action.browser-zoom-reset': 'Resetování zoomu',
    'action.browser-fullscreen': 'Celá obrazovka',
    'action.browser-downloads': 'Stahování',
    'action.terminal-new-window': 'Nové okno terminálu',
    'action.terminal-clear': 'Vymazat terminál',
    'action.terminal-search': 'Hledání terminálu',
    'action.terminal-font-zoom': 'Zvětšení písma terminálu',
    'action.text-word-left': 'Slovo vlevo',
    'action.text-word-right': 'Slovo Správně',
    'action.text-line-start': 'Začátek řádku',
    'action.text-line-end': 'Konec řádku',
    'action.text-delete-word': 'Smazat Word',
    'action.paste-plain': 'Vložit prostý text',
    'action.duplicate': 'Duplicitní',
    'action.reopen-tab': 'Znovu otevřít zavřenou kartu',
    'action.next-tab': 'Další Tab',
    'action.prev-tab': 'Předchozí Tab',
    'action.browser-incognito': 'Nové anonymní okno',
    'action.browser-clear-history': 'Vymazat nedávnou historii',
    'action.browser-address-bar': 'Zaměření adresního řádku',
    'action.editor-quick-open': 'Rychlé otevření',
    'action.editor-command-palette': 'Paleta příkazů',
    'action.editor-sidebar': 'Přepnout postranní panel',
    'action.editor-terminal-toggle': 'Přepnout panel terminálu',
    'action.editor-multicursor': 'Multi-kurzor',
    'action.editor-line-comment': 'Přepnout komentář řádku',
    'action.editor-format': 'Formát dokumentu',
    'action.dictation': 'Diktát',
    'action.screen-recording': 'Nahrávání obrazovky',
    'action.widgets': 'Widgety',
    'action.game-bar': 'Herní bar',
    'action.browser-new-window': 'Nové okno prohlížeče',
    'action.browser-save-page': 'Uložit stránku jako',
    'btn.advanced': 'Pokročilé zkratky',
    'cat.all': 'všechny',
    'cat.favorites': 'Oblíbené',
    'cat.collapse': 'Sbalit vše',
    'cat.expand': 'Rozbalit vše',
    'btn.save': 'Uložte nastavení',
    'msg.saved': 'Nastavení uloženo!',
    'msg.copied': 'Zkopírováno!',
    'search.placeholder': 'Akce vyhledávání…',
    'search.results': 'Výsledky: {n}',
    'search.noresults': 'Žádné výsledky',
    'btn.basic': 'Základní zkratky',
    'btn.reset': 'Obnovte všechna nastavení',
    'btn.export': 'Export nastavení',
    'btn.import': 'Importovat nastavení',
    'settings.customization': 'Přizpůsobit',
    'settings.general': 'Generál',
    'settings.title': 'Nastavení',
    'setting.theme': 'téma',
    'setting.presets': 'Styl',
    'setting.accent': 'Barva přízvuku',
    'setting.wallpaper': 'Vlastní tapeta',
    'setting.style': 'Designový styl',
    'setting.text-size': 'Velikost textu',
    'setting.font': 'Písmo',
    'setting.language': 'Jazyk',
    'setting.key-style': 'Styl vázání na klíče',
    'setting.mod-style': 'Štítky modifikátoru OS',
    'setting.blur': 'Rozostření pozadí',
    'setting.compact': 'Kompaktní režim',
    'setting.animations': 'Animace',
    'animations.label': 'Snižte pohyb',
    'setting.custom-anthkeys': 'Vlastní zkratky',
    'setting.about': 'O aplikaci',
    'compact.label': 'Kompaktní displej',
    'custom.none': 'Zatím žádné vlastní zkratky',
    'custom.action-placeholder': 'Název akce',
    'custom.anthkey-placeholder': 'Zkratka (např. Ctrl+Shift+Z)',
    'translate.summary': '+ Přispějte překladem',
    'theme.light': 'Světlo',
    'theme.dark': 'Tmavý',
    'theme.device': 'Téma zařízení',
    'theme.ocean': 'oceán',
    'theme.forest': 'Les',
    'theme.sunset': 'Západ slunce',
    'theme.lavender': 'Levandule',
    'theme.midnight': 'Půlnoc',
    'theme.coral': 'Korál',
    'theme.mint': 'máta',
    'theme.sky': 'nebe',
    'theme.rose': 'Růže',
    'theme.amber': 'Jantar',
    'theme.slate': 'Břidlice',
    'theme.cherry': 'Třešeň',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Mlhovina',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Broskev',
    'theme.storm': 'Bouře',
    'theme.desert': 'Poušť',
    'theme.glade': 'Glade',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Soumrak',
    'theme.arctic': 'Arktický',
    'theme.meadow': 'Louka',
    'theme.volcano': 'Sopka',
    'theme.lagoon': 'Laguna',
    'theme.autumn': 'Podzim',
    'theme.blossom': 'Květ',
    'theme.canyon': 'Kaňon',
    'theme.frost': 'Mráz',
    'theme.galaxy': 'Galaxie',
    'style.m3': 'Materiál 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'Plazma KDE',
    'distro.cosmic': 'VESMÍRNÝ',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Text',
    'mod.symbol': 'Symboly',
    'blur.label': 'Rozostření pozadí překrytí',
    'lang.auto': 'Jazyk zařízení',
    'lang.note': 'Ne všechny překlady jsou kompletní — chybějící text se vrátí do angličtiny. Chcete-li přidat nebo zlepšit překlad, viz níže.',
    'wallpaper.choose': 'Vyberte obrázek',
    'wallpaper.drop': 'Sem vložte obrázek',
    'note.equals': '= Command',
    'note.win': '= klíč Windows',
    'note.super': '= Klávesa Windows/Command',
    'note.search': '= Spouštěcí klíč',
    'dict.toggle': '⌨ Legenda klíče',
    'tab.apps': 'Aplikace',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split Editor',
    'app.vscode-goto-def': 'Přejděte na Definici',
    'app.vscode-peek-def': 'Peek Definice',
    'app.vscode-rename': 'Přejmenovat symbol',
    'app.vscode-goto-line': 'Přejděte na Linku',
    'app.vscode-goto-symbol': 'Přejděte na Symbol v souboru',
    'app.vscode-find-files': 'Najít v Souborech',
    'app.vscode-quick-fix': 'Rychlá oprava',
    'app.vscode-go-back': 'Vraťte se zpět',
    'app.vscode-zen': 'Režim Zen',
    'app.vscode-open-recent': 'Otevřete Nedávný soubor',
    'app.vscode-trigger-suggest': 'Spouštěcí návrh',
    'app.figma-move': 'Nástroj pro přesun',
    'app.figma-rectangle': 'Obdélník',
    'app.figma-ellipse': 'Elipsa',
    'app.figma-text': 'Text',
    'app.figma-frame': 'Rám',
    'app.figma-zoom-fit': 'Přiblížit',
    'app.figma-group': 'Skupina',
    'app.figma-ungroup': 'Zrušit seskupení',
    'app.figma-toggle-ui': 'Přepnout uživatelské rozhraní',
    'app.figma-export': 'Exportovat',
    'app.figma-copy-props': 'Kopírovat vlastnosti',
    'app.figma-paste-props': 'Vložit vlastnosti',
    'app.ps-move': 'Nástroj pro přesun',
    'app.ps-marquee': 'Stan',
    'app.ps-lasso': 'Laso',
    'app.ps-brush': 'Kartáč',
    'app.ps-eraser': 'Guma',
    'app.ps-zoom': 'Nástroj Zoom',
    'app.ps-new-layer': 'Nová vrstva',
    'app.ps-merge-layers': 'Sloučit vrstvy',
    'app.ps-transform': 'Volná transformace',
    'app.ps-deselect': 'Zrušit výběr',
    'app.ps-fill': 'Vyplňte',
    'app.ps-levels': 'úrovně',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nová karta',
    'app.terminal-close-tab': 'Zavřít kartu',
    'app.terminal-next-tab': 'Další Tab',
    'app.terminal-prev-tab': 'Předchozí Tab',
    'app.terminal-search': 'Hledat',
    'app.terminal-clear': 'Jasný',
    'app.slack-quick-switcher': 'Rychlý přepínač',
    'app.slack-mark-read': 'Označit vše jako přečtené',
    'app.slack-sidebar': 'Přepnout postranní panel',
    'app.slack-next-unread': 'Další Nepřečteno',
    'app.slack-prev-unread': 'Předchozí Nepřečteno',
    'app.slack-thread': 'Otevřete vlákno',
    'app.slack-search': 'Hledat',
    'app.slack-files': 'Procházet soubory',
    'app.devtools-inspect': 'Zkontrolujte prvek',
    'app.devtools-console': 'Panel konzoly',
    'app.devtools-sources': 'Prohledat všechny soubory',
    'app.devtools-command': 'Nabídka příkazů',
    'app.devtools-device': 'Přepnout panel nástrojů zařízení',
    'app.devtools-drawer': 'Přepnout zásuvku',
    'app.devtools-screenshot': 'Zachytit snímek obrazovky',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Rychlý přepínač',
    'app.obsidian-back': 'Vraťte se zpět',
    'app.obsidian-forward': 'Jděte vpřed',
    'app.obsidian-search': 'Hledat aktuální soubor',
    'app.obsidian-command': 'Paleta příkazů',
    'app.obsidian-graph': 'Otevřete zobrazení grafu',
    'app.obsidian-new-note': 'Nová poznámka',
    'app.obsidian-preview': 'Přepnout náhled',
    'app.obsidian-pin': 'Pin Poznámka',
    'app.obsidian-tag-pane': 'Otevřete panel značek',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Hledat všude',
    'app.jb-goto-file': 'Přejděte na Soubor',
    'app.jb-recent-files': 'Nedávné soubory',
    'app.jb-nav-back': 'Přejít zpět',
    'app.jb-nav-forward': 'Přejít vpřed',
    'app.jb-refactor-rename': 'Přejmenovat',
    'app.jb-extract-method': 'Metoda extraktu',
    'app.jb-format-code': 'Přeformátovat kód',
    'app.jb-goto-implementation': 'Přejděte do části Implementace',
    'app.jb-find-usage': 'Najít použití',
    'app.jb-run': 'Spustit',
    'app.jb-debug': 'Ladit',
    'ctx.copy': 'Kopírovat zástupce',
    'ctx.copy-action': 'Akce kopírování + zkratka',
    'about.site': 'O webu',
    'about.site-desc': 'Anthkeys je prohledávatelná příručka klávesových zkratek pro Windows, macOS, Linux, ChromeOS a oblíbené aplikace. Funguje offline jako PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archivovat',
    'app.gmail-compose': 'Nová zpráva',
    'app.gmail-forward': 'Přeposlat',
    'app.gmail-inbox': 'Přejít do doručené pošty',
    'app.gmail-mark-read': 'Označit jako přečtené',
    'app.gmail-reply': 'Odpovědět',
    'app.gmail-reply-all': 'Odpovědět všem',
    'app.gmail-search': 'Hledat v poště',
    'app.yt-captions': 'Přepnout titulky',
    'app.yt-fullscreen': 'Celá obrazovka',
    'app.yt-mute': 'Ztlumit',
    'app.yt-play-pause': 'Přehrát / pozastavit',
    'app.yt-seek-back': 'Zpět o 10 sekund',
    'app.yt-seek-fwd': 'Vpřed o 10 sekund',
    'app.yt-vol-down': 'Snížit hlasitost',
    'app.yt-vol-up': 'Zvýšit hlasitost',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Stáhnout z Gist',
    'cloud.error': 'Chyba synchronizace',
    'cloud.gist-id': 'ID Gist',
    'cloud.gist-placeholder': 'Vložte ID Gist nebo URL',
    'cloud.saved': 'Nastavení cloudu uloženo!',
    'cloud.title': 'Cloudová synchronizace',
    'cloud.token': 'Token GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Nahrát do Gist',
    'cmp.btn': '⇄ Porovnat',
    'cmp.with': 's',
    'dict.head': 'Legenda kláves',
    'dict.key': 'Klávesa',
    'filter.menu': 'Filtry',
    'help.click-copy': 'Kliknutím na zkratku ji zkopírujete',
    'help.close': 'Zavřít',
    'help.compare': 'Porovnat zkratky s jinou platformou',
    'help.help': 'Zobrazit tuto nápovědu',
    'help.legend': 'Sbalit / rozbalit kategorie',
    'help.search': 'Zaměřit vyhledávání',
    'help.settings': 'Otevřít nastavení',
    'help.platform': 'Přepnout platformu',
    'help.theme': 'Světlý nebo tmavý režim',
    'help.legend-open': 'Otevřít legendu kláves',
    'help.expand': 'Rozbalit nebo sbalit všechny kategorie',
    'help.release': 'Zobrazit novinky',
    'help.navigate': 'Procházet výsledky',
    'help.copy': 'Kopírovat vybranou zkratku',
    'help.search-escape': 'Vymazat hledání a vrátit se',
    'help.expand-all-done': 'Všechny kategorie rozbaleny',
    'help.collapse-all-done': 'Všechny kategorie sbaleny',
    'help.title': 'Nápověda',
    'help.whatsnew': 'Otevřít Co je nového',
    'install.cta': 'Instalovat',
    'install.text': 'Nainstalujte si Anthkeys pro přístup offline',
    'page.title': 'Zkratky - Anthkeys',
    'quiz.choose': 'Co tato zkratka dělá?',
    'quiz.close': 'Zavřít',
    'quiz.correct': 'Správně!',
    'quiz.diff.easy': 'Snadné',
    'quiz.diff.hard': 'Těžké',
    'quiz.diff.medium': 'Střední',
    'quiz.done': 'Kvíz dokončen!',
    'quiz.streak': 'Série',
    'quiz.best': 'Nejlepší',
    'quiz.accuracy': 'Přesnost',
    'quiz.games': 'Hry',
    'quiz.highscore': 'Nejlepší: {0}',
    'quiz.next': 'Další',
    'quiz.no-data': 'Pro kvíz nejsou k dispozici žádné zkratky',
    'quiz.restart': 'Restartovat',
    'quiz.score': 'Skóre: {0}/{1}',
    'quiz.start': 'Spustit kvíz',
    'quiz.title': 'Kvíz zkratek',
    'quiz.type-action': 'Napište název akce:',
    'quiz.type-shortcut': 'Napište zkratku:',
    'quiz.wrong': 'Chyba!',
    'setting.tip': 'Denní tip',
    'settings.search': 'Hledat v nastavení…',
    'theme.auto': '⏰ Automaticky (podle času)',
    'tip.label': 'Tip',
    'wallpaper.remove': 'Odebrat tapetu',
    'offline.badge': 'Offline',
    'offline.toast': 'Jste offline \u2014 Anthkeys funguje z mezipaměti.',
    'net.label': 'Připojení',
    'net.online': 'Online',
    'net.wifi': 'Nastavení Wi-Fi',
    'net.toast': 'Otevřete nastavení Wi-Fi zařízení pro opětovné připojení.',
    'net.android': 'Android nedovoluje webům otevírat systémová nastavení. Otevřete nastavení Wi-Fi v aplikaci Nastavení zařízení.',
    'whatsnew.sub': 'Nedávné změny v Anthkeys',
    'whatsnew.title': 'Co je nového',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nová stránka',
    'app.notion-quick-find': 'Rychlé hledání',
    'app.notion-toggle-sidebar': 'Přepnout postranní panel',
    'app.notion-bold': 'Tučné',
    'app.notion-italic': 'Kurzíva',
    'app.notion-duplicate': 'Duplikovat',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nový problém',
    'app.linear-search': 'Hledat',
    'app.linear-command': 'Nabídka příkazů',
    'app.linear-inbox': 'Doručená pošta',
    'app.linear-active': 'Aktivní problémy',
    'app.linear-projects': 'Projekty',
    'cat.blender': 'Blender',
    'app.blender-add': 'Přidat objekt',
    'app.blender-move': 'Přesunout',
    'app.blender-rotate': 'Otočit',
    'app.blender-scale': 'Škálovat',
    'app.blender-extrude': 'Vysunout',
    'app.blender-edit-mode': 'Přepnout režim úprav',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importovat média',
    'app.resolve-save': 'Uložit projekt',
    'app.resolve-undo': 'Zpět',
    'app.resolve-redo': 'Znovu',
    'app.resolve-split': 'Rozdělit klip',
    'app.resolve-play': 'Přehrát / Pozastavit',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nový dokument',
    'app.krita-save': 'Uložit',
    'app.krita-brush': 'Štětec od ruky',
    'app.krita-eraser': 'Guma',
    'app.krita-fill': 'Vyplnit',
    'app.krita-mirror': 'Zrcadlové zobrazení',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Přehrát / Zastavit',
    'app.audacity-record': 'Nahrávat',
    'app.audacity-undo': 'Zpět',
    'app.audacity-redo': 'Znovu',
    'app.audacity-export': 'Exportovat zvuk',
    'app.audacity-select-all': 'Vybrat vše',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Rychlé přepnutí',
    'app.discord-search': 'Hledat',
    'app.discord-mark-read': 'Označit vše jako přečtené',
    'app.discord-settings': 'Uživatelská nastavení',
    'app.discord-pins': 'Připnuté zprávy',
    'app.discord-mute': 'Přepnout ztlumení',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nový e-mail',
    'app.outlook-send': 'Odeslat',
    'app.outlook-reply': 'Odpovědět',
    'app.outlook-forward': 'Přeposlat',
    'app.outlook-search': 'Hledat',
    'app.outlook-calendar': 'Přejít do kalendáře',
    'search.didyoumean': 'Mysleli jste na {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Sloučit dolů',
    'app.gimp-duplicate-layer': 'Duplikovat vrstvu',
    'app.gimp-quick-mask': 'Přepnout rychlou masku',
    'app.gimp-new-layer': 'Nová vrstva',
    'app.gimp-zoom-in': 'Přiblížit',
    'app.gimp-toggle-guides': 'Přepnout vodicí čáry',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Spustit / zastavit vysílání',
    'app.obs-start-record': 'Spustit / zastavit nahrávání',
    'app.obs-studio-mode': 'Studiový režim',
    'app.obs-mute': 'Přepnout ztlumení',
    'app.obs-fullscreen': 'Projektor přes celou obrazovku',
    'app.obs-screenshot': 'Pořídit snímek obrazovky',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Spustit od začátku',
    'app.ppt-from-current': 'Spustit od aktuálního snímku',
    'app.ppt-new-slide': 'Nový snímek',
    'app.ppt-duplicate-slide': 'Duplikovat snímek',
    'app.ppt-group': 'Seskupit',
    'app.ppt-ungroup': 'Zrušit seskupení',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Automatický součet',
    'app.xls-fill-down': 'Vyplnit dolů',
    'app.xls-table': 'Vložit tabulku',
    'app.xls-goto': 'Přejít na buňku',
    'app.xls-new-sheet': 'Vložit nový list',
    'app.xls-filter': 'Přepnout filtr',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Vložit komentář',
    'app.gdocs-footnote': 'Vložit poznámku pod čarou',
    'app.gdocs-link': 'Vložit odkaz',
    'app.gdocs-wordcount': 'Počet slov',
    'app.gdocs-copy-format': 'Kopírovat formátování',
    'app.gdocs-paste-format': 'Vložit formátování',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formátovat jako měnu',
    'app.gsheets-percent': 'Formátovat jako procenta',
    'app.gsheets-link': 'Vložit odkaz',
    'app.gsheets-filter': 'Přepnout filtr',
    'app.gsheets-explore': 'Prozkoumat',
    'app.gsheets-fill-down': 'Vyplnit dolů',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Nástroj pro výběr',
    'app.pr-razor': 'Nástroj žiletka',
    'app.pr-cut': 'Střih v místě přehrávací hlavy',
    'app.pr-sequence': 'Nová sekvence',
    'app.pr-match-frame': 'Přiřadit snímek',
    'app.pr-render': 'Vyrenderovat od začátku do konce',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nová kompozice',
    'app.ae-ram-preview': 'Náhled RAM',
    'app.ae-split': 'Rozdělit vrstvu',
    'app.ae-precompose': 'Předkomponovat',
    'app.ae-grid': 'Přepnout mřížku',
    'app.ae-purge': 'Vyčistit veškerou paměť',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Najít akci',
    'app.as-run': 'Spustit',
    'app.as-debug': 'Ladit',
    'app.as-generate': 'Generovat kód',
    'app.as-reformat': 'Přeformátovat kód',
    'app.as-rename': 'Přejmenovat',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Paleta příkazů',
    'app.sub-goto-anything': 'Přejít kamkoli',
    'app.sub-select-occurrence': 'Vybrat další výskyt',
    'app.sub-toggle-sidebar': 'Přepnout postranní panel',
    'app.sub-split-panes': 'Rozdělení: 2 sloupce',
    'app.sub-find-files': 'Hledat v souborech',
    'custom-apps.title': 'Vlastní aplikace',
    'custom-apps.none': 'Zatím žádné vlastní aplikace',
    'custom-apps.name-placeholder': 'Název aplikace (např. ChatGPT)',
    'custom-apps.add-app': 'Přidat aplikaci',
    'custom-apps.add-shortcut': 'Přidat zkratku',
    'custom-apps.delete-app': 'Smazat aplikaci',
    'search.everywhere': 'Hledat ve všech platformách najednou',
};;

i18n.da = {
    'linux.no-default': 'Ingen standardgenvej',
    'setting.notifications': 'Notifikationer',
    'notify.label': 'Send mig notifikationer',
    'notify.state.default': 'Tænd kontakten og tillad notifikationer i browserens prompt.',
    'notify.state.granted': 'Tændt. Anthkeys kan sende dig notifikationer.',
    'notify.state.denied': 'Blokeret. Tillad notifikationer for dette websted i browserens indstillinger.',
    'notify.state.unsupported': 'Denne browser kan ikke vise notifikationer.',
    'notify.state.off': 'Tilladt, men slået fra.',
    'notify.test': 'Send en testnotifikation',
    'notify.checkNow': 'Tjek for opdateringer nu',
    'notify.check.upToDate': 'Du har den nyeste version.',
    'notify.check.newer': 'v{ver} er klar. Åbn Anthkeys for at opdatere.',
    'notify.check.working': 'Kontrollerer…',
    'notify.check.failed': 'Kunne ikke tjekke lige nu. Prøv igen senere.',
    'notify.test.title': 'Testnotifikation',
    'notify.test.body': 'Notifikationer virker.',
    'notify.rooms': 'Notifikationer fra live-rum',
    'notify.rooms-note': 'Giv mig besked, når en enhed kommer ind i dit rum eller forlader det, ringer, har lavt batteri eller sender dig en note.',
    'notify.room.join.title': 'Enhed tilsluttet',
    'notify.room.join.body': '{0} sluttede til dit rum',
    'notify.room.ring.title': 'Ringning',
    'notify.room.ring.body': '{0} leder efter dig',
    'notify.room.leave.title': 'Enhed forlod',
    'notify.room.leave.body': '{0} forlod dit rum',
    'notify.room.batt.title': 'Lavt batteri',
    'notify.room.batt.body': '{0} er på {1} %',
    'notify.room.note.title': 'Note i rummet',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifikator',
    'title': 'Genveje',
    'subtitle': 'Fælles genveje til hver platform',
    'cat.editing': 'Redigering',
    'cat.navigation': 'Navigation',
    'cat.system': 'System',
    'cat.browser': 'Browser',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Desktop',
    'cat.screenshots': 'Skærmbilleder',
    'cat.window': 'Vindue',
    'cat.power-user': 'Power User',
    'cat.advanced': 'Fremskreden',
    'cat.code-editor': 'Kode Editor',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Handling',
    'th.anthkey': 'Genvej',
    'action.copy': 'Kopi',
    'action.cut': 'Skære',
    'action.paste': 'Indsæt',
    'action.select-all': 'Vælg alle',
    'action.undo': 'Fortryd',
    'action.redo': 'Gentag',
    'action.save': 'Spare',
    'action.find': 'Finde',
    'action.new-tab': 'Ny fane',
    'action.close-tab': 'Luk fanen',
    'action.switch-window': 'Skift vindue',
    'action.lock-screen': 'Lås skærm',
    'action.screenshot': 'Skærmbillede',
    'action.open-terminal': 'Åbn Terminal',
    'action.close-window': 'Luk vinduet',
    'action.show-file-manager': 'Vis filhåndtering',
    'action.switch-workspace': 'Skift arbejdsområde',
    'action.show-desktop': 'Vis skrivebord',
    'action.app-menu': 'App menu',
    'action.switch-app': 'Skift app',
    'action.spotlight-search': 'Spotlight-søgning',
    'action.quit-app': 'Afslut app',
    'action.force-quit': 'Tving til at afslutte',
    'action.hide-app': 'Skjul app',
    'action.mission-control': 'Missionskontrol',
    'action.minimize': 'Minimer',
    'action.task-view': 'Opgavevisning',
    'action.file-explorer': 'Fil Explorer',
    'action.settings': 'Indstillinger',
    'action.minimize-all': 'Minimer alle',
    'action.toggle-floating': 'Slå Flydende',
    'action.toggle-fullscreen': 'Skift fuldskærm',
    'action.app-launcher': 'Applikationsstarter',
    'action.open-file-manager': 'Åbn Filhåndtering',
    'action.overview': 'Oversigt',
    'action.caps-lock-toggle': 'Caps Lock til/fra',
    'action.open-files': 'Åbn filer',
    'action.run': 'Løbe',
    'action.open-launcher': 'Åbn Launcher',
    'action.emoji-picker': 'Emoji-vælger',
    'action.notifications': 'Meddelelser',
    'action.clipboard-history': 'Udklipsholder historie',
    'action.screenshot-area': 'Skærmbillede område',
    'action.character-picker': 'Karaktervælger',
    'action.screenshot-window': 'Skærmbillede vindue',
    'action.dictionary': 'Ordbogsopslag',
    'action.downloads': 'Downloads mappe',
    'action.empty-trash': 'Tøm papirkurven',
    'action.virtual-desktop-new': 'Nyt virtuelt skrivebord',
    'action.virtual-desktop-switch': 'Skift virtuelt skrivebord',
    'action.virtual-desktop-close': 'Luk Virtual Desktop',
    'action.quick-link-menu': 'Quick Link-menu',
    'action.project-pane': 'Projektrude',
    'action.show-files': 'Vis filer',
    'action.switch-user': 'Skift bruger',
    'action.record-screen': 'Optag skærm',
    'action.status-area': 'Statusområde',
    'action.browser-bookmarks': 'Bogmærkeadministrator',
    'action.browser-history': 'Historie',
    'action.browser-devtools': 'DevTools',
    'action.browser-zoom-in': 'Zoom ind',
    'action.browser-zoom-out': 'Zoom ud',
    'action.browser-zoom-reset': 'Zoom nulstil',
    'action.browser-fullscreen': 'Fuldskærm',
    'action.browser-downloads': 'Downloads',
    'action.terminal-new-window': 'Nyt terminalvindue',
    'action.terminal-clear': 'Ryd terminal',
    'action.terminal-search': 'Terminalsøgning',
    'action.terminal-font-zoom': 'Terminal skrifttype Zoom',
    'action.text-word-left': 'Ord tilbage',
    'action.text-word-right': 'Ordet rigtigt',
    'action.text-line-start': 'Linje start',
    'action.text-line-end': 'Linjeslut',
    'action.text-delete-word': 'Slet Word',
    'action.paste-plain': 'Indsæt almindelig tekst',
    'action.duplicate': 'Duplikere',
    'action.reopen-tab': 'Åbn lukket fane igen',
    'action.next-tab': 'Næste faneblad',
    'action.prev-tab': 'Forrige faneblad',
    'action.browser-incognito': 'Nyt inkognitovindue',
    'action.browser-clear-history': 'Ryd seneste historie',
    'action.browser-address-bar': 'Fokus adresselinje',
    'action.editor-quick-open': 'Hurtig åbning',
    'action.editor-command-palette': 'Kommandopalet',
    'action.editor-sidebar': 'Skift sidebjælke',
    'action.editor-terminal-toggle': 'Skift terminalpanel',
    'action.editor-multicursor': 'Multi-markør',
    'action.editor-line-comment': 'Skift linjekommentar',
    'action.editor-format': 'Formater dokument',
    'action.dictation': 'Diktat',
    'action.screen-recording': 'Skærmoptagelse',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Game Bar',
    'action.browser-new-window': 'Nyt browservindue',
    'action.browser-save-page': 'Gem side som',
    'btn.advanced': 'Avancerede genveje',
    'cat.all': 'Alle',
    'cat.favorites': 'Favoritter',
    'cat.collapse': 'Skjul alle sammen',
    'cat.expand': 'Udvid alle',
    'btn.save': 'Spare',
    'msg.saved': 'Indstillinger gemt!',
    'msg.copied': 'Kopieret!',
    'search.placeholder': 'Søg…',
    'search.results': 'Resultater: {n}',
    'search.noresults': 'Ingen resultater',
    'btn.basic': 'Grundlæggende genveje',
    'btn.reset': 'Nulstil alle',
    'btn.export': 'Eksportere',
    'btn.import': 'Importere',
    'settings.customization': 'Tilpas',
    'settings.general': 'General',
    'setting.theme': 'Tema',
    'settings.title': 'Indstillinger',
    'setting.presets': 'Stil',
    'setting.accent': 'Accent farve',
    'setting.wallpaper': 'Brugerdefineret tapet',
    'setting.style': 'Design stil',
    'setting.text-size': 'Tekststørrelse',
    'setting.font': 'Skrifttype',
    'setting.language': 'Sprog',
    'setting.key-style': 'Nøglebindingsstil',
    'setting.mod-style': 'OS-modifikatoretiketter',
    'setting.blur': 'Sløring af baggrund',
    'setting.compact': 'Kompakt tilstand',
    'setting.animations': 'Animationer',
    'animations.label': 'Reducer bevægelse',
    'setting.custom-anthkeys': 'Brugerdefinerede genveje',
    'setting.about': 'Om',
    'compact.label': 'Kompakt display',
    'custom.none': 'Ingen brugerdefinerede genveje endnu',
    'custom.action-placeholder': 'Handlingsnavn',
    'custom.anthkey-placeholder': 'Genvej (f.eks. Ctrl+Shift+Z)',
    'translate.summary': '+ Bidrag med en oversættelse',
    'theme.light': 'Lys',
    'theme.dark': 'Mørk',
    'theme.device': 'Enhedstema',
    'theme.ocean': 'Ocean',
    'theme.forest': 'Skov',
    'theme.sunset': 'Solnedgang',
    'theme.lavender': 'Lavendel',
    'theme.midnight': 'Midnat',
    'theme.coral': 'Koral',
    'theme.mint': 'Mynte',
    'theme.sky': 'Himmel',
    'theme.rose': 'Rose',
    'theme.amber': 'Rav',
    'theme.slate': 'Skifer',
    'theme.cherry': 'Kirsebær',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Tåge',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Fersken',
    'theme.storm': 'Storm',
    'theme.desert': 'Ørken',
    'theme.glade': 'Glade',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Tusmørke',
    'theme.arctic': 'Arktis',
    'theme.meadow': 'Eng',
    'theme.volcano': 'Vulkan',
    'theme.lagoon': 'Lagune',
    'theme.autumn': 'Efterår',
    'theme.blossom': 'Blomst',
    'theme.canyon': 'Canyon',
    'theme.frost': 'Frost',
    'theme.galaxy': 'Galaxy',
    'style.m3': 'Materiale 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE Plasma',
    'distro.cosmic': 'KOSMISK',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Tekst',
    'mod.symbol': 'Symboler',
    'blur.label': 'Slør overlejringsbaggrund',
    'lang.auto': 'Enhedens sprog',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Vælg billede',
    'wallpaper.drop': 'Smid et billede her',
    'note.equals': '= Kommando',
    'note.win': '= Windows-tast',
    'note.super': '= Windows/Kommando-tast',
    'note.search': '= Launcher-tast',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Apps',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split Editor',
    'app.vscode-goto-def': 'Gå til definition',
    'app.vscode-peek-def': 'Peek definition',
    'app.vscode-rename': 'Omdøb symbol',
    'app.vscode-goto-line': 'Gå til Line',
    'app.vscode-goto-symbol': 'Gå til Symbol i fil',
    'app.vscode-find-files': 'Find i filer',
    'app.vscode-quick-fix': 'Hurtig rettelse',
    'app.vscode-go-back': 'Gå tilbage',
    'app.vscode-zen': 'Zen-tilstand',
    'app.vscode-open-recent': 'Åbn Seneste fil',
    'app.vscode-trigger-suggest': 'Triggerforslag',
    'app.figma-move': 'Flyt værktøj',
    'app.figma-rectangle': 'Rektangel',
    'app.figma-ellipse': 'Ellipse',
    'app.figma-text': 'Tekst',
    'app.figma-frame': 'Ramme',
    'app.figma-zoom-fit': 'Zoom for at passe',
    'app.figma-group': 'Gruppe',
    'app.figma-ungroup': 'Ophæv grupperingen',
    'app.figma-toggle-ui': 'Skift UI',
    'app.figma-export': 'Eksportere',
    'app.figma-copy-props': 'Kopier egenskaber',
    'app.figma-paste-props': 'Indsæt egenskaber',
    'app.ps-move': 'Flyt værktøj',
    'app.ps-marquee': 'Marquee',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Børste',
    'app.ps-eraser': 'Viskelæder',
    'app.ps-zoom': 'Zoomværktøj',
    'app.ps-new-layer': 'Nyt lag',
    'app.ps-merge-layers': 'Flet lag',
    'app.ps-transform': 'Gratis transformation',
    'app.ps-deselect': 'Fravælg',
    'app.ps-fill': 'Fylde',
    'app.ps-levels': 'Niveauer',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Ny fane',
    'app.terminal-close-tab': 'Luk fanen',
    'app.terminal-next-tab': 'Næste faneblad',
    'app.terminal-prev-tab': 'Forrige faneblad',
    'app.terminal-search': 'Søge',
    'app.terminal-clear': 'Klar',
    'app.slack-quick-switcher': 'Hurtig omskifter',
    'app.slack-mark-read': 'Marker alt som læst',
    'app.slack-sidebar': 'Skift sidebjælke',
    'app.slack-next-unread': 'Næste ulæst',
    'app.slack-prev-unread': 'Tidligere ulæst',
    'app.slack-thread': 'Åbn tråden',
    'app.slack-search': 'Søge',
    'app.slack-files': 'Gennemse filer',
    'app.devtools-inspect': 'Inspicer element',
    'app.devtools-console': 'Konsolpanel',
    'app.devtools-sources': 'Søg i alle filer',
    'app.devtools-command': 'Kommandomenu',
    'app.devtools-device': 'Skift enhedsværktøjslinje',
    'app.devtools-drawer': 'Skift skuffe',
    'app.devtools-screenshot': 'Tag skærmbillede',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Hurtig omskifter',
    'app.obsidian-back': 'Gå tilbage',
    'app.obsidian-forward': 'Gå fremad',
    'app.obsidian-search': 'Søg aktuel fil',
    'app.obsidian-command': 'Kommandopalet',
    'app.obsidian-graph': 'Åbn grafvisning',
    'app.obsidian-new-note': 'Ny note',
    'app.obsidian-preview': 'Slå forhåndsvisning til/fra',
    'app.obsidian-pin': 'Pin note',
    'app.obsidian-tag-pane': 'Åbn Tag Rude',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Søg overalt',
    'app.jb-goto-file': 'Gå til Fil',
    'app.jb-recent-files': 'Seneste filer',
    'app.jb-nav-back': 'Naviger tilbage',
    'app.jb-nav-forward': 'Naviger frem',
    'app.jb-refactor-rename': 'Omdøb',
    'app.jb-extract-method': 'Udtræk metode',
    'app.jb-format-code': 'Omformater kode',
    'app.jb-goto-implementation': 'Gå til Implementering',
    'app.jb-find-usage': 'Find anvendelser',
    'app.jb-run': 'Løbe',
    'app.jb-debug': 'Debug',
    'ctx.copy': 'Kopier genvej',
    'ctx.copy-action': 'Kopiér handling + genvej',
    'about.site': 'Om hjemmesiden',
    'about.site-desc': 'Anthkeys er en søgbar reference over tastaturgenveje til Windows, macOS, Linux, ChromeOS og populære apps. Det fungerer offline som en PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Arkiver',
    'app.gmail-compose': 'Ny besked',
    'app.gmail-forward': 'Videresend',
    'app.gmail-inbox': 'Gå til indbakken',
    'app.gmail-mark-read': 'Marker som læst',
    'app.gmail-reply': 'Svar',
    'app.gmail-reply-all': 'Svar alle',
    'app.gmail-search': 'Søg i mail',
    'app.yt-captions': 'Slå undertekster til/fra',
    'app.yt-fullscreen': 'Fuld skærm',
    'app.yt-mute': 'Slå lyd fra',
    'app.yt-play-pause': 'Afspil / pause',
    'app.yt-seek-back': 'Spring 10 sekunder tilbage',
    'app.yt-seek-fwd': 'Spring 10 sekunder frem',
    'app.yt-vol-down': 'Skru ned for lyden',
    'app.yt-vol-up': 'Skru op for lyden',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Download fra Gist',
    'cloud.error': 'Synkroniseringsfejl',
    'cloud.gist-id': 'Gist-ID',
    'cloud.gist-placeholder': 'Indsæt Gist-ID eller URL',
    'cloud.saved': 'Cloudindstillinger gemt!',
    'cloud.title': 'Cloud-synkronisering',
    'cloud.token': 'GitHub-token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Upload til Gist',
    'cmp.btn': '⇄ Sammenlign',
    'cmp.with': 'med',
    'dict.head': 'Tastforklaring',
    'dict.key': 'Tast',
    'filter.menu': 'Filtre',
    'help.click-copy': 'Klik på en genvej for at kopiere den',
    'help.close': 'Luk',
    'help.compare': 'Sammenlign genveje med en anden platform',
    'help.help': 'Vis denne hjælp',
    'help.legend': 'Fold kategorier sammen / ud',
    'help.search': 'Fokuser søgning',
    'help.settings': 'Åbn indstillinger',
    'help.platform': 'Skift platform',
    'help.theme': 'Lyst eller mørkt tilstand',
    'help.legend-open': 'Åbn tastelegende',
    'help.expand': 'Udvid eller samlæg alle kategorier',
    'help.release': 'Se hvad der er nyt',
    'help.navigate': 'Bevæg dig gennem resultaterne',
    'help.copy': 'Kopiér den markerede genvej',
    'help.search-escape': 'Ryd søgningen og gå tilbage',
    'help.expand-all-done': 'Alle kategorier udvidet',
    'help.collapse-all-done': 'Alle kategorier sammenlagt',
    'help.title': 'Hjælp',
    'help.whatsnew': 'Åbn Hvad er nyt',
    'install.cta': 'Installér',
    'install.text': 'Installér Anthkeys til brug offline',
    'page.title': 'Genveje - Anthkeys',
    'quiz.choose': 'Hvad laver denne genvej?',
    'quiz.close': 'Luk',
    'quiz.correct': 'Korrekt!',
    'quiz.diff.easy': 'Let',
    'quiz.diff.hard': 'Svær',
    'quiz.diff.medium': 'Medium',
    'quiz.done': 'Quizzen er færdig!',
    'quiz.streak': 'Række',
    'quiz.best': 'Bedste',
    'quiz.accuracy': 'Nøjagtighed',
    'quiz.games': 'Spil',
    'quiz.highscore': 'Bedste: {0}',
    'quiz.next': 'Næste',
    'quiz.no-data': 'Ingen genveje tilgængelige til quizzen',
    'quiz.restart': 'Genstart',
    'quiz.score': 'Score: {0}/{1}',
    'quiz.start': 'Start quiz',
    'quiz.title': 'Genvejsquiz',
    'quiz.type-action': 'Skriv navnet på handlingen:',
    'quiz.type-shortcut': 'Skriv genvejen:',
    'quiz.wrong': 'Forkert!',
    'setting.tip': 'Dagligt tip',
    'settings.search': 'Søg i indstillinger…',
    'theme.auto': '⏰ Automatisk (tid)',
    'tip.label': 'Tip',
    'wallpaper.remove': 'Fjern baggrundsbillede',
    'offline.badge': 'Offline',
    'offline.toast': 'Du er offline \u2014 Anthkeys fungerer fra cachen.',
    'net.label': 'Forbindelse',
    'net.online': 'Online',
    'net.wifi': 'Wi-Fi-indstillinger',
    'net.toast': 'Åbn enhedens Wi-Fi-indstillinger for at oprette forbindelse igen.',
    'net.android': 'Android tillader ikke websteder at åbne systemindstillinger. Åbn Wi-Fi-indstillingerne i enhedens Indstillinger-app.',
    'whatsnew.sub': 'Nylige ændringer i Anthkeys',
    'whatsnew.title': 'Hvad er nyt',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Ny side',
    'app.notion-quick-find': 'Hurtig søgning',
    'app.notion-toggle-sidebar': 'Vis/skjul sidepanel',
    'app.notion-bold': 'Fed',
    'app.notion-italic': 'Kursiv',
    'app.notion-duplicate': 'Dupliker',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Ny sag',
    'app.linear-search': 'Søg',
    'app.linear-command': 'Kommandomenu',
    'app.linear-inbox': 'Indbakke',
    'app.linear-active': 'Aktive sager',
    'app.linear-projects': 'Projekter',
    'cat.blender': 'Blender',
    'app.blender-add': 'Tilføj objekt',
    'app.blender-move': 'Flyt',
    'app.blender-rotate': 'Roter',
    'app.blender-scale': 'Skalér',
    'app.blender-extrude': 'Ekstrudér',
    'app.blender-edit-mode': 'Skift redigeringstilstand',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importér medier',
    'app.resolve-save': 'Gem projekt',
    'app.resolve-undo': 'Fortryd',
    'app.resolve-redo': 'Gentag',
    'app.resolve-split': 'Opdel klip',
    'app.resolve-play': 'Afspil / Pause',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nyt dokument',
    'app.krita-save': 'Gem',
    'app.krita-brush': 'Frihåndspensel',
    'app.krita-eraser': 'Viskelæder',
    'app.krita-fill': 'Udfyld',
    'app.krita-mirror': 'Spejlvend visning',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Afspil / Stop',
    'app.audacity-record': 'Optag',
    'app.audacity-undo': 'Fortryd',
    'app.audacity-redo': 'Gentag',
    'app.audacity-export': 'Eksportér lyd',
    'app.audacity-select-all': 'Vælg alle',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Hurtigskifter',
    'app.discord-search': 'Søg',
    'app.discord-mark-read': 'Markér alle som læst',
    'app.discord-settings': 'Brugerindstillinger',
    'app.discord-pins': 'Fastgjorte beskeder',
    'app.discord-mute': 'Slå lyd fra/til',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Ny e-mail',
    'app.outlook-send': 'Send',
    'app.outlook-reply': 'Svar',
    'app.outlook-forward': 'Videresend',
    'app.outlook-search': 'Søg',
    'app.outlook-calendar': 'Gå til kalender',
    'search.didyoumean': 'Mente du {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Flet nedad',
    'app.gimp-duplicate-layer': 'Dupliker lag',
    'app.gimp-quick-mask': 'Skift hurtigmasker',
    'app.gimp-new-layer': 'Nyt lag',
    'app.gimp-zoom-in': 'Zoom ind',
    'app.gimp-toggle-guides': 'Vis/skjul hjælpelinjer',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Start / stop stream',
    'app.obs-start-record': 'Start / stop optagelse',
    'app.obs-studio-mode': 'Studietilstand',
    'app.obs-mute': 'Slå lyd fra/til',
    'app.obs-fullscreen': 'Fuldskærmsprojektor',
    'app.obs-screenshot': 'Tag skærmbillede',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Start fra begyndelsen',
    'app.ppt-from-current': 'Start fra aktuelle slide',
    'app.ppt-new-slide': 'Ny slide',
    'app.ppt-duplicate-slide': 'Dupliker slide',
    'app.ppt-group': 'Grupper',
    'app.ppt-ungroup': 'Opdel gruppe',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosum',
    'app.xls-fill-down': 'Udfyld nedad',
    'app.xls-table': 'Indsæt tabel',
    'app.xls-goto': 'Gå til celle',
    'app.xls-new-sheet': 'Indsæt nyt ark',
    'app.xls-filter': 'Slå filter til/fra',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Indsæt kommentar',
    'app.gdocs-footnote': 'Indsæt fodnote',
    'app.gdocs-link': 'Indsæt link',
    'app.gdocs-wordcount': 'Ordoptælling',
    'app.gdocs-copy-format': 'Kopiér formatering',
    'app.gdocs-paste-format': 'Indsæt formatering',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formatér som valuta',
    'app.gsheets-percent': 'Formatér som procent',
    'app.gsheets-link': 'Indsæt link',
    'app.gsheets-filter': 'Slå filter til/fra',
    'app.gsheets-explore': 'Udforsk',
    'app.gsheets-fill-down': 'Udfyld nedad',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Markeringsværktøj',
    'app.pr-razor': 'Barberblad-værktøj',
    'app.pr-cut': 'Klip ved afspilningshoved',
    'app.pr-sequence': 'Ny sekvens',
    'app.pr-match-frame': 'Match frame',
    'app.pr-render': 'Render fra in til out',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Ny komposition',
    'app.ae-ram-preview': 'RAM-eksempel',
    'app.ae-split': 'Opdel lag',
    'app.ae-precompose': 'Prækomponér',
    'app.ae-grid': 'Vis/skjul gitter',
    'app.ae-purge': 'Ryd al hukommelse',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Find handling',
    'app.as-run': 'Kør',
    'app.as-debug': 'Fejlsøg',
    'app.as-generate': 'Generér kode',
    'app.as-reformat': 'Omformater kode',
    'app.as-rename': 'Omdøb',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Kommandopalet',
    'app.sub-goto-anything': 'Gå til hvad som helst',
    'app.sub-select-occurrence': 'Vælg næste forekomst',
    'app.sub-toggle-sidebar': 'Vis/skjul sidepanel',
    'app.sub-split-panes': 'Opdel: 2 kolonner',
    'app.sub-find-files': 'Søg i filer',
    'custom-apps.title': 'Brugerdefinerede apps',
    'custom-apps.none': 'Ingen brugerdefinerede apps endnu',
    'custom-apps.name-placeholder': 'App-navn (fx ChatGPT)',
    'custom-apps.add-app': 'Tilføj app',
    'custom-apps.add-shortcut': 'Tilføj genvej',
    'custom-apps.delete-app': 'Slet app',
    'search.everywhere': 'Søg på alle platforme på én gang',
};;

i18n.de = {
    'linux.no-default': 'Keine Standardtaste',
    'setting.notifications': 'Benachrichtigungen',
    'notify.label': 'Benachrichtigungen senden',
    'notify.state.default': 'Schalte den Regler ein und erlaube Benachrichtigungen in der Browserabfrage.',
    'notify.state.granted': 'Ein. Anthkeys kann dir Benachrichtigungen senden.',
    'notify.state.denied': 'Blockiert. Erlaube Benachrichtigungen für diese Seite in den Browsereinstellungen.',
    'notify.state.unsupported': 'Dieser Browser kann keine Benachrichtigungen anzeigen.',
    'notify.state.off': 'Erlaubt, aber ausgeschaltet.',
    'notify.test': 'Testbenachrichtigung senden',
    'notify.checkNow': 'Jetzt nach Updates suchen',
    'notify.check.upToDate': 'Du hast die neueste Version.',
    'notify.check.newer': 'v{ver} ist bereit. Öffne Anthkeys zum Aktualisieren.',
    'notify.check.working': 'Wird geprüft…',
    'notify.check.failed': 'Die Suche war gerade nicht möglich. Später erneut versuchen.',
    'notify.test.title': 'Testbenachrichtigung',
    'notify.test.body': 'Benachrichtigungen funktionieren.',
    'notify.rooms': 'Live-Raum-Hinweise',
    'notify.rooms-note': 'Benachrichtige mich, wenn ein Gerät deinem Raum beitritt oder ihn verlässt, klingelt, einen niedrigen Akkustand hat oder mir eine Notiz schickt.',
    'notify.room.join.title': 'Gerät beigetreten',
    'notify.room.join.body': '{0} ist deinem Raum beigetreten',
    'notify.room.ring.title': 'Klingeln',
    'notify.room.ring.body': '{0} sucht dich',
    'notify.room.leave.title': 'Gerät hat den Raum verlassen',
    'notify.room.leave.body': '{0} hat deinen Raum verlassen',
    'notify.room.batt.title': 'Akku fast leer',
    'notify.room.batt.body': '{0} hat noch {1} %',
    'notify.room.note.title': 'Notiz im Raum',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifikator',
    'title': 'Kurzbefehle',
    'subtitle': 'Häufige Tastenkürzel für jede Plattform',
    'cat.editing': 'Bearbeiten',
    'cat.navigation': 'Navigation',
    'cat.system': 'System',
    'cat.browser': 'Browser',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Desktop',
    'cat.screenshots': 'Bildschirmfotos',
    'cat.window': 'Fenster',
    'cat.power-user': 'Power-User',
    'cat.advanced': 'Erweitert',
    'cat.code-editor': 'Code-Editor',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Aktion',
    'th.anthkey': 'Kürzel',
    'action.copy': 'Kopieren',
    'action.cut': 'Ausschneiden',
    'action.paste': 'Einfügen',
    'action.select-all': 'Alles auswählen',
    'action.undo': 'Rückgängig',
    'action.redo': 'Wiederholen',
    'action.save': 'Speichern',
    'action.find': 'Suchen',
    'action.new-tab': 'Neuer Tab',
    'action.close-tab': 'Tab schließen',
    'action.switch-window': 'Fenster wechseln',
    'action.lock-screen': 'Bildschirm sperren',
    'action.screenshot': 'Bildschirmfoto',
    'action.open-terminal': 'Terminal öffnen',
    'action.close-window': 'Fenster schließen',
    'action.show-file-manager': 'Dateimanager anzeigen',
    'action.switch-workspace': 'Arbeitsbereich wechseln',
    'action.show-desktop': 'Desktop anzeigen',
    'action.app-menu': 'App-Menü',
    'action.switch-app': 'App wechseln',
    'action.spotlight-search': 'Spotlight-Suche',
    'action.quit-app': 'App beenden',
    'action.force-quit': 'Sofort beenden',
    'action.hide-app': 'App ausblenden',
    'action.mission-control': 'Missionskontrolle',
    'action.minimize': 'Minimieren',
    'action.task-view': 'Aufgabenansicht',
    'action.file-explorer': 'Datei-Explorer',
    'action.settings': 'Einstellungen',
    'action.minimize-all': 'Alle minimieren',
    'action.toggle-floating': 'Schweben umschalten',
    'action.toggle-fullscreen': 'Vollbild umschalten',
    'action.app-launcher': 'Anwendungsstarter',
    'action.open-file-manager': 'Dateimanager öffnen',
    'action.overview': 'Übersicht',
    'action.caps-lock-toggle': 'Feststelltaste umschalten',
    'action.open-files': 'Dateien öffnen',
    'action.run': 'Ausführen',
    'action.open-launcher': 'Starter öffnen',
    'action.emoji-picker': 'Emoji-Auswahl',
    'action.notifications': 'Benachrichtigungen',
    'action.clipboard-history': 'Zwischenablage-Verlauf',
    'action.screenshot-area': 'Bildschirmfoto Bereich',
    'action.character-picker': 'Zeichenauswahl',
    'action.screenshot-window': 'Fenster fotografieren',
    'action.dictionary': 'Wörterbuch',
    'action.downloads': 'Downloads-Ordner',
    'action.empty-trash': 'Papierkorb leeren',
    'action.virtual-desktop-new': 'Neuer virtueller Desktop',
    'action.virtual-desktop-switch': 'Virtuellen Desktop wechseln',
    'action.virtual-desktop-close': 'Virtuellen Desktop schließen',
    'action.quick-link-menu': 'Schnellzugriffsmenü',
    'action.project-pane': 'Projizieren',
    'action.show-files': 'Dateien anzeigen',
    'action.switch-user': 'Benutzer wechseln',
    'action.record-screen': 'Bildschirm aufnehmen',
    'action.status-area': 'Statusbereich',
    'action.browser-bookmarks': 'Lesezeichenverwaltung',
    'action.browser-history': 'Verlauf',
    'action.browser-devtools': 'Entwicklertools',
    'action.browser-zoom-in': 'Vergrößern',
    'action.browser-zoom-out': 'Verkleinern',
    'action.browser-zoom-reset': 'Zoom zurücksetzen',
    'action.browser-fullscreen': 'Vollbild',
    'action.browser-downloads': 'Downloads',
    'action.terminal-new-window': 'Neues Terminal-Fenster',
    'action.terminal-clear': 'Terminal löschen',
    'action.terminal-search': 'Im Terminal suchen',
    'action.terminal-font-zoom': 'Schriftzoom',
    'action.text-word-left': 'Wort links',
    'action.text-word-right': 'Wort rechts',
    'action.text-line-start': 'Zeilenanfang',
    'action.text-line-end': 'Zeilenende',
    'action.text-delete-word': 'Wort löschen',
    'action.paste-plain': 'Einfachen Text einfügen',
    'action.duplicate': 'Duplikat',
    'action.reopen-tab': 'Geschlossenen Tab erneut öffnen',
    'action.next-tab': 'Nächste Registerkarte',
    'action.prev-tab': 'Vorheriger Tab',
    'action.browser-incognito': 'Neues Inkognito-Fenster',
    'action.browser-clear-history': 'Löschen Sie den aktuellen Verlauf',
    'action.browser-address-bar': 'Fokus-Adressleiste',
    'action.editor-quick-open': 'Schnell öffnen',
    'action.editor-command-palette': 'Befehlspalette',
    'action.editor-sidebar': 'Seitenleiste umschalten',
    'action.editor-terminal-toggle': 'Terminalbereich umschalten',
    'action.editor-multicursor': 'Multi-Cursor',
    'action.editor-line-comment': 'Zeilenkommentar umschalten',
    'action.editor-format': 'Dokument formatieren',
    'action.dictation': 'Diktat',
    'action.screen-recording': 'Bildschirmaufzeichnung',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Spielleiste',
    'action.browser-new-window': 'Neues Browserfenster',
    'action.browser-save-page': 'Seite speichern unter',
    'btn.advanced': 'Erweiterte Kürzel',
    'cat.all': 'Alle',
    'cat.favorites': 'Favoriten',
    'cat.collapse': 'Alles einklappen',
    'cat.expand': 'Alles erweitern',
    'btn.save': 'Speichern',
    'msg.saved': 'Einstellungen gespeichert!',
    'msg.copied': 'Kopiert!',
    'search.placeholder': 'Tastenkürzel suchen…',
    'search.results': 'Ergebnisse: {n}',
    'search.noresults': 'Keine Ergebnisse',
    'btn.basic': 'Einfache Kürzel',
    'btn.reset': 'Alles zurücksetzen',
    'btn.export': 'Export',
    'btn.import': 'Import',
    'settings.customization': 'Anpassen',
    'settings.general': 'Allgemein',
    'setting.theme': 'Design',
    'setting.presets': 'Stil',
    'settings.title': 'Einstellungen',
    'setting.accent': 'Akzentfarbe',
    'setting.wallpaper': 'Hintergrundbild',
    'setting.style': 'Designstil',
    'setting.text-size': 'Textgröße',
    'setting.font': 'Schriftart',
    'setting.language': 'Sprache',
    'setting.key-style': 'Kürzel-Stil',
    'setting.mod-style': 'Modifikator-Beschriftung',
    'setting.blur': 'Hintergrundunschärfe',
    'setting.compact': 'Kompaktmodus',
    'setting.animations': 'Animationen',
    'animations.label': 'Bewegung reduzieren',
    'setting.custom-anthkeys': 'Benutzerdefinierte Kürzel',
    'setting.about': 'Über',
    'compact.label': 'Kompakte Ansicht',
    'custom.none': 'Keine benutzerdefinierten Kürzel',
    'custom.action-placeholder': 'Aktionsname',
    'custom.anthkey-placeholder': 'Kürzel (z.B. Strg+Umschalt+Z)',
    'translate.summary': '+ Übersetzung beitragen',
    'theme.light': 'Hell',
    'theme.dark': 'Dunkel',
    'theme.device': 'Geräte-Design',
    'theme.ocean': 'Ozean',
    'theme.forest': 'Wald',
    'theme.sunset': 'Sonnenuntergang',
    'theme.lavender': 'Lavendel',
    'theme.midnight': 'Mitternacht',
    'theme.coral': 'Koralle',
    'theme.mint': 'Minze',
    'theme.sky': 'Himmel',
    'theme.rose': 'Rose',
    'theme.amber': 'Bernstein',
    'theme.slate': 'Schiefer',
    'theme.cherry': 'Kirsche',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Nebel',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Pfirsich',
    'theme.storm': 'Sturm',
    'theme.desert': 'Wüste',
    'theme.glade': 'Lichtung',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Dämmerung',
    'theme.arctic': 'Arktis',
    'theme.meadow': 'Wiese',
    'theme.volcano': 'Vulkan',
    'theme.lagoon': 'Lagune',
    'theme.autumn': 'Herbst',
    'theme.blossom': 'Blüte',
    'theme.canyon': 'Schlucht',
    'theme.frost': 'Frost',
    'theme.galaxy': 'Galaxis',
    'style.m3': 'Stoff 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE-Plasma',
    'distro.cosmic': 'KOSMISCH',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Text',
    'mod.symbol': 'Symbole',
    'blur.label': 'Overlay-Hintergrundunschärfe',
    'lang.auto': 'Gerätesprache',
    'lang.note': 'Nicht alle Übersetzungen sind vollständig — fehlender Text wird auf Englisch angezeigt. Um eine Übersetzung hinzuzufügen oder zu verbessern, siehe unten.',
    'wallpaper.choose': 'Bild auswählen',
    'wallpaper.drop': 'Bild hier ablegen',
    'note.equals': '= Befehl',
    'note.win': '= Windows-Taste',
    'note.super': '= Windows/Befehlstaste',
    'note.search': '= Launcher-Taste',
    'dict.toggle': '⌨ Tastenlegende',
    'tab.apps': 'Apps',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split-Editor',
    'app.vscode-goto-def': 'Gehen Sie zu Definition',
    'app.vscode-peek-def': 'Peek-Definition',
    'app.vscode-rename': 'Symbol umbenennen',
    'app.vscode-goto-line': 'Gehen Sie zu Linie',
    'app.vscode-goto-symbol': 'Gehen Sie zu Symbol in Datei',
    'app.vscode-find-files': 'In Dateien suchen',
    'app.vscode-quick-fix': 'Schnelle Lösung',
    'app.vscode-go-back': 'Geh zurück',
    'app.vscode-zen': 'Zen-Modus',
    'app.vscode-open-recent': 'Zuletzt verwendete Datei öffnen',
    'app.vscode-trigger-suggest': 'Trigger-Vorschlag',
    'app.figma-move': 'Werkzeug verschieben',
    'app.figma-rectangle': 'Rechteck',
    'app.figma-ellipse': 'Ellipse',
    'app.figma-text': 'Text',
    'app.figma-frame': 'Rahmen',
    'app.figma-zoom-fit': 'Auf Größe zoomen',
    'app.figma-group': 'Gruppe',
    'app.figma-ungroup': 'Gruppierung aufheben',
    'app.figma-toggle-ui': 'Benutzeroberfläche umschalten',
    'app.figma-export': 'Export',
    'app.figma-copy-props': 'Eigenschaften kopieren',
    'app.figma-paste-props': 'Eigenschaften einfügen',
    'app.ps-move': 'Werkzeug verschieben',
    'app.ps-marquee': 'Festzelt',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Bürste',
    'app.ps-eraser': 'Radiergummi',
    'app.ps-zoom': 'Zoom-Tool',
    'app.ps-new-layer': 'Neue Ebene',
    'app.ps-merge-layers': 'Ebenen zusammenführen',
    'app.ps-transform': 'Kostenlose Transformation',
    'app.ps-deselect': 'Abwählen',
    'app.ps-fill': 'Füllen',
    'app.ps-levels': 'Ebenen',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Neuer Tab',
    'app.terminal-close-tab': 'Tab schließen',
    'app.terminal-next-tab': 'Nächste Registerkarte',
    'app.terminal-prev-tab': 'Vorheriger Tab',
    'app.terminal-search': 'Suchen',
    'app.terminal-clear': 'Klar',
    'app.slack-quick-switcher': 'Schneller Umschalter',
    'app.slack-mark-read': 'Alle als gelesen markieren',
    'app.slack-sidebar': 'Seitenleiste umschalten',
    'app.slack-next-unread': 'Nächstes Ungelesenes',
    'app.slack-prev-unread': 'Vorheriges Ungelesenes',
    'app.slack-thread': 'Thread öffnen',
    'app.slack-search': 'Suchen',
    'app.slack-files': 'Dateien durchsuchen',
    'app.devtools-inspect': 'Element prüfen',
    'app.devtools-console': 'Konsolenpanel',
    'app.devtools-sources': 'Alle Dateien durchsuchen',
    'app.devtools-command': 'Befehlsmenü',
    'app.devtools-device': 'Gerätesymbolleiste umschalten',
    'app.devtools-drawer': 'Schublade umschalten',
    'app.devtools-screenshot': 'Screenshot aufnehmen',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Schneller Umschalter',
    'app.obsidian-back': 'Geh zurück',
    'app.obsidian-forward': 'Gehen Sie vorwärts',
    'app.obsidian-search': 'Aktuelle Datei durchsuchen',
    'app.obsidian-command': 'Befehlspalette',
    'app.obsidian-graph': 'Öffnen Sie die Diagrammansicht',
    'app.obsidian-new-note': 'Neue Notiz',
    'app.obsidian-preview': 'Vorschau umschalten',
    'app.obsidian-pin': 'Pin-Hinweis',
    'app.obsidian-tag-pane': 'Öffnen Sie den Tag-Bereich',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Überall suchen',
    'app.jb-goto-file': 'Gehen Sie zu Datei',
    'app.jb-recent-files': 'Aktuelle Dateien',
    'app.jb-nav-back': 'Navigieren Sie zurück',
    'app.jb-nav-forward': 'Navigieren Sie vorwärts',
    'app.jb-refactor-rename': 'Umbenennen',
    'app.jb-extract-method': 'Extraktionsmethode',
    'app.jb-format-code': 'Code neu formatieren',
    'app.jb-goto-implementation': 'Gehen Sie zu Implementierung',
    'app.jb-find-usage': 'Finden Sie Verwendungen',
    'app.jb-run': 'Laufen',
    'app.jb-debug': 'Debuggen',
    'ctx.copy': 'Verknüpfung kopieren',
    'ctx.copy-action': 'Aktion + Verknüpfung kopieren',
    'about.site': 'Über die Website',
    'about.site-desc': 'Anthkeys ist eine durchsuchbare Referenz für Tastaturkürzel für Windows, macOS, Linux, ChromeOS und beliebte Apps. Sie funktioniert offline als PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archivieren',
    'app.gmail-compose': 'Neue Nachricht',
    'app.gmail-forward': 'Weiterleiten',
    'app.gmail-inbox': 'Zum Posteingang',
    'app.gmail-mark-read': 'Als gelesen markieren',
    'app.gmail-reply': 'Antworten',
    'app.gmail-reply-all': 'Allen antworten',
    'app.gmail-search': 'E-Mails durchsuchen',
    'app.yt-captions': 'Untertitel ein/aus',
    'app.yt-fullscreen': 'Vollbild',
    'app.yt-mute': 'Stumm',
    'app.yt-play-pause': 'Abspielen / Pause',
    'app.yt-seek-back': '10 Sekunden zurück',
    'app.yt-seek-fwd': '10 Sekunden vor',
    'app.yt-vol-down': 'Lautstärke verringern',
    'app.yt-vol-up': 'Lautstärke erhöhen',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Von Gist herunterladen',
    'cloud.error': 'Synchronisierungsfehler',
    'cloud.gist-id': 'Gist-ID',
    'cloud.gist-placeholder': 'Gist-ID oder URL einfügen',
    'cloud.saved': 'Cloud-Einstellungen gespeichert!',
    'cloud.title': 'Cloud-Synchronisierung',
    'cloud.token': 'GitHub-Token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Zu Gist hochladen',
    'cmp.btn': '⇄ Vergleichen',
    'cmp.with': 'mit',
    'dict.head': 'Tastenlegende',
    'dict.key': 'Taste',
    'filter.menu': 'Filter',
    'help.click-copy': 'Klicken Sie auf ein Kürzel, um es zu kopieren',
    'help.close': 'Schließen',
    'help.compare': 'Kürzel mit einer anderen Plattform vergleichen',
    'help.help': 'Diese Hilfe anzeigen',
    'help.legend': 'Kategorien einklappen / ausklappen',
    'help.search': 'Suche fokussieren',
    'help.settings': 'Einstellungen öffnen',
    'help.platform': 'Plattform wechseln',
    'help.theme': 'Hell- oder Dunkelmodus',
    'help.legend-open': 'Tastenlegende öffnen',
    'help.expand': 'Alle Kategorien ein- oder ausklappen',
    'help.release': 'Neuerungen ansehen',
    'help.navigate': 'Durch die Ergebnisse blättern',
    'help.copy': 'Markierten Shortcut kopieren',
    'help.search-escape': 'Suche löschen und zurück',
    'help.expand-all-done': 'Alle Kategorien ausgeklappt',
    'help.collapse-all-done': 'Alle Kategorien eingeklappt',
    'help.title': 'Hilfe',
    'help.whatsnew': '„Neuigkeiten“ öffnen',
    'install.cta': 'Installieren',
    'install.text': 'Anthkeys für den Offline-Zugriff installieren',
    'page.title': 'Kürzel - Anthkeys',
    'quiz.choose': 'Was bewirkt dieses Kürzel?',
    'quiz.close': 'Schließen',
    'quiz.correct': 'Richtig!',
    'quiz.diff.easy': 'Leicht',
    'quiz.diff.hard': 'Schwer',
    'quiz.diff.medium': 'Mittel',
    'quiz.done': 'Quiz abgeschlossen!',
    'quiz.streak': 'Serie',
    'quiz.best': 'Bestwert',
    'quiz.accuracy': 'Genauigkeit',
    'quiz.games': 'Spiele',
    'quiz.highscore': 'Bestwert: {0}',
    'quiz.next': 'Weiter',
    'quiz.no-data': 'Keine Kürzel für das Quiz verfügbar',
    'quiz.restart': 'Neu starten',
    'quiz.score': 'Punkte: {0}/{1}',
    'quiz.start': 'Quiz starten',
    'quiz.title': 'Kürzel-Quiz',
    'quiz.type-action': 'Name der Aktion eingeben:',
    'quiz.type-shortcut': 'Kürzel eingeben:',
    'quiz.wrong': 'Falsch!',
    'setting.tip': 'Täglicher Tipp',
    'settings.search': 'Einstellungen durchsuchen…',
    'theme.auto': '⏰ Automatisch (Uhrzeit)',
    'tip.label': 'Tipp',
    'wallpaper.remove': 'Hintergrundbild entfernen',
    'offline.badge': 'Offline',
    'offline.toast': 'Du bist offline \u2014 Anthkeys funktioniert aus dem Cache.',
    'net.label': 'Verbindung',
    'net.online': 'Online',
    'net.wifi': 'Wi-Fi-Einstellungen öffnen',
    'net.toast': 'Öffnen Sie die Wi-Fi-Einstellungen Ihres Geräts, um sich erneut zu verbinden.',
    'net.android': 'Android erlaubt es Websites nicht, Systemeinstellungen zu öffnen. Öffnen Sie die Wi-Fi-Einstellungen in der Einstellungen-App Ihres Geräts.',
    'whatsnew.sub': 'Aktuelle Änderungen an Anthkeys',
    'whatsnew.title': 'Neuigkeiten',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Neue Seite',
    'app.notion-quick-find': 'Schnellsuche',
    'app.notion-toggle-sidebar': 'Seitenleiste ein-/ausblenden',
    'app.notion-bold': 'Fett',
    'app.notion-italic': 'Kursiv',
    'app.notion-duplicate': 'Duplizieren',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Neues Ticket',
    'app.linear-search': 'Suchen',
    'app.linear-command': 'Befehlsmenü',
    'app.linear-inbox': 'Posteingang',
    'app.linear-active': 'Aktive Tickets',
    'app.linear-projects': 'Projekte',
    'cat.blender': 'Blender',
    'app.blender-add': 'Objekt hinzufügen',
    'app.blender-move': 'Bewegen',
    'app.blender-rotate': 'Drehen',
    'app.blender-scale': 'Skalieren',
    'app.blender-extrude': 'Extrudieren',
    'app.blender-edit-mode': 'Bearbeitungsmodus umschalten',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Medien importieren',
    'app.resolve-save': 'Projekt speichern',
    'app.resolve-undo': 'Rückgängig',
    'app.resolve-redo': 'Wiederholen',
    'app.resolve-split': 'Clip teilen',
    'app.resolve-play': 'Wiedergabe / Pause',
    'cat.krita': 'Krita',
    'app.krita-new': 'Neues Dokument',
    'app.krita-save': 'Speichern',
    'app.krita-brush': 'Freihandpinsel',
    'app.krita-eraser': 'Radierer',
    'app.krita-fill': 'Füllen',
    'app.krita-mirror': 'Spiegelansicht',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Wiedergabe / Stopp',
    'app.audacity-record': 'Aufnehmen',
    'app.audacity-undo': 'Rückgängig',
    'app.audacity-redo': 'Wiederholen',
    'app.audacity-export': 'Audio exportieren',
    'app.audacity-select-all': 'Alles auswählen',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Schnellwechsler',
    'app.discord-search': 'Suchen',
    'app.discord-mark-read': 'Alle als gelesen markieren',
    'app.discord-settings': 'Benutzereinstellungen',
    'app.discord-pins': 'Angeheftete Nachrichten',
    'app.discord-mute': 'Stummschaltung umschalten',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Neue E-Mail',
    'app.outlook-send': 'Senden',
    'app.outlook-reply': 'Antworten',
    'app.outlook-forward': 'Weiterleiten',
    'app.outlook-search': 'Suchen',
    'app.outlook-calendar': 'Zum Kalender',
    'search.didyoumean': 'Meintest du {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Nach unten zusammenführen',
    'app.gimp-duplicate-layer': 'Ebene duplizieren',
    'app.gimp-quick-mask': 'Schnellmaske umschalten',
    'app.gimp-new-layer': 'Neue Ebene',
    'app.gimp-zoom-in': 'Vergrößern',
    'app.gimp-toggle-guides': 'Hilfslinien ein-/ausblenden',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Stream starten / stoppen',
    'app.obs-start-record': 'Aufnahme starten / stoppen',
    'app.obs-studio-mode': 'Studiomodus',
    'app.obs-mute': 'Stummschaltung umschalten',
    'app.obs-fullscreen': 'Vollbildprojektor',
    'app.obs-screenshot': 'Screenshot aufnehmen',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Von Anfang an starten',
    'app.ppt-from-current': 'Ab aktueller Folie starten',
    'app.ppt-new-slide': 'Neue Folie',
    'app.ppt-duplicate-slide': 'Folie duplizieren',
    'app.ppt-group': 'Gruppieren',
    'app.ppt-ungroup': 'Gruppierung aufheben',
    'cat.excel': 'Excel',
    'app.xls-sum': 'AutoSumme',
    'app.xls-fill-down': 'Nach unten ausfüllen',
    'app.xls-table': 'Tabelle einfügen',
    'app.xls-goto': 'Zur Zelle springen',
    'app.xls-new-sheet': 'Neues Arbeitsblatt einfügen',
    'app.xls-filter': 'Filter umschalten',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Kommentar einfügen',
    'app.gdocs-footnote': 'Fußnote einfügen',
    'app.gdocs-link': 'Link einfügen',
    'app.gdocs-wordcount': 'Wortanzahl',
    'app.gdocs-copy-format': 'Formatierung kopieren',
    'app.gdocs-paste-format': 'Formatierung einfügen',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Als Währung formatieren',
    'app.gsheets-percent': 'Als Prozent formatieren',
    'app.gsheets-link': 'Link einfügen',
    'app.gsheets-filter': 'Filter umschalten',
    'app.gsheets-explore': 'Erkunden',
    'app.gsheets-fill-down': 'Nach unten ausfüllen',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Auswahlwerkzeug',
    'app.pr-razor': 'Rasiermesser-Werkzeug',
    'app.pr-cut': 'An Abspielposition schneiden',
    'app.pr-sequence': 'Neue Sequenz',
    'app.pr-match-frame': 'Frame abgleichen',
    'app.pr-render': 'Von In- zu Out-Punkt rendern',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Neue Komposition',
    'app.ae-ram-preview': 'RAM-Vorschau',
    'app.ae-split': 'Ebene teilen',
    'app.ae-precompose': 'Vorkomponieren',
    'app.ae-grid': 'Raster ein-/ausblenden',
    'app.ae-purge': 'Gesamten Speicher leeren',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Aktion suchen',
    'app.as-run': 'Ausführen',
    'app.as-debug': 'Debuggen',
    'app.as-generate': 'Code generieren',
    'app.as-reformat': 'Code neu formatieren',
    'app.as-rename': 'Umbenennen',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Befehlspalette',
    'app.sub-goto-anything': 'Zu allem springen',
    'app.sub-select-occurrence': 'Nächstes Vorkommen auswählen',
    'app.sub-toggle-sidebar': 'Seitenleiste ein-/ausblenden',
    'app.sub-split-panes': 'Split-Ansicht: 2 Spalten',
    'app.sub-find-files': 'In Dateien suchen',
    'custom-apps.title': 'Benutzerdefinierte Apps',
    'custom-apps.none': 'Noch keine benutzerdefinierten Apps',
    'custom-apps.name-placeholder': 'App-Name (z. B. ChatGPT)',
    'custom-apps.add-app': 'App hinzufügen',
    'custom-apps.add-shortcut': 'Kürzel hinzufügen',
    'custom-apps.delete-app': 'App löschen',
    'search.everywhere': 'Auf allen Plattformen gleichzeitig suchen',
};;

i18n.es = {
    'linux.no-default': 'Sin atajo predeterminado',
    'setting.notifications': 'Notificaciones',
    'notify.label': 'Enviarme notificaciones',
    'notify.state.default': 'Pulsa el interruptor y permite las notificaciones en el aviso del navegador.',
    'notify.state.granted': 'Activado. Anthkeys puede enviarte notificaciones.',
    'notify.state.denied': 'Bloqueado. Permite las notificaciones de este sitio en los ajustes de tu navegador.',
    'notify.state.unsupported': 'Este navegador no puede mostrar notificaciones.',
    'notify.state.off': 'Permitido, pero desactivado.',
    'notify.test': 'Enviar una notificación de prueba',
    'notify.checkNow': 'Buscar actualizaciones ahora',
    'notify.check.upToDate': 'Ya tienes la última versión.',
    'notify.check.newer': 'v{ver} está lista. Abre Anthkeys para actualizar.',
    'notify.check.working': 'Comprobando…',
    'notify.check.failed': 'No se ha podido comprobar ahora. Inténtalo más tarde.',
    'notify.test.title': 'Notificación de prueba',
    'notify.test.body': 'Las notificaciones funcionan.',
    'notify.rooms': 'Avisos de salas en directo',
    'notify.rooms-note': 'Avísame cuando un dispositivo se une a mi sala o la abandona, me llama, tiene la batería baja o me envía una nota.',
    'notify.room.join.title': 'Dispositivo conectado',
    'notify.room.join.body': '{0} se ha unido a tu sala',
    'notify.room.ring.title': 'Llamada',
    'notify.room.ring.body': '{0} te está buscando',
    'notify.room.leave.title': 'Dispositivo salió',
    'notify.room.leave.body': '{0} salió de tu sala',
    'notify.room.batt.title': 'Batería baja',
    'notify.room.batt.body': '{0} está al {1} %',
    'notify.room.note.title': 'Nota en la sala',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modificador',
    'title': 'Atajos',
    'subtitle': 'Atajos comunes para cada plataforma',
    'cat.editing': 'Edición',
    'cat.navigation': 'Navegación',
    'cat.system': 'Sistema',
    'cat.browser': 'Navegador',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Escritorio',
    'cat.screenshots': 'Capturas',
    'cat.window': 'Ventana',
    'cat.power-user': 'Usuario avanzado',
    'cat.advanced': 'Avanzado',
    'cat.code-editor': 'Editor de código',
    'tab.linux': 'Linux',
    'tab.macos': 'macos',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Acción',
    'th.anthkey': 'Atajo',
    'action.copy': 'Copiar',
    'action.cut': 'Cortar',
    'action.paste': 'Pegar',
    'action.select-all': 'Seleccionar todo',
    'action.undo': 'Deshacer',
    'action.redo': 'Rehacer',
    'action.save': 'Guardar',
    'action.find': 'Buscar',
    'action.new-tab': 'Nueva pestaña',
    'action.close-tab': 'Cerrar pestaña',
    'action.switch-window': 'Cambiar ventana',
    'action.lock-screen': 'Bloquear pantalla',
    'action.screenshot': 'Captura de pantalla',
    'action.open-terminal': 'Abrir terminal',
    'action.close-window': 'Cerrar ventana',
    'action.show-file-manager': 'Mostrar gestor archivos',
    'action.switch-workspace': 'Cambiar espacio trabajo',
    'action.show-desktop': 'Mostrar escritorio',
    'action.app-menu': 'Menú aplicaciones',
    'action.switch-app': 'Cambiar aplicación',
    'action.spotlight-search': 'Búsqueda Spotlight',
    'action.quit-app': 'Salir aplicación',
    'action.force-quit': 'Forzar salida',
    'action.hide-app': 'Ocultar aplicación',
    'action.mission-control': 'Control de misión',
    'action.minimize': 'Minimizar',
    'action.task-view': 'Vista de tareas',
    'action.file-explorer': 'Explorador archivos',
    'action.settings': 'Configuración',
    'action.minimize-all': 'Minimizar todo',
    'action.toggle-floating': 'Alternar flotante',
    'action.toggle-fullscreen': 'Alternar pantalla completa',
    'action.app-launcher': 'Lanzador aplicaciones',
    'action.open-file-manager': 'Abrir gestor archivos',
    'action.overview': 'Vista general',
    'action.caps-lock-toggle': 'Alternar Bloq Mayús',
    'action.open-files': 'Abrir archivos',
    'action.run': 'Ejecutar',
    'action.open-launcher': 'Abrir lanzador',
    'action.emoji-picker': 'Selector de emojis',
    'action.notifications': 'Notificaciones',
    'action.clipboard-history': 'Historial portapapeles',
    'action.screenshot-area': 'Área captura pantalla',
    'action.character-picker': 'Selector de caracteres',
    'action.screenshot-window': 'Capturar ventana',
    'action.dictionary': 'Diccionario',
    'action.downloads': 'Carpeta descargas',
    'action.empty-trash': 'Vaciar papelera',
    'action.virtual-desktop-new': 'Nuevo escritorio virtual',
    'action.virtual-desktop-switch': 'Cambiar escritorio virtual',
    'action.virtual-desktop-close': 'Cerrar escritorio virtual',
    'action.quick-link-menu': 'Menú enlaces rápidos',
    'action.project-pane': 'Panel Proyectar',
    'action.show-files': 'Mostrar archivos',
    'action.switch-user': 'Cambiar usuario',
    'action.record-screen': 'Grabar pantalla',
    'action.status-area': 'Área de estado',
    'action.browser-bookmarks': 'Administrador de marcadores',
    'action.browser-history': 'Historial',
    'action.browser-devtools': 'Herramientas de desarrollo',
    'action.browser-zoom-in': 'Acercar',
    'action.browser-zoom-out': 'Alejar',
    'action.browser-zoom-reset': 'Restablecer zoom',
    'action.browser-fullscreen': 'Pantalla completa',
    'action.browser-downloads': 'Descargas',
    'action.terminal-new-window': 'Nueva ventana de terminal',
    'action.terminal-clear': 'Limpiar terminal',
    'action.terminal-search': 'Buscar en terminal',
    'action.terminal-font-zoom': 'Zoom de fuente',
    'action.text-word-left': 'Palabra izquierda',
    'action.text-word-right': 'Palabra derecha',
    'action.text-line-start': 'Inicio de línea',
    'action.text-line-end': 'Fin de línea',
    'action.text-delete-word': 'Eliminar palabra',
    'action.paste-plain': 'Pegar texto sin formato',
    'action.duplicate': 'Duplicado',
    'action.reopen-tab': 'Reabrir pestaña cerrada',
    'action.next-tab': 'Pestaña siguiente',
    'action.prev-tab': 'Pestaña anterior',
    'action.browser-incognito': 'Nueva ventana de incógnito',
    'action.browser-clear-history': 'Borrar historial reciente',
    'action.browser-address-bar': 'Barra de direcciones de enfoque',
    'action.editor-quick-open': 'Apertura rápida',
    'action.editor-command-palette': 'Paleta de comandos',
    'action.editor-sidebar': 'Alternar barra lateral',
    'action.editor-terminal-toggle': 'Panel de terminales de alternancia',
    'action.editor-multicursor': 'Cursor múltiple',
    'action.editor-line-comment': 'Alternar comentario de línea',
    'action.editor-format': 'Dar formato al documento',
    'action.dictation': 'Dictado',
    'action.screen-recording': 'Grabación de pantalla',
    'action.widgets': 'widgets',
    'action.game-bar': 'Barra de juegos',
    'action.browser-new-window': 'Nueva ventana del navegador',
    'action.browser-save-page': 'Guardar página como',
    'btn.advanced': 'Atajos avanzados',
    'cat.all': 'Todo',
    'cat.favorites': 'Favoritos',
    'cat.collapse': 'Contraer todo',
    'cat.expand': 'Expandir todo',
    'btn.save': 'Ahorrar',
    'msg.saved': '¡Configuración guardada!',
    'msg.copied': '¡Copiado!',
    'search.placeholder': 'Buscar atajos…',
    'search.results': 'Resultados: {n}',
    'search.noresults': 'Sin resultados',
    'btn.basic': 'Atajos básicos',
    'btn.reset': 'Restablecer ajustes',
    'btn.export': 'Exportar',
    'btn.import': 'Importar',
    'settings.customization': 'Personalizar',
    'settings.general': 'General',
    'setting.theme': 'Tema',
    'setting.presets': 'Estilo',
    'setting.accent': 'Color de acento',
    'settings.title': 'Ajustes',
    'setting.wallpaper': 'Fondo personalizado',
    'setting.style': 'Estilo de diseño',
    'setting.text-size': 'Tamaño texto',
    'setting.font': 'Fuente',
    'setting.language': 'Idioma',
    'setting.key-style': 'Estilo combinación',
    'setting.mod-style': 'Etiquetas modificadores',
    'setting.blur': 'Desenfoque fondo',
    'setting.compact': 'Modo compacto',
    'setting.animations': 'animaciones',
    'animations.label': 'Reducir el movimiento',
    'setting.custom-anthkeys': 'Atajos personalizados',
    'setting.about': 'Acerca de',
    'compact.label': 'Vista compacta',
    'custom.none': 'No hay atajos personalizados',
    'custom.action-placeholder': 'Nombre de la acción',
    'custom.anthkey-placeholder': 'Atajo (ej. Ctrl+Mayús+Z)',
    'translate.summary': '+ Contribuir traducción',
    'theme.light': 'Claro',
    'theme.dark': 'Oscuro',
    'theme.device': 'Tema del dispositivo',
    'theme.ocean': 'Océano',
    'theme.forest': 'Bosque',
    'theme.sunset': 'Atardecer',
    'theme.lavender': 'Lavanda',
    'theme.midnight': 'Medianoche',
    'theme.coral': 'Coral',
    'theme.mint': 'Menta',
    'theme.sky': 'Cielo',
    'theme.rose': 'Rosa',
    'theme.amber': 'Ámbar',
    'theme.slate': 'Pizarra',
    'theme.cherry': 'Cereza',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Nebulosa',
    'theme.sakura': 'sakura',
    'theme.emerald': 'Esmeralda',
    'theme.peach': 'Durazno',
    'theme.storm': 'Tormenta',
    'theme.desert': 'Desierto',
    'theme.glade': 'Claro',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Cacao',
    'theme.twilight': 'Crepúsculo',
    'theme.arctic': 'Ártico',
    'theme.meadow': 'Prado',
    'theme.volcano': 'Volcán',
    'theme.lagoon': 'Laguna',
    'theme.autumn': 'Otoño',
    'theme.blossom': 'Florecer',
    'theme.canyon': 'Cañón',
    'theme.frost': 'Helada',
    'theme.galaxy': 'Galaxia',
    'style.m3': 'Materia 3',
    'style.ios': 'iOS',
    'style.windows': 'ventanas',
    'style.linux': 'linux',
    'style.android': 'Androide',
    'style.macos': 'macos',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'ubuntu',
    'distro.gnome': 'GNOMO',
    'distro.kde': 'Plasma KDE',
    'distro.cosmic': 'CÓSMICO',
    'distro.hyprland': 'Hiprlandia',
    'size.small': 'Automóvil club británico',
    'size.medium': 'Automóvil club británico',
    'size.large': 'Automóvil club británico',
    'size.xlarge': 'Automóvil club británico',
    'size.huge': 'Automóvil club británico',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Texto',
    'mod.symbol': 'Símbolos',
    'blur.label': 'Desenfocar fondo superpuesto',
    'lang.auto': 'Idioma del dispositivo',
    'lang.note': 'No todas las traducciones están completas — el texto faltante se muestra en inglés. Para añadir o mejorar una traducción, mira abajo.',
    'wallpaper.choose': 'Elegir imagen',
    'wallpaper.drop': 'Suelta una imagen aquí',
    'note.equals': '= Comando',
    'note.win': '= Tecla Windows',
    'note.super': '= Tecla Windows/Command',
    'note.search': '= Tecla Launcher',
    'dict.toggle': '⌨ Leyenda de teclas',
    'tab.apps': 'Aplicaciones',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Editor dividido',
    'app.vscode-goto-def': 'Ir a definición',
    'app.vscode-peek-def': 'Definición de vistazo',
    'app.vscode-rename': 'Cambiar nombre de símbolo',
    'app.vscode-goto-line': 'Ir a la línea',
    'app.vscode-goto-symbol': 'Ir al símbolo en el archivo',
    'app.vscode-find-files': 'Buscar en archivos',
    'app.vscode-quick-fix': 'Solución rápida',
    'app.vscode-go-back': 'Volver',
    'app.vscode-zen': 'Modo Zen',
    'app.vscode-open-recent': 'Abrir archivo reciente',
    'app.vscode-trigger-suggest': 'Sugerencia de activación',
    'app.figma-move': 'Mover herramienta',
    'app.figma-rectangle': 'Rectángulo',
    'app.figma-ellipse': 'Elipse',
    'app.figma-text': 'Texto',
    'app.figma-frame': 'Marco',
    'app.figma-zoom-fit': 'Ampliar para ajustar',
    'app.figma-group': 'Grupo',
    'app.figma-ungroup': 'Desagrupar',
    'app.figma-toggle-ui': 'Alternar interfaz de usuario',
    'app.figma-export': 'Exportar',
    'app.figma-copy-props': 'Copiar propiedades',
    'app.figma-paste-props': 'Pegar propiedades',
    'app.ps-move': 'Mover herramienta',
    'app.ps-marquee': 'Marquesina',
    'app.ps-lasso': 'Lazo',
    'app.ps-brush': 'Cepillar',
    'app.ps-eraser': 'Borrador',
    'app.ps-zoom': 'Herramienta de zoom',
    'app.ps-new-layer': 'Nueva capa',
    'app.ps-merge-layers': 'Fusionar capas',
    'app.ps-transform': 'Transformación libre',
    'app.ps-deselect': 'Deseleccionar',
    'app.ps-fill': 'Llenar',
    'app.ps-levels': 'Niveles',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nueva pestaña',
    'app.terminal-close-tab': 'Cerrar pestaña',
    'app.terminal-next-tab': 'Pestaña siguiente',
    'app.terminal-prev-tab': 'Pestaña anterior',
    'app.terminal-search': 'Buscar',
    'app.terminal-clear': 'Claro',
    'app.slack-quick-switcher': 'Conmutador rápido',
    'app.slack-mark-read': 'Marcar todo como leído',
    'app.slack-sidebar': 'Alternar barra lateral',
    'app.slack-next-unread': 'Siguiente no leído',
    'app.slack-prev-unread': 'Anterior no leído',
    'app.slack-thread': 'Tema abierto',
    'app.slack-search': 'Buscar',
    'app.slack-files': 'Explorar archivos',
    'app.devtools-inspect': 'Inspeccionar elemento',
    'app.devtools-console': 'Panel de consola',
    'app.devtools-sources': 'Buscar todos los archivos',
    'app.devtools-command': 'Menú de comando',
    'app.devtools-device': 'Alternar barra de herramientas del dispositivo',
    'app.devtools-drawer': 'Cajón de palanca',
    'app.devtools-screenshot': 'Captura de pantalla',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Conmutador rápido',
    'app.obsidian-back': 'Volver',
    'app.obsidian-forward': 'Avanzar',
    'app.obsidian-search': 'Buscar archivo actual',
    'app.obsidian-command': 'Paleta de comandos',
    'app.obsidian-graph': 'Abrir vista de gráfico',
    'app.obsidian-new-note': 'Nueva nota',
    'app.obsidian-preview': 'Alternar vista previa',
    'app.obsidian-pin': 'Nota de alfiler',
    'app.obsidian-tag-pane': 'Abrir panel de etiquetas',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Buscar en todas partes',
    'app.jb-goto-file': 'Ir al archivo',
    'app.jb-recent-files': 'Archivos recientes',
    'app.jb-nav-back': 'Navegar hacia atrás',
    'app.jb-nav-forward': 'Navegar hacia adelante',
    'app.jb-refactor-rename': 'Rebautizar',
    'app.jb-extract-method': 'Método de extracción',
    'app.jb-format-code': 'Código de reformateo',
    'app.jb-goto-implementation': 'Ir a Implementación',
    'app.jb-find-usage': 'Buscar usos',
    'app.jb-run': 'Correr',
    'app.jb-debug': 'Depurar',
    'ctx.copy': 'Copiar acceso directo',
    'ctx.copy-action': 'Copiar acción + acceso directo',
    'about.site': 'Acerca del sitio web',
    'about.site-desc': 'Anthkeys es una referencia buscable de atajos de teclado para Windows, macOS, Linux, ChromeOS y aplicaciones populares. Funciona sin conexión como PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archivar',
    'app.gmail-compose': 'Redactar mensaje nuevo',
    'app.gmail-forward': 'Reenviar',
    'app.gmail-inbox': 'Ir a la bandeja de entrada',
    'app.gmail-mark-read': 'Marcar como leído',
    'app.gmail-reply': 'Responder',
    'app.gmail-reply-all': 'Responder a todos',
    'app.gmail-search': 'Buscar correos',
    'app.yt-captions': 'Activar/desactivar subtítulos',
    'app.yt-fullscreen': 'Pantalla completa',
    'app.yt-mute': 'Silenciar',
    'app.yt-play-pause': 'Reproducir / pausar',
    'app.yt-seek-back': 'Retroceder 10 segundos',
    'app.yt-seek-fwd': 'Avanzar 10 segundos',
    'app.yt-vol-down': 'Bajar volumen',
    'app.yt-vol-up': 'Subir volumen',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Descargar de Gist',
    'cloud.error': 'Error de sincronización',
    'cloud.gist-id': 'ID de Gist',
    'cloud.gist-placeholder': 'Pega el ID o la URL de Gist',
    'cloud.saved': '¡Ajustes de nube guardados!',
    'cloud.title': 'Sincronización en la nube',
    'cloud.token': 'Token de GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Subir a Gist',
    'cmp.btn': '⇄ Comparar',
    'cmp.with': 'con',
    'dict.head': 'Leyenda de teclas',
    'dict.key': 'Tecla',
    'filter.menu': 'Filtros',
    'help.click-copy': 'Haz clic en un atajo para copiarlo',
    'help.close': 'Cerrar',
    'help.compare': 'Comparar atajos con otra plataforma',
    'help.help': 'Mostrar esta ayuda',
    'help.legend': 'Contraer / expandir categorías',
    'help.search': 'Centrar la búsqueda',
    'help.settings': 'Abrir ajustes',
    'help.platform': 'Cambiar de plataforma',
    'help.theme': 'Modo claro u oscuro',
    'help.legend-open': 'Abrir la leyenda de teclas',
    'help.expand': 'Expandir o contraer todas las categorías',
    'help.release': 'Ver las novedades',
    'help.navigate': 'Desplazarse por los resultados',
    'help.copy': 'Copiar el atajo resaltado',
    'help.search-escape': 'Borrar la búsqueda y volver',
    'help.expand-all-done': 'Todas las categorías expandidas',
    'help.collapse-all-done': 'Todas las categorías contraídas',
    'help.title': 'Ayuda',
    'help.whatsnew': 'Abrir Novedades',
    'install.cta': 'Instalar',
    'install.text': 'Instala Anthkeys para acceder sin conexión',
    'page.title': 'Atajos - Anthkeys',
    'quiz.choose': '¿Qué hace este atajo?',
    'quiz.close': 'Cerrar',
    'quiz.correct': '¡Correcto!',
    'quiz.diff.easy': 'Fácil',
    'quiz.diff.hard': 'Difícil',
    'quiz.diff.medium': 'Medio',
    'quiz.done': '¡Quiz completado!',
    'quiz.streak': 'Racha',
    'quiz.best': 'Récord',
    'quiz.accuracy': 'Precisión',
    'quiz.games': 'Partidas',
    'quiz.highscore': 'Récord: {0}',
    'quiz.next': 'Siguiente',
    'quiz.no-data': 'No hay atajos disponibles para el quiz',
    'quiz.restart': 'Reiniciar',
    'quiz.score': 'Puntuación: {0}/{1}',
    'quiz.start': 'Empezar el quiz',
    'quiz.title': 'Quiz de atajos',
    'quiz.type-action': 'Escribe el nombre de la acción:',
    'quiz.type-shortcut': 'Escribe el atajo:',
    'quiz.wrong': '¡Incorrecto!',
    'setting.tip': 'Consejo diario',
    'settings.search': 'Buscar en ajustes…',
    'theme.auto': '⏰ Automático (hora)',
    'tip.label': 'Consejo',
    'wallpaper.remove': 'Quitar fondo de pantalla',
    'offline.badge': 'Sin conexión',
    'offline.toast': 'No tienes conexión \u2014 Anthkeys funciona desde la caché.',
    'net.label': 'Conexión',
    'net.online': 'En línea',
    'net.wifi': 'Abrir ajustes de Wi-Fi',
    'net.toast': 'Abre los ajustes de Wi-Fi de tu dispositivo para reconectarte.',
    'net.android': 'Android no permite que los sitios web abran la configuración del sistema. Abre la configuración de Wi-Fi en la app de Ajustes de tu dispositivo.',
    'whatsnew.sub': 'Cambios recientes en Anthkeys',
    'whatsnew.title': 'Novedades',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nueva página',
    'app.notion-quick-find': 'Búsqueda rápida',
    'app.notion-toggle-sidebar': 'Mostrar/ocultar panel lateral',
    'app.notion-bold': 'Negrita',
    'app.notion-italic': 'Cursiva',
    'app.notion-duplicate': 'Duplicar',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nueva incidencia',
    'app.linear-search': 'Buscar',
    'app.linear-command': 'Menú de comandos',
    'app.linear-inbox': 'Bandeja de entrada',
    'app.linear-active': 'Incidencias activas',
    'app.linear-projects': 'Proyectos',
    'cat.blender': 'Blender',
    'app.blender-add': 'Añadir objeto',
    'app.blender-move': 'Mover',
    'app.blender-rotate': 'Rotar',
    'app.blender-scale': 'Escalar',
    'app.blender-extrude': 'Extruir',
    'app.blender-edit-mode': 'Alternar modo edición',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importar medios',
    'app.resolve-save': 'Guardar proyecto',
    'app.resolve-undo': 'Deshacer',
    'app.resolve-redo': 'Rehacer',
    'app.resolve-split': 'Dividir clip',
    'app.resolve-play': 'Reproducir / Pausar',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nuevo documento',
    'app.krita-save': 'Guardar',
    'app.krita-brush': 'Pincel a mano alzada',
    'app.krita-eraser': 'Borrador',
    'app.krita-fill': 'Rellenar',
    'app.krita-mirror': 'Vista espejo',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Reproducir / Detener',
    'app.audacity-record': 'Grabar',
    'app.audacity-undo': 'Deshacer',
    'app.audacity-redo': 'Rehacer',
    'app.audacity-export': 'Exportar audio',
    'app.audacity-select-all': 'Seleccionar todo',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Cambio rápido',
    'app.discord-search': 'Buscar',
    'app.discord-mark-read': 'Marcar todo como leído',
    'app.discord-settings': 'Ajustes de usuario',
    'app.discord-pins': 'Mensajes fijados',
    'app.discord-mute': 'Silenciar/activar micrófono',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nuevo correo',
    'app.outlook-send': 'Enviar',
    'app.outlook-reply': 'Responder',
    'app.outlook-forward': 'Reenviar',
    'app.outlook-search': 'Buscar',
    'app.outlook-calendar': 'Ir al calendario',
    'search.didyoumean': '¿Quisiste decir {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Combinar hacia abajo',
    'app.gimp-duplicate-layer': 'Duplicar capa',
    'app.gimp-quick-mask': 'Alternar máscara rápida',
    'app.gimp-new-layer': 'Nueva capa',
    'app.gimp-zoom-in': 'Acercar',
    'app.gimp-toggle-guides': 'Mostrar/ocultar guías',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Iniciar / detener transmisión',
    'app.obs-start-record': 'Iniciar / detener grabación',
    'app.obs-studio-mode': 'Modo estudio',
    'app.obs-mute': 'Silenciar/activar audio',
    'app.obs-fullscreen': 'Proyector a pantalla completa',
    'app.obs-screenshot': 'Capturar pantalla',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Iniciar desde el principio',
    'app.ppt-from-current': 'Iniciar desde la diapositiva actual',
    'app.ppt-new-slide': 'Nueva diapositiva',
    'app.ppt-duplicate-slide': 'Duplicar diapositiva',
    'app.ppt-group': 'Agrupar',
    'app.ppt-ungroup': 'Desagrupar',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosuma',
    'app.xls-fill-down': 'Rellenar hacia abajo',
    'app.xls-table': 'Insertar tabla',
    'app.xls-goto': 'Ir a celda',
    'app.xls-new-sheet': 'Insertar nueva hoja',
    'app.xls-filter': 'Alternar filtro',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Insertar comentario',
    'app.gdocs-footnote': 'Insertar nota al pie',
    'app.gdocs-link': 'Insertar enlace',
    'app.gdocs-wordcount': 'Contar palabras',
    'app.gdocs-copy-format': 'Copiar formato',
    'app.gdocs-paste-format': 'Pegar formato',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formato moneda',
    'app.gsheets-percent': 'Formato porcentaje',
    'app.gsheets-link': 'Insertar enlace',
    'app.gsheets-filter': 'Alternar filtro',
    'app.gsheets-explore': 'Explorar',
    'app.gsheets-fill-down': 'Rellenar hacia abajo',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Herramienta de selección',
    'app.pr-razor': 'Herramienta cuchilla',
    'app.pr-cut': 'Cortar en el cabezal',
    'app.pr-sequence': 'Nueva secuencia',
    'app.pr-match-frame': 'Coincidir fotograma',
    'app.pr-render': 'Procesar de entrada a salida',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nueva composición',
    'app.ae-ram-preview': 'Vista previa RAM',
    'app.ae-split': 'Dividir capa',
    'app.ae-precompose': 'Precomponer',
    'app.ae-grid': 'Mostrar/ocultar cuadrícula',
    'app.ae-purge': 'Purgar toda la memoria',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Buscar acción',
    'app.as-run': 'Ejecutar',
    'app.as-debug': 'Depurar',
    'app.as-generate': 'Generar código',
    'app.as-reformat': 'Reformatear código',
    'app.as-rename': 'Cambiar nombre',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Paleta de comandos',
    'app.sub-goto-anything': 'Ir a cualquier cosa',
    'app.sub-select-occurrence': 'Seleccionar siguiente aparición',
    'app.sub-toggle-sidebar': 'Mostrar/ocultar barra lateral',
    'app.sub-split-panes': 'Dividir panel: 2 columnas',
    'app.sub-find-files': 'Buscar en archivos',
    'custom-apps.title': 'Aplicaciones personalizadas',
    'custom-apps.none': 'Aún no hay aplicaciones personalizadas',
    'custom-apps.name-placeholder': 'Nombre de la app (p. ej. ChatGPT)',
    'custom-apps.add-app': 'Añadir aplicación',
    'custom-apps.add-shortcut': 'Añadir atajo',
    'custom-apps.delete-app': 'Eliminar aplicación',
    'search.everywhere': 'Buscar en todas las plataformas a la vez',
};;

i18n.fi = {
    'linux.no-default': 'Ei oletuspikanäppäintä',
    'setting.notifications': 'Ilmoitukset',
    'notify.label': 'Lähetä minulle ilmoituksia',
    'notify.state.default': 'Kytke kytkin päälle ja salli ilmoitukset selaimen kyselyssä.',
    'notify.state.granted': 'Päällä. Anthkeys voi lähettää sinulle ilmoituksia.',
    'notify.state.denied': 'Estetty. Salli ilmoitukset tälle sivustolle selaimen asetuksista.',
    'notify.state.unsupported': 'Tämä selain ei voi näyttää ilmoituksia.',
    'notify.state.off': 'Sallittu, mutta pois päältä.',
    'notify.test': 'Lähetä testi-ilmoitus',
    'notify.checkNow': 'Tarkista päivitykset nyt',
    'notify.check.upToDate': 'Sinulla on uusin versio.',
    'notify.check.newer': 'v{ver} on valmis. Avaa Anthkeys päivittääksesi.',
    'notify.check.working': 'Tarkistetaan…',
    'notify.check.failed': 'Tarkistus ei onnistunut. Yritä myöhemmin uudelleen.',
    'notify.test.title': 'Testi-ilmoitus',
    'notify.test.body': 'Ilmoitukset toimivat.',
    'notify.rooms': 'Live-tilojen ilmoitukset',
    'notify.rooms-note': 'Ilmoita, kun laite liittyy huoneeseeni tai poistuu, soittaa minulle, akun virta on vähissä tai lähettää muistutuksen.',
    'notify.room.join.title': 'Laite liittyi',
    'notify.room.join.body': '{0} liittyi huoneeseesi',
    'notify.room.ring.title': 'Soitto',
    'notify.room.ring.body': '{0} etsii sinua',
    'notify.room.leave.title': 'Laite poistui',
    'notify.room.leave.body': '{0} poistui huoneestasi',
    'notify.room.batt.title': 'Akku vähissä',
    'notify.room.batt.body': '{0}: akussa {1} %',
    'notify.room.note.title': 'Muistiinpano huoneessa',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Muokkausnäppäin',
    'title': 'Pikanäppäimet',
    'subtitle': 'Yhteiset pikakuvakkeet jokaiselle alustalle',
    'cat.editing': 'Muokkaus',
    'cat.navigation': 'Navigointi',
    'cat.system': 'Järjestelmä',
    'cat.browser': 'Selain',
    'cat.terminal': 'Terminaali',
    'cat.desktop': 'Työpöytä',
    'cat.screenshots': 'Kuvakaappauksia',
    'cat.window': 'Ikkuna',
    'cat.power-user': 'Tehokäyttäjä',
    'cat.advanced': 'Edistynyt',
    'cat.code-editor': 'Koodieditori',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Toiminta',
    'th.anthkey': 'Pikakuvake',
    'action.copy': 'Kopioida',
    'action.cut': 'Leikata',
    'action.paste': 'Liitä',
    'action.select-all': 'Valitse Kaikki',
    'action.undo': 'Kumoa',
    'action.redo': 'Toista',
    'action.save': 'Tallentaa',
    'action.find': 'Löytää',
    'action.new-tab': 'Uusi välilehti',
    'action.close-tab': 'Sulje välilehti',
    'action.switch-window': 'Vaihda ikkunaa',
    'action.lock-screen': 'Lukitusnäyttö',
    'action.screenshot': 'Kuvakaappaus',
    'action.open-terminal': 'Avaa Terminaali',
    'action.close-window': 'Sulje ikkuna',
    'action.show-file-manager': 'Näytä Tiedostonhallinta',
    'action.switch-workspace': 'Vaihda työtilaa',
    'action.show-desktop': 'Näytä työpöytä',
    'action.app-menu': 'Sovellusvalikko',
    'action.switch-app': 'Vaihda sovellusta',
    'action.spotlight-search': 'Spotlight-haku',
    'action.quit-app': 'Lopeta sovellus',
    'action.force-quit': 'Pakota lopettamaan',
    'action.hide-app': 'Piilota sovellus',
    'action.mission-control': 'Tehtävän hallinta',
    'action.minimize': 'Minimoida',
    'action.task-view': 'Tehtävänäkymä',
    'action.file-explorer': 'Tiedostonhallinta',
    'action.settings': 'Asetukset',
    'action.minimize-all': 'Minimoi kaikki',
    'action.toggle-floating': 'Vaihda kelluva',
    'action.toggle-fullscreen': 'Koko näyttö päälle/pois',
    'action.app-launcher': 'Sovellusten käynnistysohjelma',
    'action.open-file-manager': 'Avaa Tiedostonhallinta',
    'action.overview': 'Yleiskatsaus',
    'action.caps-lock-toggle': 'Caps Lock -kytkin',
    'action.open-files': 'Avaa Tiedostot',
    'action.run': 'Juokse',
    'action.open-launcher': 'Avaa Launcher',
    'action.emoji-picker': 'Emojin valitsin',
    'action.notifications': 'Ilmoitukset',
    'action.clipboard-history': 'Leikepöydän historia',
    'action.screenshot-area': 'Kuvakaappausalue',
    'action.character-picker': 'Hahmon valitsin',
    'action.screenshot-window': 'Screenshot-ikkuna',
    'action.dictionary': 'Haku sanakirjasta',
    'action.downloads': 'Lataukset-kansio',
    'action.empty-trash': 'Tyhjennä roskakori',
    'action.virtual-desktop-new': 'Uusi virtuaalinen työpöytä',
    'action.virtual-desktop-switch': 'Vaihda virtuaalityöpöytää',
    'action.virtual-desktop-close': 'Sulje Virtual Desktop',
    'action.quick-link-menu': 'Pikalinkkivalikko',
    'action.project-pane': 'Projektiruutu',
    'action.show-files': 'Näytä tiedostot',
    'action.switch-user': 'Vaihda käyttäjää',
    'action.record-screen': 'Tallennusnäyttö',
    'action.status-area': 'Tila-alue',
    'action.browser-bookmarks': 'Kirjanmerkkien hallinta',
    'action.browser-history': 'Historia',
    'action.browser-devtools': 'DevTools',
    'action.browser-zoom-in': 'Lähennä',
    'action.browser-zoom-out': 'Loitonna',
    'action.browser-zoom-reset': 'Zoomin nollaus',
    'action.browser-fullscreen': 'Koko näyttö',
    'action.browser-downloads': 'Lataukset',
    'action.terminal-new-window': 'Uusi pääteikkuna',
    'action.terminal-clear': 'Tyhjennä pääte',
    'action.terminal-search': 'Terminaalin haku',
    'action.terminal-font-zoom': 'Päätteen fontin zoomaus',
    'action.text-word-left': 'Sana vasen',
    'action.text-word-right': 'Sana oikein',
    'action.text-line-start': 'Linjan aloitus',
    'action.text-line-end': 'Linjan loppu',
    'action.text-delete-word': 'Poista Word',
    'action.paste-plain': 'Liitä tavallinen teksti',
    'action.duplicate': 'Kopioi',
    'action.reopen-tab': 'Avaa Suljettu välilehti uudelleen',
    'action.next-tab': 'Seuraava välilehti',
    'action.prev-tab': 'Edellinen välilehti',
    'action.browser-incognito': 'Uusi incognito-ikkuna',
    'action.browser-clear-history': 'Tyhjennä viimeaikainen historia',
    'action.browser-address-bar': 'Kohdista osoitepalkki',
    'action.editor-quick-open': 'Pika avaus',
    'action.editor-command-palette': 'Komentopaletti',
    'action.editor-sidebar': 'Vaihda sivupalkki',
    'action.editor-terminal-toggle': 'Päätepaneeli päälle/pois',
    'action.editor-multicursor': 'Monikohdistin',
    'action.editor-line-comment': 'Vaihda rivin kommentti',
    'action.editor-format': 'Muotoile asiakirja',
    'action.dictation': 'Sanelu',
    'action.screen-recording': 'Näytön tallennus',
    'action.widgets': 'Widgetit',
    'action.game-bar': 'Pelibaari',
    'action.browser-new-window': 'Uusi selainikkuna',
    'action.browser-save-page': 'Tallenna sivu nimellä',
    'btn.advanced': 'Edistyneet pikanäppäimet',
    'cat.all': 'Kaikki',
    'cat.favorites': 'Suosikit',
    'cat.collapse': 'Kutista kaikki',
    'cat.expand': 'Laajenna kaikki',
    'btn.save': 'Tallentaa',
    'msg.saved': 'Asetukset tallennettu!',
    'msg.copied': 'Kopioitu!',
    'search.placeholder': 'Etsi…',
    'search.results': 'Tulokset: {n}',
    'search.noresults': 'Ei tuloksia',
    'btn.basic': 'Peruspikanäppäimet',
    'btn.reset': 'Nollaa kaikki',
    'btn.export': 'Viedä',
    'btn.import': 'Tuoda',
    'settings.customization': 'Mukauta',
    'settings.general': 'General',
    'setting.theme': 'Teema',
    'setting.presets': 'Tyyli',
    'setting.accent': 'Aksenttiväri',
    'setting.wallpaper': 'Mukautettu taustakuva',
    'settings.title': 'Asetukset',
    'setting.style': 'Suunnittelutyyli',
    'setting.text-size': 'Tekstin koko',
    'setting.font': 'Fontti',
    'setting.language': 'Kieli',
    'setting.key-style': 'Avaimen sidontatyyli',
    'setting.mod-style': 'OS-muokkausmerkinnät',
    'setting.blur': 'Taustan hämärtyminen',
    'setting.compact': 'Kompakti tila',
    'setting.animations': 'Animaatiot',
    'animations.label': 'Vähennä liikettä',
    'setting.custom-anthkeys': 'Mukautetut pikanäppäimet',
    'setting.about': 'Tietoja',
    'compact.label': 'Kompakti näyttö',
    'custom.none': 'Ei vielä mukautettuja pikanäppäimiä',
    'custom.action-placeholder': 'Toiminnon nimi',
    'custom.anthkey-placeholder': 'Pikanäppäin (esim. Ctrl+Shift+Z)',
    'translate.summary': '+ Osallistu käännökseen',
    'theme.light': 'Kevyt',
    'theme.dark': 'Tumma',
    'theme.device': 'Laitteen teema',
    'theme.ocean': 'Valtameri',
    'theme.forest': 'Metsä',
    'theme.sunset': 'Auringonlasku',
    'theme.lavender': 'Laventeli',
    'theme.midnight': 'Keskiyö',
    'theme.coral': 'Koralli',
    'theme.mint': 'Minttu',
    'theme.sky': 'Taivas',
    'theme.rose': 'Ruusu',
    'theme.amber': 'Keltainen',
    'theme.slate': 'Liuskekivi',
    'theme.cherry': 'Kirsikka',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Tähtisumu',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragdi',
    'theme.peach': 'Persikka',
    'theme.storm': 'Myrsky',
    'theme.desert': 'Aavikko',
    'theme.glade': 'Glade',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kaakao',
    'theme.twilight': 'Iltahämärä',
    'theme.arctic': 'Arktinen',
    'theme.meadow': 'Niitty',
    'theme.volcano': 'Tulivuori',
    'theme.lagoon': 'Laguuni',
    'theme.autumn': 'Syksy',
    'theme.blossom': 'Blossom',
    'theme.canyon': 'Kanjoni',
    'theme.frost': 'Frost',
    'theme.galaxy': 'Galaxy',
    'style.m3': 'Materiaali 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE plasma',
    'distro.cosmic': 'KOSMINEN',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Teksti',
    'mod.symbol': 'Symbolit',
    'blur.label': 'Sumenna peittokuva tausta',
    'lang.auto': 'Laitteen kieli',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Valitse kuva',
    'wallpaper.drop': 'Pudota kuva tähän',
    'note.equals': '= Komento',
    'note.win': '= Windows-avain',
    'note.super': '= Windows/komentonäppäin',
    'note.search': '= Käynnistysavain',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Sovellukset',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split Editor',
    'app.vscode-goto-def': 'Siirry kohtaan Määritelmä',
    'app.vscode-peek-def': 'Peek määritelmä',
    'app.vscode-rename': 'Nimeä symboli uudelleen',
    'app.vscode-goto-line': 'Siirry riville',
    'app.vscode-goto-symbol': 'Siirry kohtaan Symboli tiedostossa',
    'app.vscode-find-files': 'Etsi tiedostoista',
    'app.vscode-quick-fix': 'Pikakorjaus',
    'app.vscode-go-back': 'Mene takaisin',
    'app.vscode-zen': 'Zen-tila',
    'app.vscode-open-recent': 'Avaa Viimeisin tiedosto',
    'app.vscode-trigger-suggest': 'Laukaisuehdotus',
    'app.figma-move': 'Siirrä työkalu',
    'app.figma-rectangle': 'Suorakulmio',
    'app.figma-ellipse': 'Ellipsi',
    'app.figma-text': 'Teksti',
    'app.figma-frame': 'Kehys',
    'app.figma-zoom-fit': 'Zoomaa sopivaksi',
    'app.figma-group': 'ryhmä',
    'app.figma-ungroup': 'Pura ryhmittely',
    'app.figma-toggle-ui': 'Vaihda käyttöliittymä',
    'app.figma-export': 'Viedä',
    'app.figma-copy-props': 'Kopioi ominaisuudet',
    'app.figma-paste-props': 'Liitä ominaisuudet',
    'app.ps-move': 'Siirrä työkalu',
    'app.ps-marquee': 'Marquee',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Harjata',
    'app.ps-eraser': 'Pyyhekumi',
    'app.ps-zoom': 'Zoomaustyökalu',
    'app.ps-new-layer': 'Uusi kerros',
    'app.ps-merge-layers': 'Yhdistä tasot',
    'app.ps-transform': 'Ilmainen muunnos',
    'app.ps-deselect': 'Poista valinta',
    'app.ps-fill': 'Täyttää',
    'app.ps-levels': 'Tasot',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Uusi välilehti',
    'app.terminal-close-tab': 'Sulje välilehti',
    'app.terminal-next-tab': 'Seuraava välilehti',
    'app.terminal-prev-tab': 'Edellinen välilehti',
    'app.terminal-search': 'Haku',
    'app.terminal-clear': 'Selkeä',
    'app.slack-quick-switcher': 'Pikakytkin',
    'app.slack-mark-read': 'Merkitse kaikki luetuiksi',
    'app.slack-sidebar': 'Vaihda sivupalkki',
    'app.slack-next-unread': 'Seuraava lukematon',
    'app.slack-prev-unread': 'Edellinen lukematon',
    'app.slack-thread': 'Avaa ketju',
    'app.slack-search': 'Haku',
    'app.slack-files': 'Selaa tiedostoja',
    'app.devtools-inspect': 'Tarkasta elementti',
    'app.devtools-console': 'Konsoli paneeli',
    'app.devtools-sources': 'Hae kaikista tiedostoista',
    'app.devtools-command': 'Komentovalikko',
    'app.devtools-device': 'Laitetyökalupalkki päälle/pois',
    'app.devtools-drawer': 'Vaihda vetolaatikko',
    'app.devtools-screenshot': 'Ota kuvakaappaus',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Pikakytkin',
    'app.obsidian-back': 'Mene takaisin',
    'app.obsidian-forward': 'Mene eteenpäin',
    'app.obsidian-search': 'Hae nykyisestä tiedostosta',
    'app.obsidian-command': 'Komentopaletti',
    'app.obsidian-graph': 'Avaa kaavionäkymä',
    'app.obsidian-new-note': 'Uusi huomautus',
    'app.obsidian-preview': 'Esikatselu päälle/pois',
    'app.obsidian-pin': 'Kiinnitä huomautus',
    'app.obsidian-tag-pane': 'Avaa Tag Pane',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Etsi kaikkialta',
    'app.jb-goto-file': 'Siirry kohtaan Tiedosto',
    'app.jb-recent-files': 'Viimeisimmät tiedostot',
    'app.jb-nav-back': 'Navigoi Takaisin',
    'app.jb-nav-forward': 'Navigoi eteenpäin',
    'app.jb-refactor-rename': 'Nimeä uudelleen',
    'app.jb-extract-method': 'Poistomenetelmä',
    'app.jb-format-code': 'Alusta koodi uudelleen',
    'app.jb-goto-implementation': 'Siirry kohtaan Toteutus',
    'app.jb-find-usage': 'Etsi käyttötapoja',
    'app.jb-run': 'Juokse',
    'app.jb-debug': 'Debug',
    'ctx.copy': 'Kopioi pikakuvake',
    'ctx.copy-action': 'Kopioi toiminto + pikanäppäin',
    'about.site': 'Tietoa sivustosta',
    'about.site-desc': 'Anthkeys on haettava hakemisto näppäimistöoikoteille Windowsille, macOS:lle, Linuxille, ChromeOS:lle ja suosituille sovelluksille. Se toimii offline PWA:na.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Arkistoi',
    'app.gmail-compose': 'Uusi viesti',
    'app.gmail-forward': 'Välitä edelleen',
    'app.gmail-inbox': 'Siirry saapuneisiin',
    'app.gmail-mark-read': 'Merkitse luetuksi',
    'app.gmail-reply': 'Vastaa',
    'app.gmail-reply-all': 'Vastaa kaikille',
    'app.gmail-search': 'Hae sähköposteista',
    'app.yt-captions': 'Tekstitykset päälle/pois',
    'app.yt-fullscreen': 'Kokonäyttö',
    'app.yt-mute': 'Mykistä',
    'app.yt-play-pause': 'Toista / keskeytä',
    'app.yt-seek-back': '10 sekuntia taaksepäin',
    'app.yt-seek-fwd': '10 sekuntia eteenpäin',
    'app.yt-vol-down': 'Hiljennä ääntä',
    'app.yt-vol-up': 'Nosta ääntä',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Lataa Gististä',
    'cloud.error': 'Synkronointivirhe',
    'cloud.gist-id': 'Gist-tunnus',
    'cloud.gist-placeholder': 'Liitä Gist-tunnus tai URL',
    'cloud.saved': 'Pilviasetukset tallennettu!',
    'cloud.title': 'Pilvisynkronointi',
    'cloud.token': 'GitHub-tunniste',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Lähetä Gistiin',
    'cmp.btn': '⇄ Vertaa',
    'cmp.with': 'verrattuna',
    'dict.head': 'Näppäinselitteet',
    'dict.key': 'Näppäin',
    'filter.menu': 'Suodattimet',
    'help.click-copy': 'Napsauta oikotietä kopioidaksesi sen',
    'help.close': 'Sulje',
    'help.compare': 'Vertaa oikoteitä toisen alustan kanssa',
    'help.help': 'Näytä tämä ohje',
    'help.legend': 'Kutista / laajenna luokkia',
    'help.search': 'Kohdista haku',
    'help.settings': 'Avaa asetukset',
    'help.platform': 'Vaihda alustaa',
    'help.theme': 'Vaalea tai tumma tila',
    'help.legend-open': 'Avaa näppäinselitys',
    'help.expand': 'Laajenna tai supistele kaikki luokat',
    'help.release': 'Katso, mitä uutta on',
    'help.navigate': 'Siirry tuloksissa',
    'help.copy': 'Kopioi valittu oikotie',
    'help.search-escape': 'Tyhjennä haku ja palaa takaisin',
    'help.expand-all-done': 'Kaikki luokat laajennettu',
    'help.collapse-all-done': 'Kaikki luokat supistettu',
    'help.title': 'Ohje',
    'help.whatsnew': 'Avaa Mitä uutta',
    'install.cta': 'Asenna',
    'install.text': 'Asenna Anthkeys käyttöä offline-tilassa varten',
    'page.title': 'Oikotiet - Anthkeys',
    'quiz.choose': 'Mitä tämä oikotie tekee?',
    'quiz.close': 'Sulje',
    'quiz.correct': 'Oikein!',
    'quiz.diff.easy': 'Helppo',
    'quiz.diff.hard': 'Vaikea',
    'quiz.diff.medium': 'Keskitaso',
    'quiz.done': 'Tietovisa valmis!',
    'quiz.streak': 'Putki',
    'quiz.best': 'Ennätys',
    'quiz.accuracy': 'Tarkkuus',
    'quiz.games': 'Pelit',
    'quiz.highscore': 'Ennätys: {0}',
    'quiz.next': 'Seuraava',
    'quiz.no-data': 'Visaan ei ole saatavilla oikoteitä',
    'quiz.restart': 'Aloita alusta',
    'quiz.score': 'Pisteet: {0}/{1}',
    'quiz.start': 'Aloita tietovisa',
    'quiz.title': 'Oikotie-tietovisa',
    'quiz.type-action': 'Kirjoita toiminnon nimi:',
    'quiz.type-shortcut': 'Kirjoita oikotie:',
    'quiz.wrong': 'Väärin!',
    'setting.tip': 'Päivän vinkki',
    'settings.search': 'Hae asetuksista…',
    'theme.auto': '⏰ Automaattinen (ajan mukaan)',
    'tip.label': 'Vinkki',
    'wallpaper.remove': 'Poista taustakuva',
    'offline.badge': 'Offline',
    'offline.toast': 'Olet offline \u2014 Anthkeys toimii välimuistista.',
    'net.label': 'Yhteys',
    'net.online': 'Online',
    'net.wifi': 'Avaa Wi-Fi-asetukset',
    'net.toast': 'Avaa laitteen Wi-Fi-asetukset yhdistääksesi uudelleen.',
    'net.android': 'Android ei salli verkkosivustojen avata järjestelmän asetuksia. Avaa Wi-Fi-asetukset laitteesi Asetukset-sovelluksesta.',
    'whatsnew.sub': 'Anthkeysin viimeaikaiset muutokset',
    'whatsnew.title': 'Mitä uutta',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Uusi sivu',
    'app.notion-quick-find': 'Pikahaku',
    'app.notion-toggle-sidebar': 'Näytä/piilota sivupalkki',
    'app.notion-bold': 'Lihavointi',
    'app.notion-italic': 'Kursivointi',
    'app.notion-duplicate': 'Monista',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Uusi tehtävä',
    'app.linear-search': 'Haku',
    'app.linear-command': 'Komentovalikko',
    'app.linear-inbox': 'Saapuneet',
    'app.linear-active': 'Aktiiviset tehtävät',
    'app.linear-projects': 'Projektit',
    'cat.blender': 'Blender',
    'app.blender-add': 'Lisää objekti',
    'app.blender-move': 'Siirrä',
    'app.blender-rotate': 'Kierrä',
    'app.blender-scale': 'Skaalaa',
    'app.blender-extrude': 'Pursota',
    'app.blender-edit-mode': 'Vaihda muokkaustilaan',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Tuo media',
    'app.resolve-save': 'Tallenna projekti',
    'app.resolve-undo': 'Kumoa',
    'app.resolve-redo': 'Tee uudelleen',
    'app.resolve-split': 'Jaa leike',
    'app.resolve-play': 'Toista / Keskeytä',
    'cat.krita': 'Krita',
    'app.krita-new': 'Uusi asiakirja',
    'app.krita-save': 'Tallenna',
    'app.krita-brush': 'Vapaasivellin',
    'app.krita-eraser': 'Kumi',
    'app.krita-fill': 'Täytä',
    'app.krita-mirror': 'Peilausnäkymä',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Toista / Pysäytä',
    'app.audacity-record': 'Tallenna ääni',
    'app.audacity-undo': 'Kumoa',
    'app.audacity-redo': 'Tee uudelleen',
    'app.audacity-export': 'Vie ääni',
    'app.audacity-select-all': 'Valitse kaikki',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Pikavaihto',
    'app.discord-search': 'Haku',
    'app.discord-mark-read': 'Merkitse kaikki luetuiksi',
    'app.discord-settings': 'Käyttäjäasetukset',
    'app.discord-pins': 'Kiinnitetyt viestit',
    'app.discord-mute': 'Mykistyksen vaihto',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Uusi sähköposti',
    'app.outlook-send': 'Lähetä',
    'app.outlook-reply': 'Vastaa',
    'app.outlook-forward': 'Välitä',
    'app.outlook-search': 'Haku',
    'app.outlook-calendar': 'Siirry kalenteriin',
    'search.didyoumean': 'Tarkoititko {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Yhdistä alaspäin',
    'app.gimp-duplicate-layer': 'Monista taso',
    'app.gimp-quick-mask': 'Pikamaskin vaihto',
    'app.gimp-new-layer': 'Uusi taso',
    'app.gimp-zoom-in': 'Suurenna',
    'app.gimp-toggle-guides': 'Näytä/piilota ohjausviivat',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Aloita / lopeta suoratoisto',
    'app.obs-start-record': 'Aloita / lopeta tallennus',
    'app.obs-studio-mode': 'Studiotila',
    'app.obs-mute': 'Mykistyksen vaihto',
    'app.obs-fullscreen': 'Koko näytön projektori',
    'app.obs-screenshot': 'Ota kuvakaappaus',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Aloita alusta',
    'app.ppt-from-current': 'Aloita nykyiseltä dialta',
    'app.ppt-new-slide': 'Uusi dia',
    'app.ppt-duplicate-slide': 'Monista dia',
    'app.ppt-group': 'Ryhmitä',
    'app.ppt-ungroup': 'Pura ryhmitys',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosumma',
    'app.xls-fill-down': 'Täytä alaspäin',
    'app.xls-table': 'Lisää taulukko',
    'app.xls-goto': 'Siirry soluun',
    'app.xls-new-sheet': 'Lisää uusi välilehti',
    'app.xls-filter': 'Suodattimen vaihto',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Lisää kommentti',
    'app.gdocs-footnote': 'Lisää alaviite',
    'app.gdocs-link': 'Lisää linkki',
    'app.gdocs-wordcount': 'Sanalaskuri',
    'app.gdocs-copy-format': 'Kopioi muotoilu',
    'app.gdocs-paste-format': 'Liitä muotoilu',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Muotoile valuutaksi',
    'app.gsheets-percent': 'Muotoile prosentiksi',
    'app.gsheets-link': 'Lisää linkki',
    'app.gsheets-filter': 'Suodattimen vaihto',
    'app.gsheets-explore': 'Tutki',
    'app.gsheets-fill-down': 'Täytä alaspäin',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Valintatyökalu',
    'app.pr-razor': 'Partaterätyökalu',
    'app.pr-cut': 'Leikkaa toistopään kohdalla',
    'app.pr-sequence': 'Uusi sekvenssi',
    'app.pr-match-frame': 'Yhdistä ruutu',
    'app.pr-render': 'Renderöi in–out',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Uusi kompositio',
    'app.ae-ram-preview': 'RAM-esikatselu',
    'app.ae-split': 'Jaa taso',
    'app.ae-precompose': 'Esikomponoi',
    'app.ae-grid': 'Ruudukon vaihto',
    'app.ae-purge': 'Tyhjennä kaikki muisti',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Etsi toiminto',
    'app.as-run': 'Suorita',
    'app.as-debug': 'Suorita virheenkorjaus',
    'app.as-generate': 'Luo koodia',
    'app.as-reformat': 'Muotoile koodi uudelleen',
    'app.as-rename': 'Nimeä uudelleen',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Komentoalusta',
    'app.sub-goto-anything': 'Siirry mihin tahansa',
    'app.sub-select-occurrence': 'Valitse seuraava esiintymä',
    'app.sub-toggle-sidebar': 'Näytä/piilota sivupalkki',
    'app.sub-split-panes': 'Jako: 2 saraketta',
    'app.sub-find-files': 'Etsi tiedostoista',
    'custom-apps.title': 'Mukautetut sovellukset',
    'custom-apps.none': 'Ei vielä mukautettuja sovelluksia',
    'custom-apps.name-placeholder': 'Sovelluksen nimi (esim. ChatGPT)',
    'custom-apps.add-app': 'Lisää sovellus',
    'custom-apps.add-shortcut': 'Lisää pikanäppäin',
    'custom-apps.delete-app': 'Poista sovellus',
    'search.everywhere': 'Hae kaikista alustoista kerralla',
};;

i18n.fr = {
    'linux.no-default': 'Aucun raccourci par défaut',
    'setting.notifications': 'Notifications',
    'notify.label': 'M’envoyer des notifications',
    'notify.state.default': 'Activez l’interrupteur et autorisez les notifications dans l’invite du navigateur.',
    'notify.state.granted': 'Activé. Anthkeys peut vous envoyer des notifications.',
    'notify.state.denied': 'Bloqué. Autorisez les notifications pour ce site dans les paramètres de votre navigateur.',
    'notify.state.unsupported': 'Ce navigateur ne peut pas afficher les notifications.',
    'notify.state.off': 'Autorisé, mais désactivé.',
    'notify.test': 'Envoyer une notification de test',
    'notify.checkNow': 'Rechercher les mises à jour',
    'notify.check.upToDate': 'Vous avez la dernière version.',
    'notify.check.newer': 'La version v{ver} est prête. Ouvrez Anthkeys pour mettre à jour.',
    'notify.check.working': 'Vérification…',
    'notify.check.failed': 'Impossible de vérifier pour l\'instant. Réessayez plus tard.',
    'notify.test.title': 'Notification de test',
    'notify.test.body': 'Les notifications fonctionnent.',
    'notify.rooms': 'Alertes de salon en direct',
    'notify.rooms-note': 'Préviens-moi quand un appareil rejoint mon salon ou le quitte, sonne, a une batterie faible ou m\'envoie une note.',
    'notify.room.join.title': 'Appareil rejoint',
    'notify.room.join.body': '{0} a rejoint votre salon',
    'notify.room.ring.title': 'Sonnerie',
    'notify.room.ring.body': '{0} vous cherche',
    'notify.room.leave.title': 'Appareil parti',
    'notify.room.leave.body': '{0} a quitté votre salon',
    'notify.room.batt.title': 'Batterie faible',
    'notify.room.batt.body': '{0} est à {1} %',
    'notify.room.note.title': 'Note dans le salon',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modificateur',
    'title': 'Raccourcis',
    'subtitle': 'Raccourcis courants pour chaque plateforme',
    'cat.editing': 'Édition',
    'cat.navigation': 'Navigation',
    'cat.system': 'Système',
    'cat.browser': 'Navigateur',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Bureau',
    'cat.screenshots': 'Captures',
    'cat.window': 'Fenêtre',
    'cat.power-user': 'Utilisateur avancé',
    'cat.advanced': 'Avancé',
    'cat.code-editor': 'Éditeur de code',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'Chrome OS',
    'th.action': 'Action',
    'th.anthkey': 'Raccourci',
    'action.copy': 'Copier',
    'action.cut': 'Couper',
    'action.paste': 'Coller',
    'action.select-all': 'Tout sélectionner',
    'action.undo': 'Annuler',
    'action.redo': 'Rétablir',
    'action.save': 'Enregistrer',
    'action.find': 'Rechercher',
    'action.new-tab': 'Nouvel onglet',
    'action.close-tab': 'Fermer l’onglet',
    'action.switch-window': 'Changer fenêtre',
    'action.lock-screen': 'Verrouiller écran',
    'action.screenshot': 'Capture d’écran',
    'action.open-terminal': 'Ouvrir terminal',
    'action.close-window': 'Fermer fenêtre',
    'action.show-file-manager': 'Afficher gestionnaire',
    'action.switch-workspace': 'Changer espace travail',
    'action.show-desktop': 'Afficher bureau',
    'action.app-menu': 'Menu applications',
    'action.switch-app': 'Changer app',
    'action.spotlight-search': 'Recherche Spotlight',
    'action.quit-app': 'Quitter app',
    'action.force-quit': 'Forcer à quitter',
    'action.hide-app': 'Masquer app',
    'action.mission-control': 'Contrôle mission',
    'action.minimize': 'Réduire',
    'action.task-view': 'Vue des tâches',
    'action.file-explorer': 'Explorateur fichiers',
    'action.settings': 'Paramètres',
    'action.minimize-all': 'Réduire tout',
    'action.toggle-floating': 'Basculer flottant',
    'action.toggle-fullscreen': 'Plein écran',
    'action.app-launcher': 'Lanceur applications',
    'action.open-file-manager': 'Ouvrir gestionnaire',
    'action.overview': 'Vue d’ensemble',
    'action.caps-lock-toggle': 'Verrouillage maj',
    'action.open-files': 'Ouvrir fichiers',
    'action.run': 'Exécuter',
    'action.open-launcher': 'Ouvrir lanceur',
    'action.emoji-picker': 'Sélecteur d’emoji',
    'action.notifications': 'Notifications',
    'action.clipboard-history': 'Historique presse-papier',
    'action.screenshot-area': 'Zone capture écran',
    'action.character-picker': 'Sélecteur caractères',
    'action.screenshot-window': 'Capture fenêtre',
    'action.dictionary': 'Dictionnaire',
    'action.downloads': 'Dossier téléchargements',
    'action.empty-trash': 'Vider corbeille',
    'action.virtual-desktop-new': 'Nouveau bureau virtuel',
    'action.virtual-desktop-switch': 'Changer bureau virtuel',
    'action.virtual-desktop-close': 'Fermer bureau virtuel',
    'action.quick-link-menu': 'Menu liens rapides',
    'action.project-pane': 'Volet Projeter',
    'action.show-files': 'Afficher fichiers',
    'action.switch-user': 'Changer utilisateur',
    'action.record-screen': 'Enregistrer écran',
    'action.status-area': 'Zone d’état',
    'action.browser-bookmarks': 'Gestionnaire de favoris',
    'action.browser-history': 'Historique',
    'action.browser-devtools': 'Outils de développement',
    'action.browser-zoom-in': 'Zoom avant',
    'action.browser-zoom-out': 'Zoom arrière',
    'action.browser-zoom-reset': 'Réinitialiser le zoom',
    'action.browser-fullscreen': 'Plein écran',
    'action.browser-downloads': 'Téléchargements',
    'action.terminal-new-window': 'Nouvelle fenêtre terminal',
    'action.terminal-clear': 'Effacer le terminal',
    'action.terminal-search': 'Rechercher dans le terminal',
    'action.terminal-font-zoom': 'Zoom de police',
    'action.text-word-left': 'Mot gauche',
    'action.text-word-right': 'Mot droite',
    'action.text-line-start': 'Début de ligne',
    'action.text-line-end': 'Fin de ligne',
    'action.text-delete-word': 'Supprimer le mot',
    'action.paste-plain': 'Coller du texte brut',
    'action.duplicate': 'Double',
    'action.reopen-tab': 'Rouvrir l\'onglet fermé',
    'action.next-tab': 'Onglet suivant',
    'action.prev-tab': 'Onglet précédent',
    'action.browser-incognito': 'Nouvelle fenêtre de navigation privée',
    'action.browser-clear-history': 'Effacer l\'historique récent',
    'action.browser-address-bar': 'Barre d\'adresse de focus',
    'action.editor-quick-open': 'Ouverture rapide',
    'action.editor-command-palette': 'Palette de commandes',
    'action.editor-sidebar': 'Basculer la barre latérale',
    'action.editor-terminal-toggle': 'Basculer le panneau de connexion',
    'action.editor-multicursor': 'Multi-Curseur',
    'action.editor-line-comment': 'Basculer le commentaire de la ligne',
    'action.editor-format': 'Formater le document',
    'action.dictation': 'Dictée',
    'action.screen-recording': 'Enregistrement d\'écran',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Barre de jeu',
    'action.browser-new-window': 'Nouvelle fenêtre du navigateur',
    'action.browser-save-page': 'Enregistrer la page sous',
    'btn.advanced': 'Raccourcis avancés',
    'cat.all': 'Tous',
    'cat.favorites': 'Favoris',
    'cat.collapse': 'Tout réduire',
    'cat.expand': 'Tout développer',
    'btn.save': 'Sauvegarder',
    'msg.saved': 'Paramètres enregistrés !',
    'msg.copied': 'Copié!',
    'search.placeholder': 'Rechercher des raccourcis…',
    'search.results': 'Résultats : {n}',
    'search.noresults': 'Aucun résultat',
    'btn.basic': 'Raccourcis de base',
    'btn.reset': 'Réinitialiser',
    'btn.export': 'Exporter',
    'btn.import': 'Importer',
    'settings.customization': 'Personnaliser',
    'settings.general': 'Général',
    'setting.theme': 'Thème',
    'setting.presets': 'Style',
    'setting.accent': 'Couleur d’accent',
    'setting.wallpaper': 'Fond d’écran',
    'setting.style': 'Style design',
    'settings.title': 'Paramètres',
    'setting.text-size': 'Taille texte',
    'setting.font': 'Police',
    'setting.language': 'Langue',
    'setting.key-style': 'Style raccourci',
    'setting.mod-style': 'Étiquettes modificateurs',
    'setting.blur': 'Flou arrière-plan',
    'setting.compact': 'Mode compact',
    'setting.animations': 'Animations',
    'animations.label': 'Réduire les mouvements',
    'setting.custom-anthkeys': 'Raccourcis personnalisés',
    'setting.about': 'À propos',
    'compact.label': 'Affichage compact',
    'custom.none': 'Aucun raccourci personnalisé',
    'custom.action-placeholder': 'Nom de l’action',
    'custom.anthkey-placeholder': 'Raccourci (ex. Ctrl+Maj+Z)',
    'translate.summary': '+ Contribuer une traduction',
    'theme.light': 'Clair',
    'theme.dark': 'Sombre',
    'theme.device': 'Thème appareil',
    'theme.ocean': 'Océan',
    'theme.forest': 'Forêt',
    'theme.sunset': 'Coucher soleil',
    'theme.lavender': 'Lavande',
    'theme.midnight': 'Minuit',
    'theme.coral': 'Corail',
    'theme.mint': 'Menthe',
    'theme.sky': 'Ciel',
    'theme.rose': 'Rose',
    'theme.amber': 'Ambre',
    'theme.slate': 'Ardoise',
    'theme.cherry': 'Cerise',
    'theme.tundra': 'Toundra',
    'theme.nebula': 'Nébuleuse',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Émeraude',
    'theme.peach': 'Pêche',
    'theme.storm': 'Tempête',
    'theme.desert': 'Désert',
    'theme.glade': 'Clairière',
    'theme.aurora': 'Aurore',
    'theme.cocoa': 'Cacao',
    'theme.twilight': 'Crépuscule',
    'theme.arctic': 'Arctique',
    'theme.meadow': 'Prairie',
    'theme.volcano': 'Volcan',
    'theme.lagoon': 'Lagune',
    'theme.autumn': 'Automne',
    'theme.blossom': 'Fleurir',
    'theme.canyon': 'Canyon',
    'theme.frost': 'Gel',
    'theme.galaxy': 'Galaxie',
    'style.m3': 'Matériel 3',
    'style.ios': 'IOS',
    'style.windows': 'Fenêtres',
    'style.linux': 'Linux',
    'style.android': 'Androïde',
    'style.macos': 'macOS',
    'style.chromeos': 'Chrome OS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'Plasma KDE',
    'distro.cosmic': 'COSMIQUE',
    'distro.hyprland': 'Hyprlande',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Texte',
    'mod.symbol': 'Symboles',
    'blur.label': 'Flou de la superposition',
    'lang.auto': 'Langue de l’appareil',
    'lang.note': 'Les traductions ne sont pas toutes complètes — le texte manquant apparaît en anglais. Pour ajouter ou améliorer une traduction, voir ci-dessous.',
    'wallpaper.choose': 'Choisir image',
    'wallpaper.drop': 'Déposer image ici',
    'note.equals': '= Commande',
    'note.win': '= touche Windows',
    'note.super': '= Windows/Touche Commande',
    'note.search': '= Touche de lancement',
    'dict.toggle': '⌨ Légende des touches',
    'tab.apps': 'Applications',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Éditeur de fractionnement',
    'app.vscode-goto-def': 'Aller à la définition',
    'app.vscode-peek-def': 'Définition de coup d\'oeil',
    'app.vscode-rename': 'Renommer le symbole',
    'app.vscode-goto-line': 'Aller à la ligne',
    'app.vscode-goto-symbol': 'Aller au symbole dans le fichier',
    'app.vscode-find-files': 'Rechercher dans les fichiers',
    'app.vscode-quick-fix': 'Solution rapide',
    'app.vscode-go-back': 'Retourner',
    'app.vscode-zen': 'Mode Zen',
    'app.vscode-open-recent': 'Ouvrir le fichier récent',
    'app.vscode-trigger-suggest': 'Suggestion de déclenchement',
    'app.figma-move': 'Outil de déplacement',
    'app.figma-rectangle': 'Rectangle',
    'app.figma-ellipse': 'Ellipse',
    'app.figma-text': 'Texte',
    'app.figma-frame': 'Cadre',
    'app.figma-zoom-fit': 'Zoomer pour s\'adapter',
    'app.figma-group': 'Groupe',
    'app.figma-ungroup': 'Dissocier',
    'app.figma-toggle-ui': 'Basculer l\'interface utilisateur',
    'app.figma-export': 'Exporter',
    'app.figma-copy-props': 'Copier les propriétés',
    'app.figma-paste-props': 'Coller les propriétés',
    'app.ps-move': 'Outil de déplacement',
    'app.ps-marquee': 'Chapiteau',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Brosse',
    'app.ps-eraser': 'Gomme',
    'app.ps-zoom': 'Outil Zoom',
    'app.ps-new-layer': 'Nouveau calque',
    'app.ps-merge-layers': 'Fusionner les calques',
    'app.ps-transform': 'Transformation gratuite',
    'app.ps-deselect': 'Désélectionner',
    'app.ps-fill': 'Remplir',
    'app.ps-levels': 'Niveaux',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nouvel onglet',
    'app.terminal-close-tab': 'Fermer l\'onglet',
    'app.terminal-next-tab': 'Onglet suivant',
    'app.terminal-prev-tab': 'Onglet précédent',
    'app.terminal-search': 'Recherche',
    'app.terminal-clear': 'Clair',
    'app.slack-quick-switcher': 'Changement rapide',
    'app.slack-mark-read': 'Marquer tout comme lu',
    'app.slack-sidebar': 'Basculer la barre latérale',
    'app.slack-next-unread': 'Suivant non lu',
    'app.slack-prev-unread': 'Précédent non lu',
    'app.slack-thread': 'Discussion ouverte',
    'app.slack-search': 'Recherche',
    'app.slack-files': 'Parcourir les fichiers',
    'app.devtools-inspect': 'Inspecter l\'élément',
    'app.devtools-console': 'Panneau de console',
    'app.devtools-sources': 'Rechercher tous les fichiers',
    'app.devtools-command': 'Menu de commande',
    'app.devtools-device': 'Basculer la barre d\'outils du périphérique',
    'app.devtools-drawer': 'Tiroir à bascule',
    'app.devtools-screenshot': 'Capturer une capture d\'écran',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Changement rapide',
    'app.obsidian-back': 'Retourner',
    'app.obsidian-forward': 'Aller de l\'avant',
    'app.obsidian-search': 'Rechercher le fichier actuel',
    'app.obsidian-command': 'Palette de commandes',
    'app.obsidian-graph': 'Ouvrir la vue graphique',
    'app.obsidian-new-note': 'Nouvelle remarque',
    'app.obsidian-preview': 'Basculer l\'aperçu',
    'app.obsidian-pin': 'Remarque sur l\'épingle',
    'app.obsidian-tag-pane': 'Ouvrir le volet des balises',
    'cat.jetbrains': 'JetBrains (IntelliJ IDÉE)',
    'app.jb-search-everywhere': 'Rechercher partout',
    'app.jb-goto-file': 'Aller au fichier',
    'app.jb-recent-files': 'Fichiers récents',
    'app.jb-nav-back': 'Naviguer vers l\'arrière',
    'app.jb-nav-forward': 'Naviguer vers l\'avant',
    'app.jb-refactor-rename': 'Rebaptiser',
    'app.jb-extract-method': 'Méthode d\'extraction',
    'app.jb-format-code': 'Reformater le code',
    'app.jb-goto-implementation': 'Aller à la mise en œuvre',
    'app.jb-find-usage': 'Trouver des utilisations',
    'app.jb-run': 'Courir',
    'app.jb-debug': 'Déboguer',
    'ctx.copy': 'Copier le raccourci',
    'ctx.copy-action': 'Action de copie + raccourci'
,
    'about.site': 'À propos du site',
    'about.site-desc': 'Anthkeys est une référence consultable des raccourcis clavier pour Windows, macOS, Linux, ChromeOS et les applications populaires. Il fonctionne hors ligne en tant que PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archiver',
    'app.gmail-compose': 'Nouveau message',
    'app.gmail-forward': 'Transférer',
    'app.gmail-inbox': 'Aller à la boîte de réception',
    'app.gmail-mark-read': 'Marquer comme lu',
    'app.gmail-reply': 'Répondre',
    'app.gmail-reply-all': 'Répondre à tous',
    'app.gmail-search': 'Rechercher dans le courrier',
    'app.yt-captions': 'Activer/désactiver les sous-titres',
    'app.yt-fullscreen': 'Plein écran',
    'app.yt-mute': 'Couper le son',
    'app.yt-play-pause': 'Lecture / pause',
    'app.yt-seek-back': 'Reculer de 10 secondes',
    'app.yt-seek-fwd': 'Avancer de 10 secondes',
    'app.yt-vol-down': 'Diminuer le volume',
    'app.yt-vol-up': 'Augmenter le volume',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Télécharger depuis Gist',
    'cloud.error': 'Erreur de synchronisation',
    'cloud.gist-id': 'ID Gist',
    'cloud.gist-placeholder': 'Collez l\'ID Gist ou l\'URL',
    'cloud.saved': 'Paramètres cloud enregistrés !',
    'cloud.title': 'Synchronisation cloud',
    'cloud.token': 'Jeton GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Envoyer vers Gist',
    'cmp.btn': '⇄ Comparer',
    'cmp.with': 'avec',
    'dict.head': 'Légende des touches',
    'dict.key': 'Touche',
    'filter.menu': 'Filtres',
    'help.click-copy': 'Cliquez sur un raccourci pour le copier',
    'help.close': 'Fermer',
    'help.compare': 'Comparer les raccourcis avec une autre plateforme',
    'help.help': 'Afficher cette aide',
    'help.legend': 'Réduire / développer les catégories',
    'help.search': 'Focus sur la recherche',
    'help.settings': 'Ouvrir les paramètres',
    'help.platform': 'Changer de plateforme',
    'help.theme': 'Mode clair ou sombre',
    'help.legend-open': 'Ouvrir la légende des touches',
    'help.expand': 'Déplier ou replier toutes les catégories',
    'help.release': 'Voir les nouveautés',
    'help.navigate': 'Parcourir les résultats',
    'help.copy': 'Copier le raccourci sélectionné',
    'help.search-escape': 'Effacer la recherche et revenir',
    'help.expand-all-done': 'Toutes les catégories dépliées',
    'help.collapse-all-done': 'Toutes les catégories repliées',
    'help.title': 'Aide',
    'help.whatsnew': 'Ouvrir Quoi de neuf',
    'install.cta': 'Installer',
    'install.text': 'Installer Anthkeys pour un accès hors ligne',
    'page.title': 'Raccourcis - Anthkeys',
    'quiz.choose': 'Que fait ce raccourci ?',
    'quiz.close': 'Fermer',
    'quiz.correct': 'Correct !',
    'quiz.diff.easy': 'Facile',
    'quiz.diff.hard': 'Difficile',
    'quiz.diff.medium': 'Moyen',
    'quiz.done': 'Quiz terminé !',
    'quiz.streak': 'Série',
    'quiz.best': 'Record',
    'quiz.accuracy': 'Précision',
    'quiz.games': 'Parties',
    'quiz.highscore': 'Record : {0}',
    'quiz.next': 'Suivant',
    'quiz.no-data': 'Aucun raccourci disponible pour le quiz',
    'quiz.restart': 'Recommencer',
    'quiz.score': 'Score : {0}/{1}',
    'quiz.start': 'Commencer le quiz',
    'quiz.title': 'Quiz de raccourcis',
    'quiz.type-action': 'Saisissez le nom de l\'action :',
    'quiz.type-shortcut': 'Saisissez le raccourci :',
    'quiz.wrong': 'Faux !',
    'setting.tip': 'Astuce du jour',
    'settings.search': 'Rechercher dans les paramètres…',
    'theme.auto': '⏰ Automatique (heure)',
    'tip.label': 'Astuce',
    'wallpaper.remove': 'Supprimer le fond d\'écran',
    'offline.badge': 'Hors ligne',
    'offline.toast': 'Vous êtes hors ligne \u2014 Anthkeys fonctionne depuis le cache.',
    'net.label': 'Connexion',
    'net.online': 'En ligne',
    'net.wifi': 'Ouvrir les réglages Wi-Fi',
    'net.toast': 'Ouvrez les réglages Wi-Fi de votre appareil pour vous reconnecter.',
    'net.android': 'Android n\'autorise pas les sites web à ouvrir les paramètres système. Ouvrez les paramètres Wi-Fi dans l\'application Réglages de votre appareil.',
    'whatsnew.sub': 'Changements récents d\'Anthkeys',
    'whatsnew.title': 'Quoi de neuf',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nouvelle page',
    'app.notion-quick-find': 'Recherche rapide',
    'app.notion-toggle-sidebar': 'Afficher/masquer la barre latérale',
    'app.notion-bold': 'Gras',
    'app.notion-italic': 'Italique',
    'app.notion-duplicate': 'Dupliquer',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nouveau ticket',
    'app.linear-search': 'Rechercher',
    'app.linear-command': 'Menu des commandes',
    'app.linear-inbox': 'Boîte de réception',
    'app.linear-active': 'Tickets actifs',
    'app.linear-projects': 'Projets',
    'cat.blender': 'Blender',
    'app.blender-add': 'Ajouter un objet',
    'app.blender-move': 'Déplacer',
    'app.blender-rotate': 'Pivoter',
    'app.blender-scale': 'Mettre à l\'échelle',
    'app.blender-extrude': 'Extruder',
    'app.blender-edit-mode': 'Basculer en mode édition',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importer des médias',
    'app.resolve-save': 'Enregistrer le projet',
    'app.resolve-undo': 'Annuler',
    'app.resolve-redo': 'Rétablir',
    'app.resolve-split': 'Scinder le clip',
    'app.resolve-play': 'Lecture / Pause',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nouveau document',
    'app.krita-save': 'Enregistrer',
    'app.krita-brush': 'Pinceau à main levée',
    'app.krita-eraser': 'Gomme',
    'app.krita-fill': 'Remplir',
    'app.krita-mirror': 'Vue miroir',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Lecture / Arrêt',
    'app.audacity-record': 'Enregistrer',
    'app.audacity-undo': 'Annuler',
    'app.audacity-redo': 'Rétablir',
    'app.audacity-export': 'Exporter l\'audio',
    'app.audacity-select-all': 'Tout sélectionner',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Commutateur rapide',
    'app.discord-search': 'Rechercher',
    'app.discord-mark-read': 'Tout marquer comme lu',
    'app.discord-settings': 'Paramètres utilisateur',
    'app.discord-pins': 'Messages épinglés',
    'app.discord-mute': 'Activer/désactiver le micro',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nouvel e-mail',
    'app.outlook-send': 'Envoyer',
    'app.outlook-reply': 'Répondre',
    'app.outlook-forward': 'Transférer',
    'app.outlook-search': 'Rechercher',
    'app.outlook-calendar': 'Aller au calendrier',
    'search.didyoumean': 'Vouliez-vous dire {0} ?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Fusionner vers le bas',
    'app.gimp-duplicate-layer': 'Dupliquer le calque',
    'app.gimp-quick-mask': 'Basculer le masque rapide',
    'app.gimp-new-layer': 'Nouveau calque',
    'app.gimp-zoom-in': 'Zoom avant',
    'app.gimp-toggle-guides': 'Afficher/masquer les guides',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Démarrer / arrêter le streaming',
    'app.obs-start-record': 'Démarrer / arrêter l\'enregistrement',
    'app.obs-studio-mode': 'Mode studio',
    'app.obs-mute': 'Activer/désactiver le son',
    'app.obs-fullscreen': 'Projecteur plein écran',
    'app.obs-screenshot': 'Prendre une capture d\'écran',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Démarrer depuis le début',
    'app.ppt-from-current': 'Démarrer depuis la diapositive actuelle',
    'app.ppt-new-slide': 'Nouvelle diapositive',
    'app.ppt-duplicate-slide': 'Dupliquer la diapositive',
    'app.ppt-group': 'Grouper',
    'app.ppt-ungroup': 'Dissocier',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Somme automatique',
    'app.xls-fill-down': 'Recopier vers le bas',
    'app.xls-table': 'Insérer un tableau',
    'app.xls-goto': 'Aller à une cellule',
    'app.xls-new-sheet': 'Insérer une nouvelle feuille',
    'app.xls-filter': 'Activer/désactiver le filtre',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Insérer un commentaire',
    'app.gdocs-footnote': 'Insérer une note de bas de page',
    'app.gdocs-link': 'Insérer un lien',
    'app.gdocs-wordcount': 'Nombre de mots',
    'app.gdocs-copy-format': 'Copier la mise en forme',
    'app.gdocs-paste-format': 'Coller la mise en forme',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Format monnaie',
    'app.gsheets-percent': 'Format pourcentage',
    'app.gsheets-link': 'Insérer un lien',
    'app.gsheets-filter': 'Activer/désactiver le filtre',
    'app.gsheets-explore': 'Explorer',
    'app.gsheets-fill-down': 'Recopier vers le bas',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Outil de sélection',
    'app.pr-razor': 'Outil rasoir',
    'app.pr-cut': 'Couper à la tête de lecture',
    'app.pr-sequence': 'Nouvelle séquence',
    'app.pr-match-frame': 'Cadre correspondant',
    'app.pr-render': 'Rendu de l\'entrée à la sortie',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nouvelle composition',
    'app.ae-ram-preview': 'Aperçu RAM',
    'app.ae-split': 'Diviser le calque',
    'app.ae-precompose': 'Précomposer',
    'app.ae-grid': 'Afficher/masquer la grille',
    'app.ae-purge': 'Vider toute la mémoire',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Rechercher une action',
    'app.as-run': 'Exécuter',
    'app.as-debug': 'Déboguer',
    'app.as-generate': 'Générer du code',
    'app.as-reformat': 'Reformater le code',
    'app.as-rename': 'Renommer',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Palette de commandes',
    'app.sub-goto-anything': 'Aller à n\'importe quoi',
    'app.sub-select-occurrence': 'Sélectionner l\'occurrence suivante',
    'app.sub-toggle-sidebar': 'Afficher/masquer la barre latérale',
    'app.sub-split-panes': 'Diviser en 2 colonnes',
    'app.sub-find-files': 'Rechercher dans les fichiers',
    'custom-apps.title': 'Applications personnalisées',
    'custom-apps.none': 'Pas encore d\'applications personnalisées',
    'custom-apps.name-placeholder': 'Nom de l\'application (ex. ChatGPT)',
    'custom-apps.add-app': 'Ajouter une application',
    'custom-apps.add-shortcut': 'Ajouter un raccourci',
    'custom-apps.delete-app': 'Supprimer l\'application',
    'search.everywhere': 'Rechercher sur toutes les plateformes à la fois',
};

i18n.hi = {
    'linux.no-default': 'कोई डिफ़ोल्ट शॉर्टकट नहीं',
    'setting.notifications': 'सूचनाएँ',
    'notify.label': 'मुझे सूचनाएँ भेजें',
    'notify.state.default': 'स्विच चालू करें और ब्राउज़र की अनुमति विंडो में सूचनाओं की अनुमति दें।',
    'notify.state.granted': 'चालू। Anthkeys आपको सूचनाएँ भेज सकता है।',
    'notify.state.denied': 'अवरुद्ध। ब्राउज़र सेटिंग्स में इस साइट के लिए सूचनाओं की अनुमति दें।',
    'notify.state.unsupported': 'यह ब्राउज़र सूचनाएँ नहीं दिखा सकता।',
    'notify.state.off': 'अनुमति है, लेकिन बंद है।',
    'notify.test': 'परीक्षण सूचना भेजें',
    'notify.checkNow': 'अभी अपडेट देखें',
    'notify.check.upToDate': 'आपके पास नवीनतम संस्करण है।',
    'notify.check.newer': 'v{ver} तैयार है। अपडेट करने के लिए Anthkeys खोलें।',
    'notify.check.working': 'चांच गर रहे है…',
    'notify.check.failed': 'अभी जाँच नहीं हो सकी। बाद में कोशिश करें।',
    'notify.test.title': 'परीक्षण सूचना',
    'notify.test.body': 'सूचनाएँ काम कर रही हैं।',
    'notify.rooms': 'लाइव रूम सूचनाएँ',
    'notify.rooms-note': 'जब कोई डिवाइस मेरे रूम में जुड़े या निकले, रिंग करे, उसकी बैटरी कम हो, या वह मुझे नोट भेजे तो मुझे बताएँ।',
    'notify.room.join.title': 'डिवाइस जुड़ा',
    'notify.room.join.body': '{0} आपके रूम में जुड़ गया',
    'notify.room.ring.title': 'रिंग',
    'notify.room.ring.body': '{0} आपको ढूँढ रहा है',
    'notify.room.leave.title': 'डिवाइस निकल गया',
    'notify.room.leave.body': '{0} आपके रूम से निकल गया',
    'notify.room.batt.title': 'बैटरी कम है',
    'notify.room.batt.body': '{0} की बैटरी {1}% है',
    'notify.room.note.title': 'रूम में संदेश',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'संशोधक',
    'title': 'शॉर्टकट',
    'subtitle': 'हर प्लेटफ़ॉर्म के लिए सामान्य शॉर्टकट',
    'cat.editing': 'संपादन',
    'cat.navigation': 'नेविगेशन',
    'cat.system': 'सिस्टम',
    'cat.browser': 'ब्राउज़र',
    'cat.terminal': 'टर्मिनल',
    'cat.desktop': 'डेस्कटॉप',
    'cat.screenshots': 'स्क्रीनशॉट',
    'cat.window': 'खिड़की',
    'cat.power-user': 'पॉवर उपयोगकर्ता',
    'cat.advanced': 'विकसित',
    'cat.code-editor': 'कोड संपादक',
    'tab.linux': 'Linux',
    'tab.macos': 'मैक ओएस',
    'tab.windows': 'Windows',
    'tab.chromeos': 'क्रोम ओएस',
    'th.action': 'क्रिया',
    'th.anthkey': 'शॉर्टकट',
    'action.copy': 'कॉपी करें',
    'action.cut': 'काटें',
    'action.paste': 'पेस्ट करें',
    'action.select-all': 'सबका चयन करें',
    'action.undo': 'पूर्ववत',
    'action.redo': 'फिर से करना',
    'action.save': 'सहेजें',
    'action.find': 'खोजें',
    'action.new-tab': 'नया टैब',
    'action.close-tab': 'टैब बंद करें',
    'action.switch-window': 'विंडो स्विच करें',
    'action.lock-screen': 'लॉक स्क्रीन',
    'action.screenshot': 'स्क्रीनशॉट',
    'action.open-terminal': 'टर्मिनल खोलें',
    'action.close-window': 'विंडो बंद',
    'action.show-file-manager': 'फ़ाइल प्रबंधक दिखाएँ',
    'action.switch-workspace': 'कार्यस्थल स्विच करें',
    'action.show-desktop': 'डेक्सटोप दिखाओ',
    'action.app-menu': 'ऐप मेनू',
    'action.switch-app': 'ऐप स्विच करें',
    'action.spotlight-search': 'स्पॉटलाइट खोज',
    'action.quit-app': 'ऐप छोड़ें',
    'action.force-quit': 'जबरन छोड़ना',
    'action.hide-app': 'एप छुपाएं',
    'action.mission-control': 'मिशन नियंत्रण',
    'action.minimize': 'छोटा करना',
    'action.task-view': 'कार्य दृश्य',
    'action.file-explorer': 'फाइल ढूँढने वाला',
    'action.settings': 'सेटिंग्स',
    'action.minimize-all': 'सभी को छोटा करें',
    'action.toggle-floating': 'फ़्लोटिंग टॉगल करें',
    'action.toggle-fullscreen': 'संपूर्ण स्क्रीन टॉगल करें',
    'action.app-launcher': 'एप्लिकेशन लॉन्चर',
    'action.open-file-manager': 'फ़ाइल प्रबंधक खोलें',
    'action.overview': 'सिंहावलोकन',
    'action.caps-lock-toggle': 'कैप्स लॉक टॉगल',
    'action.open-files': 'खुली फ़ाइलें',
    'action.run': 'दौड़ना',
    'action.open-launcher': 'लॉन्चर खोलें',
    'action.emoji-picker': 'इमोजी पिकर',
    'action.notifications': 'सूचनाएं',
    'action.clipboard-history': 'क्लिपबोर्ड इतिहास',
    'action.screenshot-area': 'स्क्रीनशॉट क्षेत्र',
    'action.character-picker': 'चरित्र चयनकर्ता',
    'action.screenshot-window': 'स्क्रीनशॉट विंडो',
    'action.dictionary': 'शब्दकोश लुकअप',
    'action.downloads': 'फ़ोल्डर डाउनलोड करता है',
    'action.empty-trash': 'कचरा खाली करें',
    'action.virtual-desktop-new': 'नया वर्चुअल डेस्कटॉप',
    'action.virtual-desktop-switch': 'वर्चुअल डेस्कटॉप स्विच करें',
    'action.virtual-desktop-close': 'वर्चुअल डेस्कटॉप बंद करें',
    'action.quick-link-menu': 'त्वरित लिंक मेनू',
    'action.project-pane': 'प्रोजेक्ट फलक',
    'action.show-files': 'फ़ाइलें दिखाएँ',
    'action.switch-user': 'उपयोगकर्ता बदलें',
    'action.record-screen': 'स्क्रीन रिकॉर्ड करें',
    'action.status-area': 'स्थिति क्षेत्र',
    'action.browser-bookmarks': 'बुकमार्क प्रबंधक',
    'action.browser-history': 'इतिहास',
    'action.browser-devtools': 'देवटूल्स',
    'action.browser-zoom-in': 'ज़ूम इन',
    'action.browser-zoom-out': 'ज़ूम आउट',
    'action.browser-zoom-reset': 'ज़ूम रीसेट',
    'action.browser-fullscreen': 'पूर्ण स्क्रीन',
    'action.browser-downloads': 'डाउनलोड',
    'action.terminal-new-window': 'नई टर्मिनल विंडो',
    'action.terminal-clear': 'साफ़ टर्मिनल',
    'action.terminal-search': 'टर्मिनल खोज',
    'action.terminal-font-zoom': 'टर्मिनल फ़ॉन्ट ज़ूम',
    'action.text-word-left': 'शब्द वाम',
    'action.text-word-right': 'शब्द सही है',
    'action.text-line-start': 'लाइन प्रारंभ',
    'action.text-line-end': 'पंक्ति समाप्ति',
    'action.text-delete-word': 'शब्द हटाएँ',
    'action.paste-plain': 'सादा पाठ चिपकाएँ',
    'action.duplicate': 'डुप्लिकेट',
    'action.reopen-tab': 'बंद टैब को पुनः खोलें',
    'action.next-tab': 'अगला टैब',
    'action.prev-tab': 'पिछला टैब',
    'action.browser-incognito': 'नई ईकोग्नीटो विंडो',
    'action.browser-clear-history': 'हाल का इतिहास साफ़ करें',
    'action.browser-address-bar': 'फोकस एड्रेस बार',
    'action.editor-quick-open': 'त्वरित खुला',
    'action.editor-command-palette': 'कमांड पैलेट',
    'action.editor-sidebar': 'साइडबार टॉगल करें',
    'action.editor-terminal-toggle': 'टर्मिनल पैनल टॉगल करें',
    'action.editor-multicursor': 'बहु-कर्सर',
    'action.editor-line-comment': 'पंक्ति टिप्पणी टॉगल करें',
    'action.editor-format': 'दस्तावेज़ प्रारूपित करें',
    'action.dictation': 'श्रुतलेख',
    'action.screen-recording': 'स्क्रीन रिकॉर्डिंग',
    'action.widgets': 'विजेट',
    'action.game-bar': 'गेम बार',
    'action.browser-new-window': 'नई ब्राउज़र विंडो',
    'action.browser-save-page': 'इस रूप में पृष्ट को बचाए',
    'btn.advanced': 'उन्नत शॉर्टकट',
    'cat.all': 'सभी',
    'cat.favorites': 'पसंदीदा',
    'cat.collapse': 'सभी को संकुचित करें',
    'cat.expand': 'सभी का विस्तार',
    'btn.save': 'बचाना',
    'msg.saved': 'सेटिंग्स को सहेजा गया!',
    'msg.copied': 'नकल की गई!',
    'search.placeholder': 'खोजें…',
    'search.results': 'परिणाम: {n}',
    'search.noresults': 'कोई परिणाम नहीं',
    'btn.basic': 'मूल शॉर्टकट',
    'btn.reset': 'सेटिंग्स रीसेट करें',
    'btn.export': 'निर्यात',
    'btn.import': 'आयात',
    'settings.customization': 'अनुकूलित करें',
    'settings.general': 'सामान्य',
    'setting.theme': 'थीम',
    'setting.presets': 'शैली',
    'setting.accent': 'उच्चारण रंग',
    'setting.wallpaper': 'कस्टम वॉलपेपर',
    'setting.style': 'डिज़ाइन शैली',
    'setting.text-size': 'टेक्स्ट का साइज़',
    'settings.title': 'सेटिंग्स',
    'setting.font': 'फ़ॉन्ट',
    'setting.language': 'भाषा',
    'setting.key-style': 'कुंजी बाइंडिंग शैली',
    'setting.mod-style': 'ओएस संशोधक लेबल',
    'setting.blur': 'पृष्ठभूमि धुंधला',
    'setting.compact': 'कंपैक्ट मोड',
    'setting.animations': 'एनिमेशन',
    'animations.label': 'मोशन घटाएं',
    'setting.custom-anthkeys': 'कस्टम शॉर्टकट',
    'setting.about': 'इसके बारे में',
    'compact.label': 'कंपैक्ट डिस्प्ले',
    'custom.none': 'अभी तक कोई कस्टम शॉर्टकट नहीं',
    'custom.action-placeholder': 'क्रिया का नाम',
    'custom.anthkey-placeholder': 'शॉर्टकट (उदा. Ctrl+Shift+Z)',
    'translate.summary': '+ अनुवाद में योगदान करें',
    'theme.light': 'हल्का',
    'theme.dark': 'गहरा',
    'theme.device': 'डिवाइस थीम',
    'theme.ocean': 'महासागर',
    'theme.forest': 'जंगल',
    'theme.sunset': 'सूर्यास्त',
    'theme.lavender': 'लैवेंडर',
    'theme.midnight': 'मध्यरात्रि',
    'theme.coral': 'मूंगा',
    'theme.mint': 'पुदीना',
    'theme.sky': 'आकाश',
    'theme.rose': 'गुलाब',
    'theme.amber': 'अंबर',
    'theme.slate': 'स्लेट',
    'theme.cherry': 'चेरी',
    'theme.tundra': 'टुंड्रा',
    'theme.nebula': 'नाब्युला',
    'theme.sakura': 'सकुरा',
    'theme.emerald': 'पन्ना',
    'theme.peach': 'आड़ू',
    'theme.storm': 'आंधी',
    'theme.desert': 'रेगिस्तान',
    'theme.glade': 'वृक्षों से खाली जगह',
    'theme.aurora': 'अरोड़ा',
    'theme.cocoa': 'कोको',
    'theme.twilight': 'सांझ',
    'theme.arctic': 'आर्कटिक',
    'theme.meadow': 'घास का मैदान',
    'theme.volcano': 'ज्वालामुखी',
    'theme.lagoon': 'खाड़ी',
    'theme.autumn': 'शरद ऋतु',
    'theme.blossom': 'खिलना',
    'theme.canyon': 'घाटी',
    'theme.frost': 'पाला',
    'theme.galaxy': 'आकाशगंगा',
    'style.m3': 'सामग्री 3',
    'style.ios': 'आईओएस',
    'style.windows': 'खिड़कियाँ',
    'style.linux': 'लिनक्स',
    'style.android': 'एंड्रॉइड',
    'style.macos': 'मैक ओएस',
    'style.chromeos': 'क्रोम ओएस',
    'style.ubuntu': 'उबंटू',
    'distro.gnome': 'सूक्ति',
    'distro.kde': 'केडीई प्लाज्मा',
    'distro.cosmic': 'ब्रह्मांडीय',
    'distro.hyprland': 'हाइप्रलैंड',
    'size.small': 'आ',
    'size.medium': 'आ',
    'size.large': 'आ',
    'size.xlarge': 'आ',
    'size.huge': 'आ',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'मूलपाठ',
    'mod.symbol': 'प्रतीक',
    'blur.label': 'ओवरले पृष्ठभूमि को धुंधला करें',
    'lang.auto': 'डिवाइस भाषा',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'छवि चुनें',
    'wallpaper.drop': 'यहां एक छवि छोड़ें',
    'note.equals': '= कमांड',
    'note.win': '= Windows कुंजी',
    'note.super': '= Windows/कमांड कुंजी',
    'note.search': '= लॉन्चर कुंजी',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'ऐप्स',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'विभाजित संपादक',
    'app.vscode-goto-def': 'परिभाषा पर जाएँ',
    'app.vscode-peek-def': 'पीक परिभाषा',
    'app.vscode-rename': 'प्रतीक का नाम बदलें',
    'app.vscode-goto-line': 'लाइन पर जाएँ',
    'app.vscode-goto-symbol': 'फ़ाइल में सिंबल पर जाएँ',
    'app.vscode-find-files': 'फ़ाइलों में खोजें',
    'app.vscode-quick-fix': 'जल्दी ठीक',
    'app.vscode-go-back': 'वापस जाओ',
    'app.vscode-zen': 'ज़ेन मोड',
    'app.vscode-open-recent': 'हाल की फ़ाइल खोलें',
    'app.vscode-trigger-suggest': 'ट्रिगर सुझाव',
    'app.figma-move': 'उपकरण ले जाएँ',
    'app.figma-rectangle': 'आयत',
    'app.figma-ellipse': 'अंडाकार',
    'app.figma-text': 'मूलपाठ',
    'app.figma-frame': 'चौखटा',
    'app.figma-zoom-fit': 'फ़िट करने के लिए ज़ूम करें',
    'app.figma-group': 'समूह',
    'app.figma-ungroup': 'असमूहीकृत',
    'app.figma-toggle-ui': 'यूआई टॉगल करें',
    'app.figma-export': 'निर्यात',
    'app.figma-copy-props': 'गुण कॉपी करें',
    'app.figma-paste-props': 'गुण चिपकाएँ',
    'app.ps-move': 'उपकरण ले जाएँ',
    'app.ps-marquee': 'मार्की',
    'app.ps-lasso': 'कमंद',
    'app.ps-brush': 'ब्रश',
    'app.ps-eraser': 'रबड़',
    'app.ps-zoom': 'ज़ूम टूल',
    'app.ps-new-layer': 'नई परत',
    'app.ps-merge-layers': 'मर्ज परतें',
    'app.ps-transform': 'नि: शुल्क रूपांतरण',
    'app.ps-deselect': 'अचयनित',
    'app.ps-fill': 'भरना',
    'app.ps-levels': 'स्तरों',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'नया टैब',
    'app.terminal-close-tab': 'टैब बंद करें',
    'app.terminal-next-tab': 'अगला टैब',
    'app.terminal-prev-tab': 'पिछला टैब',
    'app.terminal-search': 'खोज',
    'app.terminal-clear': 'स्पष्ट',
    'app.slack-quick-switcher': 'त्वरित स्विचर',
    'app.slack-mark-read': 'सभी को पढ़ा दिखाएं',
    'app.slack-sidebar': 'साइडबार टॉगल करें',
    'app.slack-next-unread': 'अगला अपठित',
    'app.slack-prev-unread': 'पिछला अपठित',
    'app.slack-thread': 'थ्रेड खोलें',
    'app.slack-search': 'खोज',
    'app.slack-files': 'फ़ाइलों को ब्राउज़ करें',
    'app.devtools-inspect': 'तत्व का निरीक्षण',
    'app.devtools-console': 'कंसोल पैनल',
    'app.devtools-sources': 'सभी फ़ाइलें खोजें',
    'app.devtools-command': 'आदेश मेनू',
    'app.devtools-device': 'डिवाइस टूलबार टॉगल करें',
    'app.devtools-drawer': 'दराज टॉगल करें',
    'app.devtools-screenshot': 'स्क्रीनशॉट कैप्चर करें',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'त्वरित स्विचर',
    'app.obsidian-back': 'वापस जाओ',
    'app.obsidian-forward': 'आगे बढ़ो',
    'app.obsidian-search': 'वर्तमान फ़ाइल खोजें',
    'app.obsidian-command': 'कमांड पैलेट',
    'app.obsidian-graph': 'ग्राफ़ दृश्य खोलें',
    'app.obsidian-new-note': 'नया नोट',
    'app.obsidian-preview': 'पूर्वावलोकन टॉगल करें',
    'app.obsidian-pin': 'पिन नोट',
    'app.obsidian-tag-pane': 'टैग फलक खोलें',
    'cat.jetbrains': 'जेटब्रेन (इंटेलिजे आइडिया)',
    'app.jb-search-everywhere': 'हर जगह खोजें',
    'app.jb-goto-file': 'फाइल पर जाएं',
    'app.jb-recent-files': 'हाल की फ़ाइलें',
    'app.jb-nav-back': 'वापस नेविगेट करें',
    'app.jb-nav-forward': 'आगे नेविगेट करें',
    'app.jb-refactor-rename': 'नाम बदलें',
    'app.jb-extract-method': 'निकालने की विधि',
    'app.jb-format-code': 'सुधार कोड',
    'app.jb-goto-implementation': 'कार्यान्वयन पर जाएँ',
    'app.jb-find-usage': 'उपयोग खोजें',
    'app.jb-run': 'दौड़ना',
    'app.jb-debug': 'डिबग',
    'ctx.copy': 'शॉर्टकट कॉपी करें',
    'ctx.copy-action': 'कार्रवाई + शॉर्टकट कॉपी करें',
    'about.site': 'वेबसाइट के बारे में',
    'about.site-desc': 'Anthkeys विंडोज़, macOS, लिनक्स, क्रोमओएस और लोकप्रिय ऐप्स के लिए एक खोजने योग्य कीबोर्ड-शॉर्टकट संदर्भ है। यह PWA के रूप में ऑफ़लाइन काम करता है।',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'संग्रहित करें',
    'app.gmail-compose': 'नया संदेश लिखें',
    'app.gmail-forward': 'आगे भेजें',
    'app.gmail-inbox': 'इनबॉक्स पर जाएँ',
    'app.gmail-mark-read': 'पढ़ा हुआ चिह्नित करें',
    'app.gmail-reply': 'उत्तर दें',
    'app.gmail-reply-all': 'सभी को उत्तर दें',
    'app.gmail-search': 'मेल खोजें',
    'app.yt-captions': 'कैप्शन चालू/बंद करें',
    'app.yt-fullscreen': 'फ़ुलस्क्रीन',
    'app.yt-mute': 'म्यूट करें',
    'app.yt-play-pause': 'चलाएँ / रोकें',
    'app.yt-seek-back': '10 सेकंड पीछे जाएँ',
    'app.yt-seek-fwd': '10 सेकंड आगे जाएँ',
    'app.yt-vol-down': 'आवाज़ कम करें',
    'app.yt-vol-up': 'आवाज़ बढ़ाएँ',
    'cat.gmail': 'जीमेल',
    'cat.youtube': 'यूट्यूब',
    'cloud.download': 'Gist से डाउनलोड करें',
    'cloud.error': 'सिंक त्रुटि',
    'cloud.gist-id': 'Gist ID',
    'cloud.gist-placeholder': 'Gist ID या URL पेस्ट करें',
    'cloud.saved': 'क्लाउड सेटिंग्स सहेजी गईं!',
    'cloud.title': 'क्लाउड सिंक',
    'cloud.token': 'GitHub टोकन',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Gist पर अपलोड करें',
    'cmp.btn': '⇄ तुलना करें',
    'cmp.with': 'के साथ',
    'dict.head': 'कुंजी लेजेंड',
    'dict.key': 'कुंजी',
    'filter.menu': 'फ़िल्टर',
    'help.click-copy': 'कॉपी करने के लिए किसी शॉर्टकट पर क्लिक करें',
    'help.close': 'बंद करें',
    'help.compare': 'शॉर्टकट की तुलना किसी अन्य प्लेटफ़ॉर्म से करें',
    'help.help': 'यह सहायता दिखाएँ',
    'help.legend': 'श्रेणियाँ छोटी / बड़ी करें',
    'help.search': 'खोज पर ध्यान केंद्रित करें',
    'help.settings': 'सेटिंग्स खोलें',
    'help.platform': 'प्लेटफ़ॉर्म बदलें',
    'help.theme': 'लाइट या डार्क मोड',
    'help.legend-open': 'की लेजेंड खोलें',
    'help.expand': 'सभी श्रेणियाँ खोलें या संक्षिप्त करें',
    'help.release': 'नया क्या है देखें',
    'help.navigate': 'परिणामों में आगे बढ़ें',
    'help.copy': 'चुनी गई शॉर्टकट कॉपी करें',
    'help.search-escape': 'खोज साफ़ करें और वापस जाएँ',
    'help.expand-all-done': 'सभी श्रेणियाँ खुल गईं',
    'help.collapse-all-done': 'सभी श्रेणियाँ संक्षिप्त हो गईं',
    'help.title': 'सहायता',
    'help.whatsnew': 'नया क्या है खोलें',
    'install.cta': 'इंस्टॉल करें',
    'install.text': 'ऑफ़लाइन उपयोग के लिए Anthkeys इंस्टॉल करें',
    'page.title': 'शॉर्टकट - Anthkeys',
    'quiz.choose': 'यह शॉर्टकट क्या करता है?',
    'quiz.close': 'बंद करें',
    'quiz.correct': 'सही!',
    'quiz.diff.easy': 'आसान',
    'quiz.diff.hard': 'कठिन',
    'quiz.diff.medium': 'मध्यम',
    'quiz.done': 'क्विज़ पूरा हुआ!',
    'quiz.streak': 'स्ट्रीक',
    'quiz.best': 'सर्वश्रेष्ठ',
    'quiz.accuracy': 'सटीकता',
    'quiz.games': 'खेल',
    'quiz.highscore': 'सर्वश्रेष्ठ: {0}',
    'quiz.next': 'अगला',
    'quiz.no-data': 'क्विज़ के लिए कोई शॉर्टकट उपलब्ध नहीं',
    'quiz.restart': 'फिर से शुरू करें',
    'quiz.score': 'स्कोर: {0}/{1}',
    'quiz.start': 'क्विज़ शुरू करें',
    'quiz.title': 'शॉर्टकट क्विज़',
    'quiz.type-action': 'क्रिया का नाम टाइप करें:',
    'quiz.type-shortcut': 'शॉर्टकट टाइप करें:',
    'quiz.wrong': 'गलत!',
    'setting.tip': 'दैनिक टिप',
    'settings.search': 'सेटिंग्स खोजें…',
    'theme.auto': '⏰ स्वचालित (समय)',
    'tip.label': 'टिप',
    'wallpaper.remove': 'वॉलपेपर हटाएँ',
    'offline.badge': 'ऑफ़लाइन',
    'offline.toast': 'आप ऑफ़लाइन हैं \u2014 Anthkeys कैश से काम करता है।',
    'net.label': 'कनेक्शन',
    'net.online': 'ऑनलाइन',
    'net.wifi': 'Wi-Fi सेटिंग खोलें',
    'net.toast': 'पुनः कनेक्ट करने के लिए अपनी डिवाइस की Wi-Fi सेटिंग खोलें।',
    'net.android': 'एंड्रॉइड वेबसाइटों को सिस्टम सेटिंग्स खोलने की अनुमति नहीं देता। अपने डिवाइस की Settings ऐप से Wi-Fi सेटिंग्स खोलें।',
    'whatsnew.sub': 'Anthkeys में हाल के बदलाव',
    'whatsnew.title': 'नया क्या है',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'नया पृष्ठ',
    'app.notion-quick-find': 'त्वरित खोज',
    'app.notion-toggle-sidebar': 'साइडबार टॉगल करें',
    'app.notion-bold': 'बोल्ड',
    'app.notion-italic': 'इटैलिक',
    'app.notion-duplicate': 'डुप्लिकेट',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'नया मुद्दा',
    'app.linear-search': 'खोजें',
    'app.linear-command': 'कमांड मेनू',
    'app.linear-inbox': 'इनबॉक्स',
    'app.linear-active': 'सक्रिय मुद्दे',
    'app.linear-projects': 'प्रोजेक्ट',
    'cat.blender': 'Blender',
    'app.blender-add': 'ऑब्जेक्ट जोड़ें',
    'app.blender-move': 'हटाएँ',
    'app.blender-rotate': 'घुमाएँ',
    'app.blender-scale': 'स्केल',
    'app.blender-extrude': 'एक्सट्रूड',
    'app.blender-edit-mode': 'संपादन मोड टॉगल करें',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'मीडिया आयात करें',
    'app.resolve-save': 'प्रोजेक्ट सहेजें',
    'app.resolve-undo': 'पूर्ववत करें',
    'app.resolve-redo': 'फिर से करें',
    'app.resolve-split': 'क्लिप विभाजित करें',
    'app.resolve-play': 'चलाएँ / रोकें',
    'cat.krita': 'Krita',
    'app.krita-new': 'नया दस्तावेज़',
    'app.krita-save': 'सहेजें',
    'app.krita-brush': 'फ्रीहैंड ब्रश',
    'app.krita-eraser': 'इरेज़र',
    'app.krita-fill': 'भरें',
    'app.krita-mirror': 'मिरर दृश्य',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'चलाएँ / रोकें',
    'app.audacity-record': 'रिकॉर्ड करें',
    'app.audacity-undo': 'पूर्ववत करें',
    'app.audacity-redo': 'फिर से करें',
    'app.audacity-export': 'ऑडियो निर्यात करें',
    'app.audacity-select-all': 'सभी चुनें',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'त्वरित स्विचर',
    'app.discord-search': 'खोजें',
    'app.discord-mark-read': 'सभी पढ़ा हुआ चिह्नित करें',
    'app.discord-settings': 'उपयोगकर्ता सेटिंग',
    'app.discord-pins': 'पिन किए गए संदेश',
    'app.discord-mute': 'म्यूट टॉगल करें',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'नया ईमेल',
    'app.outlook-send': 'भेजें',
    'app.outlook-reply': 'जवाब दें',
    'app.outlook-forward': 'अग्रेषित करें',
    'app.outlook-search': 'खोजें',
    'app.outlook-calendar': 'कैलेंडर पर जाएँ',
    'search.didyoumean': 'क्या आपका मतलब {0} है?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'नीचे मर्ज करें',
    'app.gimp-duplicate-layer': 'लेयर डुप्लिकेट करें',
    'app.gimp-quick-mask': 'क्विक मास्क टॉगल करें',
    'app.gimp-new-layer': 'नई लेयर',
    'app.gimp-zoom-in': 'ज़ूम इन करें',
    'app.gimp-toggle-guides': 'गाइड टॉगल करें',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'स्ट्रीमिंग शुरू / बंद करें',
    'app.obs-start-record': 'रिकॉर्डिंग शुरू / बंद करें',
    'app.obs-studio-mode': 'स्टूडियो मोड',
    'app.obs-mute': 'म्यूट टॉगल करें',
    'app.obs-fullscreen': 'फुलस्क्रीन प्रोजेक्टर',
    'app.obs-screenshot': 'स्क्रीनशॉट लें',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'शुरुआत से प्रारंभ करें',
    'app.ppt-from-current': 'वर्तमान स्लाइड से शुरू करें',
    'app.ppt-new-slide': 'नई स्लाइड',
    'app.ppt-duplicate-slide': 'स्लाइड डुप्लिकेट करें',
    'app.ppt-group': 'ग्रुप करें',
    'app.ppt-ungroup': 'अनग्रुप करें',
    'cat.excel': 'Excel',
    'app.xls-sum': 'ऑटो सम',
    'app.xls-fill-down': 'नीचे भरें',
    'app.xls-table': 'टेबल डालें',
    'app.xls-goto': 'सेल पर जाएँ',
    'app.xls-new-sheet': 'नई शीट डालें',
    'app.xls-filter': 'फ़िल्टर टॉगल करें',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'टिप्पणी डालें',
    'app.gdocs-footnote': 'फुटनोट डालें',
    'app.gdocs-link': 'लिंक डालें',
    'app.gdocs-wordcount': 'शब्द गणना',
    'app.gdocs-copy-format': 'फ़ॉर्मेटिंग कॉपी करें',
    'app.gdocs-paste-format': 'फ़ॉर्मेटिंग पेस्ट करें',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'मुद्रा के रूप में फ़ॉर्मेट करें',
    'app.gsheets-percent': 'प्रतिशत के रूप में फ़ॉर्मेट करें',
    'app.gsheets-link': 'लिंक डालें',
    'app.gsheets-filter': 'फ़िल्टर टॉगल करें',
    'app.gsheets-explore': 'एक्सप्लोर करें',
    'app.gsheets-fill-down': 'नीचे भरें',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'चयन टूल',
    'app.pr-razor': 'रेज़र टूल',
    'app.pr-cut': 'प्लेहेड पर काटें',
    'app.pr-sequence': 'नया सीक्वेंस',
    'app.pr-match-frame': 'मैच फ्रेम',
    'app.pr-render': 'इन टू आउट रेंडर करें',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'नई कंपोज़िशन',
    'app.ae-ram-preview': 'RAM प्रीव्यू',
    'app.ae-split': 'लेयर विभाजित करें',
    'app.ae-precompose': 'प्री-कंपोज़ करें',
    'app.ae-grid': 'ग्रिड टॉगल करें',
    'app.ae-purge': 'सभी मेमोरी शुद्ध करें',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'एक्शन खोजें',
    'app.as-run': 'चलाएँ',
    'app.as-debug': 'डीबग करें',
    'app.as-generate': 'कोड जनरेट करें',
    'app.as-reformat': 'कोड रीफ़ॉर्मेट करें',
    'app.as-rename': 'नाम बदलें',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'कमांड पैलेट',
    'app.sub-goto-anything': 'एनीथिंग पर जाएँ',
    'app.sub-select-occurrence': 'अगला ऑकरेंस चुनें',
    'app.sub-toggle-sidebar': 'साइडबार टॉगल करें',
    'app.sub-split-panes': '2 कॉलम में बाँटें',
    'app.sub-find-files': 'फ़ाइलों में खोजें',
    'custom-apps.title': 'कस्टम ऐप्स',
    'custom-apps.none': 'अभी तक कोई कस्टम ऐप नहीं',
    'custom-apps.name-placeholder': 'ऐप का नाम (जैसे ChatGPT)',
    'custom-apps.add-app': 'ऐप जोड़ें',
    'custom-apps.add-shortcut': 'शॉर्टकट जोड़ें',
    'custom-apps.delete-app': 'ऐप हटाएँ',
    'search.everywhere': 'एक साथ सभी प्लेटफ़ॉर्म में खोजें',
};;

i18n.hu = {
    'linux.no-default': 'Nincs alapértelmezett billentyűparancs',
    'setting.notifications': 'Értesítések',
    'notify.label': 'Értesítsen',
    'notify.state.default': 'Kapcsolja be a kapcsolót, és engedélyezze az értesítéseket a böngésző kérésében.',
    'notify.state.granted': 'Bekapcsolva. Az Anthkeys küldhet Önnek értesítéseket.',
    'notify.state.denied': 'Letiltva. Engedélyezze az értesítéseket ehhez a webhelyhez a böngésző beállításaiban.',
    'notify.state.unsupported': 'Ez a böngésző nem tudja megjeleníteni az értesítéseket.',
    'notify.state.off': 'Engedélyezve, de kikapcsolva.',
    'notify.test': 'Tesztértesítés küldése',
    'notify.checkNow': 'Frissítések ellenőrzése most',
    'notify.check.upToDate': 'A legfrissebb verziót használod.',
    'notify.check.newer': 'A v{ver} készen áll. Nyisd meg az Anthkeys alkalmazást a frissítéshez.',
    'notify.check.working': 'Ellenőrzés…',
    'notify.check.failed': 'Most nem sikerült ellenőrizni. Próbáld meg később.',
    'notify.test.title': 'Tesztértesítés',
    'notify.test.body': 'Az értesítések működnek.',
    'notify.rooms': 'Élő szobák értesítései',
    'notify.rooms-note': 'Értesíts, ha egy eszköz csatlakozik a szobámhoz vagy távozik, csenget, alacsony az akkumulátora, vagy jegyzetet küld nekem.',
    'notify.room.join.title': 'Eszköz csatlakozott',
    'notify.room.join.body': '{0} csatlakozott a szobádhoz',
    'notify.room.ring.title': 'Csengetés',
    'notify.room.ring.body': '{0} keres téged',
    'notify.room.leave.title': 'Eszköz kilépett',
    'notify.room.leave.body': '{0} kilépett a szobából',
    'notify.room.batt.title': 'Alacsony töltöttség',
    'notify.room.batt.body': '{0} töltöttsége {1}%',
    'notify.room.note.title': 'Jegyzet a szobában',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Módosító',
    'title': 'Billentyűparancsok',
    'subtitle': 'Közös parancsikonok minden platformhoz',
    'cat.editing': 'Szerkesztés',
    'cat.navigation': 'Navigáció',
    'cat.system': 'Rendszer',
    'cat.browser': 'Böngésző',
    'cat.terminal': 'Terminál',
    'cat.desktop': 'Asztali',
    'cat.screenshots': 'Képernyőképek',
    'cat.window': 'Ablak',
    'cat.power-user': 'Erőteljes felhasználó',
    'cat.advanced': 'Haladó',
    'cat.code-editor': 'Kódszerkesztő',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Akció',
    'th.anthkey': 'Parancsikon',
    'action.copy': 'Másolás',
    'action.cut': 'Vágás',
    'action.paste': 'Beillesztés',
    'action.select-all': 'Válassza az Összes lehetőséget',
    'action.undo': 'Visszavonás',
    'action.redo': 'Újra',
    'action.save': 'Mentés',
    'action.find': 'Keresse meg',
    'action.new-tab': 'Új lap',
    'action.close-tab': 'Lap bezárása',
    'action.switch-window': 'Ablak váltása',
    'action.lock-screen': 'Képernyőzár',
    'action.screenshot': 'Képernyőkép',
    'action.open-terminal': 'Nyissa meg a Terminált',
    'action.close-window': 'Zárja be az ablakot',
    'action.show-file-manager': 'Fájlkezelő megjelenítése',
    'action.switch-workspace': 'Munkaterület váltása',
    'action.show-desktop': 'Asztal megjelenítése',
    'action.app-menu': 'Alkalmazás menü',
    'action.switch-app': 'Alkalmazás váltása',
    'action.spotlight-search': 'Spotlight Search',
    'action.quit-app': 'Lépjen ki az alkalmazásból',
    'action.force-quit': 'Kilépés kényszerítése',
    'action.hide-app': 'Alkalmazás elrejtése',
    'action.mission-control': 'Küldetésirányítás',
    'action.minimize': 'Minimalizálja',
    'action.task-view': 'Feladat nézet',
    'action.file-explorer': 'Fájlböngésző',
    'action.settings': 'Beállítások elemre',
    'action.minimize-all': 'Mindent minimalizálni',
    'action.toggle-floating': 'Váltás: Lebegő',
    'action.toggle-fullscreen': 'Teljes képernyő váltás',
    'action.app-launcher': 'Alkalmazásindító',
    'action.open-file-manager': 'Nyissa meg a Fájlkezelőt',
    'action.overview': 'Áttekintés',
    'action.caps-lock-toggle': 'Caps Lock kapcsoló',
    'action.open-files': 'Nyissa meg a Fájlokat',
    'action.run': 'Fuss',
    'action.open-launcher': 'Nyissa meg az Indítót',
    'action.emoji-picker': 'Hangulatjelválasztó',
    'action.notifications': 'Értesítések',
    'action.clipboard-history': 'Vágólap előzmények',
    'action.screenshot-area': 'Képernyőkép terület',
    'action.character-picker': 'Karakterválasztó',
    'action.screenshot-window': 'Képernyőkép ablak',
    'action.dictionary': 'Keresés a szótárban',
    'action.downloads': 'Letöltések mappa',
    'action.empty-trash': 'Ürítse ki a szemetet',
    'action.virtual-desktop-new': 'Új virtuális asztal',
    'action.virtual-desktop-switch': 'Váltás a virtuális asztalra',
    'action.virtual-desktop-close': 'Zárja be a Virtuális asztalt',
    'action.quick-link-menu': 'Gyors hivatkozás menü',
    'action.project-pane': 'Projekt panel',
    'action.show-files': 'Fájlok megjelenítése',
    'action.switch-user': 'Felhasználóváltás',
    'action.record-screen': 'Felvételi képernyő',
    'action.status-area': 'Állapot terület',
    'action.browser-bookmarks': 'Könyvjelzőkezelő',
    'action.browser-history': 'Történelem',
    'action.browser-devtools': 'DevTools',
    'action.browser-zoom-in': 'Nagyítás',
    'action.browser-zoom-out': 'Kicsinyítés',
    'action.browser-zoom-reset': 'Zoom Reset',
    'action.browser-fullscreen': 'Teljes képernyő',
    'action.browser-downloads': 'Letöltések',
    'action.terminal-new-window': 'Új terminálablak',
    'action.terminal-clear': 'Tiszta terminál',
    'action.terminal-search': 'Terminál keresése',
    'action.terminal-font-zoom': 'Terminál betűtípus nagyítása',
    'action.text-word-left': 'Szó balra',
    'action.text-word-right': 'Szó helyes',
    'action.text-line-start': 'Sor indítása',
    'action.text-line-end': 'Vonal vége',
    'action.text-delete-word': 'Word törlése',
    'action.paste-plain': 'Egyszerű szöveg beillesztése',
    'action.duplicate': 'Megkettőzés',
    'action.reopen-tab': 'Nyissa meg újra a Bezárt lapot',
    'action.next-tab': 'Következő lap',
    'action.prev-tab': 'Előző lap',
    'action.browser-incognito': 'Új inkognitóablak',
    'action.browser-clear-history': 'Legutóbbi előzmények törlése',
    'action.browser-address-bar': 'Fókusz a címsorra',
    'action.editor-quick-open': 'Gyors nyitás',
    'action.editor-command-palette': 'Parancs paletta',
    'action.editor-sidebar': 'Kapcsolja be az oldalsávot',
    'action.editor-terminal-toggle': 'Kapcsolja be a terminál panelt',
    'action.editor-multicursor': 'Több kurzor',
    'action.editor-line-comment': 'Kapcsolja be a sor megjegyzését',
    'action.editor-format': 'Dokumentum formázása',
    'action.dictation': 'Diktálás',
    'action.screen-recording': 'Képernyőfelvétel',
    'action.widgets': 'Widgetek',
    'action.game-bar': 'Game Bar',
    'action.browser-new-window': 'Új böngészőablak',
    'action.browser-save-page': 'Oldal mentése másként',
    'btn.advanced': 'Speciális parancsikonok',
    'cat.all': 'Mind',
    'cat.favorites': 'Kedvencek',
    'cat.collapse': 'Az összes összecsukása',
    'cat.expand': 'Az összes kibontása',
    'btn.save': 'Mentse el a beállításokat',
    'msg.saved': 'A beállítások elmentve!',
    'msg.copied': 'Másolva!',
    'search.placeholder': 'Keresési műveletek…',
    'search.results': 'Találatok: {n}',
    'search.noresults': 'Nincs találat',
    'btn.basic': 'Alapvető gyorsbillentyűk',
    'btn.reset': 'Állítsa vissza az összes beállítást',
    'btn.export': 'Beállítások exportálása',
    'btn.import': 'Beállítások importálása',
    'settings.customization': 'Testreszabás',
    'settings.general': 'tábornok',
    'setting.theme': 'téma',
    'setting.presets': 'Stílus',
    'setting.accent': 'Kiemelt szín',
    'setting.wallpaper': 'Egyedi háttérkép',
    'setting.style': 'Tervezési stílus',
    'setting.text-size': 'Szöveg mérete',
    'setting.font': 'Betűtípus',
    'settings.title': 'Beállítások',
    'setting.language': 'Nyelv',
    'setting.key-style': 'Kulcskötési stílus',
    'setting.mod-style': 'OS módosító címkék',
    'setting.blur': 'Elmosódott háttér',
    'setting.compact': 'Kompakt mód',
    'setting.animations': 'Animációk',
    'animations.label': 'Csökkentse a mozgást',
    'setting.custom-anthkeys': 'Egyéni parancsikonok',
    'setting.about': 'Névjegy',
    'compact.label': 'Kompakt kijelző',
    'custom.none': 'Még nincsenek egyéni parancsikonok',
    'custom.action-placeholder': 'Művelet neve',
    'custom.anthkey-placeholder': 'Parancsikon (pl. Ctrl+Shift+Z)',
    'translate.summary': '+ Közreműködjön fordításban',
    'theme.light': 'Fény',
    'theme.dark': 'Sötét',
    'theme.device': 'Eszköz téma',
    'theme.ocean': 'Óceán',
    'theme.forest': 'Erdő',
    'theme.sunset': 'Naplemente',
    'theme.lavender': 'Levendula',
    'theme.midnight': 'Éjfél',
    'theme.coral': 'Korall',
    'theme.mint': 'Menta',
    'theme.sky': 'Égbolt',
    'theme.rose': 'Rózsa',
    'theme.amber': 'Borostyán',
    'theme.slate': 'Pala',
    'theme.cherry': 'Cseresznye',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Ködfolt',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Őszibarack',
    'theme.storm': 'Vihar',
    'theme.desert': 'Sivatag',
    'theme.glade': 'Tisztás',
    'theme.aurora': 'Hajnal',
    'theme.cocoa': 'Kakaó',
    'theme.twilight': 'Szürkület',
    'theme.arctic': 'Sarkvidéki',
    'theme.meadow': 'Rét',
    'theme.volcano': 'Vulkán',
    'theme.lagoon': 'Lagúna',
    'theme.autumn': 'Őszi',
    'theme.blossom': 'Kivirul',
    'theme.canyon': 'Kanyon',
    'theme.frost': 'Fagy',
    'theme.galaxy': 'Galaxy',
    'style.m3': '3. anyag',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE plazma',
    'distro.cosmic': 'KOZMIKUS',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Szöveg',
    'mod.symbol': 'Szimbólumok',
    'blur.label': 'Háttér elmosódása',
    'lang.auto': 'Az eszköz nyelve',
    'lang.note': 'Nem minden fordítás teljes — a hiányzó szöveg angolra esik vissza. ',
    'wallpaper.choose': 'Fordítás hozzáadásához vagy javításához lásd alább.',
    'wallpaper.drop': 'Válasszon képet',
    'note.equals': 'Dobj ide egy képet',
    'note.win': '= Windows gomb',
    'note.super': '= Windows/Command billentyű',
    'note.search': '= Indítókulcs',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Alkalmazások elemre',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split szerkesztő',
    'app.vscode-goto-def': 'Lépjen a Definíció elemre',
    'app.vscode-peek-def': 'Peek Definíció',
    'app.vscode-rename': 'Szimbólum átnevezése',
    'app.vscode-goto-line': 'Menjen a Vonalhoz',
    'app.vscode-goto-symbol': 'Lépjen a Szimbólum a fájlban elemre',
    'app.vscode-find-files': 'Keresse meg a Fájlokban',
    'app.vscode-quick-fix': 'Gyors javítás',
    'app.vscode-go-back': 'Menj vissza',
    'app.vscode-zen': 'Zen mód',
    'app.vscode-open-recent': 'Nyissa meg a Legutóbbi fájlt',
    'app.vscode-trigger-suggest': 'Trigger javaslat',
    'app.figma-move': 'Mozgatás eszköz',
    'app.figma-rectangle': 'Téglalap',
    'app.figma-ellipse': 'Ellipszis',
    'app.figma-text': 'Szöveg',
    'app.figma-frame': 'Keret',
    'app.figma-zoom-fit': 'Nagyítás, hogy illeszkedjen',
    'app.figma-group': 'Csoport',
    'app.figma-ungroup': 'Csoportbontás feloldása',
    'app.figma-toggle-ui': 'UI váltás',
    'app.figma-export': 'Exportálás',
    'app.figma-copy-props': 'Tulajdonságok másolása',
    'app.figma-paste-props': 'Beillesztés tulajdonságai',
    'app.ps-move': 'Mozgatás eszköz',
    'app.ps-marquee': 'Sátor',
    'app.ps-lasso': 'Lasszó',
    'app.ps-brush': 'Ecset',
    'app.ps-eraser': 'Radír',
    'app.ps-zoom': 'Zoom eszköz',
    'app.ps-new-layer': 'Új réteg',
    'app.ps-merge-layers': 'Rétegek egyesítése',
    'app.ps-transform': 'Ingyenes transzformáció',
    'app.ps-deselect': 'Törölje a kijelölést',
    'app.ps-fill': 'Töltse ki',
    'app.ps-levels': 'Szintek',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Új lap',
    'app.terminal-close-tab': 'Lap bezárása',
    'app.terminal-next-tab': 'Következő lap',
    'app.terminal-prev-tab': 'Előző lap',
    'app.terminal-search': 'Keresés',
    'app.terminal-clear': 'Világos',
    'app.slack-quick-switcher': 'Gyors váltó',
    'app.slack-mark-read': 'Összes megjelölése olvasottként',
    'app.slack-sidebar': 'Kapcsolja be az oldalsávot',
    'app.slack-next-unread': 'Következő olvasatlan',
    'app.slack-prev-unread': 'Előző Olvasatlan',
    'app.slack-thread': 'Nyissa meg a szálat',
    'app.slack-search': 'Keresés',
    'app.slack-files': 'Tallózás a fájlok között',
    'app.devtools-inspect': 'Vizsgálja meg az elemet',
    'app.devtools-console': 'Konzol panel',
    'app.devtools-sources': 'Keresés az összes fájlban',
    'app.devtools-command': 'Parancs menü',
    'app.devtools-device': 'Kapcsolja be az Eszköz eszköztárat',
    'app.devtools-drawer': 'Fiók váltása',
    'app.devtools-screenshot': 'Képernyőkép rögzítése',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Gyors váltó',
    'app.obsidian-back': 'Menj vissza',
    'app.obsidian-forward': 'Menj előre',
    'app.obsidian-search': 'Keresés az aktuális fájlban',
    'app.obsidian-command': 'Parancs paletta',
    'app.obsidian-graph': 'Nyissa meg a Grafikon nézetet',
    'app.obsidian-new-note': 'Új megjegyzés',
    'app.obsidian-preview': 'Kapcsolja be az előnézetet',
    'app.obsidian-pin': 'Pin Megjegyzés',
    'app.obsidian-tag-pane': 'Nyissa meg a Címkeablakot',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Keresés mindenhol',
    'app.jb-goto-file': 'Menjen a Fájlba',
    'app.jb-recent-files': 'Legutóbbi fájlok',
    'app.jb-nav-back': 'Navigáljon vissza',
    'app.jb-nav-forward': 'Navigáljon előre',
    'app.jb-refactor-rename': 'Átnevezés',
    'app.jb-extract-method': 'Kivonási módszer',
    'app.jb-format-code': 'Református kód',
    'app.jb-goto-implementation': 'Lépjen a Megvalósítás elemre',
    'app.jb-find-usage': 'Használat keresése',
    'app.jb-run': 'Fuss',
    'app.jb-debug': 'Hibakeresés',
    'ctx.copy': 'Parancsikon másolása',
    'ctx.copy-action': 'Művelet + parancsikon másolása',
    'about.site': 'A weboldalról',
    'about.site-desc': 'Az Anthkeys kereshető billentyűparancs-referencia Windows, macOS, Linux, ChromeOS és népszerű alkalmazások számára. Offline is működik PWA-ként.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archiválás',
    'app.gmail-compose': 'Új üzenet',
    'app.gmail-forward': 'Továbbítás',
    'app.gmail-inbox': 'Ugrás a Beérkezők közé',
    'app.gmail-mark-read': 'Megjelölés olvasottként',
    'app.gmail-reply': 'Válasz',
    'app.gmail-reply-all': 'Válasz mindenkinek',
    'app.gmail-search': 'Keresés a levelekben',
    'app.yt-captions': 'Feliratok be/ki',
    'app.yt-fullscreen': 'Teljes képernyő',
    'app.yt-mute': 'Némítás',
    'app.yt-play-pause': 'Lejátszás / szünet',
    'app.yt-seek-back': '10 másodperc vissza',
    'app.yt-seek-fwd': '10 másodperc előre',
    'app.yt-vol-down': 'Hangerő csökkentése',
    'app.yt-vol-up': 'Hangerő növelése',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Letöltés Gistből',
    'cloud.error': 'Szinkronizálási hiba',
    'cloud.gist-id': 'Gist-azonosító',
    'cloud.gist-placeholder': 'Illessze be a Gist-azonosítót vagy URL-t',
    'cloud.saved': 'Felhőbeállítások elmentve!',
    'cloud.title': 'Felhőszinkronizálás',
    'cloud.token': 'GitHub-token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Feltöltés a Gistbe',
    'cmp.btn': '⇄ Összehasonlítás',
    'cmp.with': 'ezt a platformot:',
    'dict.head': 'Billentyűjelmagyarázat',
    'dict.key': 'Billentyű',
    'filter.menu': 'Szűrők',
    'help.click-copy': 'Kattintson egy parancsra a másoláshoz',
    'help.close': 'Bezárás',
    'help.compare': 'Parancsok összehasonlítása egy másik platformmal',
    'help.help': 'Súgó megjelenítése',
    'help.legend': 'Kategóriák összecsukása / kibontása',
    'help.search': 'Keresés fókuszálása',
    'help.settings': 'Beállítások megnyitása',
    'help.platform': 'Platform váltása',
    'help.theme': 'Világos vagy sötét mód',
    'help.legend-open': 'Billentyűjelmagyarázat megnyitása',
    'help.expand': 'Minden kategória összecsukása vagy kibontása',
    'help.release': 'Újdonságok megtekintése',
    'help.navigate': 'Találatok böngészése',
    'help.copy': 'Kijelölt gyorsbillentyű másolása',
    'help.search-escape': 'Keresés törlése és visszatérés',
    'help.expand-all-done': 'Minden kategória kibontva',
    'help.collapse-all-done': 'Minden kategória összecsukva',
    'help.title': 'Súgó',
    'help.whatsnew': 'A Mi újság megnyitása',
    'install.cta': 'Telepítés',
    'install.text': 'Az Anthkeys telepítése offline eléréshez',
    'page.title': 'Parancsok - Anthkeys',
    'quiz.choose': 'Mit csinál ez a parancs?',
    'quiz.close': 'Bezárás',
    'quiz.correct': 'Helyes!',
    'quiz.diff.easy': 'Könnyű',
    'quiz.diff.hard': 'Nehéz',
    'quiz.diff.medium': 'Közepes',
    'quiz.done': 'Kvíz kész!',
    'quiz.streak': 'Sorozat',
    'quiz.best': 'Rekord',
    'quiz.accuracy': 'Pontosság',
    'quiz.games': 'Játékok',
    'quiz.highscore': 'Rekord: {0}',
    'quiz.next': 'Következő',
    'quiz.no-data': 'Nincs elérhető parancs a kvízhez',
    'quiz.restart': 'Újrakezdés',
    'quiz.score': 'Pontszám: {0}/{1}',
    'quiz.start': 'Kvíz indítása',
    'quiz.title': 'Billentyűparancs-kvíz',
    'quiz.type-action': 'Írja be a művelet nevét:',
    'quiz.type-shortcut': 'Írja be a billentyűparancsot:',
    'quiz.wrong': 'Hibás!',
    'setting.tip': 'Napi tipp',
    'settings.search': 'Keresés a beállításokban…',
    'theme.auto': '⏰ Automatikus (idő)',
    'tip.label': 'Tipp',
    'wallpaper.remove': 'Háttérkép eltávolítása',
    'offline.badge': 'Offline',
    'offline.toast': 'Ön offline \u2014 az Anthkeys a gyorsítótárból működik.',
    'net.label': 'Kapcsolat',
    'net.online': 'Online',
    'net.wifi': 'Wi-Fi beállítások',
    'net.toast': 'Nyissa meg az eszköz Wi-Fi beállításait az újracsatlakozáshoz.',
    'net.android': 'Az Android nem engedi, hogy a weboldalak megnyissák a rendszerbeállításokat. Nyissa meg a Wi-Fi-beállításokat az eszköz Beállítások alkalmazásában.',
    'whatsnew.sub': 'Az Anthkeys legutóbbi változásai',
    'whatsnew.title': 'Mi újság',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Új oldal',
    'app.notion-quick-find': 'Gyorskeresés',
    'app.notion-toggle-sidebar': 'Oldalsáv be/ki',
    'app.notion-bold': 'Félkövér',
    'app.notion-italic': 'Dőlt',
    'app.notion-duplicate': 'Duplikálás',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Új ügy',
    'app.linear-search': 'Keresés',
    'app.linear-command': 'Parancsmenü',
    'app.linear-inbox': 'Bejövő',
    'app.linear-active': 'Aktív ügyek',
    'app.linear-projects': 'Projektek',
    'cat.blender': 'Blender',
    'app.blender-add': 'Objektum hozzáadása',
    'app.blender-move': 'Mozgatás',
    'app.blender-rotate': 'Forgás',
    'app.blender-scale': 'Méretezés',
    'app.blender-extrude': 'Kihúzás',
    'app.blender-edit-mode': 'Szerkesztés mód váltása',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Média importálása',
    'app.resolve-save': 'Projekt mentése',
    'app.resolve-undo': 'Visszavonás',
    'app.resolve-redo': 'Újra',
    'app.resolve-split': 'Klipp felosztása',
    'app.resolve-play': 'Lejátszás / Szünet',
    'cat.krita': 'Krita',
    'app.krita-new': 'Új dokumentum',
    'app.krita-save': 'Mentés',
    'app.krita-brush': 'Szabadkézi ecset',
    'app.krita-eraser': 'Radír',
    'app.krita-fill': 'Kitöltés',
    'app.krita-mirror': 'Tükrözött nézet',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Lejátszás / Leállítás',
    'app.audacity-record': 'Felvétel',
    'app.audacity-undo': 'Visszavonás',
    'app.audacity-redo': 'Újra',
    'app.audacity-export': 'Hang exportálása',
    'app.audacity-select-all': 'Összes kijelölése',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Gyorsváltó',
    'app.discord-search': 'Keresés',
    'app.discord-mark-read': 'Összes megjelölése olvasottként',
    'app.discord-settings': 'Felhasználói beállítások',
    'app.discord-pins': 'Kitűzött üzenetek',
    'app.discord-mute': 'Némítás váltása',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Új e-mail',
    'app.outlook-send': 'Küldés',
    'app.outlook-reply': 'Válasz',
    'app.outlook-forward': 'Továbbítás',
    'app.outlook-search': 'Keresés',
    'app.outlook-calendar': 'Ugrás a naptárhoz',
    'search.didyoumean': 'Erre gondoltál: {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Összefűzés lefelé',
    'app.gimp-duplicate-layer': 'Réteg duplikálása',
    'app.gimp-quick-mask': 'Gyorsmaszk váltása',
    'app.gimp-new-layer': 'Új réteg',
    'app.gimp-zoom-in': 'Nagyítás',
    'app.gimp-toggle-guides': 'Segédvonalak be/ki',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Közvetítés indítása / leállítása',
    'app.obs-start-record': 'Felvétel indítása / leállítása',
    'app.obs-studio-mode': 'Stúdiómód',
    'app.obs-mute': 'Némítás váltása',
    'app.obs-fullscreen': 'Teljes képernyős projektor',
    'app.obs-screenshot': 'Képernyőkép készítése',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Indítás az elejéről',
    'app.ppt-from-current': 'Indítás az aktuális diáról',
    'app.ppt-new-slide': 'Új dia',
    'app.ppt-duplicate-slide': 'Dia duplikálása',
    'app.ppt-group': 'Csoportosítás',
    'app.ppt-ungroup': 'Csoportosítás feloldása',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autóösszeg',
    'app.xls-fill-down': 'Kitöltés lefelé',
    'app.xls-table': 'Táblázat beszúrása',
    'app.xls-goto': 'Ugrás cellához',
    'app.xls-new-sheet': 'Új lap beszúrása',
    'app.xls-filter': 'Szűrő váltása',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Megjegyzés beszúrása',
    'app.gdocs-footnote': 'Lábjegyzet beszúrása',
    'app.gdocs-link': 'Hivatkozás beszúrása',
    'app.gdocs-wordcount': 'Szószámláló',
    'app.gdocs-copy-format': 'Formázás másolása',
    'app.gdocs-paste-format': 'Formázás beillesztése',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formázás pénznemként',
    'app.gsheets-percent': 'Formázás százalékként',
    'app.gsheets-link': 'Hivatkozás beszúrása',
    'app.gsheets-filter': 'Szűrő váltása',
    'app.gsheets-explore': 'Felfedezés',
    'app.gsheets-fill-down': 'Kitöltés lefelé',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Kijelölő eszköz',
    'app.pr-razor': 'Borotva eszköz',
    'app.pr-cut': 'Vágás a lejátszófejnél',
    'app.pr-sequence': 'Új szekvencia',
    'app.pr-match-frame': 'Képkocka egyeztetése',
    'app.pr-render': 'Renderelés be–ki',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Új kompozíció',
    'app.ae-ram-preview': 'RAM előnézet',
    'app.ae-split': 'Réteg felosztása',
    'app.ae-precompose': 'Előkomponálás',
    'app.ae-grid': 'Rács be/ki',
    'app.ae-purge': 'Teljes memória törlése',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Művelet keresése',
    'app.as-run': 'Futtatás',
    'app.as-debug': 'Hibakeresés',
    'app.as-generate': 'Kód generálása',
    'app.as-reformat': 'Kód újraformázása',
    'app.as-rename': 'Átnevezés',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Parancskatalógus',
    'app.sub-goto-anything': 'Ugrás bárhová',
    'app.sub-select-occurrence': 'Következő előfordulás kijelölése',
    'app.sub-toggle-sidebar': 'Oldalsáv be/ki',
    'app.sub-split-panes': 'Felosztás: 2 oszlop',
    'app.sub-find-files': 'Keresés fájlokban',
    'custom-apps.title': 'Egyéni alkalmazások',
    'custom-apps.none': 'Még nincsenek egyéni alkalmazások',
    'custom-apps.name-placeholder': 'Alkalmazás neve (pl. ChatGPT)',
    'custom-apps.add-app': 'Alkalmazás hozzáadása',
    'custom-apps.add-shortcut': 'Gyorsbillentyű hozzáadása',
    'custom-apps.delete-app': 'Alkalmazás törlése',
    'search.everywhere': 'Keresés az összes platformon egyszerre',
};;

i18n.it = {
    'linux.no-default': 'Nessuna scorciatoia predefinita',
    'setting.notifications': 'Notifiche',
    'notify.label': 'Inviami notifiche',
    'notify.state.default': 'Attiva l’interruttore e consenti le notifiche nella richiesta del browser.',
    'notify.state.granted': 'Attivo. Anthkeys può inviarti notifiche.',
    'notify.state.denied': 'Bloccato. Consenti le notifiche per questo sito nelle impostazioni del browser.',
    'notify.state.unsupported': 'Questo browser non può mostrare notifiche.',
    'notify.state.off': 'Consentito, ma disattivato.',
    'notify.test': 'Invia una notifica di prova',
    'notify.checkNow': 'Controlla ora gli aggiornamenti',
    'notify.check.upToDate': 'Hai già l\'ultima versione.',
    'notify.check.newer': 'La v{ver} è pronta. Apri Anthkeys per aggiornare.',
    'notify.check.working': 'Controllo…',
    'notify.check.failed': 'Impossibile controllare adesso. Riprova più tardi.',
    'notify.test.title': 'Notifica di prova',
    'notify.test.body': 'Le notifiche funzionano.',
    'notify.rooms': 'Avvisi delle stanze live',
    'notify.rooms-note': 'Avvisami quando un dispositivo si unisce alla mia stanza o esce, mi chiama, ha la batteria scarica o mi invia una nota.',
    'notify.room.join.title': 'Dispositivo collegato',
    'notify.room.join.body': '{0} si è unito alla tua stanza',
    'notify.room.ring.title': 'Chiamata',
    'notify.room.ring.body': '{0} ti sta cercando',
    'notify.room.leave.title': 'Dispositivo uscito',
    'notify.room.leave.body': '{0} è uscito dalla tua stanza',
    'notify.room.batt.title': 'Batteria scarica',
    'notify.room.batt.body': '{0} è al {1}%',
    'notify.room.note.title': 'Nota nella stanza',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modificatore',
    'title': 'Scorciatoie',
    'subtitle': 'Scorciatoie comuni per ogni piattaforma',
    'cat.editing': 'Modifica',
    'cat.navigation': 'Navigazione',
    'cat.system': 'Sistema',
    'cat.browser': 'Navigatore',
    'cat.terminal': 'Terminale',
    'cat.desktop': 'Scrivania',
    'cat.screenshots': 'Screenshot',
    'cat.window': 'Finestra',
    'cat.power-user': 'Utente esperto',
    'cat.advanced': 'Avanzate',
    'cat.code-editor': 'Editore di codice',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Azione',
    'th.anthkey': 'Scorciatoia',
    'action.copy': 'Copia',
    'action.cut': 'Taglia',
    'action.paste': 'Incolla',
    'action.select-all': 'Seleziona tutto',
    'action.undo': 'Annulla',
    'action.redo': 'Ripeti',
    'action.save': 'Salva',
    'action.find': 'Trova',
    'action.new-tab': 'Nuova scheda',
    'action.close-tab': 'Chiudi scheda',
    'action.switch-window': 'Cambia finestra',
    'action.lock-screen': 'Blocca schermo',
    'action.screenshot': 'Schermata',
    'action.open-terminal': 'Apri terminale',
    'action.close-window': 'Chiudi finestra',
    'action.show-file-manager': 'Mostra file manager',
    'action.switch-workspace': 'Cambia spazio lavoro',
    'action.show-desktop': 'Mostra scrivania',
    'action.app-menu': 'Menu app',
    'action.switch-app': 'Cambia app',
    'action.spotlight-search': 'Ricerca Spotlight',
    'action.quit-app': 'Esci app',
    'action.force-quit': 'Forza uscita',
    'action.hide-app': 'Nascondi app',
    'action.mission-control': 'Controllo della missione',
    'action.minimize': 'Minimizza',
    'action.task-view': 'Vista attività',
    'action.file-explorer': 'Esplora file',
    'action.settings': 'Impostazioni',
    'action.minimize-all': 'Minimizza tutto',
    'action.toggle-floating': 'Attiva/disattiva fluttuante',
    'action.toggle-fullscreen': 'Attiva/disattiva schermo intero',
    'action.app-launcher': 'Lanciatore app',
    'action.open-file-manager': 'Apri file manager',
    'action.overview': 'Panoramica',
    'action.caps-lock-toggle': 'Attiva/disattiva Bloc Maiusc',
    'action.open-files': 'Apri file',
    'action.run': 'Esegui',
    'action.open-launcher': 'Apri lanciatore',
    'action.emoji-picker': 'Selettore emoji',
    'action.notifications': 'Notifiche',
    'action.clipboard-history': 'Cronologia appunti',
    'action.screenshot-area': 'Area screenshot',
    'action.character-picker': 'Selettore caratteri',
    'action.screenshot-window': 'Screenshot finestra',
    'action.dictionary': 'Dizionario',
    'action.downloads': 'Cartella download',
    'action.empty-trash': 'Svuota cestino',
    'action.virtual-desktop-new': 'Nuovo desktop virtuale',
    'action.virtual-desktop-switch': 'Cambia desktop virtuale',
    'action.virtual-desktop-close': 'Chiudi desktop virtuale',
    'action.quick-link-menu': 'Menu collegamenti rapidi',
    'action.project-pane': 'Riquadro Proietta',
    'action.show-files': 'Mostra file',
    'action.switch-user': 'Cambia utente',
    'action.record-screen': 'Registra schermo',
    'action.status-area': 'Area di stato',
    'action.browser-bookmarks': 'Gestore dei segnalibri',
    'action.browser-history': 'Storia',
    'action.browser-devtools': 'Strumenti di sviluppo',
    'action.browser-zoom-in': 'Zoom avanti',
    'action.browser-zoom-out': 'Rimpicciolisci',
    'action.browser-zoom-reset': 'Reimposta zoom',
    'action.browser-fullscreen': 'A schermo intero',
    'action.browser-downloads': 'Download',
    'action.terminal-new-window': 'Nuova finestra del terminale',
    'action.terminal-clear': 'Cancella terminale',
    'action.terminal-search': 'Ricerca terminale',
    'action.terminal-font-zoom': 'Zoom carattere terminale',
    'action.text-word-left': 'Parola lasciata',
    'action.text-word-right': 'Parola giusta',
    'action.text-line-start': 'Inizio linea',
    'action.text-line-end': 'Fine linea',
    'action.text-delete-word': 'Elimina parola',
    'action.paste-plain': 'Incolla testo normale',
    'action.duplicate': 'Duplicato',
    'action.reopen-tab': 'Riapri la scheda chiusa',
    'action.next-tab': 'Scheda successiva',
    'action.prev-tab': 'Scheda precedente',
    'action.browser-incognito': 'Nuova finestra di navigazione in incognito',
    'action.browser-clear-history': 'Cancella cronologia recente',
    'action.browser-address-bar': 'Barra degli indirizzi di messa a fuoco',
    'action.editor-quick-open': 'Apertura rapida',
    'action.editor-command-palette': 'Tavolozza dei comandi',
    'action.editor-sidebar': 'Attiva/disattiva la barra laterale',
    'action.editor-terminal-toggle': 'Attiva/disattiva il pannello terminale',
    'action.editor-multicursor': 'Multicursore',
    'action.editor-line-comment': 'Attiva/disattiva commento riga',
    'action.editor-format': 'Formato documento',
    'action.dictation': 'Dettatura',
    'action.screen-recording': 'Registrazione dello schermo',
    'action.widgets': 'Widget',
    'action.game-bar': 'Barra dei giochi',
    'action.browser-new-window': 'Nuova finestra del browser',
    'action.browser-save-page': 'Salva pagina con nome',
    'btn.advanced': 'Scorciatoie avanzate',
    'cat.all': 'Tutto',
    'cat.favorites': 'Preferiti',
    'cat.collapse': 'Comprimi tutto',
    'cat.expand': 'Espandi tutto',
    'btn.save': 'Salva',
    'msg.saved': 'Impostazioni salvate!',
    'msg.copied': 'Copiato!',
    'search.placeholder': 'Cerca scorciatoie…',
    'search.results': 'Risultati: {n}',
    'search.noresults': 'Nessun risultato',
    'btn.basic': 'Scorciatoie base',
    'btn.reset': 'Reimposta tutto',
    'btn.export': 'Esportare',
    'btn.import': 'Importare',
    'settings.customization': 'Personalizza',
    'settings.general': 'Generale',
    'setting.theme': 'Tema',
    'setting.presets': 'Stile',
    'setting.accent': 'Colore accento',
    'setting.wallpaper': 'Sfondo personalizzato',
    'setting.style': 'Stile design',
    'setting.text-size': 'Dimensione testo',
    'setting.font': 'Carattere',
    'setting.language': 'Lingua',
    'settings.title': 'Impostazioni',
    'setting.key-style': 'Stile scorciatoia',
    'setting.mod-style': 'Etichette modificatori',
    'setting.blur': 'Sfocatura sfondo',
    'setting.compact': 'Modalità compatta',
    'setting.animations': 'Animazioni',
    'animations.label': 'Ridurre il movimento',
    'setting.custom-anthkeys': 'Scorciatoie personalizzate',
    'setting.about': 'Informazioni',
    'compact.label': 'Vista compatta',
    'custom.none': 'Nessuna scorciatoia personalizzata',
    'custom.action-placeholder': 'Nome azione',
    'custom.anthkey-placeholder': 'Scorciatoia (es. Ctrl+Maiusc+Z)',
    'translate.summary': '+ Contribuisci traduzione',
    'theme.light': 'Chiaro',
    'theme.dark': 'Scuro',
    'theme.device': 'Tema del dispositivo',
    'theme.ocean': 'Oceano',
    'theme.forest': 'Foresta',
    'theme.sunset': 'Tramonto',
    'theme.lavender': 'Lavanda',
    'theme.midnight': 'Mezzanotte',
    'theme.coral': 'Corallo',
    'theme.mint': 'Menta',
    'theme.sky': 'Cielo',
    'theme.rose': 'Rosa',
    'theme.amber': 'Ambra',
    'theme.slate': 'Ardesia',
    'theme.cherry': 'Ciliegia',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Nebulosa',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smeraldo',
    'theme.peach': 'Pesca',
    'theme.storm': 'Tempesta',
    'theme.desert': 'Deserto',
    'theme.glade': 'Radura',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Cacao',
    'theme.twilight': 'Crepuscolo',
    'theme.arctic': 'artico',
    'theme.meadow': 'Prato',
    'theme.volcano': 'Vulcano',
    'theme.lagoon': 'Laguna',
    'theme.autumn': 'Autunno',
    'theme.blossom': 'Fiore',
    'theme.canyon': 'Canyon',
    'theme.frost': 'Gelo',
    'theme.galaxy': 'Galassia',
    'style.m3': 'Materiale 3',
    'style.ios': 'iOS',
    'style.windows': 'Finestre',
    'style.linux': 'Linux',
    'style.android': 'Androide',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOMO',
    'distro.kde': 'KDE Plasma',
    'distro.cosmic': 'COSMICO',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Testo',
    'mod.symbol': 'Simboli',
    'blur.label': 'Sfocatura dello sfondo sovrapposto',
    'lang.auto': 'Lingua del dispositivo',
    'lang.note': 'Non tutte le traduzioni sono complete — il testo mancante viene mostrato in inglese. Per aggiungere o migliorare una traduzione, vedi sotto.',
    'wallpaper.choose': 'Scegli immagine',
    'wallpaper.drop': 'Trascina un\'',
    'note.equals': '= Comando',
    'note.win': '= Tasto Windows',
    'note.super': '= Tasto Windows/Comando',
    'note.search': '= Tasto Avvio',
    'dict.toggle': '⌨ Legenda tasti',
    'tab.apps': 'App',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Editor diviso',
    'app.vscode-goto-def': 'Vai a Definizione',
    'app.vscode-peek-def': 'Definizione di sbirciatina',
    'app.vscode-rename': 'Rinomina simbolo',
    'app.vscode-goto-line': 'Vai a Linea',
    'app.vscode-goto-symbol': 'Vai a Simbolo nel file',
    'app.vscode-find-files': 'Trova in File',
    'app.vscode-quick-fix': 'Soluzione rapida',
    'app.vscode-go-back': 'Torna indietro',
    'app.vscode-zen': 'Modalità Zen',
    'app.vscode-open-recent': 'Apri file recente',
    'app.vscode-trigger-suggest': 'Suggerimento di attivazione',
    'app.figma-move': 'Strumento Sposta',
    'app.figma-rectangle': 'Rettangolo',
    'app.figma-ellipse': 'Ellisse',
    'app.figma-text': 'Testo',
    'app.figma-frame': 'Telaio',
    'app.figma-zoom-fit': 'Zoom per adattare',
    'app.figma-group': 'Gruppo',
    'app.figma-ungroup': 'Separa',
    'app.figma-toggle-ui': 'Attiva/disattiva l\'interfaccia utente',
    'app.figma-export': 'Esportare',
    'app.figma-copy-props': 'Copia proprietà',
    'app.figma-paste-props': 'Incolla proprietà',
    'app.ps-move': 'Strumento Sposta',
    'app.ps-marquee': 'Tendone',
    'app.ps-lasso': 'Lazo',
    'app.ps-brush': 'Spazzola',
    'app.ps-eraser': 'Gomma per cancellare',
    'app.ps-zoom': 'Strumento Zoom',
    'app.ps-new-layer': 'Nuovo livello',
    'app.ps-merge-layers': 'Unisci livelli',
    'app.ps-transform': 'Trasformazione libera',
    'app.ps-deselect': 'Deseleziona',
    'app.ps-fill': 'Riempire',
    'app.ps-levels': 'Livelli',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nuova scheda',
    'app.terminal-close-tab': 'Chiudi scheda',
    'app.terminal-next-tab': 'Scheda successiva',
    'app.terminal-prev-tab': 'Scheda precedente',
    'app.terminal-search': 'Ricerca',
    'app.terminal-clear': 'Chiaro',
    'app.slack-quick-switcher': 'Cambio rapido',
    'app.slack-mark-read': 'Segna tutto come letto',
    'app.slack-sidebar': 'Attiva/disattiva la barra laterale',
    'app.slack-next-unread': 'Successivo Non letto',
    'app.slack-prev-unread': 'Precedente non letto',
    'app.slack-thread': 'Discussione aperta',
    'app.slack-search': 'Ricerca',
    'app.slack-files': 'Sfoglia file',
    'app.devtools-inspect': 'Ispeziona elemento',
    'app.devtools-console': 'Pannello della console',
    'app.devtools-sources': 'Cerca tutti i file',
    'app.devtools-command': 'Menù comandi',
    'app.devtools-device': 'Attiva/disattiva la barra degli strumenti del dispositivo',
    'app.devtools-drawer': 'Attiva/Disattiva cassetto',
    'app.devtools-screenshot': 'Cattura schermata',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Cambio rapido',
    'app.obsidian-back': 'Torna indietro',
    'app.obsidian-forward': 'Vai avanti',
    'app.obsidian-search': 'Cerca file corrente',
    'app.obsidian-command': 'Tavolozza dei comandi',
    'app.obsidian-graph': 'Apri la visualizzazione grafico',
    'app.obsidian-new-note': 'Nuova nota',
    'app.obsidian-preview': 'Attiva/Disattiva anteprima',
    'app.obsidian-pin': 'Nota sul perno',
    'app.obsidian-tag-pane': 'Apri il riquadro dei tag',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Cerca ovunque',
    'app.jb-goto-file': 'Vai all\'Archivio',
    'app.jb-recent-files': 'File recenti',
    'app.jb-nav-back': 'Torna indietro',
    'app.jb-nav-forward': 'Vai avanti',
    'app.jb-refactor-rename': 'Rinominare',
    'app.jb-extract-method': 'Metodo di estrazione',
    'app.jb-format-code': 'Riformattare il codice',
    'app.jb-goto-implementation': 'Vai a Implementazione',
    'app.jb-find-usage': 'Trova usi',
    'app.jb-run': 'Correre',
    'app.jb-debug': 'Debug',
    'ctx.copy': 'Copia scorciatoia',
    'ctx.copy-action': 'Copia azione + scorciatoia',
    'about.site': 'Informazioni sul sito',
    'about.site-desc': 'Anthkeys è una guida ricercabile alle scorciatoie da tastiera per Windows, macOS, Linux, ChromeOS e le app più popolari. Funziona offline come PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archivia',
    'app.gmail-compose': 'Nuovo messaggio',
    'app.gmail-forward': 'Inoltra',
    'app.gmail-inbox': 'Vai alla posta in arrivo',
    'app.gmail-mark-read': 'Segna come letto',
    'app.gmail-reply': 'Rispondi',
    'app.gmail-reply-all': 'Rispondi a tutti',
    'app.gmail-search': 'Cerca nella posta',
    'app.yt-captions': 'Attiva/disattiva sottotitoli',
    'app.yt-fullscreen': 'Schermo intero',
    'app.yt-mute': 'Disattiva audio',
    'app.yt-play-pause': 'Riproduci / pausa',
    'app.yt-seek-back': 'Indietro di 10 secondi',
    'app.yt-seek-fwd': 'Avanti di 10 secondi',
    'app.yt-vol-down': 'Abbassa il volume',
    'app.yt-vol-up': 'Alza il volume',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Scarica da Gist',
    'cloud.error': 'Errore di sincronizzazione',
    'cloud.gist-id': 'ID Gist',
    'cloud.gist-placeholder': 'Incolla ID Gist o URL',
    'cloud.saved': 'Impostazioni cloud salvate!',
    'cloud.title': 'Sincronizzazione cloud',
    'cloud.token': 'Token GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Carica su Gist',
    'cmp.btn': '⇄ Confronta',
    'cmp.with': 'con',
    'dict.head': 'Legenda dei tasti',
    'dict.key': 'Tasto',
    'filter.menu': 'Filtri',
    'help.click-copy': 'Fai clic su una scorciatoia per copiarla',
    'help.close': 'Chiudi',
    'help.compare': 'Confronta le scorciatoie con un\'altra piattaforma',
    'help.help': 'Mostra questa guida',
    'help.legend': 'Comprimi / espandi categorie',
    'help.search': 'Focalizza la ricerca',
    'help.settings': 'Apri le impostazioni',
    'help.platform': 'Cambia piattaforma',
    'help.theme': 'Modalità chiara o scura',
    'help.legend-open': 'Apri la legenda dei tasti',
    'help.expand': 'Espandi o comprimi tutte le categorie',
    'help.release': 'Scopri le novità',
    'help.navigate': 'Muoviti tra i risultati',
    'help.copy': 'Copia la scorciatoia selezionata',
    'help.search-escape': 'Cancella la ricerca e torna indietro',
    'help.expand-all-done': 'Tutte le categorie espanse',
    'help.collapse-all-done': 'Tutte le categorie compresse',
    'help.title': 'Aiuto',
    'help.whatsnew': 'Apri Novità',
    'install.cta': 'Installa',
    'install.text': 'Installa Anthkeys per l\'uso offline',
    'page.title': 'Scorciatoie - Anthkeys',
    'quiz.choose': 'Cosa fa questa scorciatoia?',
    'quiz.close': 'Chiudi',
    'quiz.correct': 'Corretto!',
    'quiz.diff.easy': 'Facile',
    'quiz.diff.hard': 'Difficile',
    'quiz.diff.medium': 'Medio',
    'quiz.done': 'Quiz completato!',
    'quiz.streak': 'Serie',
    'quiz.best': 'Record',
    'quiz.accuracy': 'Precisione',
    'quiz.games': 'Partite',
    'quiz.highscore': 'Record: {0}',
    'quiz.next': 'Avanti',
    'quiz.no-data': 'Nessuna scorciatoia disponibile per il quiz',
    'quiz.restart': 'Ricomincia',
    'quiz.score': 'Punteggio: {0}/{1}',
    'quiz.start': 'Inizia il quiz',
    'quiz.title': 'Quiz sulle scorciatoie',
    'quiz.type-action': 'Digita il nome dell\'azione:',
    'quiz.type-shortcut': 'Digita la scorciatoia:',
    'quiz.wrong': 'Sbagliato!',
    'setting.tip': 'Suggerimento quotidiano',
    'settings.search': 'Cerca nelle impostazioni…',
    'theme.auto': '⏰ Automatico (ora)',
    'tip.label': 'Suggerimento',
    'wallpaper.remove': 'Rimuovi sfondo',
    'offline.badge': 'Offline',
    'offline.toast': 'Sei offline \u2014 Anthkeys funziona dalla cache.',
    'net.label': 'Connessione',
    'net.online': 'Online',
    'net.wifi': 'Apri impostazioni Wi-Fi',
    'net.toast': 'Apri le impostazioni Wi-Fi del dispositivo per riconnetterti.',
    'net.android': 'Android non consente ai siti web di aprire le impostazioni di sistema. Apri le impostazioni Wi-Fi nell\'app Impostazioni del dispositivo.',
    'whatsnew.sub': 'Ultime modifiche ad Anthkeys',
    'whatsnew.title': 'Novità',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nuova pagina',
    'app.notion-quick-find': 'Ricerca rapida',
    'app.notion-toggle-sidebar': 'Mostra/nascondi barra laterale',
    'app.notion-bold': 'Grassetto',
    'app.notion-italic': 'Corsivo',
    'app.notion-duplicate': 'Duplica',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nuovo ticket',
    'app.linear-search': 'Cerca',
    'app.linear-command': 'Menu comandi',
    'app.linear-inbox': 'Posta in arrivo',
    'app.linear-active': 'Ticket attivi',
    'app.linear-projects': 'Progetti',
    'cat.blender': 'Blender',
    'app.blender-add': 'Aggiungi oggetto',
    'app.blender-move': 'Sposta',
    'app.blender-rotate': 'Ruota',
    'app.blender-scale': 'Scala',
    'app.blender-extrude': 'Estrudi',
    'app.blender-edit-mode': 'Attiva/disattiva modalità modifica',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importa contenuti',
    'app.resolve-save': 'Salva progetto',
    'app.resolve-undo': 'Annulla',
    'app.resolve-redo': 'Ripeti',
    'app.resolve-split': 'Dividi clip',
    'app.resolve-play': 'Riproduci / Pausa',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nuovo documento',
    'app.krita-save': 'Salva',
    'app.krita-brush': 'Pennello a mano libera',
    'app.krita-eraser': 'Gomma',
    'app.krita-fill': 'Riempi',
    'app.krita-mirror': 'Vista specchiata',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Riproduci / Interrompi',
    'app.audacity-record': 'Registra',
    'app.audacity-undo': 'Annulla',
    'app.audacity-redo': 'Ripeti',
    'app.audacity-export': 'Esporta audio',
    'app.audacity-select-all': 'Seleziona tutto',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Cambio rapido',
    'app.discord-search': 'Cerca',
    'app.discord-mark-read': 'Segna tutto come letto',
    'app.discord-settings': 'Impostazioni utente',
    'app.discord-pins': 'Messaggi fissati',
    'app.discord-mute': 'Attiva/disattiva microfono',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nuova email',
    'app.outlook-send': 'Invia',
    'app.outlook-reply': 'Rispondi',
    'app.outlook-forward': 'Inoltra',
    'app.outlook-search': 'Cerca',
    'app.outlook-calendar': 'Vai al calendario',
    'search.didyoumean': 'Volevi dire {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Unisci verso il basso',
    'app.gimp-duplicate-layer': 'Duplica livello',
    'app.gimp-quick-mask': 'Attiva/disattiva maschera rapida',
    'app.gimp-new-layer': 'Nuovo livello',
    'app.gimp-zoom-in': 'Ingrandisci',
    'app.gimp-toggle-guides': 'Mostra/nascondi guide',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Avvia / interrompi streaming',
    'app.obs-start-record': 'Avvia / interrompi registrazione',
    'app.obs-studio-mode': 'Modalità studio',
    'app.obs-mute': 'Attiva/disattiva audio',
    'app.obs-fullscreen': 'Proiettore a schermo intero',
    'app.obs-screenshot': 'Acquisisci schermata',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Avvia dall\'inizio',
    'app.ppt-from-current': 'Avvia dalla diapositiva corrente',
    'app.ppt-new-slide': 'Nuova diapositiva',
    'app.ppt-duplicate-slide': 'Duplica diapositiva',
    'app.ppt-group': 'Raggruppa',
    'app.ppt-ungroup': 'Separa',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Somma automatica',
    'app.xls-fill-down': 'Completa verso il basso',
    'app.xls-table': 'Inserisci tabella',
    'app.xls-goto': 'Vai alla cella',
    'app.xls-new-sheet': 'Inserisci nuovo foglio',
    'app.xls-filter': 'Attiva/disattiva filtro',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Inserisci commento',
    'app.gdocs-footnote': 'Inserisci nota a piè di pagina',
    'app.gdocs-link': 'Inserisci collegamento',
    'app.gdocs-wordcount': 'Conteggio parole',
    'app.gdocs-copy-format': 'Copia formattazione',
    'app.gdocs-paste-format': 'Incolla formattazione',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formato valuta',
    'app.gsheets-percent': 'Formato percentuale',
    'app.gsheets-link': 'Inserisci collegamento',
    'app.gsheets-filter': 'Attiva/disattiva filtro',
    'app.gsheets-explore': 'Esplora',
    'app.gsheets-fill-down': 'Completa verso il basso',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Strumento selezione',
    'app.pr-razor': 'Strumento rasoio',
    'app.pr-cut': 'Taglia in corrispondenza della testina',
    'app.pr-sequence': 'Nuova sequenza',
    'app.pr-match-frame': 'Corrispondenza fotogramma',
    'app.pr-render': 'Renderizza da in a out',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nuova composizione',
    'app.ae-ram-preview': 'Anteprima RAM',
    'app.ae-split': 'Dividi livello',
    'app.ae-precompose': 'Pre-componi',
    'app.ae-grid': 'Mostra/nascondi griglia',
    'app.ae-purge': 'Svuota tutta la memoria',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Cerca azione',
    'app.as-run': 'Esegui',
    'app.as-debug': 'Debug',
    'app.as-generate': 'Genera codice',
    'app.as-reformat': 'Riformatta codice',
    'app.as-rename': 'Rinomina',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Paletta comandi',
    'app.sub-goto-anything': 'Vai a qualsiasi cosa',
    'app.sub-select-occurrence': 'Seleziona occorrenza successiva',
    'app.sub-toggle-sidebar': 'Mostra/nascondi barra laterale',
    'app.sub-split-panes': 'Dividi riquadro: 2 colonne',
    'app.sub-find-files': 'Cerca nei file',
    'custom-apps.title': 'App personalizzate',
    'custom-apps.none': 'Nessuna app personalizzata',
    'custom-apps.name-placeholder': 'Nome dell\'app (es. ChatGPT)',
    'custom-apps.add-app': 'Aggiungi app',
    'custom-apps.add-shortcut': 'Aggiungi scorciatoia',
    'custom-apps.delete-app': 'Elimina app',
    'search.everywhere': 'Cerca su tutte le piattaforme in una volta',
};;

i18n.ja = {
    'linux.no-default': '既定のショートカットなし',
    'setting.notifications': '通知',
    'notify.label': '通知を受け取る',
    'notify.state.default': 'スイッチをオンにして、ブラウザの案内で通知を許可してください。',
    'notify.state.granted': 'オンです。Anthkeys は通知を送信できます。',
    'notify.state.denied': 'ブロックされています。ブラウザーの設定でこのサイトの通知を許可してください。',
    'notify.state.unsupported': 'このブラウザーは通知を表示できません。',
    'notify.state.off': '許可されていますが、オフになっています。',
    'notify.test': 'テスト通知を送る',
    'notify.checkNow': '今すぐ更新を確認',
    'notify.check.upToDate': '最新バージョンです。',
    'notify.check.newer': 'v{ver} の準備ができました。Anthkeys を開いて更新してください。',
    'notify.check.working': 'チェック中…',
    'notify.check.failed': '今はその確認できませんでした。時間をおいて試してください。',
    'notify.test.title': 'テスト通知',
    'notify.test.body': '通知は正常に動作しています。',
    'notify.rooms': 'ライブルームの通知',
    'notify.rooms-note': 'デバイスがルームに参加・退出したり、呼びかけしてきたり、バッテリー残量が少なくなったり、メモを送ってきたりしたら知らせて。',
    'notify.room.join.title': 'デバイスが参加',
    'notify.room.join.body': '{0} がルームに参加しました',
    'notify.room.ring.title': '着信',
    'notify.room.ring.body': '{0} があなたを探しています',
    'notify.room.leave.title': 'デバイスが退出しました',
    'notify.room.leave.body': '{0} がルームから出ました',
    'notify.room.batt.title': 'バッテリー残量が低下',
    'notify.room.batt.body': '{0} のバッテリーは {1}% です',
    'notify.room.note.title': 'ルームのメモ',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': '修飾キー',
    'title': 'ショートカット',
    'subtitle': '各プラットフォームの一般的なショートカット',
    'cat.editing': '編集',
    'cat.navigation': 'ナビゲーション',
    'cat.system': 'システム',
    'cat.browser': 'ブラウザ',
    'cat.terminal': 'ターミナル',
    'cat.desktop': 'デスクトップ',
    'cat.screenshots': 'スクリーンショット',
    'cat.window': 'ウィンドウ',
    'cat.power-user': 'パワーユーザー',
    'cat.advanced': '高度な',
    'cat.code-editor': 'コードエディタ',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': '操作',
    'th.anthkey': 'ショートカット',
    'action.copy': 'コピー',
    'action.cut': 'カット',
    'action.paste': 'ペースト',
    'action.select-all': 'すべて選択',
    'action.undo': '元に戻す',
    'action.redo': 'やり直す',
    'action.save': '保存',
    'action.find': '検索',
    'action.new-tab': '新しいタブ',
    'action.close-tab': 'タブを閉じる',
    'action.switch-window': 'ウィンドウを切り替える',
    'action.lock-screen': 'ロック画面',
    'action.screenshot': 'スクリーンショット',
    'action.open-terminal': 'ターミナルを開く',
    'action.close-window': 'ウィンドウを閉じる',
    'action.show-file-manager': 'ファイルマネージャーを表示',
    'action.switch-workspace': 'ワークスペースの切り替え',
    'action.show-desktop': 'デスクトップを表示',
    'action.app-menu': 'アプリメニュー',
    'action.switch-app': 'アプリを切り替える',
    'action.spotlight-search': 'スポットライト検索',
    'action.quit-app': 'アプリを終了する',
    'action.force-quit': '強制終了',
    'action.hide-app': 'アプリを隠す',
    'action.mission-control': 'ミッションコントロール',
    'action.minimize': '最小化する',
    'action.task-view': 'タスクビュー',
    'action.file-explorer': 'ファイルエクスプローラー',
    'action.settings': '設定',
    'action.minimize-all': 'すべて最小化',
    'action.toggle-floating': 'フローティングの切り替え',
    'action.toggle-fullscreen': 'フルスクリーンの切り替え',
    'action.app-launcher': 'アプリケーションランチャー',
    'action.open-file-manager': 'ファイルマネージャーを開く',
    'action.overview': '概要',
    'action.caps-lock-toggle': 'Caps Lock トグル',
    'action.open-files': 'ファイルを開く',
    'action.run': '走る',
    'action.open-launcher': 'ランチャーを開く',
    'action.emoji-picker': '絵文字ピッカー',
    'action.notifications': '通知',
    'action.clipboard-history': 'クリップボード履歴',
    'action.screenshot-area': 'スクリーンショット領域',
    'action.character-picker': 'キャラクターピッカー',
    'action.screenshot-window': 'スクリーンショットウィンドウ',
    'action.dictionary': '辞書検索',
    'action.downloads': 'ダウンロードフォルダー',
    'action.empty-trash': 'ゴミ箱を空にする',
    'action.virtual-desktop-new': '新しい仮想デスクトップ',
    'action.virtual-desktop-switch': '仮想デスクトップの切り替え',
    'action.virtual-desktop-close': '仮想デスクトップを閉じる',
    'action.quick-link-menu': 'クイックリンクメニュー',
    'action.project-pane': 'プロジェクトペイン',
    'action.show-files': 'ファイルを表示',
    'action.switch-user': 'ユーザーの切り替え',
    'action.record-screen': '録画画面',
    'action.status-area': 'ステータスエリア',
    'action.browser-bookmarks': 'ブックマークマネージャー',
    'action.browser-history': '歴史',
    'action.browser-devtools': '開発ツール',
    'action.browser-zoom-in': 'ズームイン',
    'action.browser-zoom-out': 'ズームアウト',
    'action.browser-zoom-reset': 'ズームリセット',
    'action.browser-fullscreen': '全画面表示',
    'action.browser-downloads': 'ダウンロード',
    'action.terminal-new-window': '新しいターミナルウィンドウ',
    'action.terminal-clear': 'クリアターミナル',
    'action.terminal-search': '端末検索',
    'action.terminal-font-zoom': 'ターミナルのフォントズーム',
    'action.text-word-left': '左の単語',
    'action.text-word-right': '正しい言葉を言う',
    'action.text-line-start': '行の開始',
    'action.text-line-end': '行末',
    'action.text-delete-word': '単語の削除',
    'action.paste-plain': 'プレーンテキストを貼り付け',
    'action.duplicate': '重複',
    'action.reopen-tab': '閉じたタブを再度開く',
    'action.next-tab': '次のタブ',
    'action.prev-tab': '前のタブ',
    'action.browser-incognito': '新しいシークレット ウィンドウ',
    'action.browser-clear-history': '最近の履歴を消去',
    'action.browser-address-bar': 'フォーカスアドレスバー',
    'action.editor-quick-open': 'クイックオープン',
    'action.editor-command-palette': 'コマンドパレット',
    'action.editor-sidebar': 'サイドバーの切り替え',
    'action.editor-terminal-toggle': 'トグル端子パネル',
    'action.editor-multicursor': 'マルチカーソル',
    'action.editor-line-comment': '行コメントの切り替え',
    'action.editor-format': 'ドキュメントのフォーマット',
    'action.dictation': 'ディクテーション',
    'action.screen-recording': '画面録画',
    'action.widgets': 'ウィジェット',
    'action.game-bar': 'ゲームバー',
    'action.browser-new-window': '新しいブラウザウィンドウ',
    'action.browser-save-page': 'ページに名前を付けて保存',
    'btn.advanced': '詳細ショートカット',
    'cat.all': '全て',
    'cat.favorites': 'お気に入り',
    'cat.collapse': 'すべて折りたたむ',
    'cat.expand': 'すべて展開',
    'btn.save': '保存',
    'msg.saved': '設定が保存されました!',
    'msg.copied': 'コピーしました！',
    'search.placeholder': 'Search anthkeys…',
    'search.results': '結果: {n}',
    'search.noresults': '結果がありません',
    'btn.basic': '基本ショートカット',
    'btn.reset': '設定をリセット',
    'btn.export': '輸出',
    'btn.import': '輸入',
    'settings.customization': 'カスタマイズ',
    'settings.general': '一般',
    'setting.theme': 'テーマ',
    'setting.presets': 'スタイル',
    'setting.accent': 'アクセントカラー',
    'setting.wallpaper': 'カスタム壁紙',
    'setting.style': 'デザインスタイル',
    'setting.text-size': '文字サイズ',
    'setting.font': 'フォント',
    'setting.language': '言語',
    'setting.key-style': 'キーバインドスタイル',
    'settings.title': '設定',
    'setting.mod-style': 'OS修飾子ラベル',
    'setting.blur': '背景ぼかし',
    'setting.compact': 'コンパクトモード',
    'setting.animations': 'アニメーション',
    'animations.label': '動きを減らす',
    'setting.custom-anthkeys': 'カスタムショートカット',
    'setting.about': 'このアプリについて',
    'compact.label': 'コンパクト表示',
    'custom.none': 'カスタムショートカットはまだありません',
    'custom.action-placeholder': 'アクション名',
    'custom.anthkey-placeholder': 'ショートカット (例: Ctrl+Shift+Z)',
    'translate.summary': '+ 翻訳に貢献する',
    'theme.light': 'ライト',
    'theme.dark': 'ダーク',
    'theme.device': 'デバイスのテーマ',
    'theme.ocean': '海',
    'theme.forest': '森',
    'theme.sunset': '日没',
    'theme.lavender': 'ラベンダー',
    'theme.midnight': '夜中',
    'theme.coral': 'コーラル',
    'theme.mint': 'ミント',
    'theme.sky': '空',
    'theme.rose': '薔薇',
    'theme.amber': 'アンバー',
    'theme.slate': 'スレート',
    'theme.cherry': 'チェリー',
    'theme.tundra': 'ツンドラ',
    'theme.nebula': '星雲',
    'theme.sakura': 'さくら',
    'theme.emerald': 'エメラルド',
    'theme.peach': '桃',
    'theme.storm': '嵐',
    'theme.desert': '砂漠',
    'theme.glade': '空き地',
    'theme.aurora': 'オーロラ',
    'theme.cocoa': 'ココア',
    'theme.twilight': 'トワイライト',
    'theme.arctic': '北極',
    'theme.meadow': '草原',
    'theme.volcano': '火山',
    'theme.lagoon': 'ラグーン',
    'theme.autumn': '秋',
    'theme.blossom': '花',
    'theme.canyon': 'キャニオン',
    'theme.frost': '霜',
    'theme.galaxy': '銀河',
    'style.m3': '資料3',
    'style.ios': 'iOS',
    'style.windows': '窓',
    'style.linux': 'Linux',
    'style.android': 'アンドロイド',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDEプラズマ',
    'distro.cosmic': 'コズミック',
    'distro.hyprland': 'ハイプラランド',
    'size.small': 'ああ',
    'size.medium': 'ああ',
    'size.large': 'ああ',
    'size.xlarge': 'ああ',
    'size.huge': 'ああ',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': '文章',
    'mod.symbol': '記号',
    'blur.label': 'オーバーレイの背景をぼかす',
    'lang.auto': 'デバイス言語',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': '画像を選択',
    'wallpaper.drop': 'ここに画像をドロップ',
    'note.equals': '= コマンド',
    'note.win': '= Windowsキー',
    'note.super': '= Windows/コマンドキー',
    'note.search': '= ランチャーキー',
    'dict.toggle': 'キー補説',
    'tab.apps': 'アプリ',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': '分割エディタ',
    'app.vscode-goto-def': '定義に移動',
    'app.vscode-peek-def': 'ピークの定義',
    'app.vscode-rename': 'シンボルの名前を変更',
    'app.vscode-goto-line': 'ラインに移動',
    'app.vscode-goto-symbol': 'ファイル内のシンボルに移動',
    'app.vscode-find-files': 'ファイルから検索',
    'app.vscode-quick-fix': 'クイックフィックス',
    'app.vscode-go-back': '戻る',
    'app.vscode-zen': '禅モード',
    'app.vscode-open-recent': '最近使ったファイルを開く',
    'app.vscode-trigger-suggest': 'トリガーの提案',
    'app.figma-move': '移動ツール',
    'app.figma-rectangle': '矩形',
    'app.figma-ellipse': '楕円',
    'app.figma-text': '文章',
    'app.figma-frame': 'フレーム',
    'app.figma-zoom-fit': 'ズームして合わせる',
    'app.figma-group': 'グループ',
    'app.figma-ungroup': 'グループを解除する',
    'app.figma-toggle-ui': 'UIの切り替え',
    'app.figma-export': '輸出',
    'app.figma-copy-props': 'プロパティのコピー',
    'app.figma-paste-props': '貼り付けのプロパティ',
    'app.ps-move': '移動ツール',
    'app.ps-marquee': 'マーキー',
    'app.ps-lasso': 'なげなわ',
    'app.ps-brush': 'ブラシ',
    'app.ps-eraser': '消しゴム',
    'app.ps-zoom': 'ズームツール',
    'app.ps-new-layer': '新しいレイヤー',
    'app.ps-merge-layers': 'レイヤーを結合する',
    'app.ps-transform': '自由変形',
    'app.ps-deselect': '選択を解除します',
    'app.ps-fill': '埋める',
    'app.ps-levels': 'レベル',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': '新しいタブ',
    'app.terminal-close-tab': 'タブを閉じる',
    'app.terminal-next-tab': '次のタブ',
    'app.terminal-prev-tab': '前のタブ',
    'app.terminal-search': '検索',
    'app.terminal-clear': 'クリア',
    'app.slack-quick-switcher': 'クイックスイッチャー',
    'app.slack-mark-read': 'すべて既読としてマーク',
    'app.slack-sidebar': 'サイドバーの切り替え',
    'app.slack-next-unread': '次の未読',
    'app.slack-prev-unread': '前の未読',
    'app.slack-thread': 'オープンスレッド',
    'app.slack-search': '検索',
    'app.slack-files': 'ファイルを参照する',
    'app.devtools-inspect': '要素の検査',
    'app.devtools-console': 'コンソールパネル',
    'app.devtools-sources': 'すべてのファイルを検索',
    'app.devtools-command': 'コマンドメニュー',
    'app.devtools-device': 'デバイスツールバーの切り替え',
    'app.devtools-drawer': 'ドロワーの切り替え',
    'app.devtools-screenshot': 'スクリーンショットのキャプチャ',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'クイックスイッチャー',
    'app.obsidian-back': '戻る',
    'app.obsidian-forward': '前進する',
    'app.obsidian-search': '現在のファイルを検索',
    'app.obsidian-command': 'コマンドパレット',
    'app.obsidian-graph': 'グラフビューを開く',
    'app.obsidian-new-note': '新しいメモ',
    'app.obsidian-preview': 'プレビューの切り替え',
    'app.obsidian-pin': 'ピンノート',
    'app.obsidian-tag-pane': 'タグペインを開く',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'どこでも検索',
    'app.jb-goto-file': 'ファイルに移動',
    'app.jb-recent-files': '最近のファイル',
    'app.jb-nav-back': '戻るに移動',
    'app.jb-nav-forward': '前に進む',
    'app.jb-refactor-rename': '名前の変更',
    'app.jb-extract-method': '抽出方法',
    'app.jb-format-code': 'コードを再フォーマットする',
    'app.jb-goto-implementation': '実装に移動',
    'app.jb-find-usage': '使用法の検索',
    'app.jb-run': '走る',
    'app.jb-debug': 'デバッグ',
    'ctx.copy': 'ショートカットをコピー',
    'ctx.copy-action': 'アクション + ショートカットをコピー',
    'about.site': 'このサイトについて',
    'about.site-desc': 'Anthkeysは、Windows、macOS、Linux、ChromeOS、人気アプリ向けのキーボードショートカットを検索できるリファレンスです。PWAとしてオフラインでも動作します。',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'アーカイブ',
    'app.gmail-compose': '新しいメッセージを作成',
    'app.gmail-forward': '転送',
    'app.gmail-inbox': '受信トレイへ',
    'app.gmail-mark-read': '既読にする',
    'app.gmail-reply': '返信',
    'app.gmail-reply-all': '全員に返信',
    'app.gmail-search': 'メールを検索',
    'app.yt-captions': '字幕を切り替え',
    'app.yt-fullscreen': '全画面表示',
    'app.yt-mute': 'ミュート',
    'app.yt-play-pause': '再生 / 一時停止',
    'app.yt-seek-back': '10秒戻る',
    'app.yt-seek-fwd': '10秒進む',
    'app.yt-vol-down': '音量を下げる',
    'app.yt-vol-up': '音量を上げる',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Gistからダウンロード',
    'cloud.error': '同期エラー',
    'cloud.gist-id': 'Gist ID',
    'cloud.gist-placeholder': 'Gist IDまたはURLを貼り付け',
    'cloud.saved': 'クラウド設定を保存しました！',
    'cloud.title': 'クラウド同期',
    'cloud.token': 'GitHubトークン',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Gistにアップロード',
    'cmp.btn': '⇄ 比較',
    'cmp.with': 'と比較',
    'dict.head': 'キー凡例',
    'dict.key': 'キー',
    'filter.menu': 'フィルター',
    'help.click-copy': 'ショートカットをクリックしてコピー',
    'help.close': '閉じる',
    'help.compare': 'ショートカットを他のプラットフォームと比較',
    'help.help': 'このヘルプを表示',
    'help.legend': 'カテゴリを折りたたむ / 展開',
    'help.search': '検索にフォーカス',
    'help.settings': '設定を開く',
    'help.platform': 'プラットフォームを切り替える',
    'help.theme': 'ライト / ダークモード',
    'help.legend-open': 'キーの凡例を開く',
    'help.expand': 'すべてのカテゴリを開閉する',
    'help.release': '新機能を見る',
    'help.navigate': '結果を移動する',
    'help.copy': '選択中のショートカットをコピー',
    'help.search-escape': '検索を消して戻る',
    'help.expand-all-done': 'すべてのカテゴリを展開しました',
    'help.collapse-all-done': 'すべてのカテゴリを折りたたみました',
    'help.title': 'ヘルプ',
    'help.whatsnew': '新機能を開く',
    'install.cta': 'インストール',
    'install.text': 'オフラインで使えるようにAnthkeysをインストール',
    'page.title': 'ショートカット - Anthkeys',
    'quiz.choose': 'このショートカットは何をする？',
    'quiz.close': '閉じる',
    'quiz.correct': '正解！',
    'quiz.diff.easy': '簡単',
    'quiz.diff.hard': '難しい',
    'quiz.diff.medium': '普通',
    'quiz.done': 'クイズ完了！',
    'quiz.streak': '連勝',
    'quiz.best': '最高記録',
    'quiz.accuracy': '正解率',
    'quiz.games': 'ゲーム数',
    'quiz.highscore': '最高記録：{0}',
    'quiz.next': '次へ',
    'quiz.no-data': 'クイズに使えるショートカットがありません',
    'quiz.restart': 'やり直す',
    'quiz.score': 'スコア：{0}/{1}',
    'quiz.start': 'クイズを開始',
    'quiz.title': 'ショートカットクイズ',
    'quiz.type-action': 'アクション名を入力：',
    'quiz.type-shortcut': 'ショートカットを入力：',
    'quiz.wrong': '不正解！',
    'setting.tip': '今日のヒント',
    'settings.search': '設定を検索…',
    'theme.auto': '⏰ 自動（時間）',
    'tip.label': 'ヒント',
    'wallpaper.remove': '壁紙を削除',
    'offline.badge': 'オフライン',
    'offline.toast': 'オフラインです \u2014 Anthkeys はキャッシュから動作します。',
    'net.label': '接続',
    'net.online': 'オンライン',
    'net.wifi': 'Wi-Fi設定を開く',
    'net.toast': '再接続するには、端末のWi-Fi設定を開いてください。',
    'net.android': 'Androidではウェブサイトからシステム設定を開くことはできません。端末の設定アプリからWi-Fi設定を開いてください。',
    'whatsnew.sub': 'Anthkeysの最近の変更',
    'whatsnew.title': '新機能',
    'cat.notion': 'Notion',
    'app.notion-new-page': '新規ページ',
    'app.notion-quick-find': 'クイック検索',
    'app.notion-toggle-sidebar': 'サイドバーの表示/非表示',
    'app.notion-bold': '太字',
    'app.notion-italic': '斜体',
    'app.notion-duplicate': '複製',
    'cat.linear': 'Linear',
    'app.linear-new-issue': '新規イシュー',
    'app.linear-search': '検索',
    'app.linear-command': 'コマンドメニュー',
    'app.linear-inbox': '受信トレイ',
    'app.linear-active': 'アクティブなイシュー',
    'app.linear-projects': 'プロジェクト',
    'cat.blender': 'Blender',
    'app.blender-add': 'オブジェクトを追加',
    'app.blender-move': '移動',
    'app.blender-rotate': '回転',
    'app.blender-scale': '拡大縮小',
    'app.blender-extrude': '押し出し',
    'app.blender-edit-mode': '編集モードの切り替え',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'メディアを読み込み',
    'app.resolve-save': 'プロジェクトを保存',
    'app.resolve-undo': '元に戻す',
    'app.resolve-redo': 'やり直し',
    'app.resolve-split': 'クリップを分割',
    'app.resolve-play': '再生 / 一時停止',
    'cat.krita': 'Krita',
    'app.krita-new': '新規ドキュメント',
    'app.krita-save': '保存',
    'app.krita-brush': 'フリーハンドブラシ',
    'app.krita-eraser': '消しゴム',
    'app.krita-fill': '塗りつぶし',
    'app.krita-mirror': 'ミラービュー',
    'cat.audacity': 'Audacity',
    'app.audacity-play': '再生 / 停止',
    'app.audacity-record': '録音',
    'app.audacity-undo': '元に戻す',
    'app.audacity-redo': 'やり直し',
    'app.audacity-export': 'オーディオを書き出し',
    'app.audacity-select-all': 'すべて選択',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'クイックスイッチャー',
    'app.discord-search': '検索',
    'app.discord-mark-read': 'すべて既読にする',
    'app.discord-settings': 'ユーザー設定',
    'app.discord-pins': 'ピン留めメッセージ',
    'app.discord-mute': 'ミュートの切り替え',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': '新規メール',
    'app.outlook-send': '送信',
    'app.outlook-reply': '返信',
    'app.outlook-forward': '転送',
    'app.outlook-search': '検索',
    'app.outlook-calendar': 'カレンダーへ移動',
    'search.didyoumean': '{0} のことですか?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': '下のレイヤーに結合',
    'app.gimp-duplicate-layer': 'レイヤーを複製',
    'app.gimp-quick-mask': 'クイックマスクの切り替え',
    'app.gimp-new-layer': '新規レイヤー',
    'app.gimp-zoom-in': '拡大',
    'app.gimp-toggle-guides': 'ガイドの表示/非表示',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': '配信の開始 / 停止',
    'app.obs-start-record': '録画の開始 / 停止',
    'app.obs-studio-mode': 'スタジオモード',
    'app.obs-mute': 'ミュートの切り替え',
    'app.obs-fullscreen': 'フルスクリーンプロジェクター',
    'app.obs-screenshot': 'スクリーンショットを撮る',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': '最初から開始',
    'app.ppt-from-current': '現在のスライドから開始',
    'app.ppt-new-slide': '新しいスライド',
    'app.ppt-duplicate-slide': 'スライドを複製',
    'app.ppt-group': 'グループ化',
    'app.ppt-ungroup': 'グループ解除',
    'cat.excel': 'Excel',
    'app.xls-sum': 'オートSUM',
    'app.xls-fill-down': '下方向にフィル',
    'app.xls-table': 'テーブルを挿入',
    'app.xls-goto': 'セルに移動',
    'app.xls-new-sheet': '新しいシートを挿入',
    'app.xls-filter': 'フィルターの切り替え',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'コメントを挿入',
    'app.gdocs-footnote': '脚注を挿入',
    'app.gdocs-link': 'リンクを挿入',
    'app.gdocs-wordcount': '単語数',
    'app.gdocs-copy-format': '書式をコピー',
    'app.gdocs-paste-format': '書式を貼り付け',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': '通貨として書式設定',
    'app.gsheets-percent': 'パーセントとして書式設定',
    'app.gsheets-link': 'リンクを挿入',
    'app.gsheets-filter': 'フィルターの切り替え',
    'app.gsheets-explore': '探索',
    'app.gsheets-fill-down': '下方向にフィル',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': '選択ツール',
    'app.pr-razor': 'かみそりツール',
    'app.pr-cut': '再生ヘッド位置でカット',
    'app.pr-sequence': '新規シーケンス',
    'app.pr-match-frame': 'フレーム一致',
    'app.pr-render': 'インからアウトまでレンダリング',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': '新規コンポジション',
    'app.ae-ram-preview': 'RAMプレビュー',
    'app.ae-split': 'レイヤーを分割',
    'app.ae-precompose': 'プリコンポーズ',
    'app.ae-grid': 'グリッドの表示/非表示',
    'app.ae-purge': 'すべてのメモリを解放',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'アクション検索',
    'app.as-run': '実行',
    'app.as-debug': 'デバッグ',
    'app.as-generate': 'コードを生成',
    'app.as-reformat': 'コードの整形',
    'app.as-rename': '名前変更',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'コマンドパレット',
    'app.sub-goto-anything': 'Anythingへ移動',
    'app.sub-select-occurrence': '次の出現箇所を選択',
    'app.sub-toggle-sidebar': 'サイドバーの表示/非表示',
    'app.sub-split-panes': '2カラムに分割',
    'app.sub-find-files': 'ファイル内検索',
    'custom-apps.title': 'カスタムアプリ',
    'custom-apps.none': 'カスタムアプリはまだありません',
    'custom-apps.name-placeholder': 'アプリ名（例: ChatGPT）',
    'custom-apps.add-app': 'アプリを追加',
    'custom-apps.add-shortcut': 'ショートカットを追加',
    'custom-apps.delete-app': 'アプリを削除',
    'search.everywhere': 'すべてのプラットフォームを一度に検索',
};;

i18n.ko = {
    'linux.no-default': '기본 단축케 없음',
    'setting.notifications': '알림',
    'notify.label': '알림 받기',
    'notify.state.default': '스위치를 켜고 브라우저의 안내에서 알림을 허용하세요.',
    'notify.state.granted': '켜짐. Anthkeys가 알림을 보낼 수 있습니다.',
    'notify.state.denied': '차단됨. 브라우저 설정에서 이 사이트의 알림을 허용하세요.',
    'notify.state.unsupported': '이 브라우저는 알림을 표시할 수 없습니다.',
    'notify.state.off': '허용되었지만 꺼져 있습니다.',
    'notify.test': '테스트 알림 보내기',
    'notify.checkNow': '지금 업데이트 확인',
    'notify.check.upToDate': '최신 버전입니다.',
    'notify.check.newer': 'v{ver}이 준비되었습니다. Anthkeys를 열어 업데이트하세요.',
    'notify.check.working': '크모합니다…',
    'notify.check.failed': '지금은 확인하지 못했습니다. 나중에 다시 시도하세요.',
    'notify.test.title': '테스트 알림',
    'notify.test.body': '알림이 정상적으로 작동합니다.',
    'notify.rooms': '라이브 룸 알림',
    'notify.rooms-note': '기기가 내 룸에 들어오거나 나가고, 전화가 오거나, 배터리가 거의 다 됐거나, 메모를 보낼 때 알려주세요.',
    'notify.room.join.title': '기기 참여',
    'notify.room.join.body': '{0} 님이 룸에 참여했습니다',
    'notify.room.ring.title': '벨소리',
    'notify.room.ring.body': '{0} 님이 찾고 있습니다',
    'notify.room.leave.title': '기기 나감',
    'notify.room.leave.body': '{0} 님이 룸에서 나갔습니다',
    'notify.room.batt.title': '배터리 부족',
    'notify.room.batt.body': '{0} 님 배터리 {1}% 남음',
    'notify.room.note.title': '룸 메모',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': '보조 키',
    'title': '단축키',
    'subtitle': '각 플래폼의 일반적인 단축키',
    'cat.editing': '편집',
    'cat.navigation': '탐색',
    'cat.system': '시스템',
    'cat.browser': '브라우저',
    'cat.terminal': '터미널',
    'cat.desktop': '데스크탑',
    'cat.screenshots': '스크린샷',
    'cat.window': '창문',
    'cat.power-user': '고급 사용자',
    'cat.advanced': '고급의',
    'cat.code-editor': '코드 편집기',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': '크롬 OS',
    'th.action': '작업',
    'th.anthkey': '단축키',
    'action.copy': '복사',
    'action.cut': '잘라내기',
    'action.paste': '붙여넣기',
    'action.select-all': '모두 선택',
    'action.undo': '끄르다',
    'action.redo': '다시 하다',
    'action.save': '저장',
    'action.find': '찾기',
    'action.new-tab': '새 탭',
    'action.close-tab': '탭 닫기',
    'action.switch-window': '스위치 창',
    'action.lock-screen': '잠금 화면',
    'action.screenshot': '스크린샷',
    'action.open-terminal': '터미널 열기',
    'action.close-window': '창 닫기',
    'action.show-file-manager': '파일 관리자 표시',
    'action.switch-workspace': '작업공간 전환',
    'action.show-desktop': '데스크탑 표시',
    'action.app-menu': '앱 메뉴',
    'action.switch-app': '앱 전환',
    'action.spotlight-search': '스포트라이트 검색',
    'action.quit-app': '앱 종료',
    'action.force-quit': '강제 종료',
    'action.hide-app': '앱 숨기기',
    'action.mission-control': '미션 컨트롤',
    'action.minimize': '최소화',
    'action.task-view': '작업 보기',
    'action.file-explorer': '파일 탐색기',
    'action.settings': '설정',
    'action.minimize-all': '모두 최소화',
    'action.toggle-floating': '플로팅 전환',
    'action.toggle-fullscreen': '전체 화면 전환',
    'action.app-launcher': '애플리케이션 실행기',
    'action.open-file-manager': '파일 관리자 열기',
    'action.overview': '개요',
    'action.caps-lock-toggle': 'Caps Lock 토글',
    'action.open-files': '파일 열기',
    'action.run': '달리다',
    'action.open-launcher': '오픈 런처',
    'action.emoji-picker': '이모티콘 선택기',
    'action.notifications': '알림',
    'action.clipboard-history': '클립보드 기록',
    'action.screenshot-area': '스크린샷 영역',
    'action.character-picker': '캐릭터 선택기',
    'action.screenshot-window': '스크린샷 창',
    'action.dictionary': '사전 조회',
    'action.downloads': '다운로드 폴더',
    'action.empty-trash': '휴지통 비우기',
    'action.virtual-desktop-new': '새로운 가상 데스크탑',
    'action.virtual-desktop-switch': '가상 데스크탑 전환',
    'action.virtual-desktop-close': '가상 데스크탑 닫기',
    'action.quick-link-menu': '빠른 링크 메뉴',
    'action.project-pane': '프로젝트 창',
    'action.show-files': '파일 표시',
    'action.switch-user': '사용자 전환',
    'action.record-screen': '녹화 화면',
    'action.status-area': '상태 영역',
    'action.browser-bookmarks': '북마크 관리자',
    'action.browser-history': '역사',
    'action.browser-devtools': '개발자 도구',
    'action.browser-zoom-in': '확대',
    'action.browser-zoom-out': '축소',
    'action.browser-zoom-reset': '줌 재설정',
    'action.browser-fullscreen': '전체 화면',
    'action.browser-downloads': '다운로드',
    'action.terminal-new-window': '새 터미널 창',
    'action.terminal-clear': '터미널 지우기',
    'action.terminal-search': '터미널 검색',
    'action.terminal-font-zoom': '터미널 글꼴 확대/축소',
    'action.text-word-left': '단어 왼쪽',
    'action.text-word-right': '단어 오른쪽',
    'action.text-line-start': '라인 시작',
    'action.text-line-end': '줄 끝',
    'action.text-delete-word': '단어 삭제',
    'action.paste-plain': '일반 텍스트 붙여넣기',
    'action.duplicate': '복제하다',
    'action.reopen-tab': '닫힌 탭 다시 열기',
    'action.next-tab': '다음 탭',
    'action.prev-tab': '이전 탭',
    'action.browser-incognito': '새로운 시크릿 창',
    'action.browser-clear-history': '최근 기록 지우기',
    'action.browser-address-bar': '포커스 주소 표시줄',
    'action.editor-quick-open': '빠른 열기',
    'action.editor-command-palette': '명령 팔레트',
    'action.editor-sidebar': '사이드바 전환',
    'action.editor-terminal-toggle': '터미널 패널 전환',
    'action.editor-multicursor': '다중 커서',
    'action.editor-line-comment': '줄 설명 전환',
    'action.editor-format': '문서 형식',
    'action.dictation': '받아쓰기',
    'action.screen-recording': '화면 녹화',
    'action.widgets': '위젯',
    'action.game-bar': '게임바',
    'action.browser-new-window': '새 브라우저 창',
    'action.browser-save-page': '다른 이름으로 페이지 저장',
    'btn.advanced': '고급 단축키',
    'cat.all': '모두',
    'cat.favorites': '즐겨찾기',
    'cat.collapse': '모두 접기',
    'cat.expand': '모두 펼치기',
    'btn.save': '구하다',
    'msg.saved': '설정이 저장되었습니다.',
    'msg.copied': '복사되었습니다!',
    'search.placeholder': '검색…',
    'search.results': '결과: {n}',
    'search.noresults': '결과 없음',
    'btn.basic': '기본 단축키',
    'btn.reset': '설정 초기화',
    'btn.export': '내보내다',
    'btn.import': '수입',
    'settings.customization': '사용자 정의',
    'settings.general': '일반',
    'setting.theme': '테마',
    'setting.presets': '스타일',
    'setting.accent': '악센트 색상',
    'setting.wallpaper': '맞춤 배경화면',
    'setting.style': '디자인 스타일',
    'setting.text-size': '텍스트 크기',
    'setting.font': '세례반',
    'setting.language': '언어',
    'setting.key-style': '키 바인딩 스타일',
    'setting.mod-style': 'OS 수정자 라벨',
    'settings.title': '설정',
    'setting.blur': '배경 흐림',
    'setting.compact': '압축 모드',
    'setting.animations': '애니메이션',
    'animations.label': '움직임 줄이기',
    'setting.custom-anthkeys': '맞춤 단축키',
    'setting.about': '정보',
    'compact.label': '압축 표시',
    'custom.none': '아직 맞춤 단축키가 없습니다.',
    'custom.action-placeholder': '액션 이름',
    'custom.anthkey-placeholder': 'Anthkey (e.g. Ctrl+Shift+Z)',
    'translate.summary': '+ 번역 기여',
    'theme.light': '라이트',
    'theme.dark': '다크',
    'theme.device': '장치 테마',
    'theme.ocean': '대양',
    'theme.forest': '숲',
    'theme.sunset': '일몰',
    'theme.lavender': '라벤더',
    'theme.midnight': '자정',
    'theme.coral': '산호',
    'theme.mint': '박하',
    'theme.sky': '하늘',
    'theme.rose': '장미',
    'theme.amber': '호박색',
    'theme.slate': '슬레이트',
    'theme.cherry': '벚나무',
    'theme.tundra': '동토대',
    'theme.nebula': '성운',
    'theme.sakura': '사쿠라',
    'theme.emerald': '에메랄드',
    'theme.peach': '복숭아',
    'theme.storm': '폭풍',
    'theme.desert': '사막',
    'theme.glade': '글레이드',
    'theme.aurora': '오로라',
    'theme.cocoa': '코코아',
    'theme.twilight': '어스름',
    'theme.arctic': '북극',
    'theme.meadow': '목초지',
    'theme.volcano': '화산',
    'theme.lagoon': '라군',
    'theme.autumn': '가을',
    'theme.blossom': '꽃',
    'theme.canyon': '깊은 협곡',
    'theme.frost': '서리',
    'theme.galaxy': '은하',
    'style.m3': '자료 3',
    'style.ios': 'iOS',
    'style.windows': '윈도우',
    'style.linux': '리눅스',
    'style.android': '기계적 인조 인간',
    'style.macos': 'macOS',
    'style.chromeos': '크롬 OS',
    'style.ubuntu': '우분투',
    'distro.gnome': '금언',
    'distro.kde': 'KDE 플라즈마',
    'distro.cosmic': '질서 있는',
    'distro.hyprland': '하이프랜드',
    'size.small': '아아',
    'size.medium': '아아',
    'size.large': '아아',
    'size.xlarge': '아아',
    'size.huge': '아아',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': '텍스트',
    'mod.symbol': '기호',
    'blur.label': '오버레이 배경 흐림',
    'lang.auto': '기기 언어',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': '이미지 선택',
    'wallpaper.drop': '여기에 이미지를 드롭하세요.',
    'note.equals': '= 명령',
    'note.win': '= Windows 키',
    'note.super': '= Windows/Command 키',
    'note.search': '= 실행기 키',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': '앱',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': '분할 편집기',
    'app.vscode-goto-def': '정의로 이동',
    'app.vscode-peek-def': '정의 엿보기',
    'app.vscode-rename': '기호 이름 바꾸기',
    'app.vscode-goto-line': '라인으로 이동',
    'app.vscode-goto-symbol': '파일의 기호로 이동',
    'app.vscode-find-files': '파일에서 찾기',
    'app.vscode-quick-fix': '빠른 수정',
    'app.vscode-go-back': '돌아가기',
    'app.vscode-zen': '젠 모드',
    'app.vscode-open-recent': '최근 파일 열기',
    'app.vscode-trigger-suggest': '트리거 제안',
    'app.figma-move': '이동 도구',
    'app.figma-rectangle': '구형',
    'app.figma-ellipse': '타원',
    'app.figma-text': '텍스트',
    'app.figma-frame': '액자',
    'app.figma-zoom-fit': '화면에 맞게 확대/축소',
    'app.figma-group': '그룹',
    'app.figma-ungroup': '그룹 해제',
    'app.figma-toggle-ui': 'UI 전환',
    'app.figma-export': '내보내다',
    'app.figma-copy-props': '속성 복사',
    'app.figma-paste-props': '속성 붙여넣기',
    'app.ps-move': '이동 도구',
    'app.ps-marquee': '큰 천막',
    'app.ps-lasso': '올가미',
    'app.ps-brush': '브러시',
    'app.ps-eraser': '지우개',
    'app.ps-zoom': '줌 도구',
    'app.ps-new-layer': '새 레이어',
    'app.ps-merge-layers': '레이어 병합',
    'app.ps-transform': '자유 변형',
    'app.ps-deselect': '선택 취소',
    'app.ps-fill': '채우다',
    'app.ps-levels': '레벨',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': '새 탭',
    'app.terminal-close-tab': '탭 닫기',
    'app.terminal-next-tab': '다음 탭',
    'app.terminal-prev-tab': '이전 탭',
    'app.terminal-search': '찾다',
    'app.terminal-clear': '분명한',
    'app.slack-quick-switcher': '퀵 스위처',
    'app.slack-mark-read': '모두 읽은 것으로 표시',
    'app.slack-sidebar': '사이드바 전환',
    'app.slack-next-unread': '읽지 않은 다음 항목',
    'app.slack-prev-unread': '읽지 않은 이전 항목',
    'app.slack-thread': '오픈 스레드',
    'app.slack-search': '찾다',
    'app.slack-files': '파일 찾아보기',
    'app.devtools-inspect': '요소 검사',
    'app.devtools-console': '콘솔 패널',
    'app.devtools-sources': '모든 파일 검색',
    'app.devtools-command': '명령 메뉴',
    'app.devtools-device': '장치 도구 모음 전환',
    'app.devtools-drawer': '토글 서랍',
    'app.devtools-screenshot': '스크린샷 캡처',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': '퀵 스위처',
    'app.obsidian-back': '돌아가기',
    'app.obsidian-forward': '앞으로 나아가다',
    'app.obsidian-search': '현재 파일 검색',
    'app.obsidian-command': '명령 팔레트',
    'app.obsidian-graph': '그래프 보기 열기',
    'app.obsidian-new-note': '새 메모',
    'app.obsidian-preview': '미리보기 전환',
    'app.obsidian-pin': '핀 노트',
    'app.obsidian-tag-pane': '태그 창 열기',
    'cat.jetbrains': 'JetBrains(IntelliJ IDEA)',
    'app.jb-search-everywhere': '어디서나 검색',
    'app.jb-goto-file': '파일로 이동',
    'app.jb-recent-files': '최근 파일',
    'app.jb-nav-back': '뒤로 탐색',
    'app.jb-nav-forward': '앞으로 탐색',
    'app.jb-refactor-rename': '이름 바꾸기',
    'app.jb-extract-method': '추출방법',
    'app.jb-format-code': '코드 형식 변경',
    'app.jb-goto-implementation': '구현으로 이동',
    'app.jb-find-usage': '용도 찾기',
    'app.jb-run': '달리다',
    'app.jb-debug': '디버그',
    'ctx.copy': '바로가기 복사',
    'ctx.copy-action': '복사 작업 + 바로가기',
    'about.site': '사이트 정보',
    'about.site-desc': 'Anthkeys는 Windows, macOS, Linux, ChromeOS 및 인기 앱용 키보드 단축키를 검색할 수 있는 참조 사이트입니다. PWA로 오프라인에서도 작동합니다.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': '보관',
    'app.gmail-compose': '새 메시지 작성',
    'app.gmail-forward': '전달',
    'app.gmail-inbox': '받은 편지함으로',
    'app.gmail-mark-read': '읽음으로 표시',
    'app.gmail-reply': '답장',
    'app.gmail-reply-all': '모두에게 답장',
    'app.gmail-search': '메일 검색',
    'app.yt-captions': '자막 켜기/끄기',
    'app.yt-fullscreen': '전체 화면',
    'app.yt-mute': '음소거',
    'app.yt-play-pause': '재생 / 일시정지',
    'app.yt-seek-back': '10초 뒤로',
    'app.yt-seek-fwd': '10초 앞으로',
    'app.yt-vol-down': '소리 줄이기',
    'app.yt-vol-up': '소리 높이기',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Gist에서 다운로드',
    'cloud.error': '동기화 오류',
    'cloud.gist-id': 'Gist ID',
    'cloud.gist-placeholder': 'Gist ID 또는 URL 붙여넣기',
    'cloud.saved': '클라우드 설정이 저장되었습니다!',
    'cloud.title': '클라우드 동기화',
    'cloud.token': 'GitHub 토큰',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Gist에 업로드',
    'cmp.btn': '⇄ 비교',
    'cmp.with': '와(과) 비교',
    'dict.head': '키 범례',
    'dict.key': '키',
    'filter.menu': '필터',
    'help.click-copy': '단축키를 클릭하여 복사하세요',
    'help.close': '닫기',
    'help.compare': '다른 플랫폼의 단축키와 비교',
    'help.help': '이 도움말 표시',
    'help.legend': '카테고리 접기 / 펼치기',
    'help.search': '검색에 포커스',
    'help.settings': '설정 열기',
    'help.platform': '플랫폼 전환',
    'help.theme': '라이트 / 다크 모드',
    'help.legend-open': '키 범례 열기',
    'help.expand': '모든 카테고리 펼치거나 접기',
    'help.release': '새로운 기능 보기',
    'help.navigate': '결과 이동',
    'help.copy': '선택한 바로 가기 복사',
    'help.search-escape': '검색어를 지우고 돌아가기',
    'help.expand-all-done': '모든 카테고리를 펼쳤습니다',
    'help.collapse-all-done': '모든 카테고리를 접었습니다',
    'help.title': '도움말',
    'help.whatsnew': '새로운 기능 열기',
    'install.cta': '설치',
    'install.text': '오프라인 사용을 위해 Anthkeys 설치',
    'page.title': '단축키 - Anthkeys',
    'quiz.choose': '이 단축키는 무엇을 하나요?',
    'quiz.close': '닫기',
    'quiz.correct': '정답!',
    'quiz.diff.easy': '쉬움',
    'quiz.diff.hard': '어려움',
    'quiz.diff.medium': '보통',
    'quiz.done': '퀴즈 완료!',
    'quiz.streak': '연속',
    'quiz.best': '최고 기록',
    'quiz.accuracy': '정확도',
    'quiz.games': '게임 수',
    'quiz.highscore': '최고 기록: {0}',
    'quiz.next': '다음',
    'quiz.no-data': '퀴즈에 사용할 단축키가 없습니다',
    'quiz.restart': '다시 시작',
    'quiz.score': '점수: {0}/{1}',
    'quiz.start': '퀴즈 시작',
    'quiz.title': '단축키 퀴즈',
    'quiz.type-action': '동작 이름을 입력하세요:',
    'quiz.type-shortcut': '단축키를 입력하세요:',
    'quiz.wrong': '오답!',
    'setting.tip': '오늘의 팁',
    'settings.search': '설정 검색…',
    'theme.auto': '⏰ 자동 (시간별)',
    'tip.label': '팁',
    'wallpaper.remove': '배경화면 제거',
    'offline.badge': '오프라인',
    'offline.toast': '오프라인 상태 \u2014 Anthkeys가 캐시에서 작동합니다.',
    'net.label': '연결',
    'net.online': '온라인',
    'net.wifi': 'Wi-Fi 설정 열기',
    'net.toast': '다시 연결하려면 기기의 Wi-Fi 설정을 여세요.',
    'net.android': 'Android에서는 웹사이트가 시스템 설정을 열 수 없습니다. 기기의 설정 앱에서 Wi-Fi 설정을 여세요.',
    'whatsnew.sub': 'Anthkeys의 최근 변경 사항',
    'whatsnew.title': '새로운 기능',
    'cat.notion': 'Notion',
    'app.notion-new-page': '새 페이지',
    'app.notion-quick-find': '빠른 찾기',
    'app.notion-toggle-sidebar': '사이드바 전환',
    'app.notion-bold': '굵게',
    'app.notion-italic': '기울임꼴',
    'app.notion-duplicate': '복제',
    'cat.linear': 'Linear',
    'app.linear-new-issue': '새 이슈',
    'app.linear-search': '검색',
    'app.linear-command': '명령 메뉴',
    'app.linear-inbox': '받은 편지함',
    'app.linear-active': '활성 이슈',
    'app.linear-projects': '프로젝트',
    'cat.blender': 'Blender',
    'app.blender-add': '오브젝트 추가',
    'app.blender-move': '이동',
    'app.blender-rotate': '회전',
    'app.blender-scale': '크기 조절',
    'app.blender-extrude': '돌출',
    'app.blender-edit-mode': '편집 모드 전환',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': '미디어 가져오기',
    'app.resolve-save': '프로젝트 저장',
    'app.resolve-undo': '실행 취소',
    'app.resolve-redo': '다시 실행',
    'app.resolve-split': '클립 분할',
    'app.resolve-play': '재생 / 일시정지',
    'cat.krita': 'Krita',
    'app.krita-new': '새 문서',
    'app.krita-save': '저장',
    'app.krita-brush': '자유형 브러시',
    'app.krita-eraser': '지우개',
    'app.krita-fill': '채우기',
    'app.krita-mirror': '대칭 보기',
    'cat.audacity': 'Audacity',
    'app.audacity-play': '재생 / 정지',
    'app.audacity-record': '녹음',
    'app.audacity-undo': '실행 취소',
    'app.audacity-redo': '다시 실행',
    'app.audacity-export': '오디오 내보내기',
    'app.audacity-select-all': '모두 선택',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': '빠른 전환',
    'app.discord-search': '검색',
    'app.discord-mark-read': '모두 읽음으로 표시',
    'app.discord-settings': '사용자 설정',
    'app.discord-pins': '고정된 메시지',
    'app.discord-mute': '음소거 전환',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': '새 이메일',
    'app.outlook-send': '보내기',
    'app.outlook-reply': '답장',
    'app.outlook-forward': '전달',
    'app.outlook-search': '검색',
    'app.outlook-calendar': '캘린더로 이동',
    'search.didyoumean': '{0} 을(를) 의미하나요?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': '아래로 병합',
    'app.gimp-duplicate-layer': '레이어 복제',
    'app.gimp-quick-mask': '빠른 마스크 전환',
    'app.gimp-new-layer': '새 레이어',
    'app.gimp-zoom-in': '확대',
    'app.gimp-toggle-guides': '안내선 전환',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': '스트리밍 시작 / 중지',
    'app.obs-start-record': '녹화 시작 / 중지',
    'app.obs-studio-mode': '스튜디오 모드',
    'app.obs-mute': '음소거 전환',
    'app.obs-fullscreen': '전체 화면 프로젝터',
    'app.obs-screenshot': '스크린샷 찍기',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': '처음부터 시작',
    'app.ppt-from-current': '현재 슬라이드에서 시작',
    'app.ppt-new-slide': '새 슬라이드',
    'app.ppt-duplicate-slide': '슬라이드 복제',
    'app.ppt-group': '그룹화',
    'app.ppt-ungroup': '그룹 해제',
    'cat.excel': 'Excel',
    'app.xls-sum': '자동 합계',
    'app.xls-fill-down': '아래로 채우기',
    'app.xls-table': '표 삽입',
    'app.xls-goto': '셀로 이동',
    'app.xls-new-sheet': '새 시트 삽입',
    'app.xls-filter': '필터 전환',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': '댓글 삽입',
    'app.gdocs-footnote': '각주 삽입',
    'app.gdocs-link': '링크 삽입',
    'app.gdocs-wordcount': '단어 수',
    'app.gdocs-copy-format': '서식 복사',
    'app.gdocs-paste-format': '서식 붙여넣기',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': '통화 형식',
    'app.gsheets-percent': '백분율 형식',
    'app.gsheets-link': '링크 삽입',
    'app.gsheets-filter': '필터 전환',
    'app.gsheets-explore': '탐색',
    'app.gsheets-fill-down': '아래로 채우기',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': '선택 도구',
    'app.pr-razor': '면도날 도구',
    'app.pr-cut': '재생헤드에서 자르기',
    'app.pr-sequence': '새 시퀀스',
    'app.pr-match-frame': '프레임 일치',
    'app.pr-render': '인-아웃 렌더링',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': '새 컴포지션',
    'app.ae-ram-preview': 'RAM 미리보기',
    'app.ae-split': '레이어 분할',
    'app.ae-precompose': '프리컴포즈',
    'app.ae-grid': '격자 전환',
    'app.ae-purge': '모든 메모리 비우기',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': '액션 찾기',
    'app.as-run': '실행',
    'app.as-debug': '디버그',
    'app.as-generate': '코드 생성',
    'app.as-reformat': '코드 재서식',
    'app.as-rename': '이름 바꾸기',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': '명령 팔레트',
    'app.sub-goto-anything': 'Anything로 이동',
    'app.sub-select-occurrence': '다음 항목 선택',
    'app.sub-toggle-sidebar': '사이드바 전환',
    'app.sub-split-panes': '2열 분할',
    'app.sub-find-files': '파일에서 찾기',
    'custom-apps.title': '사용자 지정 앱',
    'custom-apps.none': '아직 사용자 지정 앱 없음',
    'custom-apps.name-placeholder': '앱 이름 (예: ChatGPT)',
    'custom-apps.add-app': '앱 추가',
    'custom-apps.add-shortcut': '바로 가기 추가',
    'custom-apps.delete-app': '앱 삭제',
    'search.everywhere': '모든 플랫폼에서 한 번에 검색',
};;

i18n.nl = {
    'linux.no-default': 'Geen standaardsneltoets',
    'setting.notifications': 'Meldingen',
    'notify.label': 'Stuur mij meldingen',
    'notify.state.default': 'Zet de schakelaar aan en sta meldingen toe in de melding van de browser.',
    'notify.state.granted': 'Aan. Anthkeys kan je meldingen sturen.',
    'notify.state.denied': 'Geblokkeerd. Sta meldingen voor deze site toe in de browserinstellingen.',
    'notify.state.unsupported': 'Deze browser kan geen meldingen tonen.',
    'notify.state.off': 'Toegestaan, maar uitgeschakeld.',
    'notify.test': 'Een testmelding sturen',
    'notify.checkNow': 'Nu controleren op updates',
    'notify.check.upToDate': 'Je hebt de nieuwste versie.',
    'notify.check.newer': 'v{ver} staat klaar. Open Anthkeys om te updaten.',
    'notify.check.working': 'Controleren…',
    'notify.check.failed': 'Kon nu niet controleren. Probeer het later opnieuw.',
    'notify.test.title': 'Testmelding',
    'notify.test.body': 'Meldingen werken.',
    'notify.rooms': 'Meldingen voor live-ruimtes',
    'notify.rooms-note': 'Laat het weten als een apparaat mijn ruimte binnenkomt of verlaat, belt, een lege batterij heeft of me een notitie stuurt.',
    'notify.room.join.title': 'Apparaat toegevoegd',
    'notify.room.join.body': '{0} is toegevoegd aan je ruimte',
    'notify.room.ring.title': 'Beltoon',
    'notify.room.ring.body': '{0} zoekt je',
    'notify.room.leave.title': 'Apparaat vertrokken',
    'notify.room.leave.body': '{0} heeft je ruimte verlaten',
    'notify.room.batt.title': 'Batterij bijna leeg',
    'notify.room.batt.body': '{0} staat op {1}%',
    'notify.room.note.title': 'Notitie in de ruimte',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifier',
    'title': 'Sneltoetsen',
    'subtitle': 'Algemene snelkoppelingen voor elk platform',
    'cat.editing': 'Bewerken',
    'cat.navigation': 'Navigatie',
    'cat.system': 'Systeem',
    'cat.browser': 'Browser',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Bureaublad',
    'cat.screenshots': 'Schermafbeeldingen',
    'cat.window': 'Raam',
    'cat.power-user': 'Hoofdgebruiker',
    'cat.advanced': 'Geavanceerd',
    'cat.code-editor': 'Code-editor',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Actie',
    'th.anthkey': 'Snelkoppeling',
    'action.copy': 'Kopiëren',
    'action.cut': 'Snee',
    'action.paste': 'Plakken',
    'action.select-all': 'Selecteer Alles',
    'action.undo': 'Ongedaan maken',
    'action.redo': 'Opnieuw uitvoeren',
    'action.save': 'Redden',
    'action.find': 'Vinden',
    'action.new-tab': 'Nieuw tabblad',
    'action.close-tab': 'Tabblad sluiten',
    'action.switch-window': 'Schakel venster',
    'action.lock-screen': 'Vergrendelscherm',
    'action.screenshot': 'Schermafbeelding',
    'action.open-terminal': 'Terminal openen',
    'action.close-window': 'Sluit venster',
    'action.show-file-manager': 'Toon Bestandsbeheer',
    'action.switch-workspace': 'Wissel van werkruimte',
    'action.show-desktop': 'Bureaublad weergeven',
    'action.app-menu': 'App-menu',
    'action.switch-app': 'Van app wisselen',
    'action.spotlight-search': 'Spotlight-zoekopdracht',
    'action.quit-app': 'App afsluiten',
    'action.force-quit': 'Forceer stop',
    'action.hide-app': 'Verberg app',
    'action.mission-control': 'Missiecontrole',
    'action.minimize': 'Minimaliseer',
    'action.task-view': 'Taakweergave',
    'action.file-explorer': 'Bestandsverkenner',
    'action.settings': 'Instellingen',
    'action.minimize-all': 'Minimaliseer alles',
    'action.toggle-floating': 'Schakel Zwevend in',
    'action.toggle-fullscreen': 'Schakel Volledig scherm in',
    'action.app-launcher': 'Applicatiestarter',
    'action.open-file-manager': 'Open Bestandsbeheer',
    'action.overview': 'Overzicht',
    'action.caps-lock-toggle': 'Caps Lock-schakelaar',
    'action.open-files': 'Bestanden openen',
    'action.run': 'Loop',
    'action.open-launcher': 'Open het startprogramma',
    'action.emoji-picker': 'Emoji-kiezer',
    'action.notifications': 'Meldingen',
    'action.clipboard-history': 'Klembordgeschiedenis',
    'action.screenshot-area': 'Schermafbeelding gebied',
    'action.character-picker': 'Karakterkiezer',
    'action.screenshot-window': 'Schermafbeelding venster',
    'action.dictionary': 'Woordenboek opzoeken',
    'action.downloads': 'Map Downloads',
    'action.empty-trash': 'Prullenbak legen',
    'action.virtual-desktop-new': 'Nieuw virtueel bureaublad',
    'action.virtual-desktop-switch': 'Schakel over naar virtueel bureaublad',
    'action.virtual-desktop-close': 'Sluit het virtuele bureaublad',
    'action.quick-link-menu': 'Snelkoppelingsmenu',
    'action.project-pane': 'Projectvenster',
    'action.show-files': 'Bestanden tonen',
    'action.switch-user': 'Gebruiker wisselen',
    'action.record-screen': 'Opnamescherm',
    'action.status-area': 'Statusgebied',
    'action.browser-bookmarks': 'Bladwijzerbeheer',
    'action.browser-history': 'Geschiedenis',
    'action.browser-devtools': 'Ontwikkelaars',
    'action.browser-zoom-in': 'Inzoomen',
    'action.browser-zoom-out': 'Uitzoomen',
    'action.browser-zoom-reset': 'Zoom opnieuw instellen',
    'action.browser-fullscreen': 'Volledig scherm',
    'action.browser-downloads': 'Downloads',
    'action.terminal-new-window': 'Nieuw terminalvenster',
    'action.terminal-clear': 'Duidelijke terminal',
    'action.terminal-search': 'Terminal zoeken',
    'action.terminal-font-zoom': 'Terminallettertypezoom',
    'action.text-word-left': 'Woord links',
    'action.text-word-right': 'Woord goed',
    'action.text-line-start': 'Lijn begin',
    'action.text-line-end': 'Lijneinde',
    'action.text-delete-word': 'Woord verwijderen',
    'action.paste-plain': 'Plak platte tekst',
    'action.duplicate': 'Duplicaat',
    'action.reopen-tab': 'Open het gesloten tabblad opnieuw',
    'action.next-tab': 'Volgende tabblad',
    'action.prev-tab': 'Vorig tabblad',
    'action.browser-incognito': 'Nieuw incognitovenster',
    'action.browser-clear-history': 'Wis recente geschiedenis',
    'action.browser-address-bar': 'Focus adresbalk',
    'action.editor-quick-open': 'Snel openen',
    'action.editor-command-palette': 'Commandopalet',
    'action.editor-sidebar': 'Schakel zijbalk in',
    'action.editor-terminal-toggle': 'Schakel Terminalpaneel in of uit',
    'action.editor-multicursor': 'Multi-cursor',
    'action.editor-line-comment': 'Schakel regelopmerking in of uit',
    'action.editor-format': 'Documentformaat',
    'action.dictation': 'Dicteren',
    'action.screen-recording': 'Schermopname',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Spelbalk',
    'action.browser-new-window': 'Nieuw browservenster',
    'action.browser-save-page': 'Pagina opslaan als',
    'btn.advanced': 'Geavanceerde snelkoppelingen',
    'cat.all': 'Alle',
    'cat.favorites': 'Favorieten',
    'cat.collapse': 'Alles samenvouwen',
    'cat.expand': 'Alles uitvouwen',
    'btn.save': 'Redden',
    'msg.saved': 'Instellingen opgeslagen!',
    'msg.copied': 'Gekopieerd!',
    'search.placeholder': 'Zoeken…',
    'search.results': 'Resultaten: {n}',
    'search.noresults': 'Geen resultaten',
    'btn.basic': 'Basis snelkoppelingen',
    'btn.reset': 'Alles resetten',
    'btn.export': 'Exporteren',
    'btn.import': 'Importeren',
    'settings.customization': 'Pas aan',
    'settings.general': 'General',
    'setting.theme': 'Thema',
    'setting.presets': 'Stijl',
    'setting.accent': 'Accentkleur',
    'setting.wallpaper': 'Op maat gemaakt behang',
    'setting.style': 'Ontwerpstijl',
    'setting.text-size': 'Tekstgrootte',
    'setting.font': 'Lettertype',
    'setting.language': 'Taal',
    'setting.key-style': 'Sleutelbindende stijl',
    'setting.mod-style': 'Labels voor besturingssysteemmodificaties',
    'setting.blur': 'Achtergrondvervaging',
    'settings.title': 'Instellingen',
    'setting.compact': 'Compacte modus',
    'setting.animations': 'Animaties',
    'animations.label': 'Verminder beweging',
    'setting.custom-anthkeys': 'Aangepaste snelkoppelingen',
    'setting.about': 'Over',
    'compact.label': 'Compact scherm',
    'custom.none': 'Nog geen aangepaste snelkoppelingen',
    'custom.action-placeholder': 'Naam van actie',
    'custom.anthkey-placeholder': 'Sneltoets (bijvoorbeeld Ctrl+Shift+Z)',
    'translate.summary': '+ Draag een vertaling bij',
    'theme.light': 'Licht',
    'theme.dark': 'Donker',
    'theme.device': 'Apparaatthema',
    'theme.ocean': 'Oceaan',
    'theme.forest': 'Woud',
    'theme.sunset': 'Zonsondergang',
    'theme.lavender': 'Lavendel',
    'theme.midnight': 'Middernacht',
    'theme.coral': 'Koraal',
    'theme.mint': 'Munt',
    'theme.sky': 'Lucht',
    'theme.rose': 'Roos',
    'theme.amber': 'Amber',
    'theme.slate': 'Leisteen',
    'theme.cherry': 'Kers',
    'theme.tundra': 'Toendra',
    'theme.nebula': 'Nevel',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Perzik',
    'theme.storm': 'Storm',
    'theme.desert': 'Woestijn',
    'theme.glade': 'Glade',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Cacao',
    'theme.twilight': 'Schemering',
    'theme.arctic': 'Noordpoolgebied',
    'theme.meadow': 'Wei',
    'theme.volcano': 'Vulkaan',
    'theme.lagoon': 'Lagune',
    'theme.autumn': 'Herfst',
    'theme.blossom': 'Bloesem',
    'theme.canyon': 'Canyon',
    'theme.frost': 'Vorst',
    'theme.galaxy': 'Melkweg',
    'style.m3': 'Materiaal 3',
    'style.ios': 'iOS',
    'style.windows': 'Ramen',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE-plasma',
    'distro.cosmic': 'KOSMISCHE',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Tekst',
    'mod.symbol': 'Symbolen',
    'blur.label': 'Overlay-achtergrond vervagen',
    'lang.auto': 'Apparaattaal',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Kies afbeelding',
    'wallpaper.drop': 'Zet hier een afbeelding neer',
    'note.equals': '= Commando',
    'note.win': '= Windows-toets',
    'note.super': '= Windows/Command-toets',
    'note.search': '= Launcher-toets',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Apps',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Gesplitste editor',
    'app.vscode-goto-def': 'Ga naar Definitie',
    'app.vscode-peek-def': 'Peek-definitie',
    'app.vscode-rename': 'Hernoem symbool',
    'app.vscode-goto-line': 'Ga naar Lijn',
    'app.vscode-goto-symbol': 'Ga naar symbool in bestand',
    'app.vscode-find-files': 'Zoek in Bestanden',
    'app.vscode-quick-fix': 'Snelle oplossing',
    'app.vscode-go-back': 'Ga terug',
    'app.vscode-zen': 'Zen-modus',
    'app.vscode-open-recent': 'Open recent bestand',
    'app.vscode-trigger-suggest': 'Triggersuggestie',
    'app.figma-move': 'Gereedschap verplaatsen',
    'app.figma-rectangle': 'Rechthoek',
    'app.figma-ellipse': 'Ellips',
    'app.figma-text': 'Tekst',
    'app.figma-frame': 'Kader',
    'app.figma-zoom-fit': 'Zoomen om te passen',
    'app.figma-group': 'Groep',
    'app.figma-ungroup': 'Degroeperen',
    'app.figma-toggle-ui': 'Schakel gebruikersinterface in',
    'app.figma-export': 'Exporteren',
    'app.figma-copy-props': 'Kopieer eigenschappen',
    'app.figma-paste-props': 'Eigenschappen plakken',
    'app.ps-move': 'Gereedschap verplaatsen',
    'app.ps-marquee': 'Feesttent',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Borstel',
    'app.ps-eraser': 'Gom',
    'app.ps-zoom': 'Zoomgereedschap',
    'app.ps-new-layer': 'Nieuwe laag',
    'app.ps-merge-layers': 'Lagen samenvoegen',
    'app.ps-transform': 'Vrije transformatie',
    'app.ps-deselect': 'Deselecteer',
    'app.ps-fill': 'Vullen',
    'app.ps-levels': 'Niveaus',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nieuw tabblad',
    'app.terminal-close-tab': 'Tabblad sluiten',
    'app.terminal-next-tab': 'Volgende tabblad',
    'app.terminal-prev-tab': 'Vorig tabblad',
    'app.terminal-search': 'Zoekopdracht',
    'app.terminal-clear': 'Duidelijk',
    'app.slack-quick-switcher': 'Snelle schakelaar',
    'app.slack-mark-read': 'Markeer alles als gelezen',
    'app.slack-sidebar': 'Schakel zijbalk in',
    'app.slack-next-unread': 'Volgende Ongelezen',
    'app.slack-prev-unread': 'Vorige Ongelezen',
    'app.slack-thread': 'Open draad',
    'app.slack-search': 'Zoekopdracht',
    'app.slack-files': 'Blader door bestanden',
    'app.devtools-inspect': 'Inspecteer element',
    'app.devtools-console': 'Consolepaneel',
    'app.devtools-sources': 'Doorzoek alle bestanden',
    'app.devtools-command': 'Commandomenu',
    'app.devtools-device': 'Schakel Apparaatwerkbalk in',
    'app.devtools-drawer': 'Schakel lade',
    'app.devtools-screenshot': 'Schermafbeelding vastleggen',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Snelle schakelaar',
    'app.obsidian-back': 'Ga terug',
    'app.obsidian-forward': 'Ga vooruit',
    'app.obsidian-search': 'Zoek huidig ​​bestand',
    'app.obsidian-command': 'Commandopalet',
    'app.obsidian-graph': 'Grafiekweergave openen',
    'app.obsidian-new-note': 'Nieuwe notitie',
    'app.obsidian-preview': 'Schakel Voorbeeld in',
    'app.obsidian-pin': 'Pin-notitie',
    'app.obsidian-tag-pane': 'Open het tagvenster',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Zoek overal',
    'app.jb-goto-file': 'Ga naar Bestand',
    'app.jb-recent-files': 'Recente bestanden',
    'app.jb-nav-back': 'Navigeer terug',
    'app.jb-nav-forward': 'Navigeer vooruit',
    'app.jb-refactor-rename': 'Hernoemen',
    'app.jb-extract-method': 'Extractiemethode',
    'app.jb-format-code': 'Code opnieuw formatteren',
    'app.jb-goto-implementation': 'Ga naar Implementatie',
    'app.jb-find-usage': 'Zoek toepassingen',
    'app.jb-run': 'Loop',
    'app.jb-debug': 'Foutopsporing',
    'ctx.copy': 'Snelkoppeling kopiëren',
    'ctx.copy-action': 'Kopieer actie + snelkoppeling',
    'about.site': 'Over de website',
    'about.site-desc': 'Anthkeys is een doorzoekbare naslag voor sneltoetsen voor Windows, macOS, Linux, ChromeOS en populaire apps. Het werkt offline als PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Archiveren',
    'app.gmail-compose': 'Nieuw bericht',
    'app.gmail-forward': 'Doorsturen',
    'app.gmail-inbox': 'Naar Postvak IN',
    'app.gmail-mark-read': 'Als gelezen markeren',
    'app.gmail-reply': 'Beantwoorden',
    'app.gmail-reply-all': 'Allen beantwoorden',
    'app.gmail-search': 'E-mail zoeken',
    'app.yt-captions': 'Ondertitels aan/uit',
    'app.yt-fullscreen': 'Volledig scherm',
    'app.yt-mute': 'Dempen',
    'app.yt-play-pause': 'Afspelen / pauzeren',
    'app.yt-seek-back': '10 seconden terug',
    'app.yt-seek-fwd': '10 seconden vooruit',
    'app.yt-vol-down': 'Volume verlagen',
    'app.yt-vol-up': 'Volume verhogen',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Downloaden van Gist',
    'cloud.error': 'Synchronisatiefout',
    'cloud.gist-id': 'Gist-ID',
    'cloud.gist-placeholder': 'Plak Gist-ID of URL',
    'cloud.saved': 'Cloudinstellingen opgeslagen!',
    'cloud.title': 'Cloudsynchronisatie',
    'cloud.token': 'GitHub-token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Uploaden naar Gist',
    'cmp.btn': '⇄ Vergelijken',
    'cmp.with': 'met',
    'dict.head': 'Toetsverklaring',
    'dict.key': 'Toets',
    'filter.menu': 'Filters',
    'help.click-copy': 'Klik op een sneltoets om deze te kopiëren',
    'help.close': 'Sluiten',
    'help.compare': 'Sneltoetsen vergelijken met een ander platform',
    'help.help': 'Deze help tonen',
    'help.legend': 'Categorieën in-/uitklappen',
    'help.search': 'Focus op zoeken',
    'help.settings': 'Instellingen openen',
    'help.platform': 'Platform wisselen',
    'help.theme': 'Lichte of donkere modus',
    'help.legend-open': 'De toetslegenda openen',
    'help.expand': 'Alle categorieën in- of uitklappen',
    'help.release': 'Bekijk wat er nieuw is',
    'help.navigate': 'Door de resultaten bladeren',
    'help.copy': 'De gemarkeerde sneltoets kopiëren',
    'help.search-escape': 'Zoekopdracht wissen en terug',
    'help.expand-all-done': 'Alle categorieën uitgeklapt',
    'help.collapse-all-done': 'Alle categorieën ingeklapt',
    'help.title': 'Help',
    'help.whatsnew': 'Wat is er nieuw openen',
    'install.cta': 'Installeren',
    'install.text': 'Installeer Anthkeys voor offline gebruik',
    'page.title': 'Sneltoetsen - Anthkeys',
    'quiz.choose': 'Wat doet deze sneltoets?',
    'quiz.close': 'Sluiten',
    'quiz.correct': 'Juist!',
    'quiz.diff.easy': 'Makkelijk',
    'quiz.diff.hard': 'Moeilijk',
    'quiz.diff.medium': 'Gemiddeld',
    'quiz.done': 'Quiz voltooid!',
    'quiz.streak': 'Reeks',
    'quiz.best': 'Record',
    'quiz.accuracy': 'Nauwkeurigheid',
    'quiz.games': 'Spellen',
    'quiz.highscore': 'Record: {0}',
    'quiz.next': 'Volgende',
    'quiz.no-data': 'Geen sneltoetsen beschikbaar voor de quiz',
    'quiz.restart': 'Opnieuw starten',
    'quiz.score': 'Score: {0}/{1}',
    'quiz.start': 'Quiz starten',
    'quiz.title': 'Sneltoetsquiz',
    'quiz.type-action': 'Typ de naam van de actie:',
    'quiz.type-shortcut': 'Typ de sneltoets:',
    'quiz.wrong': 'Fout!',
    'setting.tip': 'Dagelijkse tip',
    'settings.search': 'Instellingen doorzoeken…',
    'theme.auto': '⏰ Automatisch (tijd)',
    'tip.label': 'Tip',
    'wallpaper.remove': 'Achtergrond verwijderen',
    'offline.badge': 'Offline',
    'offline.toast': 'Je bent offline \u2014 Anthkeys werkt vanuit de cache.',
    'net.label': 'Verbinding',
    'net.online': 'Online',
    'net.wifi': 'Wi-Fi-instellingen openen',
    'net.toast': 'Open de Wi-Fi-instellingen van je apparaat om opnieuw verbinding te maken.',
    'net.android': 'Android staat websites niet toe om systeeminstellingen te openen. Open de Wi-Fi-instellingen in de Instellingen-app van je apparaat.',
    'whatsnew.sub': 'Recente wijzigingen aan Anthkeys',
    'whatsnew.title': 'Wat is er nieuw',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nieuwe pagina',
    'app.notion-quick-find': 'Snel zoeken',
    'app.notion-toggle-sidebar': 'Zijbalk tonen/verbergen',
    'app.notion-bold': 'Vet',
    'app.notion-italic': 'Cursief',
    'app.notion-duplicate': 'Dupliceren',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nieuwe melding',
    'app.linear-search': 'Zoeken',
    'app.linear-command': 'Opdrachtenmenu',
    'app.linear-inbox': 'Postvak IN',
    'app.linear-active': 'Actieve meldingen',
    'app.linear-projects': 'Projecten',
    'cat.blender': 'Blender',
    'app.blender-add': 'Object toevoegen',
    'app.blender-move': 'Verplaatsen',
    'app.blender-rotate': 'Roteren',
    'app.blender-scale': 'Schalen',
    'app.blender-extrude': 'Extruderen',
    'app.blender-edit-mode': 'Bewerkmodus wisselen',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Media importeren',
    'app.resolve-save': 'Project opslaan',
    'app.resolve-undo': 'Ongedaan maken',
    'app.resolve-redo': 'Opnieuw',
    'app.resolve-split': 'Clip splitsen',
    'app.resolve-play': 'Afspelen / Pauzeren',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nieuw document',
    'app.krita-save': 'Opslaan',
    'app.krita-brush': 'Vrijehandpenseel',
    'app.krita-eraser': 'Gum',
    'app.krita-fill': 'Vullen',
    'app.krita-mirror': 'Spiegelweergave',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Afspelen / Stoppen',
    'app.audacity-record': 'Opnemen',
    'app.audacity-undo': 'Ongedaan maken',
    'app.audacity-redo': 'Opnieuw',
    'app.audacity-export': 'Audio exporteren',
    'app.audacity-select-all': 'Alles selecteren',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Snelwisselaar',
    'app.discord-search': 'Zoeken',
    'app.discord-mark-read': 'Alles als gelezen markeren',
    'app.discord-settings': 'Gebruikersinstellingen',
    'app.discord-pins': 'Vastgemaakte berichten',
    'app.discord-mute': 'Dempen aan/uit',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nieuwe e-mail',
    'app.outlook-send': 'Verzenden',
    'app.outlook-reply': 'Beantwoorden',
    'app.outlook-forward': 'Doorsturen',
    'app.outlook-search': 'Zoeken',
    'app.outlook-calendar': 'Naar agenda',
    'search.didyoumean': 'Bedoelde je {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Naar beneden samenvoegen',
    'app.gimp-duplicate-layer': 'Laag dupliceren',
    'app.gimp-quick-mask': 'Snelle masker wisselen',
    'app.gimp-new-layer': 'Nieuwe laag',
    'app.gimp-zoom-in': 'Inzoomen',
    'app.gimp-toggle-guides': 'Hulplijnen tonen/verbergen',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Stream starten/stoppen',
    'app.obs-start-record': 'Opname starten/stoppen',
    'app.obs-studio-mode': 'Studiomodus',
    'app.obs-mute': 'Dempen aan/uit',
    'app.obs-fullscreen': 'Volledig scherm-projector',
    'app.obs-screenshot': 'Schermafdruk maken',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Van begin af aan starten',
    'app.ppt-from-current': 'Van huidige dia starten',
    'app.ppt-new-slide': 'Nieuwe dia',
    'app.ppt-duplicate-slide': 'Dia dupliceren',
    'app.ppt-group': 'Groeperen',
    'app.ppt-ungroup': 'Groep opheffen',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosom',
    'app.xls-fill-down': 'Naar beneden vullen',
    'app.xls-table': 'Tabel invoegen',
    'app.xls-goto': 'Naar cel gaan',
    'app.xls-new-sheet': 'Nieuw blad invoegen',
    'app.xls-filter': 'Filter aan/uit',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Opmerking invoegen',
    'app.gdocs-footnote': 'Voetnoot invoegen',
    'app.gdocs-link': 'Link invoegen',
    'app.gdocs-wordcount': 'Woordentelling',
    'app.gdocs-copy-format': 'Opmaak kopiëren',
    'app.gdocs-paste-format': 'Opmaak plakken',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Opmaak als valuta',
    'app.gsheets-percent': 'Opmaak als percentage',
    'app.gsheets-link': 'Link invoegen',
    'app.gsheets-filter': 'Filter aan/uit',
    'app.gsheets-explore': 'Verkennen',
    'app.gsheets-fill-down': 'Naar beneden vullen',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Selectiegereedschap',
    'app.pr-razor': 'Scheermesgereedschap',
    'app.pr-cut': 'Knippen bij afspeelkop',
    'app.pr-sequence': 'Nieuwe reeks',
    'app.pr-match-frame': 'Frame matchen',
    'app.pr-render': 'Renden van in- naar out-point',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nieuwe compositie',
    'app.ae-ram-preview': 'RAM-voorbeeld',
    'app.ae-split': 'Laag splitsen',
    'app.ae-precompose': 'Voorcomposeren',
    'app.ae-grid': 'Raster tonen/verbergen',
    'app.ae-purge': 'Alle geheugen wissen',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Actie zoeken',
    'app.as-run': 'Uitvoeren',
    'app.as-debug': 'Debuggen',
    'app.as-generate': 'Code genereren',
    'app.as-reformat': 'Code herformatteren',
    'app.as-rename': 'Hernoemen',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Opdrachtenpalet',
    'app.sub-goto-anything': 'Naar alles gaan',
    'app.sub-select-occurrence': 'Volgend voorkomen selecteren',
    'app.sub-toggle-sidebar': 'Zijbalk tonen/verbergen',
    'app.sub-split-panes': 'Splitsen: 2 kolommen',
    'app.sub-find-files': 'Zoeken in bestanden',
    'custom-apps.title': 'Aangepaste apps',
    'custom-apps.none': 'Nog geen aangepaste apps',
    'custom-apps.name-placeholder': 'App-naam (bijv. ChatGPT)',
    'custom-apps.add-app': 'App toevoegen',
    'custom-apps.add-shortcut': 'Snelkoppeling toevoegen',
    'custom-apps.delete-app': 'App verwijderen',
    'search.everywhere': 'Zoek op alle platforms tegelijk',
};;

i18n.no = {
    'linux.no-default': 'Ingen standardgenvei',
    'setting.notifications': 'Varsler',
    'notify.label': 'Send meg varsler',
    'notify.state.default': 'Slå på bryteren og tillat varsler i nettleserens forespørsel.',
    'notify.state.granted': 'På. Anthkeys kan sende deg varsler.',
    'notify.state.denied': 'Blokkert. Tillat varsler for dette nettstedet i nettleserinnstillingene.',
    'notify.state.unsupported': 'Denne nettleseren kan ikke vise varsler.',
    'notify.state.off': 'Tillatt, men av.',
    'notify.test': 'Send en testvarsel',
    'notify.checkNow': 'Sjekk etter oppdateringer nå',
    'notify.check.upToDate': 'Du har den nyeste versjonen.',
    'notify.check.newer': 'v{ver} er klar. Åpne Anthkeys for å oppdatere.',
    'notify.check.working': 'Sjekker…',
    'notify.check.failed': 'Kunne ikke sjekke nå. Prøv igjen senere.',
    'notify.test.title': 'Testvarsel',
    'notify.test.body': 'Varsler fungerer.',
    'notify.rooms': 'Varsler for live-rom',
    'notify.rooms-note': 'Gi meg beskjed når en enhet blir med i rommet mitt eller forsvinner, ringer, har lavt batteri eller sender meg et notat.',
    'notify.room.join.title': 'Enhet koblet til',
    'notify.room.join.body': '{0} koblet seg til rommet ditt',
    'notify.room.ring.title': 'Ringing',
    'notify.room.ring.body': '{0} leter etter deg',
    'notify.room.leave.title': 'Enheten forlot',
    'notify.room.leave.body': '{0} forlot rommet ditt',
    'notify.room.batt.title': 'Lavt batteri',
    'notify.room.batt.body': '{0} har {1} % igjen',
    'notify.room.note.title': 'Merknad i rommet',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifikator',
    'title': 'Snarveier',
    'subtitle': 'Vanlige snarveier for hver plattform',
    'cat.editing': 'Redigering',
    'cat.navigation': 'Navigasjon',
    'cat.system': 'System',
    'cat.browser': 'Nettleser',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Skrivebord',
    'cat.screenshots': 'Skjermbilder',
    'cat.window': 'Vindu',
    'cat.power-user': 'Power User',
    'cat.advanced': 'Avansert',
    'cat.code-editor': 'Koderedigerer',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Handling',
    'th.anthkey': 'Snarvei',
    'action.copy': 'Kopiere',
    'action.cut': 'Kutt',
    'action.paste': 'Lim inn',
    'action.select-all': 'Velg alle',
    'action.undo': 'Angre',
    'action.redo': 'Gjenta',
    'action.save': 'Spare',
    'action.find': 'Finne',
    'action.new-tab': 'Ny fane',
    'action.close-tab': 'Lukk fanen',
    'action.switch-window': 'Bytt vindu',
    'action.lock-screen': 'Låseskjerm',
    'action.screenshot': 'Skjermdump',
    'action.open-terminal': 'Åpne Terminal',
    'action.close-window': 'Lukk vinduet',
    'action.show-file-manager': 'Vis filbehandling',
    'action.switch-workspace': 'Bytt arbeidsområde',
    'action.show-desktop': 'Vis skrivebord',
    'action.app-menu': 'Appmeny',
    'action.switch-app': 'Bytt app',
    'action.spotlight-search': 'Spotlight-søk',
    'action.quit-app': 'Avslutt appen',
    'action.force-quit': 'Tving avslutning',
    'action.hide-app': 'Skjul app',
    'action.mission-control': 'Misjonskontroll',
    'action.minimize': 'Minimer',
    'action.task-view': 'Oppgavevisning',
    'action.file-explorer': 'Filutforsker',
    'action.settings': 'Innstillinger',
    'action.minimize-all': 'Minimer alle',
    'action.toggle-floating': 'Slå på flytende',
    'action.toggle-fullscreen': 'Slå på fullskjerm',
    'action.app-launcher': 'Programstarter',
    'action.open-file-manager': 'Åpne filbehandling',
    'action.overview': 'Oversikt',
    'action.caps-lock-toggle': 'Caps Lock veksler',
    'action.open-files': 'Åpne filer',
    'action.run': 'Løp',
    'action.open-launcher': 'Åpne Launcher',
    'action.emoji-picker': 'Emoji-velger',
    'action.notifications': 'Varsler',
    'action.clipboard-history': 'Utklippstavlehistorikk',
    'action.screenshot-area': 'Skjermbildeområde',
    'action.character-picker': 'Karaktervelger',
    'action.screenshot-window': 'Skjermbildevindu',
    'action.dictionary': 'Ordbokoppslag',
    'action.downloads': 'Nedlastingsmappe',
    'action.empty-trash': 'Tøm søppel',
    'action.virtual-desktop-new': 'Nytt virtuelt skrivebord',
    'action.virtual-desktop-switch': 'Bytt virtuelt skrivebord',
    'action.virtual-desktop-close': 'Lukk Virtual Desktop',
    'action.quick-link-menu': 'Hurtigkoblingsmeny',
    'action.project-pane': 'Prosjektrute',
    'action.show-files': 'Vis filer',
    'action.switch-user': 'Bytt bruker',
    'action.record-screen': 'Opptaksskjerm',
    'action.status-area': 'Statusområde',
    'action.browser-bookmarks': 'Bokmerkebehandling',
    'action.browser-history': 'Historie',
    'action.browser-devtools': 'DevTools',
    'action.browser-zoom-in': 'Zoom inn',
    'action.browser-zoom-out': 'Zoom ut',
    'action.browser-zoom-reset': 'Zoom Tilbakestill',
    'action.browser-fullscreen': 'Fullskjerm',
    'action.browser-downloads': 'Nedlastinger',
    'action.terminal-new-window': 'Nytt terminalvindu',
    'action.terminal-clear': 'Fjern terminal',
    'action.terminal-search': 'Terminalsøk',
    'action.terminal-font-zoom': 'Terminal Font Zoom',
    'action.text-word-left': 'Ord igjen',
    'action.text-word-right': 'Ord rett',
    'action.text-line-start': 'Linjestart',
    'action.text-line-end': 'Linjeslutt',
    'action.text-delete-word': 'Slett Word',
    'action.paste-plain': 'Lim inn ren tekst',
    'action.duplicate': 'Kopiere',
    'action.reopen-tab': 'Åpne lukket fane på nytt',
    'action.next-tab': 'Neste fane',
    'action.prev-tab': 'Forrige fane',
    'action.browser-incognito': 'Nytt inkognitovindu',
    'action.browser-clear-history': 'Tøm nylig historikk',
    'action.browser-address-bar': 'Fokus adresselinje',
    'action.editor-quick-open': 'Rask åpning',
    'action.editor-command-palette': 'Kommandopalett',
    'action.editor-sidebar': 'Slå av sidepanel',
    'action.editor-terminal-toggle': 'Slå på terminalpanel',
    'action.editor-multicursor': 'Multi-markør',
    'action.editor-line-comment': 'Slå på linjekommentar',
    'action.editor-format': 'Formater dokument',
    'action.dictation': 'Diktat',
    'action.screen-recording': 'Skjermopptak',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Spillbar',
    'action.browser-new-window': 'Nytt nettleservindu',
    'action.browser-save-page': 'Lagre side som',
    'btn.advanced': 'Avanserte snarveier',
    'cat.all': 'Alle',
    'cat.favorites': 'Favoritter',
    'cat.collapse': 'Skjul alle',
    'cat.expand': 'Utvid alle',
    'btn.save': 'Spare',
    'msg.saved': 'Innstillinger lagret!',
    'msg.copied': 'Kopiert!',
    'search.placeholder': 'Søk…',
    'search.results': 'Resultater: {n}',
    'search.noresults': 'Ingen resultater',
    'btn.basic': 'Grunnleggende snarveier',
    'btn.reset': 'Tilbakestill alle',
    'btn.export': 'Eksport',
    'btn.import': 'Import',
    'settings.customization': 'Tilpass',
    'settings.general': 'General',
    'setting.theme': 'Tema',
    'setting.presets': 'Stil',
    'setting.accent': 'Aksentfarge',
    'setting.wallpaper': 'Egendefinert tapet',
    'setting.style': 'Design stil',
    'setting.text-size': 'Tekststørrelse',
    'setting.font': 'Font',
    'setting.language': 'Språk',
    'setting.key-style': 'Nøkkelbindingsstil',
    'setting.mod-style': 'OS-modifikatoretiketter',
    'setting.blur': 'Bakgrunnsuskarphet',
    'setting.compact': 'Kompakt modus',
    'settings.title': 'Innstillinger',
    'setting.animations': 'Animasjoner',
    'animations.label': 'Reduser bevegelse',
    'setting.custom-anthkeys': 'Egendefinerte snarveier',
    'setting.about': 'Om',
    'compact.label': 'Kompakt display',
    'custom.none': 'Ingen egendefinerte snarveier ennå',
    'custom.action-placeholder': 'Handlingsnavn',
    'custom.anthkey-placeholder': 'Snarvei (f.eks. Ctrl+Shift+Z)',
    'translate.summary': '+ Bidra med en oversettelse',
    'theme.light': 'Lys',
    'theme.dark': 'Mørk',
    'theme.device': 'Enhetstema',
    'theme.ocean': 'Hav',
    'theme.forest': 'Skog',
    'theme.sunset': 'Solnedgang',
    'theme.lavender': 'Lavendel',
    'theme.midnight': 'Midnatt',
    'theme.coral': 'Korall',
    'theme.mint': 'Mynte',
    'theme.sky': 'Himmel',
    'theme.rose': 'Rose',
    'theme.amber': 'Rav',
    'theme.slate': 'Skifer',
    'theme.cherry': 'Kirsebær',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Tåke',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Fersken',
    'theme.storm': 'Storm',
    'theme.desert': 'Ørken',
    'theme.glade': 'Glade',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Skumring',
    'theme.arctic': 'Arktis',
    'theme.meadow': 'Eng',
    'theme.volcano': 'Vulkan',
    'theme.lagoon': 'Lagune',
    'theme.autumn': 'Høst',
    'theme.blossom': 'Blossom',
    'theme.canyon': 'Canyon',
    'theme.frost': 'Frost',
    'theme.galaxy': 'Galaxy',
    'style.m3': 'Materiale 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE Plasma',
    'distro.cosmic': 'KOSMISK',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Tekst',
    'mod.symbol': 'Symboler',
    'blur.label': 'Uskarp overleggsbakgrunn',
    'lang.auto': 'Enhetsspråk',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Velg bilde',
    'wallpaper.drop': 'Slipp et bilde her',
    'note.equals': '= Kommando',
    'note.win': '= Windows-tast',
    'note.super': '= Windows/Kommando-tast',
    'note.search': '= Launcher-tast',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Apper',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split Editor',
    'app.vscode-goto-def': 'Gå til Definisjon',
    'app.vscode-peek-def': 'Peek Definisjon',
    'app.vscode-rename': 'Gi nytt navn til symbol',
    'app.vscode-goto-line': 'Gå til Line',
    'app.vscode-goto-symbol': 'Gå til Symbol i fil',
    'app.vscode-find-files': 'Finn i Filer',
    'app.vscode-quick-fix': 'Rask fiks',
    'app.vscode-go-back': 'Gå tilbake',
    'app.vscode-zen': 'Zen-modus',
    'app.vscode-open-recent': 'Åpne Nylig fil',
    'app.vscode-trigger-suggest': 'Triggerforslag',
    'app.figma-move': 'Flytt verktøy',
    'app.figma-rectangle': 'Rektangel',
    'app.figma-ellipse': 'Ellipse',
    'app.figma-text': 'Tekst',
    'app.figma-frame': 'Ramme',
    'app.figma-zoom-fit': 'Zoom for å passe',
    'app.figma-group': 'Gruppe',
    'app.figma-ungroup': 'Opphev grupperingen',
    'app.figma-toggle-ui': 'Slå av/på UI',
    'app.figma-export': 'Eksport',
    'app.figma-copy-props': 'Kopier egenskaper',
    'app.figma-paste-props': 'Lim inn egenskaper',
    'app.ps-move': 'Flytt verktøy',
    'app.ps-marquee': 'Marquee',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Børste',
    'app.ps-eraser': 'Viskelær',
    'app.ps-zoom': 'Zoomverktøy',
    'app.ps-new-layer': 'Nytt lag',
    'app.ps-merge-layers': 'Slå sammen lag',
    'app.ps-transform': 'Gratis transformasjon',
    'app.ps-deselect': 'Fjern markeringen',
    'app.ps-fill': 'Fylle',
    'app.ps-levels': 'Nivåer',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Ny fane',
    'app.terminal-close-tab': 'Lukk fanen',
    'app.terminal-next-tab': 'Neste fane',
    'app.terminal-prev-tab': 'Forrige fane',
    'app.terminal-search': 'Søk',
    'app.terminal-clear': 'Klar',
    'app.slack-quick-switcher': 'Rask bytter',
    'app.slack-mark-read': 'Merk alle som lest',
    'app.slack-sidebar': 'Slå av sidepanel',
    'app.slack-next-unread': 'Neste ulest',
    'app.slack-prev-unread': 'Forrige ulest',
    'app.slack-thread': 'Åpne tråden',
    'app.slack-search': 'Søk',
    'app.slack-files': 'Bla gjennom filer',
    'app.devtools-inspect': 'Inspiser element',
    'app.devtools-console': 'Konsollpanel',
    'app.devtools-sources': 'Søk i alle filer',
    'app.devtools-command': 'Kommandomeny',
    'app.devtools-device': 'Slå på enhetsverktøylinjen',
    'app.devtools-drawer': 'Slå skuff',
    'app.devtools-screenshot': 'Ta skjermbilde',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Rask bytter',
    'app.obsidian-back': 'Gå tilbake',
    'app.obsidian-forward': 'Gå fremover',
    'app.obsidian-search': 'Søk i gjeldende fil',
    'app.obsidian-command': 'Kommandopalett',
    'app.obsidian-graph': 'Åpne grafvisning',
    'app.obsidian-new-note': 'Ny merknad',
    'app.obsidian-preview': 'Slå av/på forhåndsvisning',
    'app.obsidian-pin': 'Pin notat',
    'app.obsidian-tag-pane': 'Åpne Tag-panelet',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Søk overalt',
    'app.jb-goto-file': 'Gå til Fil',
    'app.jb-recent-files': 'Nylige filer',
    'app.jb-nav-back': 'Naviger tilbake',
    'app.jb-nav-forward': 'Naviger fremover',
    'app.jb-refactor-rename': 'Gi nytt navn',
    'app.jb-extract-method': 'Uttrekksmetode',
    'app.jb-format-code': 'Reformater kode',
    'app.jb-goto-implementation': 'Gå til Implementering',
    'app.jb-find-usage': 'Finn bruksområder',
    'app.jb-run': 'Løp',
    'app.jb-debug': 'Feilsøk',
    'ctx.copy': 'Kopier snarvei',
    'ctx.copy-action': 'Kopier handling + snarvei',
    'about.site': 'Om nettstedet',
    'about.site-desc': 'Anthkeys er en søkbar referanse for tastatursnarveier for Windows, macOS, Linux, ChromeOS og populære apper. Den fungerer offline som en PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Arkiver',
    'app.gmail-compose': 'Ny melding',
    'app.gmail-forward': 'Videresend',
    'app.gmail-inbox': 'Gå til innboksen',
    'app.gmail-mark-read': 'Merk som lest',
    'app.gmail-reply': 'Svar',
    'app.gmail-reply-all': 'Svar alle',
    'app.gmail-search': 'Søk i e-post',
    'app.yt-captions': 'Slå undertekster av/på',
    'app.yt-fullscreen': 'Fullskjerm',
    'app.yt-mute': 'Dempe',
    'app.yt-play-pause': 'Spill av / pause',
    'app.yt-seek-back': '10 sekunder tilbake',
    'app.yt-seek-fwd': '10 sekunder frem',
    'app.yt-vol-down': 'Reduser volumet',
    'app.yt-vol-up': 'Øk volumet',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Last ned fra Gist',
    'cloud.error': 'Synkroniseringsfeil',
    'cloud.gist-id': 'Gist-ID',
    'cloud.gist-placeholder': 'Lim inn Gist-ID eller URL',
    'cloud.saved': 'Skyinnstillinger lagret!',
    'cloud.title': 'Skysynkronisering',
    'cloud.token': 'GitHub-token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Last opp til Gist',
    'cmp.btn': '⇄ Sammenlign',
    'cmp.with': 'med',
    'dict.head': 'Tastforklaring',
    'dict.key': 'Tast',
    'filter.menu': 'Filtre',
    'help.click-copy': 'Klikk på en snarvei for å kopiere den',
    'help.close': 'Lukk',
    'help.compare': 'Sammenlign snarveier med en annen plattform',
    'help.help': 'Vis denne hjelpen',
    'help.legend': 'Slå sammen / utvid kategorier',
    'help.search': 'Fokuser søket',
    'help.settings': 'Åpne innstillinger',
    'help.platform': 'Bytt plattform',
    'help.theme': 'Lyst eller mørk modus',
    'help.legend-open': 'Åpne tastaturlengende',
    'help.expand': 'Vis eller skjul alle kategorier',
    'help.release': 'Se hva som er nytt',
    'help.navigate': 'Bla gjennom resultatene',
    'help.copy': 'Kopier den markerte hurtigtasten',
    'help.search-escape': 'Tøm søket og gå tilbake',
    'help.expand-all-done': 'Alle kategorier vist',
    'help.collapse-all-done': 'Alle kategorier skjult',
    'help.title': 'Hjelp',
    'help.whatsnew': 'Åpne Hva er nytt',
    'install.cta': 'Installer',
    'install.text': 'Installer Anthkeys for offline-tilgang',
    'page.title': 'Snarveier - Anthkeys',
    'quiz.choose': 'Hva gjør denne snarveien?',
    'quiz.close': 'Lukk',
    'quiz.correct': 'Riktig!',
    'quiz.diff.easy': 'Lett',
    'quiz.diff.hard': 'Vanskelig',
    'quiz.diff.medium': 'Middels',
    'quiz.done': 'Quiz fullført!',
    'quiz.streak': 'Rekke',
    'quiz.best': 'Rekord',
    'quiz.accuracy': 'Nøyaktighet',
    'quiz.games': 'Spill',
    'quiz.highscore': 'Rekord: {0}',
    'quiz.next': 'Neste',
    'quiz.no-data': 'Ingen snarveier tilgjengelig for quiz',
    'quiz.restart': 'Start på nytt',
    'quiz.score': 'Poengsum: {0}/{1}',
    'quiz.start': 'Start quiz',
    'quiz.title': 'Snarveiquiz',
    'quiz.type-action': 'Skriv navnet på handlingen:',
    'quiz.type-shortcut': 'Skriv snarveien:',
    'quiz.wrong': 'Feil!',
    'setting.tip': 'Daglig tips',
    'settings.search': 'Søk i innstillinger…',
    'theme.auto': '⏰ Automatisk (tid)',
    'tip.label': 'Tips',
    'wallpaper.remove': 'Fjern bakgrunnsbilde',
    'offline.badge': 'Offline',
    'offline.toast': 'Du er offline \u2014 Anthkeys fungerer fra hurtigbufferen.',
    'net.label': 'Tilkobling',
    'net.online': 'Online',
    'net.wifi': 'Åpne Wi-Fi-innstillinger',
    'net.toast': 'Åpne enhetens Wi-Fi-innstillinger for å koble til igjen.',
    'net.android': 'Android tillater ikke nettsteder å åpne systeminnstillinger. Åpne Wi-Fi-innstillingene i enhetens Innstillinger-app.',
    'whatsnew.sub': 'Nylige endringer i Anthkeys',
    'whatsnew.title': 'Hva er nytt',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Ny side',
    'app.notion-quick-find': 'Hurtigsøk',
    'app.notion-toggle-sidebar': 'Vis/skjul sidepanel',
    'app.notion-bold': 'Fet',
    'app.notion-italic': 'Kursiv',
    'app.notion-duplicate': 'Dupliser',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Ny sak',
    'app.linear-search': 'Søk',
    'app.linear-command': 'Kommandomeny',
    'app.linear-inbox': 'Innboks',
    'app.linear-active': 'Aktive saker',
    'app.linear-projects': 'Prosjekter',
    'cat.blender': 'Blender',
    'app.blender-add': 'Legg til objekt',
    'app.blender-move': 'Flytt',
    'app.blender-rotate': 'Roter',
    'app.blender-scale': 'Skaler',
    'app.blender-extrude': 'Ekstruder',
    'app.blender-edit-mode': 'Veksle redigeringsmodus',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importer media',
    'app.resolve-save': 'Lagre prosjekt',
    'app.resolve-undo': 'Angre',
    'app.resolve-redo': 'Gjør om',
    'app.resolve-split': 'Del klipp',
    'app.resolve-play': 'Spill av / Pause',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nytt dokument',
    'app.krita-save': 'Lagre',
    'app.krita-brush': 'Frihåndspensel',
    'app.krita-eraser': 'Viskelær',
    'app.krita-fill': 'Fyll',
    'app.krita-mirror': 'Speilvisning',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Spill av / Stopp',
    'app.audacity-record': 'Spill inn',
    'app.audacity-undo': 'Angre',
    'app.audacity-redo': 'Gjør om',
    'app.audacity-export': 'Eksporter lyd',
    'app.audacity-select-all': 'Merk alt',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Hurtigbytter',
    'app.discord-search': 'Søk',
    'app.discord-mark-read': 'Merk alt som lest',
    'app.discord-settings': 'Brukerinnstillinger',
    'app.discord-pins': 'Festede meldinger',
    'app.discord-mute': 'Veksle demping',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Ny e-post',
    'app.outlook-send': 'Send',
    'app.outlook-reply': 'Svar',
    'app.outlook-forward': 'Videresend',
    'app.outlook-search': 'Søk',
    'app.outlook-calendar': 'Gå til kalender',
    'search.didyoumean': 'Mente du {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Slå sammen nedover',
    'app.gimp-duplicate-layer': 'Dupliser lag',
    'app.gimp-quick-mask': 'Veksle hurtigmask',
    'app.gimp-new-layer': 'Nytt lag',
    'app.gimp-zoom-in': 'Zoom inn',
    'app.gimp-toggle-guides': 'Vis/skjul hjelpelinjer',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Start / stopp strømming',
    'app.obs-start-record': 'Start / stopp opptak',
    'app.obs-studio-mode': 'Studiomoduser',
    'app.obs-mute': 'Veksle demping',
    'app.obs-fullscreen': 'Fullskjermsprojektor',
    'app.obs-screenshot': 'Ta skjermbilde',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Start fra begynnelsen',
    'app.ppt-from-current': 'Start fra gjeldende lysbilde',
    'app.ppt-new-slide': 'Nytt lysbilde',
    'app.ppt-duplicate-slide': 'Dupliser lysbilde',
    'app.ppt-group': 'Grupper',
    'app.ppt-ungroup': 'Del opp gruppe',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosummer',
    'app.xls-fill-down': 'Fyll nedover',
    'app.xls-table': 'Sett inn tabell',
    'app.xls-goto': 'Gå til celle',
    'app.xls-new-sheet': 'Sett inn nytt ark',
    'app.xls-filter': 'Veksle filter',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Sett inn kommentar',
    'app.gdocs-footnote': 'Sett inn fotnote',
    'app.gdocs-link': 'Sett inn lenke',
    'app.gdocs-wordcount': 'Ordtelling',
    'app.gdocs-copy-format': 'Kopier formatering',
    'app.gdocs-paste-format': 'Lim inn formatering',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formater som valuta',
    'app.gsheets-percent': 'Formater som prosent',
    'app.gsheets-link': 'Sett inn lenke',
    'app.gsheets-filter': 'Veksle filter',
    'app.gsheets-explore': 'Utforsk',
    'app.gsheets-fill-down': 'Fyll nedover',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Markeringsverktøy',
    'app.pr-razor': 'Barberblad-verktøy',
    'app.pr-cut': 'Kutt ved avspillingshode',
    'app.pr-sequence': 'Ny sekvens',
    'app.pr-match-frame': 'Match frame',
    'app.pr-render': 'Render inn–ut',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Ny komposisjon',
    'app.ae-ram-preview': 'RAM-forhåndsvisning',
    'app.ae-split': 'Del lag',
    'app.ae-precompose': 'Forhåndskomponér',
    'app.ae-grid': 'Vis/skjul rutenett',
    'app.ae-purge': 'Tøm alt minne',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Finn handling',
    'app.as-run': 'Kjør',
    'app.as-debug': 'Feilsøk',
    'app.as-generate': 'Generer kode',
    'app.as-reformat': 'Omformater kode',
    'app.as-rename': 'Gi nytt navn',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Kommandopalett',
    'app.sub-goto-anything': 'Gå til hva som helst',
    'app.sub-select-occurrence': 'Velg neste forekomst',
    'app.sub-toggle-sidebar': 'Vis/skjul sidepanel',
    'app.sub-split-panes': 'Delt: 2 kolonner',
    'app.sub-find-files': 'Søk i filer',
    'custom-apps.title': 'Egendefinerte apper',
    'custom-apps.none': 'Ingen egendefinerte apper ennå',
    'custom-apps.name-placeholder': 'App-navn (f.eks. ChatGPT)',
    'custom-apps.add-app': 'Legg til app',
    'custom-apps.add-shortcut': 'Legg til snarvei',
    'custom-apps.delete-app': 'Slett app',
    'search.everywhere': 'Søk på alle plattformer samtidig',
};;

i18n.pl = {
    'linux.no-default': 'Brak domyślnego skrótu',
    'setting.notifications': 'Powiadomienia',
    'notify.label': 'Wysyłaj mi powiadomienia',
    'notify.state.default': 'Włącz przełącznik i zezwól na powiadomienia w monicie przeglądarki.',
    'notify.state.granted': 'Włączone. Anthkeys może wysyłać Ci powiadomienia.',
    'notify.state.denied': 'Zablokowane. Zezwól na powiadomienia tej witryny w ustawieniach przeglądarki.',
    'notify.state.unsupported': 'Ta przeglądarka nie może wyświetlać powiadomień.',
    'notify.state.off': 'Dozwolone, ale wyłączone.',
    'notify.test': 'Wyślij powiadomienie testowe',
    'notify.checkNow': 'Sprawdź aktualizacje teraz',
    'notify.check.upToDate': 'Masz najnowszą wersję.',
    'notify.check.newer': 'v{ver} jest gotowa. Otwórz Anthkeys, aby zaktualizować.',
    'notify.check.working': 'Sprawdzanie…',
    'notify.check.failed': 'Nie udało się teraz sprawdzić. Spróbuj później.',
    'notify.test.title': 'Powiadomienie testowe',
    'notify.test.body': 'Powiadomienia działają.',
    'notify.rooms': 'Powiadomienia z pokoi na żywo',
    'notify.rooms-note': 'Daj znać, gdy urządzenie dołączy do pokoju lub z niego wyjdzie, zadzwoni, ma niski poziom baterii lub wyśle notatkę.',
    'notify.room.join.title': 'Urządzenie dołączyło',
    'notify.room.join.body': '{0} dołączył(a) do pokoju',
    'notify.room.ring.title': 'Dzwonek',
    'notify.room.ring.body': '{0} szuka Cię',
    'notify.room.leave.title': 'Urządzenie odeszło',
    'notify.room.leave.body': '{0} opuścił(a) pokój',
    'notify.room.batt.title': 'Niski poziom baterii',
    'notify.room.batt.body': '{0} ma {1}%',
    'notify.room.note.title': 'Notatka w pokoju',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modyfikator',
    'title': 'Skróty',
    'subtitle': 'Typowe skróty dla każdej platformy',
    'cat.editing': 'Edycja',
    'cat.navigation': 'Nawigacja',
    'cat.system': 'System',
    'cat.browser': 'Przeglądarka',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Pulpit',
    'cat.screenshots': 'Zrzuty ekranu',
    'cat.window': 'Okno',
    'cat.power-user': 'Zaawansowany użytkownik',
    'cat.advanced': 'Zaawansowany',
    'cat.code-editor': 'Edytor kodu',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'Chrome OS',
    'th.action': 'Akcja',
    'th.anthkey': 'Skrót',
    'action.copy': 'Kopiuj',
    'action.cut': 'Wytnij',
    'action.paste': 'Wklej',
    'action.select-all': 'Wybierz wszystko',
    'action.undo': 'Anulować',
    'action.redo': 'Przerobić',
    'action.save': 'Zapisz',
    'action.find': 'Znajdź',
    'action.new-tab': 'Nowa karta',
    'action.close-tab': 'Zamknij kartę',
    'action.switch-window': 'Przełącz okno',
    'action.lock-screen': 'Zablokuj ekran',
    'action.screenshot': 'Zrzut ekranu',
    'action.open-terminal': 'Otwórz Terminal',
    'action.close-window': 'Zamknij okno',
    'action.show-file-manager': 'Pokaż Menedżera plików',
    'action.switch-workspace': 'Zmień obszar roboczy',
    'action.show-desktop': 'Pokaż pulpit',
    'action.app-menu': 'Menu aplikacji',
    'action.switch-app': 'Zmień aplikację',
    'action.spotlight-search': 'Wyszukiwanie w centrum uwagi',
    'action.quit-app': 'Zamknij aplikację',
    'action.force-quit': 'Wymuś rezygnację',
    'action.hide-app': 'Ukryj aplikację',
    'action.mission-control': 'Kontrola Misji',
    'action.minimize': 'Zminimalizować',
    'action.task-view': 'Widok zadań',
    'action.file-explorer': 'Eksplorator plików',
    'action.settings': 'Ustawienia',
    'action.minimize-all': 'Minimalizuj wszystko',
    'action.toggle-floating': 'Przełącz pływające',
    'action.toggle-fullscreen': 'Przełącz tryb pełnoekranowy',
    'action.app-launcher': 'Program uruchamiający aplikacje',
    'action.open-file-manager': 'Otwórz Menedżera plików',
    'action.overview': 'Przegląd',
    'action.caps-lock-toggle': 'Przełącznik Caps Locka',
    'action.open-files': 'Otwórz pliki',
    'action.run': 'Uruchomić',
    'action.open-launcher': 'Otwórz Launchera',
    'action.emoji-picker': 'Wybór emoji',
    'action.notifications': 'Powiadomienia',
    'action.clipboard-history': 'Historia schowka',
    'action.screenshot-area': 'Obszar zrzutu ekranu',
    'action.character-picker': 'Wybór postaci',
    'action.screenshot-window': 'Okno zrzutu ekranu',
    'action.dictionary': 'Wyszukiwanie słownika',
    'action.downloads': 'Folder pobierania',
    'action.empty-trash': 'Opróżnij kosz',
    'action.virtual-desktop-new': 'Nowy wirtualny pulpit',
    'action.virtual-desktop-switch': 'Przełącz pulpit wirtualny',
    'action.virtual-desktop-close': 'Zamknij pulpit wirtualny',
    'action.quick-link-menu': 'Menu szybkiego łącza',
    'action.project-pane': 'Panel projektu',
    'action.show-files': 'Pokaż pliki',
    'action.switch-user': 'Zmień użytkownika',
    'action.record-screen': 'Nagraj ekran',
    'action.status-area': 'Obszar stanu',
    'action.browser-bookmarks': 'Menedżer zakładek',
    'action.browser-history': 'Historia',
    'action.browser-devtools': 'Narzędzia deweloperskie',
    'action.browser-zoom-in': 'Powiększ',
    'action.browser-zoom-out': 'Pomniejsz',
    'action.browser-zoom-reset': 'Reset zoomu',
    'action.browser-fullscreen': 'Pełny ekran',
    'action.browser-downloads': 'Pliki do pobrania',
    'action.terminal-new-window': 'Nowe okno terminala',
    'action.terminal-clear': 'Wyczyść terminal',
    'action.terminal-search': 'Wyszukiwanie terminala',
    'action.terminal-font-zoom': 'Zoom czcionki terminala',
    'action.text-word-left': 'Słowo w lewo',
    'action.text-word-right': 'Słowo racja',
    'action.text-line-start': 'Początek linii',
    'action.text-line-end': 'Koniec linii',
    'action.text-delete-word': 'Usuń słowo',
    'action.paste-plain': 'Wklej zwykły tekst',
    'action.duplicate': 'Duplikat',
    'action.reopen-tab': 'Otwórz ponownie zamkniętą kartę',
    'action.next-tab': 'Następna zakładka',
    'action.prev-tab': 'Poprzednia zakładka',
    'action.browser-incognito': 'Nowe okno incognito',
    'action.browser-clear-history': 'Wyczyść najnowszą historię',
    'action.browser-address-bar': 'Skup się na pasku adresu',
    'action.editor-quick-open': 'Szybkie otwieranie',
    'action.editor-command-palette': 'Paleta poleceń',
    'action.editor-sidebar': 'Przełącz pasek boczny',
    'action.editor-terminal-toggle': 'Przełącz panel terminala',
    'action.editor-multicursor': 'Wiele kursorów',
    'action.editor-line-comment': 'Przełącz komentarz liniowy',
    'action.editor-format': 'Formatuj dokument',
    'action.dictation': 'Dyktando',
    'action.screen-recording': 'Nagrywanie ekranu',
    'action.widgets': 'Widżety',
    'action.game-bar': 'Pasek gier',
    'action.browser-new-window': 'Nowe okno przeglądarki',
    'action.browser-save-page': 'Zapisz stronę jako',
    'btn.advanced': 'Zaawansowane skróty',
    'cat.all': 'Wszystko',
    'cat.favorites': 'Ulubione',
    'cat.collapse': 'Zwiń wszystko',
    'cat.expand': 'Rozwiń wszystko',
    'btn.save': 'Ratować',
    'msg.saved': 'Ustawienia zapisane!',
    'msg.copied': 'Skopiowano!',
    'search.placeholder': 'Szukaj…',
    'search.results': 'Wyniki: {n}',
    'search.noresults': 'Brak wyników',
    'btn.basic': 'Podstawowe skróty',
    'btn.reset': 'Resetuj ustawienia',
    'btn.export': 'Eksport',
    'btn.import': 'Import',
    'settings.customization': 'Dostosuj',
    'settings.general': 'Ogólne',
    'setting.theme': 'Motyw',
    'setting.presets': 'Styl',
    'setting.accent': 'Kolor akcentujący',
    'setting.wallpaper': 'Niestandardowa tapeta',
    'setting.style': 'Styl projektowania',
    'setting.text-size': 'Rozmiar tekstu',
    'setting.font': 'Chrzcielnica',
    'setting.language': 'Język',
    'setting.key-style': 'Styl wiązania kluczy',
    'setting.mod-style': 'Etykiety modyfikatorów systemu operacyjnego',
    'setting.blur': 'Rozmycie tła',
    'setting.compact': 'Tryb kompaktowy',
    'setting.animations': 'Animacje',
    'settings.title': 'Ustawienia',
    'animations.label': 'Zmniejsz ruch',
    'setting.custom-anthkeys': 'Niestandardowe skróty',
    'setting.about': 'O aplikacji',
    'compact.label': 'Widok kompaktowy',
    'custom.none': 'Nie ma jeszcze żadnych niestandardowych skrótów',
    'custom.action-placeholder': 'Nazwa akcji',
    'custom.anthkey-placeholder': 'Skrót (np. Ctrl+Shift+Z)',
    'translate.summary': '+ Prześlij tłumaczenie',
    'theme.light': 'Jasny',
    'theme.dark': 'Ciemny',
    'theme.device': 'Motyw urządzenia',
    'theme.ocean': 'Ocean',
    'theme.forest': 'Las',
    'theme.sunset': 'Zachód słońca',
    'theme.lavender': 'Lawenda',
    'theme.midnight': 'Północ',
    'theme.coral': 'Koral',
    'theme.mint': 'Mennica',
    'theme.sky': 'Niebo',
    'theme.rose': 'Róża',
    'theme.amber': 'Bursztyn',
    'theme.slate': 'Łupek',
    'theme.cherry': 'Wiśniowy',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Mgławica',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Szmaragd',
    'theme.peach': 'Brzoskwinia',
    'theme.storm': 'Burza',
    'theme.desert': 'Pustynia',
    'theme.glade': 'Polana',
    'theme.aurora': 'Zorza polarna',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Zmierzch',
    'theme.arctic': 'Arktyczny',
    'theme.meadow': 'Łąka',
    'theme.volcano': 'Wulkan',
    'theme.lagoon': 'Laguna',
    'theme.autumn': 'Jesień',
    'theme.blossom': 'Kwiat',
    'theme.canyon': 'Kanion',
    'theme.frost': 'Mróz',
    'theme.galaxy': 'Galaktyka',
    'style.m3': 'Materiał 3',
    'style.ios': 'iOS',
    'style.windows': 'Okna',
    'style.linux': 'Linuksa',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'Chrome OS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOM',
    'distro.kde': 'Plazma KDE',
    'distro.cosmic': 'KOSMICZNY',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aaa',
    'size.medium': 'Aaa',
    'size.large': 'Aaa',
    'size.xlarge': 'Aaa',
    'size.huge': 'Aaa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Tekst',
    'mod.symbol': 'Symbolika',
    'blur.label': 'Rozmycie tła nakładki',
    'lang.auto': 'Język urządzenia',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Wybierz obraz',
    'wallpaper.drop': 'Upuść tutaj obraz',
    'note.equals': '= Polecenie',
    'note.win': '= Klawisz Windows',
    'note.super': '= Klawisz Windows/Command',
    'note.search': '= Klawisz uruchamiania',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Aplikacje',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Podzielony edytor',
    'app.vscode-goto-def': 'Przejdź do definicji',
    'app.vscode-peek-def': 'Definicja zajrzeć',
    'app.vscode-rename': 'Zmień nazwę symbolu',
    'app.vscode-goto-line': 'Przejdź do linii',
    'app.vscode-goto-symbol': 'Przejdź do Symbolu w pliku',
    'app.vscode-find-files': 'Znajdź w plikach',
    'app.vscode-quick-fix': 'Szybka poprawka',
    'app.vscode-go-back': 'Wracać',
    'app.vscode-zen': 'Tryb Zen',
    'app.vscode-open-recent': 'Otwórz ostatni plik',
    'app.vscode-trigger-suggest': 'Sugestia wyzwalacza',
    'app.figma-move': 'Przesuń narzędzie',
    'app.figma-rectangle': 'Prostokąt',
    'app.figma-ellipse': 'Elipsa',
    'app.figma-text': 'Tekst',
    'app.figma-frame': 'Rama',
    'app.figma-zoom-fit': 'Powiększ, aby dopasować',
    'app.figma-group': 'Grupa',
    'app.figma-ungroup': 'Rozgrupuj',
    'app.figma-toggle-ui': 'Przełącz interfejs użytkownika',
    'app.figma-export': 'Eksport',
    'app.figma-copy-props': 'Skopiuj właściwości',
    'app.figma-paste-props': 'Wklej właściwości',
    'app.ps-move': 'Przesuń narzędzie',
    'app.ps-marquee': 'Duży namiot',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Szczotka',
    'app.ps-eraser': 'Gumka do ścierania',
    'app.ps-zoom': 'Narzędzie Powiększ',
    'app.ps-new-layer': 'Nowa warstwa',
    'app.ps-merge-layers': 'Połącz warstwy',
    'app.ps-transform': 'Darmowa transformacja',
    'app.ps-deselect': 'Odznacz',
    'app.ps-fill': 'Wypełnić',
    'app.ps-levels': 'Poziomy',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nowa karta',
    'app.terminal-close-tab': 'Zamknij kartę',
    'app.terminal-next-tab': 'Następna zakładka',
    'app.terminal-prev-tab': 'Poprzednia zakładka',
    'app.terminal-search': 'Szukaj',
    'app.terminal-clear': 'Jasne',
    'app.slack-quick-switcher': 'Szybki przełącznik',
    'app.slack-mark-read': 'Zaznacz wszystkie jako przeczytane',
    'app.slack-sidebar': 'Przełącz pasek boczny',
    'app.slack-next-unread': 'Następne nieprzeczytane',
    'app.slack-prev-unread': 'Poprzednie nieprzeczytane',
    'app.slack-thread': 'Otwórz wątek',
    'app.slack-search': 'Szukaj',
    'app.slack-files': 'Przeglądaj pliki',
    'app.devtools-inspect': 'Sprawdź element',
    'app.devtools-console': 'Panel konsoli',
    'app.devtools-sources': 'Wyszukaj wszystkie pliki',
    'app.devtools-command': 'Menu poleceń',
    'app.devtools-device': 'Przełącz pasek narzędzi urządzenia',
    'app.devtools-drawer': 'Przełącz szufladę',
    'app.devtools-screenshot': 'Przechwyć zrzut ekranu',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Szybki przełącznik',
    'app.obsidian-back': 'Wracać',
    'app.obsidian-forward': 'Idź naprzód',
    'app.obsidian-search': 'Wyszukaj bieżący plik',
    'app.obsidian-command': 'Paleta poleceń',
    'app.obsidian-graph': 'Otwórz widok wykresu',
    'app.obsidian-new-note': 'Nowa notatka',
    'app.obsidian-preview': 'Przełącz podgląd',
    'app.obsidian-pin': 'Przypnij notatkę',
    'app.obsidian-tag-pane': 'Otwórz okienko tagów',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Szukaj wszędzie',
    'app.jb-goto-file': 'Przejdź do pliku',
    'app.jb-recent-files': 'Najnowsze pliki',
    'app.jb-nav-back': 'Przejdź wstecz',
    'app.jb-nav-forward': 'Nawiguj do przodu',
    'app.jb-refactor-rename': 'Przemianować',
    'app.jb-extract-method': 'Metoda ekstraktu',
    'app.jb-format-code': 'Sformatuj kod',
    'app.jb-goto-implementation': 'Przejdź do Wdrożenia',
    'app.jb-find-usage': 'Znajdź zastosowania',
    'app.jb-run': 'Uruchomić',
    'app.jb-debug': 'Odpluskwić',
    'ctx.copy': 'Skopiuj skrót',
    'ctx.copy-action': 'Kopiuj akcję + skrót',
    'about.site': 'O stronie',
    'about.site-desc': 'Anthkeys to przeszukiwalna baza skrótów klawiaturowych dla systemów Windows, macOS, Linux, ChromeOS i popularnych aplikacji. Działa offline jako PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Zarchiwizuj',
    'app.gmail-compose': 'Nowa wiadomość',
    'app.gmail-forward': 'Przekaż dalej',
    'app.gmail-inbox': 'Przejdź do skrzynki odbiorczej',
    'app.gmail-mark-read': 'Oznacz jako przeczytane',
    'app.gmail-reply': 'Odpowiedz',
    'app.gmail-reply-all': 'Odpowiedz wszystkim',
    'app.gmail-search': 'Szukaj w poczcie',
    'app.yt-captions': 'Włącz/wyłącz napisy',
    'app.yt-fullscreen': 'Pełny ekran',
    'app.yt-mute': 'Wycisz',
    'app.yt-play-pause': 'Odtwarzaj / pauza',
    'app.yt-seek-back': 'Wstecz 10 sekund',
    'app.yt-seek-fwd': 'Do przodu 10 sekund',
    'app.yt-vol-down': 'Zmniejsz głośność',
    'app.yt-vol-up': 'Zwiększ głośność',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Pobierz z Gist',
    'cloud.error': 'Błąd synchronizacji',
    'cloud.gist-id': 'ID Gist',
    'cloud.gist-placeholder': 'Wklej ID Gist lub URL',
    'cloud.saved': 'Ustawienia chmury zapisane!',
    'cloud.title': 'Synchronizacja w chmurze',
    'cloud.token': 'Token GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Wyślij do Gist',
    'cmp.btn': '⇄ Porównaj',
    'cmp.with': 'z',
    'dict.head': 'Legenda klawiszy',
    'dict.key': 'Klawisz',
    'filter.menu': 'Filtry',
    'help.click-copy': 'Kliknij skrót, aby go skopiować',
    'help.close': 'Zamknij',
    'help.compare': 'Porównaj skróty z inną platformą',
    'help.help': 'Pokaż tę pomoc',
    'help.legend': 'Zwiń / rozwiń kategorie',
    'help.search': 'Skup się na wyszukiwaniu',
    'help.settings': 'Otwórz ustawienia',
    'help.platform': 'Zmień platformę',
    'help.theme': 'Tryb jasny lub ciemny',
    'help.legend-open': 'Otwórz legendę klawiszy',
    'help.expand': 'Rozwiń lub zwiń wszystkie kategorie',
    'help.release': 'Zobacz, co nowego',
    'help.navigate': 'Przeglądaj wyniki',
    'help.copy': 'Kopiuj zaznaczony skrót',
    'help.search-escape': 'Wyczyść wyszukiwanie i wróć',
    'help.expand-all-done': 'Wszystkie kategorie rozwinięte',
    'help.collapse-all-done': 'Wszystkie kategorie zwinięte',
    'help.title': 'Pomoc',
    'help.whatsnew': 'Otwórz Co nowego',
    'install.cta': 'Zainstaluj',
    'install.text': 'Zainstaluj Anthkeys, aby korzystać offline',
    'page.title': 'Skróty - Anthkeys',
    'quiz.choose': 'Co robi ten skrót?',
    'quiz.close': 'Zamknij',
    'quiz.correct': 'Poprawnie!',
    'quiz.diff.easy': 'Łatwy',
    'quiz.diff.hard': 'Trudny',
    'quiz.diff.medium': 'Średni',
    'quiz.done': 'Quiz ukończony!',
    'quiz.streak': 'Seria',
    'quiz.best': 'Rekord',
    'quiz.accuracy': 'Dokładność',
    'quiz.games': 'Gry',
    'quiz.highscore': 'Rekord: {0}',
    'quiz.next': 'Dalej',
    'quiz.no-data': 'Brak skrótów dostępnych do quizu',
    'quiz.restart': 'Zacznij od nowa',
    'quiz.score': 'Wynik: {0}/{1}',
    'quiz.start': 'Rozpocznij quiz',
    'quiz.title': 'Quiz o skrótach',
    'quiz.type-action': 'Wpisz nazwę akcji:',
    'quiz.type-shortcut': 'Wpisz skrót:',
    'quiz.wrong': 'Źle!',
    'setting.tip': 'Dzienna wskazówka',
    'settings.search': 'Szukaj w ustawieniach…',
    'theme.auto': '⏰ Automatycznie (czas)',
    'tip.label': 'Wskazówka',
    'wallpaper.remove': 'Usuń tapetę',
    'offline.badge': 'Offline',
    'offline.toast': 'Jesteś offline \u2014 Anthkeys działa z pamięci podręcznej.',
    'net.label': 'Połączenie',
    'net.online': 'Online',
    'net.wifi': 'Otwórz ustawienia Wi-Fi',
    'net.toast': 'Otwórz ustawienia Wi-Fi urządzenia, aby połączyć się ponownie.',
    'net.android': 'Android nie pozwala stronom internetowym otwierać ustawień systemowych. Otwórz ustawienia Wi-Fi w aplikacji Ustawienia na urządzeniu.',
    'whatsnew.sub': 'Ostatnie zmiany w Anthkeys',
    'whatsnew.title': 'Co nowego',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nowa strona',
    'app.notion-quick-find': 'Szybkie wyszukiwanie',
    'app.notion-toggle-sidebar': 'Pokaż/ukryj panel boczny',
    'app.notion-bold': 'Pogrubienie',
    'app.notion-italic': 'Kursywa',
    'app.notion-duplicate': 'Duplikuj',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nowe zgłoszenie',
    'app.linear-search': 'Szukaj',
    'app.linear-command': 'Menu poleceń',
    'app.linear-inbox': 'Skrzynka odbiorcza',
    'app.linear-active': 'Aktywne zgłoszenia',
    'app.linear-projects': 'Projekty',
    'cat.blender': 'Blender',
    'app.blender-add': 'Dodaj obiekt',
    'app.blender-move': 'Przenieś',
    'app.blender-rotate': 'Obróć',
    'app.blender-scale': 'Skaluj',
    'app.blender-extrude': 'Wytłocz',
    'app.blender-edit-mode': 'Przełącz tryb edycji',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importuj multimedia',
    'app.resolve-save': 'Zapisz projekt',
    'app.resolve-undo': 'Cofnij',
    'app.resolve-redo': 'Ponów',
    'app.resolve-split': 'Podziel klip',
    'app.resolve-play': 'Odtwarzaj / Pauza',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nowy dokument',
    'app.krita-save': 'Zapisz',
    'app.krita-brush': 'Pędzel odręczny',
    'app.krita-eraser': 'Gumka',
    'app.krita-fill': 'Wypełnij',
    'app.krita-mirror': 'Widok lustrzany',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Odtwarzaj / Zatrzymaj',
    'app.audacity-record': 'Nagraj',
    'app.audacity-undo': 'Cofnij',
    'app.audacity-redo': 'Ponów',
    'app.audacity-export': 'Eksportuj dźwięk',
    'app.audacity-select-all': 'Zaznacz wszystko',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Szybkie przełączanie',
    'app.discord-search': 'Szukaj',
    'app.discord-mark-read': 'Oznacz wszystko jako przeczytane',
    'app.discord-settings': 'Ustawienia użytkownika',
    'app.discord-pins': 'Przypięte wiadomości',
    'app.discord-mute': 'Przełącz wyciszenie',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nowa wiadomość',
    'app.outlook-send': 'Wyślij',
    'app.outlook-reply': 'Odpowiedz',
    'app.outlook-forward': 'Przekaż dalej',
    'app.outlook-search': 'Szukaj',
    'app.outlook-calendar': 'Przejdź do kalendarza',
    'search.didyoumean': 'Czy chodziło ci o {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Połącz w dół',
    'app.gimp-duplicate-layer': 'Duplikuj warstwę',
    'app.gimp-quick-mask': 'Przełącz szybką maskę',
    'app.gimp-new-layer': 'Nowa warstwa',
    'app.gimp-zoom-in': 'Powiększ',
    'app.gimp-toggle-guides': 'Pokaż/ukryj linie pomocnicze',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Rozpocznij / zakończ transmisję',
    'app.obs-start-record': 'Rozpocznij / zakończ nagrywanie',
    'app.obs-studio-mode': 'Tryb studyjny',
    'app.obs-mute': 'Przełącz wyciszenie',
    'app.obs-fullscreen': 'Projektor pełnoekranowy',
    'app.obs-screenshot': 'Zrób zrzut ekranu',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Rozpocznij od początku',
    'app.ppt-from-current': 'Uruchom od bieżącego slajdu',
    'app.ppt-new-slide': 'Nowy slajd',
    'app.ppt-duplicate-slide': 'Duplikuj slajd',
    'app.ppt-group': 'Grupuj',
    'app.ppt-ungroup': 'Rozgrupuj',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosumowanie',
    'app.xls-fill-down': 'Wypełnij w dół',
    'app.xls-table': 'Wstaw tabelę',
    'app.xls-goto': 'Przejdź do komórki',
    'app.xls-new-sheet': 'Wstaw nowy arkusz',
    'app.xls-filter': 'Przełącz filtr',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Wstaw komentarz',
    'app.gdocs-footnote': 'Wstaw przypis dolny',
    'app.gdocs-link': 'Wstaw link',
    'app.gdocs-wordcount': 'Liczba słów',
    'app.gdocs-copy-format': 'Kopiuj formatowanie',
    'app.gdocs-paste-format': 'Wklej formatowanie',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formatuj jako walutę',
    'app.gsheets-percent': 'Formatuj jako procent',
    'app.gsheets-link': 'Wstaw link',
    'app.gsheets-filter': 'Przełącz filtr',
    'app.gsheets-explore': 'Przeglądaj',
    'app.gsheets-fill-down': 'Wypełnij w dół',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Narzędzie zaznaczania',
    'app.pr-razor': 'Narzędzie żyletka',
    'app.pr-cut': 'Wytnij w miejscu wskaźnika',
    'app.pr-sequence': 'Nowa sekwencja',
    'app.pr-match-frame': 'Dopasuj klatkę',
    'app.pr-render': 'Renderuj od punktu wejścia do wyjścia',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nowa kompozycja',
    'app.ae-ram-preview': 'Podgląd RAM',
    'app.ae-split': 'Podziel warstwę',
    'app.ae-precompose': 'Prekomponuj',
    'app.ae-grid': 'Pokaż/ukryj siatkę',
    'app.ae-purge': 'Wyczyść całą pamięć',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Znajdź akcję',
    'app.as-run': 'Uruchom',
    'app.as-debug': 'Debuguj',
    'app.as-generate': 'Generuj kod',
    'app.as-reformat': 'Przeformatuj kod',
    'app.as-rename': 'Zmień nazwę',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Paleta poleceń',
    'app.sub-goto-anything': 'Przejdź do wszystkiego',
    'app.sub-select-occurrence': 'Zaznacz kolejne wystąpienie',
    'app.sub-toggle-sidebar': 'Pokaż/ukryj panel boczny',
    'app.sub-split-panes': 'Podział: 2 kolumny',
    'app.sub-find-files': 'Szukaj w plikach',
    'custom-apps.title': 'Własne aplikacje',
    'custom-apps.none': 'Brak własnych aplikacji',
    'custom-apps.name-placeholder': 'Nazwa aplikacji (np. ChatGPT)',
    'custom-apps.add-app': 'Dodaj aplikację',
    'custom-apps.add-shortcut': 'Dodaj skrót',
    'custom-apps.delete-app': 'Usuń aplikację',
    'search.everywhere': 'Szukaj na wszystkich platformach naraz',
};;

i18n.pt = {
    'linux.no-default': 'Sem atalho predefinido',
    'setting.notifications': 'Notificações',
    'notify.label': 'Enviar-me notificações',
    'notify.state.default': 'Ative o interruptor e permita as notificações no pedido do navegador.',
    'notify.state.granted': 'Ligado. O Anthkeys pode enviar-te notificações.',
    'notify.state.denied': 'Bloqueado. Permite as notificações deste site nas definições do navegador.',
    'notify.state.unsupported': 'Este navegador não consegue mostrar notificações.',
    'notify.state.off': 'Permitido, mas desligado.',
    'notify.test': 'Enviar uma notificação de teste',
    'notify.checkNow': 'Procurar atualizações agora',
    'notify.check.upToDate': 'Você já tem a versão mais recente.',
    'notify.check.newer': 'A v{ver} está pronta. Abra o Anthkeys para atualizar.',
    'notify.check.working': 'Verificando…',
    'notify.check.failed': 'Não foi possível verificar agora. Tente mais tarde.',
    'notify.test.title': 'Notificação de teste',
    'notify.test.body': 'As notificações estão a funcionar.',
    'notify.rooms': 'Avisos de salas ao vivo',
    'notify.rooms-note': 'Avise-me quando um dispositivo entra na minha sala ou sai, me chama, fica com a bateria fraca ou envia-me uma nota.',
    'notify.room.join.title': 'Dispositivo entrou',
    'notify.room.join.body': '{0} entrou na sua sala',
    'notify.room.ring.title': 'Chamada',
    'notify.room.ring.body': '{0} está à sua procura',
    'notify.room.leave.title': 'Dispositivo saiu',
    'notify.room.leave.body': '{0} saiu da sua sala',
    'notify.room.batt.title': 'Bateria fraca',
    'notify.room.batt.body': '{0} está em {1}%',
    'notify.room.note.title': 'Nota na sala',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modificador',
    'title': 'Atalhos',
    'subtitle': 'Atalhos comuns para todas as plataformas',
    'cat.editing': 'Edição',
    'cat.navigation': 'Navegação',
    'cat.system': 'Sistema',
    'cat.browser': 'Navegador',
    'cat.terminal': 'terminal',
    'cat.desktop': 'Área de trabalho',
    'cat.screenshots': 'Capturas',
    'cat.window': 'Janela',
    'cat.power-user': 'Usuário avançado',
    'cat.advanced': 'Avançado',
    'cat.code-editor': 'Editor de código',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'Chrome OS',
    'th.action': 'Ação',
    'th.anthkey': 'Atalho',
    'action.copy': 'Copiar',
    'action.cut': 'Cortar',
    'action.paste': 'Colar',
    'action.select-all': 'Selecionar tudo',
    'action.undo': 'Desfazer',
    'action.redo': 'Refazer',
    'action.save': 'Salvar',
    'action.find': 'Localizar',
    'action.new-tab': 'Nova guia',
    'action.close-tab': 'Fechar guia',
    'action.switch-window': 'Trocar janela',
    'action.lock-screen': 'Bloquear tela',
    'action.screenshot': 'Captura de tela',
    'action.open-terminal': 'Abrir terminal',
    'action.close-window': 'Fechar janela',
    'action.show-file-manager': 'Mostrar gerenciador arquivos',
    'action.switch-workspace': 'Trocar espaço trabalho',
    'action.show-desktop': 'Mostrar área trabalho',
    'action.app-menu': 'Menu aplicativos',
    'action.switch-app': 'Trocar app',
    'action.spotlight-search': 'Pesquisa Spotlight',
    'action.quit-app': 'Sair do app',
    'action.force-quit': 'Forçar saída',
    'action.hide-app': 'Ocultar app',
    'action.mission-control': 'Controle da Missão',
    'action.minimize': 'Minimizar',
    'action.task-view': 'Exibição tarefas',
    'action.file-explorer': 'Explorador arquivos',
    'action.settings': 'Configurações',
    'action.minimize-all': 'Minimizar tudo',
    'action.toggle-floating': 'Alternar flutuante',
    'action.toggle-fullscreen': 'Alternar tela cheia',
    'action.app-launcher': 'Lançador apps',
    'action.open-file-manager': 'Abrir gerenciador arquivos',
    'action.overview': 'Visão geral',
    'action.caps-lock-toggle': 'Alternar Caps Lock',
    'action.open-files': 'Abrir arquivos',
    'action.run': 'Executar',
    'action.open-launcher': 'Abrir lançador',
    'action.emoji-picker': 'Seletor de emoji',
    'action.notifications': 'Notificações',
    'action.clipboard-history': 'Histórico área transferência',
    'action.screenshot-area': 'Área captura tela',
    'action.character-picker': 'Seletor caracteres',
    'action.screenshot-window': 'Capturar janela',
    'action.dictionary': 'Dicionário',
    'action.downloads': 'Pasta downloads',
    'action.empty-trash': 'Esvaziar lixeira',
    'action.virtual-desktop-new': 'Novo desktop virtual',
    'action.virtual-desktop-switch': 'Trocar desktop virtual',
    'action.virtual-desktop-close': 'Fechar desktop virtual',
    'action.quick-link-menu': 'Menu links rápidos',
    'action.project-pane': 'Painel Projetar',
    'action.show-files': 'Mostrar arquivos',
    'action.switch-user': 'Trocar usuário',
    'action.record-screen': 'Gravar tela',
    'action.status-area': 'Área de status',
    'action.browser-bookmarks': 'Gerenciador favoritos',
    'action.browser-history': 'Histórico',
    'action.browser-devtools': 'Ferramentas desenvolvedor',
    'action.browser-zoom-in': 'Aumentar zoom',
    'action.browser-zoom-out': 'Diminuir zoom',
    'action.browser-zoom-reset': 'Redefinir zoom',
    'action.browser-fullscreen': 'Tela cheia',
    'action.browser-downloads': 'Transferências',
    'action.terminal-new-window': 'Nova janela terminal',
    'action.terminal-clear': 'Limpar terminal',
    'action.terminal-search': 'Pesquisar no terminal',
    'action.terminal-font-zoom': 'Zoom da fonte',
    'action.text-word-left': 'Palavra esquerda',
    'action.text-word-right': 'Palavra direita',
    'action.text-line-start': 'Início linha',
    'action.text-line-end': 'Fim linha',
    'action.text-delete-word': 'Excluir palavra',
    'action.paste-plain': 'Colar texto simples',
    'action.duplicate': 'Duplicado',
    'action.reopen-tab': 'Reabrir guia fechada',
    'action.next-tab': 'Próxima guia',
    'action.prev-tab': 'Guia Anterior',
    'action.browser-incognito': 'Nova janela anônima',
    'action.browser-clear-history': 'Limpar histórico recente',
    'action.browser-address-bar': 'Barra de endereços de foco',
    'action.editor-quick-open': 'Abertura rápida',
    'action.editor-command-palette': 'Paleta de Comandos',
    'action.editor-sidebar': 'Alternar barra lateral',
    'action.editor-terminal-toggle': 'Alternar painel de terminais',
    'action.editor-multicursor': 'Multicursor',
    'action.editor-line-comment': 'Alternar comentário de linha',
    'action.editor-format': 'Formatar documento',
    'action.dictation': 'Ditado',
    'action.screen-recording': 'Gravação de tela',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Barra de jogo',
    'action.browser-new-window': 'Nova janela do navegador',
    'action.browser-save-page': 'Salvar página como',
    'btn.advanced': 'Atalhos avançados',
    'cat.all': 'Todos',
    'cat.favorites': 'Favoritos',
    'cat.collapse': 'Recolher tudo',
    'cat.expand': 'Expandir tudo',
    'btn.save': 'Salvar',
    'msg.saved': 'Configurações salvas!',
    'msg.copied': 'Copiado!',
    'search.placeholder': 'Pesquisar atalhos…',
    'search.results': 'Resultados: {n}',
    'search.noresults': 'Sem resultados',
    'btn.basic': 'Atalhos básicos',
    'btn.reset': 'Redefinir tudo',
    'btn.export': 'Exportar',
    'btn.import': 'Importar',
    'settings.customization': 'Personalizar',
    'settings.general': 'Geral',
    'setting.theme': 'Tema',
    'setting.presets': 'Estilo',
    'setting.accent': 'Cor de acento',
    'setting.wallpaper': 'Fundo personalizado',
    'setting.style': 'Estilo design',
    'setting.text-size': 'Tamanho texto',
    'setting.font': 'Fonte',
    'setting.language': 'Idioma',
    'setting.key-style': 'Estilo atalho',
    'setting.mod-style': 'Rótulos modificadores',
    'setting.blur': 'Desfoque fundo',
    'setting.compact': 'Modo compacto',
    'setting.animations': 'Animações',
    'animations.label': 'Reduzir o movimento',
    'settings.title': 'Configurações',
    'setting.custom-anthkeys': 'Atalhos personalizados',
    'setting.about': 'Sobre',
    'compact.label': 'Exibição compacta',
    'custom.none': 'Nenhum atalho personalizado',
    'custom.action-placeholder': 'Nome da ação',
    'custom.anthkey-placeholder': 'Atalho (ex. Ctrl+Shift+Z)',
    'translate.summary': '+ Contribuir tradução',
    'theme.light': 'Claro',
    'theme.dark': 'Escuro',
    'theme.device': 'Tema do dispositivo',
    'theme.ocean': 'Oceano',
    'theme.forest': 'Floresta',
    'theme.sunset': 'Pôr do sol',
    'theme.lavender': 'Lavanda',
    'theme.midnight': 'Meia-noite',
    'theme.coral': 'Coral',
    'theme.mint': 'Menta',
    'theme.sky': 'Céu',
    'theme.rose': 'Rosa',
    'theme.amber': 'Âmbar',
    'theme.slate': 'Ardósia',
    'theme.cherry': 'Cereja',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Nebulosa',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Esmeralda',
    'theme.peach': 'Pêssego',
    'theme.storm': 'Tempestade',
    'theme.desert': 'Deserto',
    'theme.glade': 'Clareira',
    'theme.aurora': 'aurora',
    'theme.cocoa': 'Cacau',
    'theme.twilight': 'Crepúsculo',
    'theme.arctic': 'ártico',
    'theme.meadow': 'Prado',
    'theme.volcano': 'Vulcão',
    'theme.lagoon': 'Lagoa',
    'theme.autumn': 'Outono',
    'theme.blossom': 'Florescer',
    'theme.canyon': 'Desfiladeiro',
    'theme.frost': 'Geada',
    'theme.galaxy': 'Galáxia',
    'style.m3': 'Material 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'Chrome OS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOMO',
    'distro.kde': 'Plasma do KDE',
    'distro.cosmic': 'CÓSMICO',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Ah',
    'size.medium': 'Ah',
    'size.large': 'Ah',
    'size.xlarge': 'Ah',
    'size.huge': 'Ah',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Texto',
    'mod.symbol': 'Símbolos',
    'blur.label': 'Desfocar sobreposição fundo',
    'lang.auto': 'Idioma do dispositivo',
    'lang.note': 'Nem todas as traduções estão completas — o texto ausente aparece em inglês. Para adicionar ou melhorar uma tradução, veja abaixo.',
    'wallpaper.choose': 'Escolher imagem',
    'wallpaper.drop': 'Solte uma imagem aqui',
    'note.equals': '= Comando',
    'note.win': '= Tecla Windows',
    'note.super': '= Tecla Windows/Comando',
    'note.search': '= Tecla Iniciador',
    'dict.toggle': '⌨ Legenda teclas',
    'tab.apps': 'Aplicativos',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Editor dividido',
    'app.vscode-goto-def': 'Vá para definição',
    'app.vscode-peek-def': 'Espiar definição',
    'app.vscode-rename': 'Renomear símbolo',
    'app.vscode-goto-line': 'Vá para a linha',
    'app.vscode-goto-symbol': 'Vá para o símbolo no arquivo',
    'app.vscode-find-files': 'Encontrar em arquivos',
    'app.vscode-quick-fix': 'Correção rápida',
    'app.vscode-go-back': 'Volte',
    'app.vscode-zen': 'Modo Zen',
    'app.vscode-open-recent': 'Abrir arquivo recente',
    'app.vscode-trigger-suggest': 'Sugestão de gatilho',
    'app.figma-move': 'Ferramenta Mover',
    'app.figma-rectangle': 'Retângulo',
    'app.figma-ellipse': 'Elipse',
    'app.figma-text': 'Texto',
    'app.figma-frame': 'Quadro',
    'app.figma-zoom-fit': 'Zoom para ajustar',
    'app.figma-group': 'Grupo',
    'app.figma-ungroup': 'Desagrupar',
    'app.figma-toggle-ui': 'Alternar interface do usuário',
    'app.figma-export': 'Exportar',
    'app.figma-copy-props': 'Copiar propriedades',
    'app.figma-paste-props': 'Colar propriedades',
    'app.ps-move': 'Ferramenta Mover',
    'app.ps-marquee': 'Marquise',
    'app.ps-lasso': 'Laço',
    'app.ps-brush': 'Escovar',
    'app.ps-eraser': 'Apagador',
    'app.ps-zoom': 'Ferramenta Zoom',
    'app.ps-new-layer': 'Nova camada',
    'app.ps-merge-layers': 'Mesclar camadas',
    'app.ps-transform': 'Transformação Gratuita',
    'app.ps-deselect': 'Desmarcar',
    'app.ps-fill': 'Preencher',
    'app.ps-levels': 'Níveis',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Nova guia',
    'app.terminal-close-tab': 'Fechar guia',
    'app.terminal-next-tab': 'Próxima guia',
    'app.terminal-prev-tab': 'Guia Anterior',
    'app.terminal-search': 'Procurar',
    'app.terminal-clear': 'Claro',
    'app.slack-quick-switcher': 'Troca rápida',
    'app.slack-mark-read': 'Marcar tudo como lido',
    'app.slack-sidebar': 'Alternar barra lateral',
    'app.slack-next-unread': 'Próximo não lido',
    'app.slack-prev-unread': 'Anterior não lido',
    'app.slack-thread': 'Abrir Tópico',
    'app.slack-search': 'Procurar',
    'app.slack-files': 'Navegar pelos arquivos',
    'app.devtools-inspect': 'Inspecionar Elemento',
    'app.devtools-console': 'Painel do console',
    'app.devtools-sources': 'Pesquisar todos os arquivos',
    'app.devtools-command': 'Menu de comando',
    'app.devtools-device': 'Alternar barra de ferramentas do dispositivo',
    'app.devtools-drawer': 'Alternar gaveta',
    'app.devtools-screenshot': 'Capturar captura de tela',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Troca rápida',
    'app.obsidian-back': 'Volte',
    'app.obsidian-forward': 'Vá em frente',
    'app.obsidian-search': 'Pesquisar arquivo atual',
    'app.obsidian-command': 'Paleta de Comandos',
    'app.obsidian-graph': 'Abrir visualização de gráfico',
    'app.obsidian-new-note': 'Nova nota',
    'app.obsidian-preview': 'Alternar visualização',
    'app.obsidian-pin': 'Nota fixa',
    'app.obsidian-tag-pane': 'Abrir painel de tags',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Pesquise em qualquer lugar',
    'app.jb-goto-file': 'Vá para o arquivo',
    'app.jb-recent-files': 'Arquivos recentes',
    'app.jb-nav-back': 'Navegue de volta',
    'app.jb-nav-forward': 'Navegar para frente',
    'app.jb-refactor-rename': 'Renomear',
    'app.jb-extract-method': 'Método de extração',
    'app.jb-format-code': 'Código de reformatação',
    'app.jb-goto-implementation': 'Ir para Implementação',
    'app.jb-find-usage': 'Encontre usos',
    'app.jb-run': 'Correr',
    'app.jb-debug': 'Depurar',
    'ctx.copy': 'Copiar atalho',
    'ctx.copy-action': 'Copiar ação + atalho',
    'about.site': 'Sobre o site',
    'about.site-desc': 'O Anthkeys é uma referência pesquisável de atalhos de teclado para Windows, macOS, Linux, ChromeOS e aplicativos populares. Funciona offline como PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Arquivar',
    'app.gmail-compose': 'Escrever nova mensagem',
    'app.gmail-forward': 'Encaminhar',
    'app.gmail-inbox': 'Ir para a caixa de entrada',
    'app.gmail-mark-read': 'Marcar como lido',
    'app.gmail-reply': 'Responder',
    'app.gmail-reply-all': 'Responder a todos',
    'app.gmail-search': 'Pesquisar e-mails',
    'app.yt-captions': 'Ativar/desativar legendas',
    'app.yt-fullscreen': 'Tela cheia',
    'app.yt-mute': 'Silenciar',
    'app.yt-play-pause': 'Reproduzir / pausar',
    'app.yt-seek-back': 'Voltar 10 segundos',
    'app.yt-seek-fwd': 'Avançar 10 segundos',
    'app.yt-vol-down': 'Diminuir volume',
    'app.yt-vol-up': 'Aumentar volume',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Baixar do Gist',
    'cloud.error': 'Erro de sincronização',
    'cloud.gist-id': 'ID do Gist',
    'cloud.gist-placeholder': 'Cole o ID do Gist ou URL',
    'cloud.saved': 'Configurações de nuvem salvas!',
    'cloud.title': 'Sincronização na nuvem',
    'cloud.token': 'Token do GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Enviar para o Gist',
    'cmp.btn': '⇄ Comparar',
    'cmp.with': 'com',
    'dict.head': 'Legenda de teclas',
    'dict.key': 'Tecla',
    'filter.menu': 'Filtros',
    'help.click-copy': 'Clique em um atalho para copiá-lo',
    'help.close': 'Fechar',
    'help.compare': 'Comparar atalhos com outra plataforma',
    'help.help': 'Mostrar esta ajuda',
    'help.legend': 'Recolher / expandir categorias',
    'help.search': 'Focar na busca',
    'help.settings': 'Abrir configurações',
    'help.platform': 'Mudar de plataforma',
    'help.theme': 'Modo claro ou escuro',
    'help.legend-open': 'Abrir a legenda de teclas',
    'help.expand': 'Expandir ou recolher todas as categorias',
    'help.release': 'Ver as novidades',
    'help.navigate': 'Percorrer os resultados',
    'help.copy': 'Copiar o atalho selecionado',
    'help.search-escape': 'Limpar a pesquisa e voltar',
    'help.expand-all-done': 'Todas as categorias expandidas',
    'help.collapse-all-done': 'Todas as categorias recolhidas',
    'help.title': 'Ajuda',
    'help.whatsnew': 'Abrir Novidades',
    'install.cta': 'Instalar',
    'install.text': 'Instale o Anthkeys para acesso offline',
    'page.title': 'Atalhos - Anthkeys',
    'quiz.choose': 'O que este atalho faz?',
    'quiz.close': 'Fechar',
    'quiz.correct': 'Correto!',
    'quiz.diff.easy': 'Fácil',
    'quiz.diff.hard': 'Difícil',
    'quiz.diff.medium': 'Médio',
    'quiz.done': 'Quiz concluído!',
    'quiz.streak': 'Sequência',
    'quiz.best': 'Recorde',
    'quiz.accuracy': 'Precisão',
    'quiz.games': 'Jogos',
    'quiz.highscore': 'Recorde: {0}',
    'quiz.next': 'Próximo',
    'quiz.no-data': 'Nenhum atalho disponível para o quiz',
    'quiz.restart': 'Recomeçar',
    'quiz.score': 'Pontuação: {0}/{1}',
    'quiz.start': 'Iniciar quiz',
    'quiz.title': 'Quiz de atalhos',
    'quiz.type-action': 'Digite o nome da ação:',
    'quiz.type-shortcut': 'Digite o atalho:',
    'quiz.wrong': 'Errado!',
    'setting.tip': 'Dica diária',
    'settings.search': 'Pesquisar nas configurações…',
    'theme.auto': '⏰ Automático (hora)',
    'tip.label': 'Dica',
    'wallpaper.remove': 'Remover papel de parede',
    'offline.badge': 'Offline',
    'offline.toast': 'Você está offline \u2014 o Anthkeys funciona do cache.',
    'net.label': 'Conexão',
    'net.online': 'Online',
    'net.wifi': 'Abrir definições de Wi-Fi',
    'net.toast': 'Abra as definições de Wi-Fi do dispositivo para voltar a ligar.',
    'net.android': 'O Android não permite que os sites abram as definições do sistema. Abra as definições de Wi-Fi na aplicação Definições do dispositivo.',
    'whatsnew.sub': 'Mudanças recentes no Anthkeys',
    'whatsnew.title': 'Novidades',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Nova página',
    'app.notion-quick-find': 'Localização rápida',
    'app.notion-toggle-sidebar': 'Mostrar/ocultar barra lateral',
    'app.notion-bold': 'Negrito',
    'app.notion-italic': 'Itálico',
    'app.notion-duplicate': 'Duplicar',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nova tarefa',
    'app.linear-search': 'Pesquisar',
    'app.linear-command': 'Menu de comandos',
    'app.linear-inbox': 'Caixa de entrada',
    'app.linear-active': 'Tarefas ativas',
    'app.linear-projects': 'Projetos',
    'cat.blender': 'Blender',
    'app.blender-add': 'Adicionar objeto',
    'app.blender-move': 'Mover',
    'app.blender-rotate': 'Girar',
    'app.blender-scale': 'Escalar',
    'app.blender-extrude': 'Extrudar',
    'app.blender-edit-mode': 'Alternar modo de edição',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importar mídia',
    'app.resolve-save': 'Salvar projeto',
    'app.resolve-undo': 'Desfazer',
    'app.resolve-redo': 'Refazer',
    'app.resolve-split': 'Dividir clipe',
    'app.resolve-play': 'Reproduzir / Pausar',
    'cat.krita': 'Krita',
    'app.krita-new': 'Novo documento',
    'app.krita-save': 'Salvar',
    'app.krita-brush': 'Pincel à mão livre',
    'app.krita-eraser': 'Borracha',
    'app.krita-fill': 'Preencher',
    'app.krita-mirror': 'Vista espelhada',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Reproduzir / Parar',
    'app.audacity-record': 'Gravar',
    'app.audacity-undo': 'Desfazer',
    'app.audacity-redo': 'Refazer',
    'app.audacity-export': 'Exportar áudio',
    'app.audacity-select-all': 'Selecionar tudo',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Troca rápida',
    'app.discord-search': 'Pesquisar',
    'app.discord-mark-read': 'Marcar tudo como lido',
    'app.discord-settings': 'Configurações do usuário',
    'app.discord-pins': 'Mensagens fixadas',
    'app.discord-mute': 'Alternar mudo',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Novo e-mail',
    'app.outlook-send': 'Enviar',
    'app.outlook-reply': 'Responder',
    'app.outlook-forward': 'Encaminhar',
    'app.outlook-search': 'Pesquisar',
    'app.outlook-calendar': 'Ir para a agenda',
    'search.didyoumean': 'Você quis dizer {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Combinar para baixo',
    'app.gimp-duplicate-layer': 'Duplicar camada',
    'app.gimp-quick-mask': 'Alternar máscara rápida',
    'app.gimp-new-layer': 'Nova camada',
    'app.gimp-zoom-in': 'Ampliar',
    'app.gimp-toggle-guides': 'Mostrar/ocultar guias',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Iniciar / parar transmissão',
    'app.obs-start-record': 'Iniciar / parar gravação',
    'app.obs-studio-mode': 'Modo estúdio',
    'app.obs-mute': 'Alternar mudo',
    'app.obs-fullscreen': 'Projetor em tela cheia',
    'app.obs-screenshot': 'Tirar captura de tela',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Iniciar do começo',
    'app.ppt-from-current': 'Iniciar do slide atual',
    'app.ppt-new-slide': 'Novo slide',
    'app.ppt-duplicate-slide': 'Duplicar slide',
    'app.ppt-group': 'Agrupar',
    'app.ppt-ungroup': 'Desagrupar',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosoma',
    'app.xls-fill-down': 'Preencher para baixo',
    'app.xls-table': 'Inserir tabela',
    'app.xls-goto': 'Ir para célula',
    'app.xls-new-sheet': 'Inserir nova planilha',
    'app.xls-filter': 'Alternar filtro',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Inserir comentário',
    'app.gdocs-footnote': 'Inserir nota de rodapé',
    'app.gdocs-link': 'Inserir link',
    'app.gdocs-wordcount': 'Contagem de palavras',
    'app.gdocs-copy-format': 'Copiar formatação',
    'app.gdocs-paste-format': 'Colar formatação',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formatar como moeda',
    'app.gsheets-percent': 'Formatar como porcentagem',
    'app.gsheets-link': 'Inserir link',
    'app.gsheets-filter': 'Alternar filtro',
    'app.gsheets-explore': 'Explorar',
    'app.gsheets-fill-down': 'Preencher para baixo',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Ferramenta de seleção',
    'app.pr-razor': 'Ferramenta lâmina',
    'app.pr-cut': 'Cortar no playhead',
    'app.pr-sequence': 'Nova sequência',
    'app.pr-match-frame': 'Corresponder quadro',
    'app.pr-render': 'Renderizar do início ao fim',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Nova composição',
    'app.ae-ram-preview': 'Pré-visualização RAM',
    'app.ae-split': 'Dividir camada',
    'app.ae-precompose': 'Pré-compor',
    'app.ae-grid': 'Mostrar/ocultar grade',
    'app.ae-purge': 'Limpar toda a memória',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Localizar ação',
    'app.as-run': 'Executar',
    'app.as-debug': 'Depurar',
    'app.as-generate': 'Gerar código',
    'app.as-reformat': 'Reformatar código',
    'app.as-rename': 'Renomear',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Paleta de comandos',
    'app.sub-goto-anything': 'Ir para qualquer coisa',
    'app.sub-select-occurrence': 'Selecionar próxima ocorrência',
    'app.sub-toggle-sidebar': 'Mostrar/ocultar barra lateral',
    'app.sub-split-panes': 'Dividir painel: 2 colunas',
    'app.sub-find-files': 'Localizar em arquivos',
    'custom-apps.title': 'Aplicativos personalizados',
    'custom-apps.none': 'Ainda não há aplicativos personalizados',
    'custom-apps.name-placeholder': 'Nome do aplicativo (ex. ChatGPT)',
    'custom-apps.add-app': 'Adicionar aplicativo',
    'custom-apps.add-shortcut': 'Adicionar atalho',
    'custom-apps.delete-app': 'Excluir aplicativo',
    'search.everywhere': 'Pesquisar em todas as plataformas de uma vez',
};;

i18n.ru = {
    'linux.no-default': 'Сочетания клавиш по умолчанию нет',
    'setting.notifications': 'Уведомления',
    'notify.label': 'Присылать мне уведомления',
    'notify.state.default': 'Включите переключатель и разрешите уведомления в запросе браузера.',
    'notify.state.granted': 'Включено. Anthkeys может присылать вам уведомления.',
    'notify.state.denied': 'Заблокировано. Разрешите уведомления для этого сайта в настройках браузера.',
    'notify.state.unsupported': 'Этот браузер не может показывать уведомления.',
    'notify.state.off': 'Разрешено, но выключено.',
    'notify.test': 'Отправить тестовое уведомление',
    'notify.checkNow': 'Проверить обновления сейчас',
    'notify.check.upToDate': 'У вас последняя версия.',
    'notify.check.newer': 'Версия v{ver} готова. Откройте Anthkeys, чтобы обновиться.',
    'notify.check.working': 'Проверка…',
    'notify.check.failed': 'Сейчас не удалось проверить. Попробуйте позже.',
    'notify.test.title': 'Тестовое уведомление',
    'notify.test.body': 'Уведомления работают.',
    'notify.rooms': 'Уведомления live-комнат',
    'notify.rooms-note': 'Сообщи мне, когда устройство заходит в комнату или выходит, звонит, почти разряжено или присылает заметку.',
    'notify.room.join.title': 'Устройство подключилось',
    'notify.room.join.body': '{0} подключился к вашей комнате',
    'notify.room.ring.title': 'Звонок',
    'notify.room.ring.body': '{0} ищет вас',
    'notify.room.leave.title': 'Устройство вышло',
    'notify.room.leave.body': '{0} вышел из вашей комнаты',
    'notify.room.batt.title': 'Низкий заряд',
    'notify.room.batt.body': 'У {0} осталось {1}%',
    'notify.room.note.title': 'Заметка в комнате',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Модификатор',
    'title': 'Сочетания клавиш',
    'subtitle': 'Основные сочетания для каждой платформы',
    'cat.editing': 'Правка',
    'cat.navigation': 'Навигация',
    'cat.system': 'Система',
    'cat.browser': 'Браузер',
    'cat.terminal': 'Терминал',
    'cat.desktop': 'Рабочий стол',
    'cat.screenshots': 'Скриншоты',
    'cat.window': 'Окно',
    'cat.power-user': 'Опытный пользователь',
    'cat.advanced': 'Передовой',
    'cat.code-editor': 'Редактор кода',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Действие',
    'th.anthkey': 'Сочетание',
    'action.copy': 'Копировать',
    'action.cut': 'Вырезать',
    'action.paste': 'Вставить',
    'action.select-all': 'Выбрать все',
    'action.undo': 'Отменить',
    'action.redo': 'Повторить',
    'action.save': 'Сохранить',
    'action.find': 'Найти',
    'action.new-tab': 'Новая вкладка',
    'action.close-tab': 'Закрыть вкладку',
    'action.switch-window': 'Переключить окно',
    'action.lock-screen': 'Экран блокировки',
    'action.screenshot': 'Скриншот',
    'action.open-terminal': 'Открыть терминал',
    'action.close-window': 'Закрыть окно',
    'action.show-file-manager': 'Показать файловый менеджер',
    'action.switch-workspace': 'Переключить рабочую область',
    'action.show-desktop': 'Показать рабочий стол',
    'action.app-menu': 'Меню приложения',
    'action.switch-app': 'Переключить приложение',
    'action.spotlight-search': 'Поиск в центре внимания',
    'action.quit-app': 'Выйти из приложения',
    'action.force-quit': 'Принудительное завершение',
    'action.hide-app': 'Скрыть приложение',
    'action.mission-control': 'Управление миссией',
    'action.minimize': 'Свернуть',
    'action.task-view': 'Представление задач',
    'action.file-explorer': 'Проводник файлов',
    'action.settings': 'Настройки',
    'action.minimize-all': 'Свернуть все',
    'action.toggle-floating': 'Переключить плавающее',
    'action.toggle-fullscreen': 'Переключить полноэкранный режим',
    'action.app-launcher': 'Панель запуска приложений',
    'action.open-file-manager': 'Открыть файловый менеджер',
    'action.overview': 'Обзор',
    'action.caps-lock-toggle': 'Переключить Caps Lock',
    'action.open-files': 'Открыть файлы',
    'action.run': 'Бегать',
    'action.open-launcher': 'Открыть лаунчер',
    'action.emoji-picker': 'Выбор эмодзи',
    'action.notifications': 'Уведомления',
    'action.clipboard-history': 'История буфера обмена',
    'action.screenshot-area': 'Область скриншотов',
    'action.character-picker': 'Выбор персонажа',
    'action.screenshot-window': 'Окно снимка экрана',
    'action.dictionary': 'Поиск по словарю',
    'action.downloads': 'Папка загрузок',
    'action.empty-trash': 'Пустой мусор',
    'action.virtual-desktop-new': 'Новый виртуальный рабочий стол',
    'action.virtual-desktop-switch': 'Переключить виртуальный рабочий стол',
    'action.virtual-desktop-close': 'Закрыть виртуальный рабочий стол',
    'action.quick-link-menu': 'Меню быстрой ссылки',
    'action.project-pane': 'Панель проекта',
    'action.show-files': 'Показать файлы',
    'action.switch-user': 'Сменить пользователя',
    'action.record-screen': 'Экран записи',
    'action.status-area': 'Область статуса',
    'action.browser-bookmarks': 'Менеджер закладок',
    'action.browser-history': 'История',
    'action.browser-devtools': 'Инструменты разработчика',
    'action.browser-zoom-in': 'Увеличить масштаб',
    'action.browser-zoom-out': 'Уменьшить масштаб',
    'action.browser-zoom-reset': 'Сброс масштаба',
    'action.browser-fullscreen': 'Полноэкранный',
    'action.browser-downloads': 'Загрузки',
    'action.terminal-new-window': 'Новое окно терминала',
    'action.terminal-clear': 'Очистить терминал',
    'action.terminal-search': 'Поиск терминала',
    'action.terminal-font-zoom': 'Увеличение шрифта терминала',
    'action.text-word-left': 'Слово слева',
    'action.text-word-right': 'Слово правильное',
    'action.text-line-start': 'Начало линии',
    'action.text-line-end': 'Конец строки',
    'action.text-delete-word': 'Удалить слово',
    'action.paste-plain': 'Вставить обычный текст',
    'action.duplicate': 'Дублировать',
    'action.reopen-tab': 'Открыть закрытую вкладку снова',
    'action.next-tab': 'Следующая вкладка',
    'action.prev-tab': 'Предыдущая вкладка',
    'action.browser-incognito': 'Новое окно инкогнито',
    'action.browser-clear-history': 'Очистить недавнюю историю',
    'action.browser-address-bar': 'Адресная строка фокуса',
    'action.editor-quick-open': 'Быстрое открытие',
    'action.editor-command-palette': 'Палитра команд',
    'action.editor-sidebar': 'Переключить боковую панель',
    'action.editor-terminal-toggle': 'Переключить панель терминалов',
    'action.editor-multicursor': 'Мультикурсор',
    'action.editor-line-comment': 'Переключить комментарий к строке',
    'action.editor-format': 'Формат документа',
    'action.dictation': 'Диктант',
    'action.screen-recording': 'Запись экрана',
    'action.widgets': 'Виджеты',
    'action.game-bar': 'Игровая панель',
    'action.browser-new-window': 'Новое окно браузера',
    'action.browser-save-page': 'Сохранить страницу как',
    'btn.advanced': 'Дополнительно',
    'cat.all': 'Все',
    'cat.favorites': 'Избранное',
    'cat.collapse': 'Свернуть все',
    'cat.expand': 'Развернуть все',
    'btn.save': 'Сохранять',
    'msg.saved': 'Настройки сохранены!',
    'msg.copied': 'Скопировано!',
    'search.placeholder': 'Поиск…',
    'search.results': 'Результаты: {n}',
    'search.noresults': 'Ничего не найдено',
    'btn.basic': 'Основные',
    'btn.reset': 'Сбросить',
    'btn.export': 'Экспорт',
    'btn.import': 'Импорт',
    'settings.customization': 'Настроить',
    'settings.general': 'Общие',
    'setting.theme': 'Тема',
    'setting.presets': 'Стиль',
    'setting.accent': 'Акцентный цвет',
    'setting.wallpaper': 'Пользовательские обои',
    'setting.style': 'Стиль дизайна',
    'setting.text-size': 'Размер текста',
    'setting.font': 'Шрифт',
    'setting.language': 'Язык',
    'setting.key-style': 'Стиль привязки клавиш',
    'setting.mod-style': 'Метки модификаторов ОС',
    'setting.blur': 'Размытие фона',
    'setting.compact': 'Компактный режим',
    'setting.animations': 'Анимации',
    'animations.label': 'Уменьшите движение',
    'setting.custom-anthkeys': 'Пользовательские ярлыки',
    'setting.about': 'О приложении',
    'settings.title': 'Настройки',
    'compact.label': 'Компактное отображение',
    'custom.none': 'Пользовательских ярлыков пока нет.',
    'custom.action-placeholder': 'Название действия',
    'custom.anthkey-placeholder': 'Ярлык (например, Ctrl+Shift+Z)',
    'translate.summary': '+ Добавить перевод',
    'theme.light': 'Светлая',
    'theme.dark': 'Тёмная',
    'theme.device': 'Тема устройства',
    'theme.ocean': 'Океан',
    'theme.forest': 'Лес',
    'theme.sunset': 'Закат',
    'theme.lavender': 'Лаванда',
    'theme.midnight': 'Полночь',
    'theme.coral': 'Коралл',
    'theme.mint': 'Мятный',
    'theme.sky': 'Небо',
    'theme.rose': 'Роза',
    'theme.amber': 'Янтарь',
    'theme.slate': 'Шифер',
    'theme.cherry': 'вишня',
    'theme.tundra': 'Тундра',
    'theme.nebula': 'Туманность',
    'theme.sakura': 'Сакура',
    'theme.emerald': 'Изумруд',
    'theme.peach': 'Персик',
    'theme.storm': 'Шторм',
    'theme.desert': 'Пустыня',
    'theme.glade': 'Поляна',
    'theme.aurora': 'Аврора',
    'theme.cocoa': 'Какао',
    'theme.twilight': 'Сумерки',
    'theme.arctic': 'Арктика',
    'theme.meadow': 'Луг',
    'theme.volcano': 'Вулкан',
    'theme.lagoon': 'Лагуна',
    'theme.autumn': 'Осень',
    'theme.blossom': 'Цвести',
    'theme.canyon': 'Каньон',
    'theme.frost': 'Мороз',
    'theme.galaxy': 'Галактика',
    'style.m3': 'Материал 3',
    'style.ios': 'iOS',
    'style.windows': 'Окна',
    'style.linux': 'Линукс',
    'style.android': 'Андроид',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Убунту',
    'distro.gnome': 'ГНОМ',
    'distro.kde': 'KDE Плазма',
    'distro.cosmic': 'КОСМИЧЕСКИЙ',
    'distro.hyprland': 'Хайпрланд',
    'size.small': 'Аа',
    'size.medium': 'Аа',
    'size.large': 'Аа',
    'size.xlarge': 'Аа',
    'size.huge': 'Аа',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Текст',
    'mod.symbol': 'Символы',
    'blur.label': 'Размытие фона наложения',
    'lang.auto': 'Язык устройства',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Выбрать изображение',
    'wallpaper.drop': 'Перетащите изображение сюда',
    'note.equals': '= Команда',
    'note.win': '= Клавиша Windows',
    'note.super': '= Клавиша Windows/Command',
    'note.search': '= Клавиша Пуск',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Приложения',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Разделенный редактор',
    'app.vscode-goto-def': 'Перейти к определению',
    'app.vscode-peek-def': 'Просмотр определения',
    'app.vscode-rename': 'Переименовать символ',
    'app.vscode-goto-line': 'Перейти к линии',
    'app.vscode-goto-symbol': 'Перейти к символу в файле',
    'app.vscode-find-files': 'Найти в файлах',
    'app.vscode-quick-fix': 'Быстрое решение',
    'app.vscode-go-back': 'Возвращаться',
    'app.vscode-zen': 'Режим Дзен',
    'app.vscode-open-recent': 'Открыть последний файл',
    'app.vscode-trigger-suggest': 'Триггерное предложение',
    'app.figma-move': 'Инструмент перемещения',
    'app.figma-rectangle': 'Прямоугольник',
    'app.figma-ellipse': 'Эллипс',
    'app.figma-text': 'Текст',
    'app.figma-frame': 'Рамка',
    'app.figma-zoom-fit': 'Масштабировать по размеру',
    'app.figma-group': 'Группа',
    'app.figma-ungroup': 'Разгруппировать',
    'app.figma-toggle-ui': 'Переключить интерфейс',
    'app.figma-export': 'Экспорт',
    'app.figma-copy-props': 'Копировать свойства',
    'app.figma-paste-props': 'Вставить свойства',
    'app.ps-move': 'Инструмент перемещения',
    'app.ps-marquee': 'Шатер',
    'app.ps-lasso': 'Лассо',
    'app.ps-brush': 'Щетка',
    'app.ps-eraser': 'Ластик',
    'app.ps-zoom': 'Инструмент масштабирования',
    'app.ps-new-layer': 'Новый слой',
    'app.ps-merge-layers': 'Объединить слои',
    'app.ps-transform': 'Свободное преобразование',
    'app.ps-deselect': 'Отменить выбор',
    'app.ps-fill': 'Наполнять',
    'app.ps-levels': 'Уровни',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Новая вкладка',
    'app.terminal-close-tab': 'Закрыть вкладку',
    'app.terminal-next-tab': 'Следующая вкладка',
    'app.terminal-prev-tab': 'Предыдущая вкладка',
    'app.terminal-search': 'Поиск',
    'app.terminal-clear': 'Прозрачный',
    'app.slack-quick-switcher': 'Быстрый переключатель',
    'app.slack-mark-read': 'Отметить все как прочитанное',
    'app.slack-sidebar': 'Переключить боковую панель',
    'app.slack-next-unread': 'Следующее непрочитанное',
    'app.slack-prev-unread': 'Предыдущий непрочитанный',
    'app.slack-thread': 'Открытая тема',
    'app.slack-search': 'Поиск',
    'app.slack-files': 'Просмотр файлов',
    'app.devtools-inspect': 'Осмотреть элемент',
    'app.devtools-console': 'Панель консоли',
    'app.devtools-sources': 'Искать во всех файлах',
    'app.devtools-command': 'Командное меню',
    'app.devtools-device': 'Переключить панель инструментов устройства',
    'app.devtools-drawer': 'Переключить ящик',
    'app.devtools-screenshot': 'Сделать снимок экрана',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Быстрый переключатель',
    'app.obsidian-back': 'Возвращаться',
    'app.obsidian-forward': 'Идти вперед',
    'app.obsidian-search': 'Поиск текущего файла',
    'app.obsidian-command': 'Палитра команд',
    'app.obsidian-graph': 'Открыть представление графика',
    'app.obsidian-new-note': 'Новая заметка',
    'app.obsidian-preview': 'Переключить предварительный просмотр',
    'app.obsidian-pin': 'Примечание по контакту',
    'app.obsidian-tag-pane': 'Открыть панель тегов',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Искать везде',
    'app.jb-goto-file': 'Перейти к файлу',
    'app.jb-recent-files': 'Последние файлы',
    'app.jb-nav-back': 'Перейти назад',
    'app.jb-nav-forward': 'Навигация вперед',
    'app.jb-refactor-rename': 'Переименовать',
    'app.jb-extract-method': 'Метод извлечения',
    'app.jb-format-code': 'Переформатировать код',
    'app.jb-goto-implementation': 'Перейти к реализации',
    'app.jb-find-usage': 'Найдите использование',
    'app.jb-run': 'Бегать',
    'app.jb-debug': 'Отлаживать',
    'ctx.copy': 'Копировать ярлык',
    'ctx.copy-action': 'Копировать действие + ярлык',
    'about.site': 'О сайте',
    'about.site-desc': 'Anthkeys — это справочник сочетаний клавиш для Windows, macOS, Linux, ChromeOS и популярных приложений. Работает офлайн как PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Архивировать',
    'app.gmail-compose': 'Написать сообщение',
    'app.gmail-forward': 'Переслать',
    'app.gmail-inbox': 'Перейти во входящие',
    'app.gmail-mark-read': 'Отметить как прочитанное',
    'app.gmail-reply': 'Ответить',
    'app.gmail-reply-all': 'Ответить всем',
    'app.gmail-search': 'Поиск в почте',
    'app.yt-captions': 'Субтитры вкл/выкл',
    'app.yt-fullscreen': 'Полный экран',
    'app.yt-mute': 'Без звука',
    'app.yt-play-pause': 'Играть / пауза',
    'app.yt-seek-back': 'Назад на 10 секунд',
    'app.yt-seek-fwd': 'Вперёд на 10 секунд',
    'app.yt-vol-down': 'Уменьшить громкость',
    'app.yt-vol-up': 'Увеличить громкость',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Скачать из Gist',
    'cloud.error': 'Ошибка синхронизации',
    'cloud.gist-id': 'ID Gist',
    'cloud.gist-placeholder': 'Вставьте ID Gist или URL',
    'cloud.saved': 'Облачные настройки сохранены!',
    'cloud.title': 'Облачная синхронизация',
    'cloud.token': 'Токен GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Загрузить в Gist',
    'cmp.btn': '⇄ Сравнить',
    'cmp.with': 'с',
    'dict.head': 'Легенда клавиш',
    'dict.key': 'Клавиша',
    'filter.menu': 'Фильтры',
    'help.click-copy': 'Нажмите на сочетание, чтобы скопировать его',
    'help.close': 'Закрыть',
    'help.compare': 'Сравнить сочетания с другой платформой',
    'help.help': 'Показать справку',
    'help.legend': 'Свернуть / развернуть категории',
    'help.search': 'Фокус на поиск',
    'help.settings': 'Открыть настройки',
    'help.platform': 'Сменить платформу',
    'help.theme': 'Светлая или тёмная тема',
    'help.legend-open': 'Открыть легенду клавиш',
    'help.expand': 'Развернуть или свернуть все категории',
    'help.release': 'Что нового',
    'help.navigate': 'Перемещаться по результатам',
    'help.copy': 'Копировать выбранную комбинацию',
    'help.search-escape': 'Очистить поиск и вернуться',
    'help.expand-all-done': 'Все категории развёрнуты',
    'help.collapse-all-done': 'Все категории свёрнуты',
    'help.title': 'Справка',
    'help.whatsnew': 'Открыть «Что нового»',
    'install.cta': 'Установить',
    'install.text': 'Установите Anthkeys для работы офлайн',
    'page.title': 'Сочетания - Anthkeys',
    'quiz.choose': 'Что делает это сочетание?',
    'quiz.close': 'Закрыть',
    'quiz.correct': 'Верно!',
    'quiz.diff.easy': 'Лёгкий',
    'quiz.diff.hard': 'Сложный',
    'quiz.diff.medium': 'Средний',
    'quiz.done': 'Викторина завершена!',
    'quiz.streak': 'Серия',
    'quiz.best': 'Рекорд',
    'quiz.accuracy': 'Точность',
    'quiz.games': 'Игры',
    'quiz.highscore': 'Рекорд: {0}',
    'quiz.next': 'Далее',
    'quiz.no-data': 'Нет доступных сочетаний для викторины',
    'quiz.restart': 'Начать заново',
    'quiz.score': 'Счёт: {0}/{1}',
    'quiz.start': 'Начать викторину',
    'quiz.title': 'Викторина по сочетаниям',
    'quiz.type-action': 'Введите название действия:',
    'quiz.type-shortcut': 'Введите сочетание клавиш:',
    'quiz.wrong': 'Неверно!',
    'setting.tip': 'Совет дня',
    'settings.search': 'Поиск в настройках…',
    'theme.auto': '⏰ Авто (по времени)',
    'tip.label': 'Совет',
    'wallpaper.remove': 'Удалить обои',
    'offline.badge': 'Офлайн',
    'offline.toast': 'Вы офлайн \u2014 Anthkeys работает из кэша.',
    'net.label': 'Соединение',
    'net.online': 'Онлайн',
    'net.wifi': 'Открыть настройки Wi-Fi',
    'net.toast': 'Откройте настройки Wi-Fi устройства, чтобы снова подключиться.',
    'net.android': 'Android не позволяет веб-сайтам открывать системные настройки. Откройте настройки Wi-Fi в приложении Настройки на устройстве.',
    'whatsnew.sub': 'Последние изменения в Anthkeys',
    'whatsnew.title': 'Что нового',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Новая страница',
    'app.notion-quick-find': 'Быстрый поиск',
    'app.notion-toggle-sidebar': 'Показать/скрыть боковую панель',
    'app.notion-bold': 'Полужирный',
    'app.notion-italic': 'Курсив',
    'app.notion-duplicate': 'Дублировать',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Новая задача',
    'app.linear-search': 'Поиск',
    'app.linear-command': 'Меню команд',
    'app.linear-inbox': 'Входящие',
    'app.linear-active': 'Активные задачи',
    'app.linear-projects': 'Проекты',
    'cat.blender': 'Blender',
    'app.blender-add': 'Добавить объект',
    'app.blender-move': 'Переместить',
    'app.blender-rotate': 'Повернуть',
    'app.blender-scale': 'Масштаб',
    'app.blender-extrude': 'Выдавить',
    'app.blender-edit-mode': 'Переключить режим редактирования',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Импорт медиа',
    'app.resolve-save': 'Сохранить проект',
    'app.resolve-undo': 'Отменить',
    'app.resolve-redo': 'Повторить',
    'app.resolve-split': 'Разделить клип',
    'app.resolve-play': 'Воспроизведение / Пауза',
    'cat.krita': 'Krita',
    'app.krita-new': 'Новый документ',
    'app.krita-save': 'Сохранить',
    'app.krita-brush': 'Кисть от руки',
    'app.krita-eraser': 'Ластик',
    'app.krita-fill': 'Заливка',
    'app.krita-mirror': 'Зеркальный вид',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Воспроизведение / Стоп',
    'app.audacity-record': 'Запись',
    'app.audacity-undo': 'Отменить',
    'app.audacity-redo': 'Повторить',
    'app.audacity-export': 'Экспорт аудио',
    'app.audacity-select-all': 'Выделить всё',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Быстрое переключение',
    'app.discord-search': 'Поиск',
    'app.discord-mark-read': 'Отметить всё прочитанным',
    'app.discord-settings': 'Настройки пользователя',
    'app.discord-pins': 'Закреплённые сообщения',
    'app.discord-mute': 'Переключить микрофон',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Новое письмо',
    'app.outlook-send': 'Отправить',
    'app.outlook-reply': 'Ответить',
    'app.outlook-forward': 'Переслать',
    'app.outlook-search': 'Поиск',
    'app.outlook-calendar': 'Перейти в календарь',
    'search.didyoumean': 'Вы имели в виду {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Объединить с нижним',
    'app.gimp-duplicate-layer': 'Дублировать слой',
    'app.gimp-quick-mask': 'Переключить быструю маску',
    'app.gimp-new-layer': 'Новый слой',
    'app.gimp-zoom-in': 'Приблизить',
    'app.gimp-toggle-guides': 'Показать/скрыть направляющие',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Начать / остановить стрим',
    'app.obs-start-record': 'Начать / остановить запись',
    'app.obs-studio-mode': 'Режим студии',
    'app.obs-mute': 'Переключить звук',
    'app.obs-fullscreen': 'Проектор во весь экран',
    'app.obs-screenshot': 'Сделать скриншот',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Начать с начала',
    'app.ppt-from-current': 'Начать с текущего слайда',
    'app.ppt-new-slide': 'Новый слайд',
    'app.ppt-duplicate-slide': 'Дублировать слайд',
    'app.ppt-group': 'Сгруппировать',
    'app.ppt-ungroup': 'Разгруппировать',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Автосумма',
    'app.xls-fill-down': 'Заполнить вниз',
    'app.xls-table': 'Вставить таблицу',
    'app.xls-goto': 'Перейти к ячейке',
    'app.xls-new-sheet': 'Вставить новый лист',
    'app.xls-filter': 'Переключить фильтр',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Вставить комментарий',
    'app.gdocs-footnote': 'Вставить сноску',
    'app.gdocs-link': 'Вставить ссылку',
    'app.gdocs-wordcount': 'Число слов',
    'app.gdocs-copy-format': 'Копировать формат',
    'app.gdocs-paste-format': 'Вставить формат',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Формат валюты',
    'app.gsheets-percent': 'Формат процентов',
    'app.gsheets-link': 'Вставить ссылку',
    'app.gsheets-filter': 'Переключить фильтр',
    'app.gsheets-explore': 'Обзор',
    'app.gsheets-fill-down': 'Заполнить вниз',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Инструмент выделения',
    'app.pr-razor': 'Инструмент бритва',
    'app.pr-cut': 'Разрезать в позиции курсора',
    'app.pr-sequence': 'Новая последовательность',
    'app.pr-match-frame': 'Найти кадр',
    'app.pr-render': 'Рендерить от In до Out',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Новая композиция',
    'app.ae-ram-preview': 'Предпросмотр RAM',
    'app.ae-split': 'Разделить слой',
    'app.ae-precompose': 'Предкомпозиция',
    'app.ae-grid': 'Показать/скрыть сетку',
    'app.ae-purge': 'Очистить всю память',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Найти действие',
    'app.as-run': 'Запустить',
    'app.as-debug': 'Отладить',
    'app.as-generate': 'Сгенерировать код',
    'app.as-reformat': 'Переформатировать код',
    'app.as-rename': 'Переименовать',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Палитра команд',
    'app.sub-goto-anything': 'Перейти к чему угодно',
    'app.sub-select-occurrence': 'Выбрать следующее вхождение',
    'app.sub-toggle-sidebar': 'Показать/скрыть боковую панель',
    'app.sub-split-panes': 'Разделить на 2 колонки',
    'app.sub-find-files': 'Поиск в файлах',
    'custom-apps.title': 'Свои приложения',
    'custom-apps.none': 'Пока нет своих приложений',
    'custom-apps.name-placeholder': 'Название приложения (например, ChatGPT)',
    'custom-apps.add-app': 'Добавить приложение',
    'custom-apps.add-shortcut': 'Добавить сочетание клавиш',
    'custom-apps.delete-app': 'Удалить приложение',
    'search.everywhere': 'Искать сразу по всем платформам',
};;

i18n.sv = {
    'linux.no-default': 'Ingen standardgenväg',
    'setting.notifications': 'Aviseringar',
    'notify.label': 'Skicka aviseringar till mig',
    'notify.state.default': 'Slå på reglaget och tillåt aviseringar i webbläsarens fråga.',
    'notify.state.granted': 'På. Anthkeys kan skicka aviseringar till dig.',
    'notify.state.denied': 'Blockerad. Tillåt aviseringar för den här webbplatsen i webbläsarens inställningar.',
    'notify.state.unsupported': 'Den här webbläsaren kan inte visa aviseringar.',
    'notify.state.off': 'Tillåten, men avstängd.',
    'notify.test': 'Skicka en testavisering',
    'notify.checkNow': 'Sök efter uppdateringar nu',
    'notify.check.upToDate': 'Du har den senaste versionen.',
    'notify.check.newer': 'v{ver} är klar. Öppna Anthkeys för att uppdatera.',
    'notify.check.working': 'Kontrollerar…',
    'notify.check.failed': 'Kunde inte kontrollera just nu. Försök igen senare.',
    'notify.test.title': 'Testavisering',
    'notify.test.body': 'Aviseringar fungerar.',
    'notify.rooms': 'Aviseringar för live-rum',
    'notify.rooms-note': 'Meddela mig när en enhet kommer in i mitt rum eller lämnar det, ringer, har lågt batteri eller skickar mig en anteckning.',
    'notify.room.join.title': 'Enhet ansluten',
    'notify.room.join.body': '{0} anslöt till ditt rum',
    'notify.room.ring.title': 'Ringning',
    'notify.room.ring.body': '{0} söker dig',
    'notify.room.leave.title': 'Enheten lämnade',
    'notify.room.leave.body': '{0} lämnade ditt rum',
    'notify.room.batt.title': 'Lågt batteri',
    'notify.room.batt.body': '{0} har {1} % kvar',
    'notify.room.note.title': 'Anteckning i rummet',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Modifierare',
    'title': 'Kortkommandon',
    'subtitle': 'Vanliga genvägar för varje plattform',
    'cat.editing': 'Redigering',
    'cat.navigation': 'Navigering',
    'cat.system': 'System',
    'cat.browser': 'Webbläsare',
    'cat.terminal': 'Terminal',
    'cat.desktop': 'Skrivbord',
    'cat.screenshots': 'Skärmdumpar',
    'cat.window': 'Fönster',
    'cat.power-user': 'Power User',
    'cat.advanced': 'Avancerat',
    'cat.code-editor': 'Kodredigerare',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Åtgärd',
    'th.anthkey': 'Genväg',
    'action.copy': 'Kopiera',
    'action.cut': 'Klipp',
    'action.paste': 'Klistra in',
    'action.select-all': 'Välj Alla',
    'action.undo': 'Ångra',
    'action.redo': 'Gör om',
    'action.save': 'Spara',
    'action.find': 'Hitta',
    'action.new-tab': 'Ny flik',
    'action.close-tab': 'Stäng flik',
    'action.switch-window': 'Byt fönster',
    'action.lock-screen': 'Låsskärm',
    'action.screenshot': 'Skärmdump',
    'action.open-terminal': 'Öppna Terminal',
    'action.close-window': 'Stäng fönstret',
    'action.show-file-manager': 'Visa filhanteraren',
    'action.switch-workspace': 'Byt arbetsyta',
    'action.show-desktop': 'Visa skrivbordet',
    'action.app-menu': 'Appmeny',
    'action.switch-app': 'Byt app',
    'action.spotlight-search': 'Spotlight-sökning',
    'action.quit-app': 'Avsluta appen',
    'action.force-quit': 'Tvinga avslut',
    'action.hide-app': 'Dölj appen',
    'action.mission-control': 'Uppdragskontroll',
    'action.minimize': 'Minimera',
    'action.task-view': 'Uppgiftsvy',
    'action.file-explorer': 'Filutforskaren',
    'action.settings': 'Inställningar',
    'action.minimize-all': 'Minimera alla',
    'action.toggle-floating': 'Växla Flytande',
    'action.toggle-fullscreen': 'Växla helskärm',
    'action.app-launcher': 'Programstartare',
    'action.open-file-manager': 'Öppna filhanteraren',
    'action.overview': 'Översikt',
    'action.caps-lock-toggle': 'Caps Lock Växla',
    'action.open-files': 'Öppna filer',
    'action.run': 'Kör',
    'action.open-launcher': 'Öppna Launcher',
    'action.emoji-picker': 'Emojiväljare',
    'action.notifications': 'Aviseringar',
    'action.clipboard-history': 'Urklippshistorik',
    'action.screenshot-area': 'Skärmbildsområde',
    'action.character-picker': 'Karaktärsväljare',
    'action.screenshot-window': 'Skärmbildsfönster',
    'action.dictionary': 'Uppslag i ordbok',
    'action.downloads': 'Nedladdningsmapp',
    'action.empty-trash': 'Töm papperskorgen',
    'action.virtual-desktop-new': 'Nytt virtuellt skrivbord',
    'action.virtual-desktop-switch': 'Byt virtuellt skrivbord',
    'action.virtual-desktop-close': 'Stäng Virtual Desktop',
    'action.quick-link-menu': 'Snabblänksmeny',
    'action.project-pane': 'Projektpanel',
    'action.show-files': 'Visa filer',
    'action.switch-user': 'Byt användare',
    'action.record-screen': 'Inspelningsskärm',
    'action.status-area': 'Statusområde',
    'action.browser-bookmarks': 'Bokmärkshanteraren',
    'action.browser-history': 'Historia',
    'action.browser-devtools': 'DevTools',
    'action.browser-zoom-in': 'Zooma in',
    'action.browser-zoom-out': 'Zooma ut',
    'action.browser-zoom-reset': 'Zoomåterställning',
    'action.browser-fullscreen': 'Helskärm',
    'action.browser-downloads': 'Nedladdningar',
    'action.terminal-new-window': 'Nytt terminalfönster',
    'action.terminal-clear': 'Rensa terminal',
    'action.terminal-search': 'Terminalsökning',
    'action.terminal-font-zoom': 'Terminal teckensnittszoom',
    'action.text-word-left': 'Ordet vänster',
    'action.text-word-right': 'Ord rätt',
    'action.text-line-start': 'Linjestart',
    'action.text-line-end': 'Linjeslut',
    'action.text-delete-word': 'Ta bort Word',
    'action.paste-plain': 'Klistra in vanlig text',
    'action.duplicate': 'Duplicera',
    'action.reopen-tab': 'Öppna stängd flik igen',
    'action.next-tab': 'Nästa flik',
    'action.prev-tab': 'Föregående flik',
    'action.browser-incognito': 'Nytt inkognitofönster',
    'action.browser-clear-history': 'Rensa senaste historik',
    'action.browser-address-bar': 'Fokusadressfält',
    'action.editor-quick-open': 'Snabböppning',
    'action.editor-command-palette': 'Kommandopalett',
    'action.editor-sidebar': 'Växla sidofält',
    'action.editor-terminal-toggle': 'Växla terminalpanelen',
    'action.editor-multicursor': 'Multi-markör',
    'action.editor-line-comment': 'Växla linjekommentar',
    'action.editor-format': 'Formatera dokument',
    'action.dictation': 'Diktering',
    'action.screen-recording': 'Skärminspelning',
    'action.widgets': 'Widgets',
    'action.game-bar': 'Game Bar',
    'action.browser-new-window': 'Nytt webbläsarfönster',
    'action.browser-save-page': 'Spara sida som',
    'btn.advanced': 'Avancerade genvägar',
    'cat.all': 'Alla',
    'cat.favorites': 'Favoriter',
    'cat.collapse': 'Komprimera alla',
    'cat.expand': 'Utöka alla',
    'btn.save': 'Spara inställningar',
    'msg.saved': 'Inställningarna har sparats!',
    'msg.copied': 'Kopierade!',
    'search.placeholder': 'Sökåtgärder…',
    'search.results': 'Resultat: {n}',
    'search.noresults': 'Inga resultat',
    'btn.basic': 'Grundläggande genvägar',
    'btn.reset': 'Återställ alla inställningar',
    'btn.export': 'Exportera inställningar',
    'btn.import': 'Importera inställningar',
    'settings.customization': 'Anpassa',
    'settings.general': 'Allmänt',
    'setting.theme': 'Tema',
    'setting.presets': 'Stil',
    'setting.accent': 'Accentfärg',
    'setting.wallpaper': 'Anpassad tapet',
    'setting.style': 'Design stil',
    'setting.text-size': 'Textstorlek',
    'setting.font': 'Teckensnitt',
    'setting.language': 'Språk',
    'setting.key-style': 'Nyckelbindningsstil',
    'setting.mod-style': 'OS-modifieringsetiketter',
    'setting.blur': 'Bakgrundsoskärpa',
    'setting.compact': 'Kompakt läge',
    'setting.animations': 'Animationer',
    'animations.label': 'Minska rörelse',
    'setting.custom-anthkeys': 'Anpassade genvägar',
    'setting.about': 'Om',
    'compact.label': 'Kompakt display',
    'settings.title': 'Inställningar',
    'custom.none': 'Inga anpassade genvägar ännu',
    'custom.action-placeholder': 'Åtgärdsnamn',
    'custom.anthkey-placeholder': 'Genväg (t.ex. Ctrl+Skift+Z)',
    'translate.summary': '+ Bidra med en översättning',
    'theme.light': 'Ljus',
    'theme.dark': 'Mörkt',
    'theme.device': 'Enhetstema',
    'theme.ocean': 'Hav',
    'theme.forest': 'Skog',
    'theme.sunset': 'Solnedgång',
    'theme.lavender': 'Lavendel',
    'theme.midnight': 'Midnatt',
    'theme.coral': 'Korall',
    'theme.mint': 'Mynta',
    'theme.sky': 'Sky',
    'theme.rose': 'Ros',
    'theme.amber': 'Bärnsten',
    'theme.slate': 'Skiffer',
    'theme.cherry': 'Körsbär',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Nebulosa',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Smaragd',
    'theme.peach': 'Persika',
    'theme.storm': 'Storm',
    'theme.desert': 'Öken',
    'theme.glade': 'Glänta',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Skymning',
    'theme.arctic': 'Arktis',
    'theme.meadow': 'Äng',
    'theme.volcano': 'Vulkan',
    'theme.lagoon': 'Lagun',
    'theme.autumn': 'Höst',
    'theme.blossom': 'Blomma',
    'theme.canyon': 'Kanjon',
    'theme.frost': 'Glasera',
    'theme.galaxy': 'Galaxy',
    'style.m3': 'Material 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE Plasma',
    'distro.cosmic': 'KOSMISK',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Text',
    'mod.symbol': 'Symboler',
    'blur.label': 'Oskärpa överläggsbakgrund',
    'lang.auto': 'Enhetens språk',
    'lang.note': 'Alla översättningar är inte fullständiga — saknad text faller tillbaka på engelska. ',
    'wallpaper.choose': 'För att lägga till eller förbättra en översättning, se nedan.',
    'wallpaper.drop': 'Välj bild',
    'note.equals': 'Släpp en bild här',
    'note.win': '= Windows-tangent',
    'note.super': '= Windows/Command-tangent',
    'note.search': '= Startknapp',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Appar',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Split Editor',
    'app.vscode-goto-def': 'Gå till definition',
    'app.vscode-peek-def': 'Peek Definition',
    'app.vscode-rename': 'Byt namn på symbol',
    'app.vscode-goto-line': 'Gå till Line',
    'app.vscode-goto-symbol': 'Gå till Symbol i fil',
    'app.vscode-find-files': 'Hitta i Filer',
    'app.vscode-quick-fix': 'Snabbfix',
    'app.vscode-go-back': 'Gå tillbaka',
    'app.vscode-zen': 'Zen-läge',
    'app.vscode-open-recent': 'Öppna Senaste fil',
    'app.vscode-trigger-suggest': 'Triggerförslag',
    'app.figma-move': 'Flytta verktyg',
    'app.figma-rectangle': 'Rektangel',
    'app.figma-ellipse': 'Ellips',
    'app.figma-text': 'Text',
    'app.figma-frame': 'Ram',
    'app.figma-zoom-fit': 'Zooma för att passa',
    'app.figma-group': 'Grupp',
    'app.figma-ungroup': 'Dela upp gruppen',
    'app.figma-toggle-ui': 'Växla UI',
    'app.figma-export': 'Exportera',
    'app.figma-copy-props': 'Kopiera egenskaper',
    'app.figma-paste-props': 'Klistra in egenskaper',
    'app.ps-move': 'Flytta verktyg',
    'app.ps-marquee': 'Tält',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Borsta',
    'app.ps-eraser': 'Suddgummi',
    'app.ps-zoom': 'Zoomverktyg',
    'app.ps-new-layer': 'Nytt lager',
    'app.ps-merge-layers': 'Slå samman lager',
    'app.ps-transform': 'Gratis transformation',
    'app.ps-deselect': 'Avmarkera',
    'app.ps-fill': 'Fyll',
    'app.ps-levels': 'Nivåer',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Ny flik',
    'app.terminal-close-tab': 'Stäng flik',
    'app.terminal-next-tab': 'Nästa flik',
    'app.terminal-prev-tab': 'Föregående flik',
    'app.terminal-search': 'Sök',
    'app.terminal-clear': 'Rensa',
    'app.slack-quick-switcher': 'Snabbväxling',
    'app.slack-mark-read': 'Markera allt som läst',
    'app.slack-sidebar': 'Växla sidofält',
    'app.slack-next-unread': 'Nästa olästa',
    'app.slack-prev-unread': 'Föregående Oläst',
    'app.slack-thread': 'Öppna tråden',
    'app.slack-search': 'Sök',
    'app.slack-files': 'Bläddra bland filer',
    'app.devtools-inspect': 'Inspektera element',
    'app.devtools-console': 'Konsolpanel',
    'app.devtools-sources': 'Sök alla filer',
    'app.devtools-command': 'Kommandomeny',
    'app.devtools-device': 'Växla enhetsverktygsfält',
    'app.devtools-drawer': 'Växla låda',
    'app.devtools-screenshot': 'Ta skärmdump',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Snabbväxling',
    'app.obsidian-back': 'Gå tillbaka',
    'app.obsidian-forward': 'Gå framåt',
    'app.obsidian-search': 'Sök efter aktuell fil',
    'app.obsidian-command': 'Kommandopalett',
    'app.obsidian-graph': 'Öppna grafvyn',
    'app.obsidian-new-note': 'Ny anteckning',
    'app.obsidian-preview': 'Växla förhandsvisning',
    'app.obsidian-pin': 'Pin Note',
    'app.obsidian-tag-pane': 'Öppna Taggpanelen',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Sök överallt',
    'app.jb-goto-file': 'Gå till Arkiv',
    'app.jb-recent-files': 'Senaste filer',
    'app.jb-nav-back': 'Navigera tillbaka',
    'app.jb-nav-forward': 'Navigera framåt',
    'app.jb-refactor-rename': 'Byt namn',
    'app.jb-extract-method': 'Extrahera metod',
    'app.jb-format-code': 'Formatera om koden',
    'app.jb-goto-implementation': 'Gå till Implementering',
    'app.jb-find-usage': 'Hitta användningsområden',
    'app.jb-run': 'Kör',
    'app.jb-debug': 'Felsök',
    'ctx.copy': 'Kopiera genväg',
    'ctx.copy-action': 'Kopiera åtgärd + genväg',
    'about.site': 'Om webbplatsen',
    'about.site-desc': 'Anthkeys är en sökbar referens för kortkommandon för Windows, macOS, Linux, ChromeOS och populära appar. Den fungerar offline som en PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Arkivera',
    'app.gmail-compose': 'Nytt meddelande',
    'app.gmail-forward': 'Vidarebefordra',
    'app.gmail-inbox': 'Gå till inkorgen',
    'app.gmail-mark-read': 'Markera som läst',
    'app.gmail-reply': 'Svara',
    'app.gmail-reply-all': 'Svara alla',
    'app.gmail-search': 'Sök i e-post',
    'app.yt-captions': 'Undertexter på/av',
    'app.yt-fullscreen': 'Helskärm',
    'app.yt-mute': 'Ljud av',
    'app.yt-play-pause': 'Spela upp / pausa',
    'app.yt-seek-back': 'Tillbaka 10 sekunder',
    'app.yt-seek-fwd': 'Framåt 10 sekunder',
    'app.yt-vol-down': 'Sänk volymen',
    'app.yt-vol-up': 'Höj volymen',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Ladda ner från Gist',
    'cloud.error': 'Synkroniseringsfel',
    'cloud.gist-id': 'Gist-ID',
    'cloud.gist-placeholder': 'Klistra in Gist-ID eller URL',
    'cloud.saved': 'Molninställningar sparade!',
    'cloud.title': 'Molnsynkronisering',
    'cloud.token': 'GitHub-token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Ladda upp till Gist',
    'cmp.btn': '⇄ Jämför',
    'cmp.with': 'med',
    'dict.head': 'Tangentförklaring',
    'dict.key': 'Tangent',
    'filter.menu': 'Filter',
    'help.click-copy': 'Klicka på en genväg för att kopiera den',
    'help.close': 'Stäng',
    'help.compare': 'Jämför genvägar med en annan plattform',
    'help.help': 'Visa den här hjälpen',
    'help.legend': 'Fäll ihop / expandera kategorier',
    'help.search': 'Fokusera sökning',
    'help.settings': 'Öppna inställningar',
    'help.platform': 'Byt plattform',
    'help.theme': 'Ljust eller mörkt läge',
    'help.legend-open': 'Öppna tangentlegend',
    'help.expand': 'Fäll ut eller fäll ihop alla kategorier',
    'help.release': 'Se vad som är nytt',
    'help.navigate': 'Bläddra bland resultaten',
    'help.copy': 'Kopiera den markerade genvägen',
    'help.search-escape': 'Rensa sökningen och gå tillbaka',
    'help.expand-all-done': 'Alla kategorier utfällda',
    'help.collapse-all-done': 'Alla kategorier infällda',
    'help.title': 'Hjälp',
    'help.whatsnew': 'Öppna Nyheter',
    'install.cta': 'Installera',
    'install.text': 'Installera Anthkeys för offlineanvändning',
    'page.title': 'Genvägar - Anthkeys',
    'quiz.choose': 'Vad gör den här genvägen?',
    'quiz.close': 'Stäng',
    'quiz.correct': 'Rätt!',
    'quiz.diff.easy': 'Lätt',
    'quiz.diff.hard': 'Svår',
    'quiz.diff.medium': 'Medel',
    'quiz.done': 'Quiz klar!',
    'quiz.streak': 'Rad',
    'quiz.best': 'Rekord',
    'quiz.accuracy': 'Noggrannhet',
    'quiz.games': 'Spel',
    'quiz.highscore': 'Rekord: {0}',
    'quiz.next': 'Nästa',
    'quiz.no-data': 'Inga genvägar tillgängliga för quiz',
    'quiz.restart': 'Börja om',
    'quiz.score': 'Poäng: {0}/{1}',
    'quiz.start': 'Starta quiz',
    'quiz.title': 'Genvägsquiz',
    'quiz.type-action': 'Skriv namnet på åtgärden:',
    'quiz.type-shortcut': 'Skriv genvägen:',
    'quiz.wrong': 'Fel!',
    'setting.tip': 'Dagligt tips',
    'settings.search': 'Sök i inställningar…',
    'theme.auto': '⏰ Automatiskt (tid)',
    'tip.label': 'Tips',
    'wallpaper.remove': 'Ta bort bakgrundsbild',
    'offline.badge': 'Offline',
    'offline.toast': 'Du är offline \u2014 Anthkeys fungerar från cachen.',
    'net.label': 'Anslutning',
    'net.online': 'Online',
    'net.wifi': 'Öppna Wi-Fi-inställningar',
    'net.toast': 'Öppna enhetens Wi-Fi-inställningar för att återansluta.',
    'net.android': 'Android tillåter inte webbplatser att öppna systeminställningarna. Öppna Wi-Fi-inställningarna i enhetens Inställningar-app.',
    'whatsnew.sub': 'Senaste ändringarna i Anthkeys',
    'whatsnew.title': 'Nyheter',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Ny sida',
    'app.notion-quick-find': 'Snabbsök',
    'app.notion-toggle-sidebar': 'Visa/dölj sidopanel',
    'app.notion-bold': 'Fet',
    'app.notion-italic': 'Kursiv',
    'app.notion-duplicate': 'Duplicera',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Nytt ärende',
    'app.linear-search': 'Sök',
    'app.linear-command': 'Kommandomeny',
    'app.linear-inbox': 'Inkorg',
    'app.linear-active': 'Aktiva ärenden',
    'app.linear-projects': 'Projekt',
    'cat.blender': 'Blender',
    'app.blender-add': 'Lägg till objekt',
    'app.blender-move': 'Flytta',
    'app.blender-rotate': 'Rotera',
    'app.blender-scale': 'Skala',
    'app.blender-extrude': 'Extrudera',
    'app.blender-edit-mode': 'Växla redigeringsläge',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Importera media',
    'app.resolve-save': 'Spara projekt',
    'app.resolve-undo': 'Ångra',
    'app.resolve-redo': 'Gör om',
    'app.resolve-split': 'Dela klipp',
    'app.resolve-play': 'Spela / Pausa',
    'cat.krita': 'Krita',
    'app.krita-new': 'Nytt dokument',
    'app.krita-save': 'Spara',
    'app.krita-brush': 'Frihandspensel',
    'app.krita-eraser': 'Suddgummi',
    'app.krita-fill': 'Fyll',
    'app.krita-mirror': 'Spegelvy',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Spela / Stoppa',
    'app.audacity-record': 'Spela in',
    'app.audacity-undo': 'Ångra',
    'app.audacity-redo': 'Gör om',
    'app.audacity-export': 'Exportera ljud',
    'app.audacity-select-all': 'Markera allt',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Snabbväxlare',
    'app.discord-search': 'Sök',
    'app.discord-mark-read': 'Markera allt som läst',
    'app.discord-settings': 'Användarinställningar',
    'app.discord-pins': 'Fästa meddelanden',
    'app.discord-mute': 'Växla tyst',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Nytt e-postmeddelande',
    'app.outlook-send': 'Skicka',
    'app.outlook-reply': 'Svara',
    'app.outlook-forward': 'Vidarebefordra',
    'app.outlook-search': 'Sök',
    'app.outlook-calendar': 'Gå till kalender',
    'search.didyoumean': 'Menade du {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Slå ihop nedåt',
    'app.gimp-duplicate-layer': 'Duplicera lager',
    'app.gimp-quick-mask': 'Växla snabbmask',
    'app.gimp-new-layer': 'Nytt lager',
    'app.gimp-zoom-in': 'Zooma in',
    'app.gimp-toggle-guides': 'Visa/dölj stödlinjer',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Starta / stoppa strömning',
    'app.obs-start-record': 'Starta / stoppa inspelning',
    'app.obs-studio-mode': 'Studioläge',
    'app.obs-mute': 'Växla tyst',
    'app.obs-fullscreen': 'Fullskärmsprojektor',
    'app.obs-screenshot': 'Ta skärmbild',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Starta från början',
    'app.ppt-from-current': 'Starta från aktuell bild',
    'app.ppt-new-slide': 'Ny bild',
    'app.ppt-duplicate-slide': 'Duplicera bild',
    'app.ppt-group': 'Gruppera',
    'app.ppt-ungroup': 'Avgruppera',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Autosumma',
    'app.xls-fill-down': 'Fyll nedåt',
    'app.xls-table': 'Infoga tabell',
    'app.xls-goto': 'Gå till cell',
    'app.xls-new-sheet': 'Infoga nytt blad',
    'app.xls-filter': 'Växla filter',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Infoga kommentar',
    'app.gdocs-footnote': 'Infoga fotnot',
    'app.gdocs-link': 'Infoga länk',
    'app.gdocs-wordcount': 'Ordantal',
    'app.gdocs-copy-format': 'Kopiera formatering',
    'app.gdocs-paste-format': 'Klistra in formatering',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Formatera som valuta',
    'app.gsheets-percent': 'Formatera som procent',
    'app.gsheets-link': 'Infoga länk',
    'app.gsheets-filter': 'Växla filter',
    'app.gsheets-explore': 'Utforska',
    'app.gsheets-fill-down': 'Fyll nedåt',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Markeringsverktyg',
    'app.pr-razor': 'Rakbladverktyg',
    'app.pr-cut': 'Klipp vid uppspelningshuvudet',
    'app.pr-sequence': 'Ny sekvens',
    'app.pr-match-frame': 'Matcha bildruta',
    'app.pr-render': 'Rendera från in till ut',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Ny komposition',
    'app.ae-ram-preview': 'RAM-förhandsvisning',
    'app.ae-split': 'Dela lager',
    'app.ae-precompose': 'Förkomponera',
    'app.ae-grid': 'Visa/dölj rutnät',
    'app.ae-purge': 'Rensa allt minne',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Hitta åtgärd',
    'app.as-run': 'Kör',
    'app.as-debug': 'Felsöka',
    'app.as-generate': 'Generera kod',
    'app.as-reformat': 'Omformatera kod',
    'app.as-rename': 'Byt namn',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Kommandopalett',
    'app.sub-goto-anything': 'Gå till vad som helst',
    'app.sub-select-occurrence': 'Markera nästa förekomst',
    'app.sub-toggle-sidebar': 'Visa/dölj sidopanel',
    'app.sub-split-panes': 'Dela: 2 kolumner',
    'app.sub-find-files': 'Sök i filer',
    'custom-apps.title': 'Anpassade appar',
    'custom-apps.none': 'Inga anpassade appar ännu',
    'custom-apps.name-placeholder': 'Appnamn (t.ex. ChatGPT)',
    'custom-apps.add-app': 'Lägg till app',
    'custom-apps.add-shortcut': 'Lägg till genväg',
    'custom-apps.delete-app': 'Ta bort app',
    'search.everywhere': 'Sök på alla plattformar samtidigt',
};;

i18n.tr = {
    'linux.no-default': 'Varsayılan kısayol yok',
    'setting.notifications': 'Bildirimler',
    'notify.label': 'Bana bildirim gönder',
    'notify.state.default': 'Anahtarı aç ve tarayıcı isteminde bildirimlere izin ver.',
    'notify.state.granted': 'Açık. Anthkeys sana bildirim gönderebilir.',
    'notify.state.denied': 'Engellendi. Tarayıcı ayarlarından bu site için bildirimlere izin ver.',
    'notify.state.unsupported': 'Bu tarayıcı bildirim gösteremez.',
    'notify.state.off': 'İzin verildi, ancak kapalı.',
    'notify.test': 'Test bildirimi gönder',
    'notify.checkNow': 'Şimdi güncellemeleri denetle',
    'notify.check.upToDate': 'En son sürümü kullanıyorsunuz.',
    'notify.check.newer': 'v{ver} hazır. Güncellemek için Anthkeys\'i açın.',
    'notify.check.working': 'Denetleniyor…',
    'notify.check.failed': 'Şu anda denetlenemedi. Daha sonra tekrar deneyin.',
    'notify.test.title': 'Test bildirimi',
    'notify.test.body': 'Bildirimler çalışıyor.',
    'notify.rooms': 'Canlı oda uyarıları',
    'notify.rooms-note': 'Bana haber ver: bir cihaz odama katıldığında veya ayrıldığında, çaldığında, pili düşük olduğunda ya da bana bir not gönderdiğinde.',
    'notify.room.join.title': 'Cihaz katıldı',
    'notify.room.join.body': '{0} odanıza katıldı',
    'notify.room.ring.title': 'Çalıyor',
    'notify.room.ring.body': '{0} sizi arıyor',
    'notify.room.leave.title': 'Cihaz ayrıldı',
    'notify.room.leave.body': '{0} odanızdan ayrıldı',
    'notify.room.batt.title': 'Pil düşük',
    'notify.room.batt.body': '{0} cihazının pili %{1}',
    'notify.room.note.title': 'Oda notu',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Değiştirici',
    'title': 'Kısayollar',
    'subtitle': 'Her platform için ortak kısayollar',
    'cat.editing': 'Düzenleme',
    'cat.navigation': 'Gezinme',
    'cat.system': 'Sistem',
    'cat.browser': 'Tarayıcı',
    'cat.terminal': 'terminal',
    'cat.desktop': 'Masaüstü',
    'cat.screenshots': 'Ekran görüntüleri',
    'cat.window': 'Pencere',
    'cat.power-user': 'Uzman Kullanıcı',
    'cat.advanced': 'Gelişmiş',
    'cat.code-editor': 'Kod Düzenleyici',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'İşlem',
    'th.anthkey': 'Kısayol',
    'action.copy': 'Kopyala',
    'action.cut': 'Kes',
    'action.paste': 'Yapıştır',
    'action.select-all': 'Tümünü Seç',
    'action.undo': 'Geri al',
    'action.redo': 'Yinele',
    'action.save': 'Kaydet',
    'action.find': 'Bul',
    'action.new-tab': 'Yeni sekme',
    'action.close-tab': 'Sekmeyi kapat',
    'action.switch-window': 'Pencereyi Değiştir',
    'action.lock-screen': 'Kilit Ekranı',
    'action.screenshot': 'Ekran görüntüsü',
    'action.open-terminal': 'Terminali Aç',
    'action.close-window': 'Pencereyi Kapat',
    'action.show-file-manager': 'Dosya Yöneticisini Göster',
    'action.switch-workspace': 'Çalışma Alanını Değiştir',
    'action.show-desktop': 'Masaüstünü Göster',
    'action.app-menu': 'Uygulama Menüsü',
    'action.switch-app': 'Uygulamayı Değiştir',
    'action.spotlight-search': 'Spotlight Araması',
    'action.quit-app': 'Uygulamadan Çık',
    'action.force-quit': 'Çıkmaya Zorla',
    'action.hide-app': 'Uygulamayı Gizle',
    'action.mission-control': 'Görev Kontrolü',
    'action.minimize': 'Küçült',
    'action.task-view': 'Görev Görünümü',
    'action.file-explorer': 'Dosya Gezgini',
    'action.settings': 'Ayarlar',
    'action.minimize-all': 'Tümünü Küçült',
    'action.toggle-floating': 'Kayan noktayı aç/kapat',
    'action.toggle-fullscreen': 'Tam Ekrana Geçiş Yap',
    'action.app-launcher': 'Uygulama Başlatıcı',
    'action.open-file-manager': 'Dosya Yöneticisini Aç',
    'action.overview': 'Genel Bakış',
    'action.caps-lock-toggle': 'Büyük Harf Kilidi Geçişi',
    'action.open-files': 'Dosyaları Aç',
    'action.run': 'Koşmak',
    'action.open-launcher': 'Başlatıcıyı Aç',
    'action.emoji-picker': 'Emoji Seçici',
    'action.notifications': 'Bildirimler',
    'action.clipboard-history': 'Pano Geçmişi',
    'action.screenshot-area': 'Ekran Görüntüsü Alanı',
    'action.character-picker': 'Karakter Seçici',
    'action.screenshot-window': 'Ekran Görüntüsü Penceresi',
    'action.dictionary': 'Sözlük Arama',
    'action.downloads': 'İndirilenler Klasörü',
    'action.empty-trash': 'Çöp Kutusunu Boşalt',
    'action.virtual-desktop-new': 'Yeni Sanal Masaüstü',
    'action.virtual-desktop-switch': 'Sanal Masaüstünü Değiştir',
    'action.virtual-desktop-close': 'Sanal Masaüstünü Kapat',
    'action.quick-link-menu': 'Hızlı Bağlantı Menüsü',
    'action.project-pane': 'Proje Bölmesi',
    'action.show-files': 'Dosyaları Göster',
    'action.switch-user': 'Kullanıcıyı Değiştir',
    'action.record-screen': 'Kayıt Ekranı',
    'action.status-area': 'Durum Alanı',
    'action.browser-bookmarks': 'Yer İmleri Yöneticisi',
    'action.browser-history': 'Tarih',
    'action.browser-devtools': 'Geliştirici Araçları',
    'action.browser-zoom-in': 'Yakınlaştır',
    'action.browser-zoom-out': 'Uzaklaştır',
    'action.browser-zoom-reset': 'Yakınlaştırmayı Sıfırla',
    'action.browser-fullscreen': 'Tam ekran',
    'action.browser-downloads': 'İndirilenler',
    'action.terminal-new-window': 'Yeni Terminal Penceresi',
    'action.terminal-clear': 'Terminali Temizle',
    'action.terminal-search': 'Terminal Arama',
    'action.terminal-font-zoom': 'Terminal Yazı Tipi Yakınlaştırma',
    'action.text-word-left': 'Kelime Sol',
    'action.text-word-right': 'Kelime Sağ',
    'action.text-line-start': 'Hat Başlangıcı',
    'action.text-line-end': 'Hat Sonu',
    'action.text-delete-word': 'Kelimeyi Sil',
    'action.paste-plain': 'Düz Metin Yapıştır',
    'action.duplicate': 'Kopyalamak',
    'action.reopen-tab': 'Kapatılan Sekmeyi Yeniden Aç',
    'action.next-tab': 'Sonraki Sekme',
    'action.prev-tab': 'Önceki Sekme',
    'action.browser-incognito': 'Yeni Gizli Pencere',
    'action.browser-clear-history': 'Yakın Geçmişi Temizle',
    'action.browser-address-bar': 'Odak Adres Çubuğu',
    'action.editor-quick-open': 'Hızlı Aç',
    'action.editor-command-palette': 'Komut Paleti',
    'action.editor-sidebar': 'Kenar Çubuğunu Değiştir',
    'action.editor-terminal-toggle': 'Terminal Panelini Değiştir',
    'action.editor-multicursor': 'Çoklu İmleç',
    'action.editor-line-comment': 'Satır Yorumunu Değiştir',
    'action.editor-format': 'Belgeyi Biçimlendir',
    'action.dictation': 'Dikte',
    'action.screen-recording': 'Ekran Kaydı',
    'action.widgets': 'Widget\'lar',
    'action.game-bar': 'Oyun Çubuğu',
    'action.browser-new-window': 'Yeni Tarayıcı Penceresi',
    'action.browser-save-page': 'Sayfayı Farklı Kaydet',
    'btn.advanced': 'Gelişmiş kısayollar',
    'cat.all': 'Tüm',
    'cat.favorites': 'Favoriler',
    'cat.collapse': 'Tümünü daralt',
    'cat.expand': 'Tümünü genişlet',
    'btn.save': 'Kaydetmek',
    'msg.saved': 'Ayarlar kaydedildi!',
    'msg.copied': 'Kopyalandı!',
    'search.placeholder': 'Ara…',
    'search.results': 'Sonuçlar: {n}',
    'search.noresults': 'Sonuç yok',
    'btn.basic': 'Temel kısayollar',
    'btn.reset': 'Ayarları sıfırla',
    'btn.export': 'İhracat',
    'btn.import': 'İçe aktarmak',
    'settings.customization': 'Özelleştirmek',
    'settings.general': 'Genel',
    'setting.theme': 'Tema',
    'setting.presets': 'Stil',
    'setting.accent': 'Vurgu rengi',
    'setting.wallpaper': 'Özel duvar kağıdı',
    'setting.style': 'Tasarım stili',
    'setting.text-size': 'Metin boyutu',
    'setting.font': 'Yazı tipi',
    'setting.language': 'Dil',
    'setting.key-style': 'Anahtar bağlama stili',
    'setting.mod-style': 'İşletim sistemi değiştirici etiketleri',
    'setting.blur': 'Arka plan bulanıklığı',
    'setting.compact': 'Kompakt mod',
    'setting.animations': 'Animasyonlar',
    'animations.label': 'Hareketi azalt',
    'setting.custom-anthkeys': 'Özel kısayollar',
    'setting.about': 'Hakkında',
    'compact.label': 'Kompakt görünüm',
    'custom.none': 'Henüz özel kısayol yok',
    'settings.title': 'Ayarlar',
    'custom.action-placeholder': 'İşlem adı',
    'custom.anthkey-placeholder': 'Kısayol (örn. Ctrl+Shift+Z)',
    'translate.summary': '+ Bir çeviriye katkıda bulunun',
    'theme.light': 'Açık',
    'theme.dark': 'Koyu',
    'theme.device': 'Cihaz teması',
    'theme.ocean': 'Okyanus',
    'theme.forest': 'Orman',
    'theme.sunset': 'Gün batımı',
    'theme.lavender': 'Lavanta',
    'theme.midnight': 'Gece yarısı',
    'theme.coral': 'Mercan',
    'theme.mint': 'Nane',
    'theme.sky': 'Gökyüzü',
    'theme.rose': 'Gül',
    'theme.amber': 'kehribar',
    'theme.slate': 'Arduvaz',
    'theme.cherry': 'Kiraz',
    'theme.tundra': 'Tundra',
    'theme.nebula': 'Bulutsusu',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'Zümrüt',
    'theme.peach': 'Şeftali',
    'theme.storm': 'Fırtına',
    'theme.desert': 'Çöl',
    'theme.glade': 'açık alan',
    'theme.aurora': 'Aurora',
    'theme.cocoa': 'Kakao',
    'theme.twilight': 'Alacakaranlık',
    'theme.arctic': 'Arktik',
    'theme.meadow': 'Çayır',
    'theme.volcano': 'Volkan',
    'theme.lagoon': 'Lagün',
    'theme.autumn': 'Sonbahar',
    'theme.blossom': 'Çiçeği',
    'theme.canyon': 'Kanyon',
    'theme.frost': 'Don',
    'theme.galaxy': 'Gökada',
    'style.m3': 'Malzeme 3',
    'style.ios': 'iOS',
    'style.windows': 'Windows',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'ubuntu',
    'distro.gnome': 'GNOME',
    'distro.kde': 'KDE Plazma',
    'distro.cosmic': 'KOZMİK',
    'distro.hyprland': 'Hiprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Metin',
    'mod.symbol': 'Semboller',
    'blur.label': 'Kaplama arka planını bulanıklaştır',
    'lang.auto': 'Cihaz dili',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Resim seç',
    'wallpaper.drop': 'Buraya bir resim bırakın',
    'note.equals': '= Komut',
    'note.win': '= Windows tuşu',
    'note.super': '= Windows/Command tuşu',
    'note.search': '= Başlatıcı tuşu',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Uygulamalar',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Bölünmüş Düzenleyici',
    'app.vscode-goto-def': 'Tanıma Git',
    'app.vscode-peek-def': 'Peek Tanımı',
    'app.vscode-rename': 'Sembolü Yeniden Adlandır',
    'app.vscode-goto-line': 'Hatta Git',
    'app.vscode-goto-symbol': 'Dosyadaki Sembole Git',
    'app.vscode-find-files': 'Dosyalarda Bul',
    'app.vscode-quick-fix': 'Hızlı Düzeltme',
    'app.vscode-go-back': 'Geri gitmek',
    'app.vscode-zen': 'Zen Modu',
    'app.vscode-open-recent': 'Son Dosyayı Aç',
    'app.vscode-trigger-suggest': 'Tetikleyici Öneri',
    'app.figma-move': 'Taşıma Aracı',
    'app.figma-rectangle': 'Dikdörtgen',
    'app.figma-ellipse': 'Elips',
    'app.figma-text': 'Metin',
    'app.figma-frame': 'Çerçeve',
    'app.figma-zoom-fit': 'Sığdırmak İçin Yakınlaştır',
    'app.figma-group': 'Grup',
    'app.figma-ungroup': 'Grubu çöz',
    'app.figma-toggle-ui': 'Kullanıcı arayüzünü değiştir',
    'app.figma-export': 'İhracat',
    'app.figma-copy-props': 'Özellikleri Kopyala',
    'app.figma-paste-props': 'Özellikleri Yapıştır',
    'app.ps-move': 'Taşıma Aracı',
    'app.ps-marquee': 'Seçim Çerçevesi',
    'app.ps-lasso': 'Kement',
    'app.ps-brush': 'Fırçalamak',
    'app.ps-eraser': 'Silgi',
    'app.ps-zoom': 'Yakınlaştırma Aracı',
    'app.ps-new-layer': 'Yeni Katman',
    'app.ps-merge-layers': 'Katmanları Birleştir',
    'app.ps-transform': 'Serbest Dönüşüm',
    'app.ps-deselect': 'Seçimi kaldır',
    'app.ps-fill': 'Doldurmak',
    'app.ps-levels': 'Seviyeler',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Yeni Sekme',
    'app.terminal-close-tab': 'Sekmeyi Kapat',
    'app.terminal-next-tab': 'Sonraki Sekme',
    'app.terminal-prev-tab': 'Önceki Sekme',
    'app.terminal-search': 'Aramak',
    'app.terminal-clear': 'Temizlemek',
    'app.slack-quick-switcher': 'Hızlı Değiştirici',
    'app.slack-mark-read': 'Tümünü Okundu Olarak İşaretle',
    'app.slack-sidebar': 'Kenar Çubuğunu Değiştir',
    'app.slack-next-unread': 'Sonraki Okunmamış',
    'app.slack-prev-unread': 'Önceki Okunmamış',
    'app.slack-thread': 'Konuyu Aç',
    'app.slack-search': 'Aramak',
    'app.slack-files': 'Dosyalara Göz Atın',
    'app.devtools-inspect': 'Elemanı İncele',
    'app.devtools-console': 'Konsol Paneli',
    'app.devtools-sources': 'Tüm Dosyaları Ara',
    'app.devtools-command': 'Komut Menüsü',
    'app.devtools-device': 'Cihaz Araç Çubuğunu Değiştir',
    'app.devtools-drawer': 'Çekmeceyi Değiştir',
    'app.devtools-screenshot': 'Ekran Görüntüsü Yakala',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Hızlı Değiştirici',
    'app.obsidian-back': 'Geri gitmek',
    'app.obsidian-forward': 'İleri Git',
    'app.obsidian-search': 'Geçerli Dosyayı Ara',
    'app.obsidian-command': 'Komut Paleti',
    'app.obsidian-graph': 'Grafik Görünümünü Aç',
    'app.obsidian-new-note': 'Yeni Not',
    'app.obsidian-preview': 'Önizlemeyi Değiştir',
    'app.obsidian-pin': 'Pin Notu',
    'app.obsidian-tag-pane': 'Etiket Bölmesini Aç',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Her Yerde Ara',
    'app.jb-goto-file': 'Dosyaya Git',
    'app.jb-recent-files': 'Son Dosyalar',
    'app.jb-nav-back': 'Geri Git',
    'app.jb-nav-forward': 'İleriye Git',
    'app.jb-refactor-rename': 'Yeniden isimlendirmek',
    'app.jb-extract-method': 'Çıkarma Yöntemi',
    'app.jb-format-code': 'Kodu Yeniden Biçimlendir',
    'app.jb-goto-implementation': 'Uygulamaya Git',
    'app.jb-find-usage': 'Kullanımları Bul',
    'app.jb-run': 'Koşmak',
    'app.jb-debug': 'Hata ayıklama',
    'ctx.copy': 'Kısayolu kopyala',
    'ctx.copy-action': 'Eylem + kısayolu kopyala'
,
    'about.site': 'Site hakkında',
    'about.site-desc': 'Anthkeys, Windows, macOS, Linux, ChromeOS ve popüler uygulamalar için aranabilir bir klavye kısayolu referansıdır. PWA olarak çevrimdışı çalışır.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Arşivle',
    'app.gmail-compose': 'Yeni Mesaj',
    'app.gmail-forward': 'İlet',
    'app.gmail-inbox': 'Gelen Kutusu\'na git',
    'app.gmail-mark-read': 'Okundu olarak işaretle',
    'app.gmail-reply': 'Yanıtla',
    'app.gmail-reply-all': 'Tümünü yanıtla',
    'app.gmail-search': 'Postaları Ara',
    'app.yt-captions': 'Altyazıları Aç/Kapat',
    'app.yt-fullscreen': 'Tam ekran',
    'app.yt-mute': 'Sesi kapat',
    'app.yt-play-pause': 'Oynat / Duraklat',
    'app.yt-seek-back': '10 saniye geri',
    'app.yt-seek-fwd': '10 saniye ileri',
    'app.yt-vol-down': 'Sesi azalt',
    'app.yt-vol-up': 'Sesi artır',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Gist\'ten indir',
    'cloud.error': 'Senkronizasyon hatası',
    'cloud.gist-id': 'Gist Kimliği',
    'cloud.gist-placeholder': 'Gist Kimliği veya URL yapıştırın',
    'cloud.saved': 'Bulut ayarları kaydedildi!',
    'cloud.title': 'Bulut Senkronizasyonu',
    'cloud.token': 'GitHub Token',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Gist\'e yükle',
    'cmp.btn': '⇄ Karşılaştır',
    'cmp.with': 'şununla:',
    'dict.head': 'Tuş Açıklaması',
    'dict.key': 'Tuş',
    'filter.menu': 'Filtreler',
    'help.click-copy': 'Kopyalamak için bir kısayola tıklayın',
    'help.close': 'Kapat',
    'help.compare': 'Kısayolları başka bir platformla karşılaştır',
    'help.help': 'Bu yardımı göster',
    'help.legend': 'Kategorileri daralt / genişlet',
    'help.search': 'Aramaya odaklan',
    'help.settings': 'Ayarları aç',
    'help.platform': 'Platform değiştir',
    'help.theme': 'Açık veya koyu mod',
    'help.legend-open': 'Tuş açıklamalarını aç',
    'help.expand': 'Tüm kategorileri genişlet veya daralt',
    'help.release': 'Yenilikleri gör',
    'help.navigate': 'Sonuçlar arasında gezin',
    'help.copy': 'Seçili kısayolu kopyala',
    'help.search-escape': 'Aramayı temizle ve geri dön',
    'help.expand-all-done': 'Tüm kategoriler genişletildi',
    'help.collapse-all-done': 'Tüm kategoriler daraltıldı',
    'help.title': 'Yardım',
    'help.whatsnew': 'Yenilikler\'i aç',
    'install.cta': 'Kur',
    'install.text': 'Çevrimdışı erişim için Anthkeys\'i kurun',
    'page.title': 'Kısayollar - Anthkeys',
    'quiz.choose': 'Bu kısayol ne yapar?',
    'quiz.close': 'Kapat',
    'quiz.correct': 'Doğru!',
    'quiz.diff.easy': 'Kolay',
    'quiz.diff.hard': 'Zor',
    'quiz.diff.medium': 'Orta',
    'quiz.done': 'Test Tamamlandı!',
    'quiz.streak': 'Seri',
    'quiz.best': 'Rekor',
    'quiz.accuracy': 'Doğruluk',
    'quiz.games': 'Oyunlar',
    'quiz.highscore': 'Rekor: {0}',
    'quiz.next': 'İleri',
    'quiz.no-data': 'Test için kullanılabilir kısayol yok',
    'quiz.restart': 'Yeniden başlat',
    'quiz.score': 'Puan: {0}/{1}',
    'quiz.start': 'Testi Başlat',
    'quiz.title': 'Kısayol Testi',
    'quiz.type-action': 'Eylemin adını yazın:',
    'quiz.type-shortcut': 'Kısayolu yazın:',
    'quiz.wrong': 'Yanlış!',
    'setting.tip': 'Günlük ipucu',
    'settings.search': 'Ayarlarda ara…',
    'theme.auto': '⏰ Otomatik (saat)',
    'tip.label': 'İpucu',
    'wallpaper.remove': 'Duvar kağıdını kaldır',
    'offline.badge': 'Çevrimdışı',
    'offline.toast': 'Çevrimdışısınız \u2014 Anthkeys önbellekten çalışır.',
    'net.label': 'Bağlantı',
    'net.online': 'Çevrimiçi',
    'net.wifi': 'Wi-Fi ayarlarını aç',
    'net.toast': 'Yeniden bağlanmak için cihazınızın Wi-Fi ayarlarını açın.',
    'net.android': 'Android, web sitelerinin sistem ayarlarını açmasına izin vermez. Cihazınızın Ayarlar uygulamasından Wi-Fi ayarlarını açın.',
    'whatsnew.sub': 'Anthkeys\'teki son değişiklikler',
    'whatsnew.title': 'Yenilikler',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Yeni sayfa',
    'app.notion-quick-find': 'Hızlı bul',
    'app.notion-toggle-sidebar': 'Kenar çubuğunu aç/kapat',
    'app.notion-bold': 'Kalın',
    'app.notion-italic': 'İtalik',
    'app.notion-duplicate': 'Çoğalt',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Yeni konu',
    'app.linear-search': 'Ara',
    'app.linear-command': 'Komut menüsü',
    'app.linear-inbox': 'Gelen kutusu',
    'app.linear-active': 'Etkin konular',
    'app.linear-projects': 'Projeler',
    'cat.blender': 'Blender',
    'app.blender-add': 'Nesne ekle',
    'app.blender-move': 'Taşı',
    'app.blender-rotate': 'Döndür',
    'app.blender-scale': 'Ölçekle',
    'app.blender-extrude': 'Ekstrüzyon',
    'app.blender-edit-mode': 'Düzenleme modunu aç/kapat',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Medya içe aktar',
    'app.resolve-save': 'Projeyi kaydet',
    'app.resolve-undo': 'Geri al',
    'app.resolve-redo': 'Yinele',
    'app.resolve-split': 'Klibi böl',
    'app.resolve-play': 'Oynat / Duraklat',
    'cat.krita': 'Krita',
    'app.krita-new': 'Yeni belge',
    'app.krita-save': 'Kaydet',
    'app.krita-brush': 'Serbest fırça',
    'app.krita-eraser': 'Silgi',
    'app.krita-fill': 'Doldur',
    'app.krita-mirror': 'Ayna görünümü',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Çal / Durdur',
    'app.audacity-record': 'Kaydet',
    'app.audacity-undo': 'Geri al',
    'app.audacity-redo': 'Yinele',
    'app.audacity-export': 'Sesi dışa aktar',
    'app.audacity-select-all': 'Tümünü seç',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Hızlı geçiş',
    'app.discord-search': 'Ara',
    'app.discord-mark-read': 'Tümünü okundu işaretle',
    'app.discord-settings': 'Kullanıcı ayarları',
    'app.discord-pins': 'Sabitlenmiş mesajlar',
    'app.discord-mute': 'Sesi aç/kapat',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Yeni e-posta',
    'app.outlook-send': 'Gönder',
    'app.outlook-reply': 'Yanıtla',
    'app.outlook-forward': 'İlet',
    'app.outlook-search': 'Ara',
    'app.outlook-calendar': 'Takvime git',
    'search.didyoumean': '{0} mi demek istediniz?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Aşağı birleştir',
    'app.gimp-duplicate-layer': 'Katmanı çoğalt',
    'app.gimp-quick-mask': 'Hızlı maskeyi aç/kapat',
    'app.gimp-new-layer': 'Yeni katman',
    'app.gimp-zoom-in': 'Yakınlaştır',
    'app.gimp-toggle-guides': 'Kılavuzları aç/kapat',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Yayını başlat / durdur',
    'app.obs-start-record': 'Kaydı başlat / durdur',
    'app.obs-studio-mode': 'Stüdyo modu',
    'app.obs-mute': 'Sesi aç/kapat',
    'app.obs-fullscreen': 'Tam ekran projektörü',
    'app.obs-screenshot': 'Ekran görüntüsü al',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Baştan başlat',
    'app.ppt-from-current': 'Geçerli slayttan başlat',
    'app.ppt-new-slide': 'Yeni slayt',
    'app.ppt-duplicate-slide': 'Slaytı çoğalt',
    'app.ppt-group': 'Grupla',
    'app.ppt-ungroup': 'Grubu çöz',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Otomatik toplam',
    'app.xls-fill-down': 'Aşağı doldur',
    'app.xls-table': 'Tablo ekle',
    'app.xls-goto': 'Hücreye git',
    'app.xls-new-sheet': 'Yeni sayfa ekle',
    'app.xls-filter': 'Filtreyi aç/kapat',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Yorum ekle',
    'app.gdocs-footnote': 'Dipnot ekle',
    'app.gdocs-link': 'Bağlantı ekle',
    'app.gdocs-wordcount': 'Kelime sayısı',
    'app.gdocs-copy-format': 'Biçimi kopyala',
    'app.gdocs-paste-format': 'Biçimi yapıştır',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Para birimi olarak biçimlendir',
    'app.gsheets-percent': 'Yüzde olarak biçimlendir',
    'app.gsheets-link': 'Bağlantı ekle',
    'app.gsheets-filter': 'Filtreyi aç/kapat',
    'app.gsheets-explore': 'Keşfet',
    'app.gsheets-fill-down': 'Aşağı doldur',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Seçim aracı',
    'app.pr-razor': 'Jilet aracı',
    'app.pr-cut': 'Oynatma kafasında kes',
    'app.pr-sequence': 'Yeni dizi',
    'app.pr-match-frame': 'Kareyi eşleştir',
    'app.pr-render': 'Girişten çıkışa işle',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Yeni kompozisyon',
    'app.ae-ram-preview': 'RAM önizleme',
    'app.ae-split': 'Katmanı böl',
    'app.ae-precompose': 'Ön kompozisyon',
    'app.ae-grid': 'Izgarayı aç/kapat',
    'app.ae-purge': 'Tüm belleği temizle',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Eylem bul',
    'app.as-run': 'Çalıştır',
    'app.as-debug': 'Hata ayıkla',
    'app.as-generate': 'Kod üret',
    'app.as-reformat': 'Kodu yeniden biçimlendir',
    'app.as-rename': 'Yeniden adlandır',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Komut paleti',
    'app.sub-goto-anything': 'Her şeye git',
    'app.sub-select-occurrence': 'Sonraki oluşumu seç',
    'app.sub-toggle-sidebar': 'Kenar çubuğunu aç/kapat',
    'app.sub-split-panes': 'Bölme: 2 sütun',
    'app.sub-find-files': 'Dosyalarda ara',
    'custom-apps.title': 'Özel uygulamalar',
    'custom-apps.none': 'Henüz özel uygulama yok',
    'custom-apps.name-placeholder': 'Uygulama adı (örn. ChatGPT)',
    'custom-apps.add-app': 'Uygulama ekle',
    'custom-apps.add-shortcut': 'Kısayol ekle',
    'custom-apps.delete-app': 'Uygulamayı sil',
    'search.everywhere': 'Tüm platformlarda aynı anda ara',
};

i18n.vi = {
    'linux.no-default': 'Không có phím tốt mặc định',
    'setting.notifications': 'Thông báo',
    'notify.label': 'Gửi cho tôi thông báo',
    'notify.state.default': 'Bật công tắc và cho phép thông báo trong lời nhắc của trình duyệt.',
    'notify.state.granted': 'Đang bật. Anthkeys có thể gửi thông báo cho bạn.',
    'notify.state.denied': 'Đã chặn. Hãy cho phép thông báo cho trang này trong cài đặt trình duyệt.',
    'notify.state.unsupported': 'Trình duyệt này không thể hiển thị thông báo.',
    'notify.state.off': 'Đã cho phép, nhưng đang tắt.',
    'notify.test': 'Gửi thông báo thử',
    'notify.checkNow': 'Kiểm tra cập nhật ngay',
    'notify.check.upToDate': 'Bạn đang dùng bản mới nhất.',
    'notify.check.newer': 'v{ver} đã sẵn sàng. Hãy mở Anthkeys để cập nhật.',
    'notify.check.working': 'Đang kiểm tra…',
    'notify.check.failed': 'Không kiểm tra được lúc này. Hãy thử lại sau.',
    'notify.test.title': 'Thông báo thử',
    'notify.test.body': 'Thông báo đang hoạt động.',
    'notify.rooms': 'Thông báo phòng trực tiếp',
    'notify.rooms-note': 'Báo tôi khi một thiết bị tham gia phòng hoặc rời đi, gọi cho tôi, sắp hết pin hoặc gửi cho tôi một ghi chú.',
    'notify.room.join.title': 'Thiết bị đã tham gia',
    'notify.room.join.body': '{0} đã tham gia phòng của bạn',
    'notify.room.ring.title': 'Chuông gọi',
    'notify.room.ring.body': '{0} đang tìm bạn',
    'notify.room.leave.title': 'Thiết bị đã rời',
    'notify.room.leave.body': '{0} đã rời phòng của bạn',
    'notify.room.batt.title': 'Pin yếu',
    'notify.room.batt.body': '{0} còn {1}%',
    'notify.room.note.title': 'Ghi chú trong phòng',
    'notify.room.note.body': '{0}: {1}',
    'mod.label': 'Phím bổ trợ',
    'title': 'Lối tắt',
    'subtitle': 'Phím tắt phổ biến cho mọi nền tảng',
    'cat.editing': 'Chỉnh sửa',
    'cat.navigation': 'Điều hướng',
    'cat.system': 'Hệ thống',
    'cat.browser': 'Trình duyệt',
    'cat.terminal': 'Phần cuối',
    'cat.desktop': 'Máy tính để bàn',
    'cat.screenshots': 'Ảnh chụp màn hình',
    'cat.window': 'Cửa sổ',
    'cat.power-user': 'Người dùng quyền lực',
    'cat.advanced': 'Trình độ cao',
    'cat.code-editor': 'Trình chỉnh sửa mã',
    'tab.linux': 'Linux',
    'tab.macos': 'macOS',
    'tab.windows': 'Windows',
    'tab.chromeos': 'ChromeOS',
    'th.action': 'Thao tác',
    'th.anthkey': 'Phím tắt',
    'action.copy': 'Sao chép',
    'action.cut': 'Cắt',
    'action.paste': 'Dán',
    'action.select-all': 'Chọn tất cả',
    'action.undo': 'Hoàn tác',
    'action.redo': 'Làm lại',
    'action.save': 'Lưu',
    'action.find': 'Tìm',
    'action.new-tab': 'Tab mới',
    'action.close-tab': 'Đóng tab',
    'action.switch-window': 'Chuyển đổi cửa sổ',
    'action.lock-screen': 'Màn hình khóa',
    'action.screenshot': 'Ảnh chụp màn hình',
    'action.open-terminal': 'Mở thiết bị đầu cuối',
    'action.close-window': 'Đóng cửa sổ',
    'action.show-file-manager': 'Hiển thị Trình quản lý tệp',
    'action.switch-workspace': 'Chuyển đổi không gian làm việc',
    'action.show-desktop': 'Hiển thị máy tính để bàn',
    'action.app-menu': 'Trình đơn ứng dụng',
    'action.switch-app': 'Chuyển đổi ứng dụng',
    'action.spotlight-search': 'Tìm kiếm tiêu điểm',
    'action.quit-app': 'Thoát ứng dụng',
    'action.force-quit': 'Buộc thoát',
    'action.hide-app': 'Ẩn ứng dụng',
    'action.mission-control': 'Kiểm soát nhiệm vụ',
    'action.minimize': 'Giảm thiểu',
    'action.task-view': 'Chế độ xem tác vụ',
    'action.file-explorer': 'Trình khám phá tệp',
    'action.settings': 'Cài đặt',
    'action.minimize-all': 'Giảm thiểu tất cả',
    'action.toggle-floating': 'Chuyển đổi nổi',
    'action.toggle-fullscreen': 'Chuyển đổi toàn màn hình',
    'action.app-launcher': 'Trình khởi chạy ứng dụng',
    'action.open-file-manager': 'Mở Trình quản lý tệp',
    'action.overview': 'Tổng quan',
    'action.caps-lock-toggle': 'Chuyển đổi Caps Lock',
    'action.open-files': 'Mở tệp',
    'action.run': 'Chạy',
    'action.open-launcher': 'Mở Trình khởi chạy',
    'action.emoji-picker': 'Bộ chọn biểu tượng cảm xúc',
    'action.notifications': 'Thông báo',
    'action.clipboard-history': 'Lịch sử bảng nhớ tạm',
    'action.screenshot-area': 'Khu vực ảnh chụp màn hình',
    'action.character-picker': 'Bộ chọn nhân vật',
    'action.screenshot-window': 'Cửa sổ chụp màn hình',
    'action.dictionary': 'Tra cứu từ điển',
    'action.downloads': 'Thư mục tải xuống',
    'action.empty-trash': 'Dọn sạch thùng rác',
    'action.virtual-desktop-new': 'Máy tính để bàn ảo mới',
    'action.virtual-desktop-switch': 'Chuyển đổi màn hình ảo',
    'action.virtual-desktop-close': 'Đóng màn hình ảo',
    'action.quick-link-menu': 'Menu liên kết nhanh',
    'action.project-pane': 'Ngăn dự án',
    'action.show-files': 'Hiển thị tệp',
    'action.switch-user': 'Chuyển đổi người dùng',
    'action.record-screen': 'Ghi lại màn hình',
    'action.status-area': 'Khu vực trạng thái',
    'action.browser-bookmarks': 'Trình quản lý dấu trang',
    'action.browser-history': 'Lịch sử',
    'action.browser-devtools': 'Công cụ dành cho nhà phát triển',
    'action.browser-zoom-in': 'Phóng to',
    'action.browser-zoom-out': 'Thu nhỏ',
    'action.browser-zoom-reset': 'Đặt lại thu phóng',
    'action.browser-fullscreen': 'Toàn màn hình',
    'action.browser-downloads': 'Tải xuống',
    'action.terminal-new-window': 'Cửa sổ thiết bị đầu cuối mới',
    'action.terminal-clear': 'Xóa thiết bị đầu cuối',
    'action.terminal-search': 'Tìm kiếm thiết bị đầu cuối',
    'action.terminal-font-zoom': 'Thu phóng phông chữ đầu cuối',
    'action.text-word-left': 'Từ trái',
    'action.text-word-right': 'Lời Đúng',
    'action.text-line-start': 'Bắt đầu dòng',
    'action.text-line-end': 'Cuối dòng',
    'action.text-delete-word': 'Xóa từ',
    'action.paste-plain': 'Dán văn bản thuần túy',
    'action.duplicate': 'Nhân bản',
    'action.reopen-tab': 'Mở lại tab đã đóng',
    'action.next-tab': 'Tab tiếp theo',
    'action.prev-tab': 'Tab trước',
    'action.browser-incognito': 'Cửa sổ ẩn danh mới',
    'action.browser-clear-history': 'Xóa lịch sử gần đây',
    'action.browser-address-bar': 'Thanh địa chỉ tiêu điểm',
    'action.editor-quick-open': 'Mở nhanh',
    'action.editor-command-palette': 'Bảng lệnh',
    'action.editor-sidebar': 'Chuyển đổi thanh bên',
    'action.editor-terminal-toggle': 'Chuyển đổi bảng điều khiển thiết bị đầu cuối',
    'action.editor-multicursor': 'Đa con trỏ',
    'action.editor-line-comment': 'Chuyển đổi dòng bình luận',
    'action.editor-format': 'Định dạng tài liệu',
    'action.dictation': 'chính tả',
    'action.screen-recording': 'Ghi màn hình',
    'action.widgets': 'Widget',
    'action.game-bar': 'Thanh trò chơi',
    'action.browser-new-window': 'Cửa sổ trình duyệt mới',
    'action.browser-save-page': 'Lưu trang dưới dạng',
    'btn.advanced': 'Phím tắt nâng cao',
    'cat.all': 'Tất cả',
    'cat.favorites': 'Yêu thích',
    'cat.collapse': 'Thu gọn tất cả',
    'cat.expand': 'Mở rộng tất cả',
    'btn.save': 'Cứu',
    'msg.saved': 'Đã lưu cài đặt!',
    'msg.copied': 'Đã sao chép!',
    'search.placeholder': 'Tìm kiếm…',
    'search.results': 'Kết quả: {n}',
    'search.noresults': 'Không có kết quả',
    'btn.basic': 'Phím tắt cơ bản',
    'btn.reset': 'Đặt lại',
    'btn.export': 'Xuất khẩu',
    'btn.import': 'Nhập khẩu',
    'settings.customization': 'Tùy chỉnh',
    'settings.general': 'Chung',
    'setting.theme': 'Giao diện',
    'setting.presets': 'Phong cách',
    'setting.accent': 'Màu nhấn',
    'setting.wallpaper': 'Hình nền tùy chỉnh',
    'setting.style': 'Phong cách thiết kế',
    'setting.text-size': 'Kích thước văn bản',
    'setting.font': 'Phông chữ',
    'setting.language': 'Ngôn ngữ',
    'setting.key-style': 'Kiểu ràng buộc chính',
    'setting.mod-style': 'Nhãn sửa đổi hệ điều hành',
    'setting.blur': 'Làm mờ nền',
    'setting.compact': 'Chế độ gọn',
    'setting.animations': 'Hoạt hình',
    'animations.label': 'Giảm chuyển động',
    'setting.custom-anthkeys': 'Phím tắt tùy chỉnh',
    'setting.about': 'Giới thiệu',
    'compact.label': 'Hiển thị gọn',
    'custom.none': 'Chưa có phím tắt tùy chỉnh nào',
    'custom.action-placeholder': 'Tên hành động',
    'settings.title': 'Cài đặt',
    'custom.anthkey-placeholder': 'Phím tắt (ví dụ: Ctrl+Shift+Z)',
    'translate.summary': '+ Đóng góp một bản dịch',
    'theme.light': 'Sáng',
    'theme.dark': 'Tối',
    'theme.device': 'Chủ đề thiết bị',
    'theme.ocean': 'Đại dương',
    'theme.forest': 'Rừng',
    'theme.sunset': 'Hoàng hôn',
    'theme.lavender': 'hoa oải hương',
    'theme.midnight': 'Nửa đêm',
    'theme.coral': 'San hô',
    'theme.mint': 'bạc hà',
    'theme.sky': 'Bầu trời',
    'theme.rose': 'Hoa hồng',
    'theme.amber': 'Hổ phách',
    'theme.slate': 'Đá phiến',
    'theme.cherry': 'anh đào',
    'theme.tundra': 'lãnh nguyên',
    'theme.nebula': 'Tinh vân',
    'theme.sakura': 'Sakura',
    'theme.emerald': 'ngọc lục bảo',
    'theme.peach': 'Quả đào',
    'theme.storm': 'Bão',
    'theme.desert': 'Sa mạc',
    'theme.glade': 'Trảng',
    'theme.aurora': 'cực quang',
    'theme.cocoa': 'ca cao',
    'theme.twilight': 'Chạng vạng',
    'theme.arctic': 'Bắc Cực',
    'theme.meadow': 'đồng cỏ',
    'theme.volcano': 'núi lửa',
    'theme.lagoon': 'đầm phá',
    'theme.autumn': 'Mùa thu',
    'theme.blossom': 'Hoa',
    'theme.canyon': 'Hẻm núi',
    'theme.frost': 'sương giá',
    'theme.galaxy': 'thiên hà',
    'style.m3': 'Chất liệu 3',
    'style.ios': 'iOS',
    'style.windows': 'cửa sổ',
    'style.linux': 'Linux',
    'style.android': 'Android',
    'style.macos': 'macOS',
    'style.chromeos': 'ChromeOS',
    'style.ubuntu': 'Ubuntu',
    'distro.gnome': 'Gnome',
    'distro.kde': 'Huyết tương KDE',
    'distro.cosmic': 'vũ trụ',
    'distro.hyprland': 'Hyprland',
    'size.small': 'Aa',
    'size.medium': 'Aa',
    'size.large': 'Aa',
    'size.xlarge': 'Aa',
    'size.huge': 'Aa',
    'font.google-sans': 'Google Sans',
    'font.inter': 'Inter',
    'font.roboto': 'Roboto',
    'font.open-sans': 'Open Sans',    'font.nunito': 'Nunito',
    'font.lato': 'Lato',
    'font.montserrat': 'Montserrat',
    'font.work-sans': 'Work Sans',
    'font.rubik': 'Rubik',
    'font.poppins': 'Poppins',
    'font.source-sans': 'Source Sans 3',
    'font.ibm-plex': 'IBM Plex Sans',
    'font.fira-sans': 'Fira Sans',
    'font.jetbrains': 'JetBrains Mono',
    'mod.text': 'Chữ',
    'mod.symbol': 'Biểu tượng',
    'blur.label': 'Làm mờ nền lớp phủ',
    'lang.auto': 'Ngôn ngữ thiết bị',
    'lang.note': 'Not all translations are complete — missing text falls back to English. To add or improve a translation, see below.',
    'wallpaper.choose': 'Chọn hình ảnh',
    'wallpaper.drop': 'Thả một hình ảnh ở đây',
    'note.equals': '= Lệnh',
    'note.win': '= Phím Windows',
    'note.super': '= Phím Windows/Command',
    'note.search': '= Phím khởi chạy',
    'dict.toggle': '⌨ Key Legend',
    'tab.apps': 'Ứng dụng',
    'cat.vscode': 'VS Code',
    'cat.figma': 'Figma',
    'cat.photoshop': 'Photoshop',
    'app.vscode-split': 'Trình chỉnh sửa tách',
    'app.vscode-goto-def': 'Đi tới Định nghĩa',
    'app.vscode-peek-def': 'Định nghĩa Peek',
    'app.vscode-rename': 'Đổi tên biểu tượng',
    'app.vscode-goto-line': 'Đi đến dòng',
    'app.vscode-goto-symbol': 'Đi đến biểu tượng trong tập tin',
    'app.vscode-find-files': 'Tìm trong Tệp',
    'app.vscode-quick-fix': 'Sửa nhanh',
    'app.vscode-go-back': 'Quay lại',
    'app.vscode-zen': 'Chế độ Zen',
    'app.vscode-open-recent': 'Mở tệp gần đây',
    'app.vscode-trigger-suggest': 'Đề xuất kích hoạt',
    'app.figma-move': 'Công cụ di chuyển',
    'app.figma-rectangle': 'Hình chữ nhật',
    'app.figma-ellipse': 'hình elip',
    'app.figma-text': 'Chữ',
    'app.figma-frame': 'Khung',
    'app.figma-zoom-fit': 'Thu phóng cho phù hợp',
    'app.figma-group': 'Nhóm',
    'app.figma-ungroup': 'Tách nhóm',
    'app.figma-toggle-ui': 'Chuyển đổi giao diện người dùng',
    'app.figma-export': 'Xuất khẩu',
    'app.figma-copy-props': 'Sao chép thuộc tính',
    'app.figma-paste-props': 'Dán thuộc tính',
    'app.ps-move': 'Công cụ di chuyển',
    'app.ps-marquee': 'vùng chọn',
    'app.ps-lasso': 'Lasso',
    'app.ps-brush': 'Chải',
    'app.ps-eraser': 'Cục tẩy',
    'app.ps-zoom': 'Công cụ thu phóng',
    'app.ps-new-layer': 'Lớp mới',
    'app.ps-merge-layers': 'Hợp nhất các lớp',
    'app.ps-transform': 'Chuyển đổi miễn phí',
    'app.ps-deselect': 'Bỏ chọn',
    'app.ps-fill': 'Đổ đầy',
    'app.ps-levels': 'Cấp độ',
    'cat.terminal-app': 'Terminal',
    'cat.slack': 'Slack',
    'cat.devtools': 'Chrome DevTools',
    'app.terminal-new-tab': 'Tab mới',
    'app.terminal-close-tab': 'Đóng tab',
    'app.terminal-next-tab': 'Tab tiếp theo',
    'app.terminal-prev-tab': 'Tab trước',
    'app.terminal-search': 'Tìm kiếm',
    'app.terminal-clear': 'Thông thoáng',
    'app.slack-quick-switcher': 'Bộ chuyển đổi nhanh',
    'app.slack-mark-read': 'Đánh dấu tất cả đã đọc',
    'app.slack-sidebar': 'Chuyển đổi thanh bên',
    'app.slack-next-unread': 'Chưa đọc tiếp theo',
    'app.slack-prev-unread': 'Trước Chưa đọc',
    'app.slack-thread': 'Mở chủ đề',
    'app.slack-search': 'Tìm kiếm',
    'app.slack-files': 'Duyệt tập tin',
    'app.devtools-inspect': 'Kiểm tra phần tử',
    'app.devtools-console': 'Bảng điều khiển',
    'app.devtools-sources': 'Tìm kiếm tất cả các tập tin',
    'app.devtools-command': 'Menu lệnh',
    'app.devtools-device': 'Chuyển đổi thanh công cụ thiết bị',
    'app.devtools-drawer': 'Chuyển đổi ngăn kéo',
    'app.devtools-screenshot': 'Chụp ảnh màn hình',
    'cat.obsidian': 'Obsidian',
    'app.obsidian-quick-switcher': 'Bộ chuyển đổi nhanh',
    'app.obsidian-back': 'Quay lại',
    'app.obsidian-forward': 'Đi về phía trước',
    'app.obsidian-search': 'Tìm kiếm tập tin hiện tại',
    'app.obsidian-command': 'Bảng lệnh',
    'app.obsidian-graph': 'Mở chế độ xem biểu đồ',
    'app.obsidian-new-note': 'Ghi chú mới',
    'app.obsidian-preview': 'Chuyển đổi xem trước',
    'app.obsidian-pin': 'Ghim ghi chú',
    'app.obsidian-tag-pane': 'Mở ngăn thẻ',
    'cat.jetbrains': 'JetBrains (IntelliJ IDEA)',
    'app.jb-search-everywhere': 'Tìm kiếm mọi nơi',
    'app.jb-goto-file': 'Đi đến tập tin',
    'app.jb-recent-files': 'Tệp gần đây',
    'app.jb-nav-back': 'Điều hướng quay lại',
    'app.jb-nav-forward': 'Điều hướng về phía trước',
    'app.jb-refactor-rename': 'Đổi tên',
    'app.jb-extract-method': 'Phương pháp trích xuất',
    'app.jb-format-code': 'Mã định dạng lại',
    'app.jb-goto-implementation': 'Đi tới phần Thực hiện',
    'app.jb-find-usage': 'Tìm cách sử dụng',
    'app.jb-run': 'Chạy',
    'app.jb-debug': 'Gỡ lỗi',
    'ctx.copy': 'Sao chép phím tắt',
    'ctx.copy-action': 'Sao chép hành động + phím tắt',
    'about.site': 'Về trang web',
    'about.site-desc': 'Anthkeys là tài liệu tham khảo phím tắt có thể tìm kiếm cho Windows, macOS, Linux, ChromeOS và các ứng dụng phổ biến. Nó hoạt động ngoại tuyến như một PWA.',
    'tour.prev': 'Back',
    'tour.next': 'Next',
    'tour.done': 'Done',
    'tour.s1.title': 'Welcome!',
    'tour.s1.text': 'This tour shows you around Anthkeys. Use Next, the arrow keys, or the dots to navigate.',
    'tour.s2.title': 'Search bar',
    'tour.s2.text': 'Type here to instantly filter shortcuts by action or key. A clear button appears after you start typing.',
    'tour.s3.title': 'Filters',
    'tour.s3.text': 'Open the Filters menu to limit by category (Editing, System, Apps), favorites, or modifier key.',
    'tour.s4.title': 'Tabs',
    'tour.s4.text': 'Switch between Windows, macOS, Linux, ChromeOS and Apps.',
    'tour.s5.title': 'Shortcut list',
    'tour.s5.text': 'This is the main list. Scroll through it, or tap a row for options.',
    'tour.s6.title': 'Quiz',
    'tour.s6.text': 'Test yourself with the shortcut quiz across Easy, Medium and Hard levels.',
    'tour.s7.title': 'Settings',
    'tour.s7.text': 'Change theme, style, text size, language, wallpaper, cloud sync and more.',
    'tour.s8.title': 'Print / PDF',
    'tour.s8.text': 'Print the current page or save it as a PDF.',
    'tour.s9.title': 'Theme toggle',
    'tour.s9.text': 'Quickly switch between light and dark mode.',
    'tour.s11.title': 'Key legend',
    'tour.s11.text': 'This explains what each key means. Thanks for using Anthkeys!',
    'app.gmail-archive': 'Lưu trữ',
    'app.gmail-compose': 'Soạn thư mới',
    'app.gmail-forward': 'Chuyển tiếp',
    'app.gmail-inbox': 'Đi tới hộp thư đến',
    'app.gmail-mark-read': 'Đánh dấu đã đọc',
    'app.gmail-reply': 'Trả lời',
    'app.gmail-reply-all': 'Trả lời tất cả',
    'app.gmail-search': 'Tìm kiếm thư',
    'app.yt-captions': 'Bật/tắt phụ đề',
    'app.yt-fullscreen': 'Toàn màn hình',
    'app.yt-mute': 'Tắt tiếng',
    'app.yt-play-pause': 'Phát / tạm dừng',
    'app.yt-seek-back': 'Lùi lại 10 giây',
    'app.yt-seek-fwd': 'Tiến tới 10 giây',
    'app.yt-vol-down': 'Giảm âm lượng',
    'app.yt-vol-up': 'Tăng âm lượng',
    'cat.gmail': 'Gmail',
    'cat.youtube': 'YouTube',
    'cloud.download': 'Tải xuống từ Gist',
    'cloud.error': 'Lỗi đồng bộ',
    'cloud.gist-id': 'ID Gist',
    'cloud.gist-placeholder': 'Dán ID Gist hoặc URL',
    'cloud.saved': 'Đã lưu cài đặt đám mây!',
    'cloud.title': 'Đồng bộ đám mây',
    'cloud.token': 'Mã GitHub',
    'cloud.token-placeholder': 'ghp_...',
    'cloud.upload': 'Tải lên Gist',
    'cmp.btn': '⇄ So sánh',
    'cmp.with': 'với',
    'dict.head': 'Chú giải phím',
    'dict.key': 'Phím',
    'filter.menu': 'Bộ lọc',
    'help.click-copy': 'Bấm vào phím tắt để sao chép',
    'help.close': 'Đóng',
    'help.compare': 'So sánh phím tắt với nền tảng khác',
    'help.help': 'Hiển thị trợ giúp này',
    'help.legend': 'Thu gọn / mở rộng danh mục',
    'help.search': 'Tập trung tìm kiếm',
    'help.settings': 'Mở cài đặt',
    'help.platform': 'Chuyển nền tảng',
    'help.theme': 'Chế độ sáng hoặc tối',
    'help.legend-open': 'Mở chú giải phím',
    'help.expand': 'Mở hoặc thu gọn tất cả danh mục',
    'help.release': 'Xem có gì mới',
    'help.navigate': 'Di chuyển qua kết quả',
    'help.copy': 'Sao chép phím tắt đang chọn',
    'help.search-escape': 'Xóa tìm kiếm và quay lại',
    'help.expand-all-done': 'Đã mở tất cả danh mục',
    'help.collapse-all-done': 'Đã thu gọn tất cả danh mục',
    'help.title': 'Trợ giúp',
    'help.whatsnew': 'Mở Có gì mới',
    'install.cta': 'Cài đặt',
    'install.text': 'Cài đặt Anthkeys để truy cập ngoại tuyến',
    'page.title': 'Phím tắt - Anthkeys',
    'quiz.choose': 'Phím tắt này làm gì?',
    'quiz.close': 'Đóng',
    'quiz.correct': 'Chính xác!',
    'quiz.diff.easy': 'Dễ',
    'quiz.diff.hard': 'Khó',
    'quiz.diff.medium': 'Trung bình',
    'quiz.done': 'Hoàn thành câu đố!',
    'quiz.streak': 'Chuỗi ngày',
    'quiz.best': 'Điểm cao nhất',
    'quiz.accuracy': 'Độ chính xác',
    'quiz.games': 'Số lần chơi',
    'quiz.highscore': 'Kỷ lục: {0}',
    'quiz.next': 'Tiếp theo',
    'quiz.no-data': 'Không có phím tắt nào cho câu đố',
    'quiz.restart': 'Làm lại',
    'quiz.score': 'Điểm: {0}/{1}',
    'quiz.start': 'Bắt đầu câu đố',
    'quiz.title': 'Câu đố phím tắt',
    'quiz.type-action': 'Nhập tên thao tác:',
    'quiz.type-shortcut': 'Nhập phím tắt:',
    'quiz.wrong': 'Sai!',
    'setting.tip': 'Mẹo hằng ngày',
    'settings.search': 'Tìm kiếm trong cài đặt…',
    'theme.auto': '⏰ Tự động (theo giờ)',
    'tip.label': 'Mẹo',
    'wallpaper.remove': 'Gỡ hình nền',
    'offline.badge': 'Ngoại tuyến',
    'offline.toast': 'Bạn đang ngoại tuyến \u2014 Anthkeys vẫn hoạt động từ bộ nhớ đệm.',
    'net.label': 'Kết nối',
    'net.online': 'Trực tuyến',
    'net.wifi': 'Mở cài đặt Wi-Fi',
    'net.toast': 'Mở cài đặt Wi-Fi của thiết bị để kết nối lại.',
    'net.android': 'Android không cho phép các trang web mở cài đặt hệ thống. Hãy mở cài đặt Wi-Fi trong ứng dụng Cài đặt của thiết bị.',
    'whatsnew.sub': 'Các thay đổi gần đây của Anthkeys',
    'whatsnew.title': 'Có gì mới',
    'cat.notion': 'Notion',
    'app.notion-new-page': 'Trang mới',
    'app.notion-quick-find': 'Tìm nhanh',
    'app.notion-toggle-sidebar': 'Bật/tắt thanh bên',
    'app.notion-bold': 'Đậm',
    'app.notion-italic': 'Nghiêng',
    'app.notion-duplicate': 'Nhân bản',
    'cat.linear': 'Linear',
    'app.linear-new-issue': 'Vấn đề mới',
    'app.linear-search': 'Tìm kiếm',
    'app.linear-command': 'Menu lệnh',
    'app.linear-inbox': 'Hộp thư đến',
    'app.linear-active': 'Vấn đề đang mở',
    'app.linear-projects': 'Dự án',
    'cat.blender': 'Blender',
    'app.blender-add': 'Thêm đối tượng',
    'app.blender-move': 'Di chuyển',
    'app.blender-rotate': 'Xoay',
    'app.blender-scale': 'Thu phóng',
    'app.blender-extrude': 'Đùn',
    'app.blender-edit-mode': 'Bật/tắt chế độ chỉnh sửa',
    'cat.resolve': 'DaVinci Resolve',
    'app.resolve-import': 'Nhập phương tiện',
    'app.resolve-save': 'Lưu dự án',
    'app.resolve-undo': 'Hoàn tác',
    'app.resolve-redo': 'Làm lại',
    'app.resolve-split': 'Tách clip',
    'app.resolve-play': 'Phát / Tạm dừng',
    'cat.krita': 'Krita',
    'app.krita-new': 'Tài liệu mới',
    'app.krita-save': 'Lưu',
    'app.krita-brush': 'Cọ vẽ tự do',
    'app.krita-eraser': 'Cục tẩy',
    'app.krita-fill': 'Tô',
    'app.krita-mirror': 'Xem gương',
    'cat.audacity': 'Audacity',
    'app.audacity-play': 'Phát / Dừng',
    'app.audacity-record': 'Ghi âm',
    'app.audacity-undo': 'Hoàn tác',
    'app.audacity-redo': 'Làm lại',
    'app.audacity-export': 'Xuất âm thanh',
    'app.audacity-select-all': 'Chọn tất cả',
    'cat.discord': 'Discord',
    'app.discord-quick-switcher': 'Chuyển nhanh',
    'app.discord-search': 'Tìm kiếm',
    'app.discord-mark-read': 'Đánh dấu đã đọc tất cả',
    'app.discord-settings': 'Cài đặt người dùng',
    'app.discord-pins': 'Tin nhắn đã ghim',
    'app.discord-mute': 'Bật/tắt tắt tiếng',
    'cat.outlook': 'Outlook',
    'app.outlook-new-mail': 'Email mới',
    'app.outlook-send': 'Gửi',
    'app.outlook-reply': 'Trả lời',
    'app.outlook-forward': 'Chuyển tiếp',
    'app.outlook-search': 'Tìm kiếm',
    'app.outlook-calendar': 'Đi tới lịch',
    'search.didyoumean': 'Ý bạn là {0}?',
    'cat.gimp': 'GIMP',
    'app.gimp-merge-down': 'Hợp nhất xuống dưới',
    'app.gimp-duplicate-layer': 'Nhân bản lớp',
    'app.gimp-quick-mask': 'Bật/tắt mặt nạ nhanh',
    'app.gimp-new-layer': 'Lớp mới',
    'app.gimp-zoom-in': 'Phóng to',
    'app.gimp-toggle-guides': 'Bật/tắt đường dẫn',
    'cat.obs': 'OBS Studio',
    'app.obs-start-stream': 'Bắt đầu / dừng phát trực tiếp',
    'app.obs-start-record': 'Bắt đầu / dừng ghi hình',
    'app.obs-studio-mode': 'Chế độ studio',
    'app.obs-mute': 'Bật/tắt tiếng',
    'app.obs-fullscreen': 'Máy chiếu toàn màn hình',
    'app.obs-screenshot': 'Chụp màn hình',
    'cat.powerpoint': 'PowerPoint',
    'app.ppt-start': 'Bắt đầu từ đầu',
    'app.ppt-from-current': 'Bắt đầu từ trang hiện tại',
    'app.ppt-new-slide': 'Trang mới',
    'app.ppt-duplicate-slide': 'Nhân bản trang',
    'app.ppt-group': 'Nhóm',
    'app.ppt-ungroup': 'Tách nhóm',
    'cat.excel': 'Excel',
    'app.xls-sum': 'Tự động tính tổng',
    'app.xls-fill-down': 'Điền xuống',
    'app.xls-table': 'Chèn bảng',
    'app.xls-goto': 'Đi tới ô',
    'app.xls-new-sheet': 'Chèn trang tính mới',
    'app.xls-filter': 'Bật/tắt bộ lọc',
    'cat.gdocs': 'Google Docs',
    'app.gdocs-comment': 'Chèn nhận xét',
    'app.gdocs-footnote': 'Chèn chú thích cuối trang',
    'app.gdocs-link': 'Chèn liên kết',
    'app.gdocs-wordcount': 'Đếm từ',
    'app.gdocs-copy-format': 'Sao chép định dạng',
    'app.gdocs-paste-format': 'Dán định dạng',
    'cat.gsheets': 'Google Sheets',
    'app.gsheets-currency': 'Định dạng tiền tệ',
    'app.gsheets-percent': 'Định dạng phần trăm',
    'app.gsheets-link': 'Chèn liên kết',
    'app.gsheets-filter': 'Bật/tắt bộ lọc',
    'app.gsheets-explore': 'Khám phá',
    'app.gsheets-fill-down': 'Điền xuống',
    'cat.premiere': 'Premiere Pro',
    'app.pr-selection': 'Công cụ chọn',
    'app.pr-razor': 'Công cụ dao cạo',
    'app.pr-cut': 'Cắt tại đầu phát',
    'app.pr-sequence': 'Chuỗi mới',
    'app.pr-match-frame': 'Khớp khung hình',
    'app.pr-render': 'Kết xuất từ vào ra',
    'cat.aftereffects': 'After Effects',
    'app.ae-composition': 'Composition mới',
    'app.ae-ram-preview': 'Xem trước RAM',
    'app.ae-split': 'Tách lớp',
    'app.ae-precompose': 'Tiền composition',
    'app.ae-grid': 'Bật/tắt lưới',
    'app.ae-purge': 'Xóa toàn bộ bộ nhớ',
    'cat.androidstudio': 'Android Studio',
    'app.as-find-action': 'Tìm hành động',
    'app.as-run': 'Chạy',
    'app.as-debug': 'Gỡ lỗi',
    'app.as-generate': 'Tạo mã',
    'app.as-reformat': 'Định dạng lại mã',
    'app.as-rename': 'Đổi tên',
    'cat.sublime': 'Sublime Text',
    'app.sub-command-palette': 'Bảng lệnh',
    'app.sub-goto-anything': 'Đi tới bất cứ đâu',
    'app.sub-select-occurrence': 'Chọn lần xuất hiện tiếp theo',
    'app.sub-toggle-sidebar': 'Bật/tắt thanh bên',
    'app.sub-split-panes': 'Chia ô: 2 cột',
    'app.sub-find-files': 'Tìm trong tệp',
    'custom-apps.title': 'Ứng dụng tùy chỉnh',
    'custom-apps.none': 'Chưa có ứng dụng tùy chỉnh',
    'custom-apps.name-placeholder': 'Tên ứng dụng (ví dụ: ChatGPT)',
    'custom-apps.add-app': 'Thêm ứng dụng',
    'custom-apps.add-shortcut': 'Thêm phím tắt',
    'custom-apps.delete-app': 'Xóa ứng dụng',
    'search.everywhere': 'Tìm kiếm trên mọi nền tảng cùng lúc',
};

let WN_ORIGINAL = null;

function applyLanguage(lang) {
  const langData = i18n[lang] || {};
  const fallback = i18n.en;
  const recent = I18N_RECENT[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = langData[key] || (recent && recent[key]) || fallback[key];
    if (val && (el.children.length === 0 || el.tagName === 'SPAN' || el.tagName === 'BUTTON' || el.tagName === 'TH' || el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'SMALL' || el.tagName === 'LABEL' || el.tagName === 'TITLE')) {
      el.textContent = val;
    }
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = langData[key] || (recent && recent[key]) || fallback[key];
    if (val) el.setAttribute('placeholder', val);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    const val = langData[key] || (recent && recent[key]) || fallback[key];
    if (val) el.setAttribute('title', val);
  });
  applyWhatsNewLanguage(lang);
  refreshWhatsNewBanner();
  akUpdateInstallSupportYourBrowser();
  renderNotifyUI();
  updateSearchCount();
}

function applyWhatsNewLanguage(lang) {
  const pack = (typeof I18N_WN !== 'undefined') && I18N_WN[lang];
  document.querySelectorAll('.whatsnew .wn-entry').forEach(entry => {
    const verEl = entry.querySelector('.wn-ver');
    const ul = entry.querySelector('ul');
    if (!verEl || !ul) return;
    const ver = (verEl.firstChild && verEl.firstChild.nodeType === 3)
      ? verEl.firstChild.nodeValue.trim()
      : verEl.textContent.replace(/\s+/g, ' ').replace(/\s*\d{1,2}\s+\w+\s+\d{4}$/, '').trim();
    if (!WN_ORIGINAL) WN_ORIGINAL = new Map();
    if (!WN_ORIGINAL.has(ul)) WN_ORIGINAL.set(ul, ul.innerHTML);
    const items = ul.children;
    if (!pack) {
      ul.innerHTML = WN_ORIGINAL.get(ul);
      return;
    }
    const list = pack[ver];
    if (!list) {
      ul.innerHTML = WN_ORIGINAL.get(ul);
      return;
    }
    if (ul.innerHTML !== WN_ORIGINAL.get(ul)) ul.innerHTML = WN_ORIGINAL.get(ul);
    for (let i = 0; i < items.length && i < list.length; i++) {
      if (list[i]) items[i].innerHTML = list[i];
    }
  });
}

const LINUX_KBD_DEFAULTS = {
  'switch-window': '<kbd>Alt</kbd> + <kbd>Tab</kbd>',
  'switch-workspace': '<kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>\u2190</kbd> / <kbd>\u2192</kbd>',
  'lock-screen': '<kbd>Super</kbd> + <kbd>L</kbd>',
  'screenshot': '<kbd>Print Screen</kbd>',
  'open-terminal': '<kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>T</kbd>'
};
// The row value a distribution ships no default binding for.
const LINUX_NO_DEFAULT = 'none';
// One entry per set of identical five-row defaults, checked against each
// desktop environment's own documentation. GNOME and KDE stay apart: their
// lock, workspace and switcher keys really do differ.
const linuxDistros = [
  { id: 'ubuntu', label: 'Ubuntu \u00b7 Zorin OS \u00b7 Xubuntu' },
  { id: 'gnome', label: 'Fedora GNOME \u00b7 Debian \u00b7 Rocky Linux \u00b7 AlmaLinux', overrides: { 'open-terminal': LINUX_NO_DEFAULT } },
  { id: 'kde', label: 'Fedora KDE \u00b7 Kubuntu \u00b7 openSUSE \u00b7 KDE neon \u00b7 EndeavourOS', overrides: { 'switch-workspace': '<kbd>Ctrl</kbd> + <kbd>F1\u2026F4</kbd>', 'lock-screen': '<kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>L</kbd>' } },
  { id: 'mint', label: 'Linux Mint \u00b7 Manjaro \u00b7 MX Linux', overrides: { 'lock-screen': '<kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>L</kbd>' } },
  { id: 'popos', label: 'Pop!_OS 24.04', overrides: { 'switch-window': '<kbd>Super</kbd> + <kbd>Tab</kbd>', 'switch-workspace': '<kbd>Super</kbd> + <kbd>Ctrl</kbd> + <kbd>\u2190</kbd> / <kbd>\u2192</kbd>', 'lock-screen': '<kbd>Super</kbd> + <kbd>Esc</kbd>', 'open-terminal': '<kbd>Super</kbd> + <kbd>T</kbd>' } },
  { id: 'pop22', label: 'Pop!_OS 22.04', overrides: { 'switch-window': '<kbd>Super</kbd> + <kbd>Tab</kbd>', 'switch-workspace': '<kbd>Super</kbd> + <kbd>Ctrl</kbd> + <kbd>\u2191</kbd> / <kbd>\u2193</kbd>', 'lock-screen': '<kbd>Super</kbd> + <kbd>Esc</kbd>', 'open-terminal': '<kbd>Super</kbd> + <kbd>T</kbd>' } },
  { id: 'elementary', label: 'elementary OS', overrides: { 'switch-workspace': '<kbd>Super</kbd> + <kbd>\u2190</kbd> / <kbd>\u2192</kbd>', 'open-terminal': '<kbd>Super</kbd> + <kbd>T</kbd>' } },
  { id: 'kali', label: 'Kali Linux', overrides: { 'open-terminal': '<kbd>Super</kbd> + <kbd>T</kbd>' } },
  { id: 'nodefault', label: 'Arch \u00b7 NixOS \u00b7 Gentoo', none: true }
];
// Earlier builds saved a single distro; point those ids at the group that
// carries the same five rows so an old setting still lands somewhere sensible.
const LINUX_DISTRO_ALIASES = {
  zorin: 'ubuntu', xubuntu: 'ubuntu',
  debian: 'gnome', fedora: 'gnome', rocky: 'gnome', almalinux: 'gnome',
  'opensuse-kde': 'kde', kubuntu: 'kde', kdeneon: 'kde', endeavouros: 'kde',
  linuxmint: 'mint', manjaro: 'mint', mxlinux: 'mint',
  popos: 'popos', kali: 'kali', elementary: 'elementary',
  arch: 'nodefault', nixos: 'nodefault', gentoo: 'nodefault'
};
let linuxDistroState = null;
function renderLinuxDistroMenu() {
  const menu = document.getElementById('linuxDistroMenu');
  if (!menu) return;
  if (!menu.dataset.rendered) {
    menu.dataset.rendered = '1';
    const head = document.createElement('div');
    head.style.cssText = 'padding:.25rem .6rem;font-size:.65rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-variant)';
    head.setAttribute('data-i18n', 'linux.distro');
    head.textContent = tx('linux.distro');
    menu.appendChild(head);
  }
  const existing = menu.querySelectorAll('.linux-distro-option');
  if (existing.length === linuxDistros.length) {
    existing.forEach(b => {
      const on = b.dataset.linuxDistro === linuxDistroState;
      b.classList.toggle('active', on);
    });
    return;
  } else if (existing.length) {
    existing.forEach(b => b.remove());
  }
  linuxDistros.forEach(d => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'linux-distro-option';
    b.dataset.linuxDistro = d.id;
    b.textContent = d.label;
    if (d.id === linuxDistroState) b.classList.add('active');
    b.addEventListener('click', () => {
      applyLinuxDistro(d.id);
      hideLinuxDistroMenu();
      saveSettings();
      const t = document.querySelector('.tab[data-tab="linux"]');
      if (t && !t.classList.contains('active')) t.click();
    });
    menu.appendChild(b);
  });
}
function toggleLinuxDistroMenu() {
  const menu = document.getElementById('linuxDistroMenu');
  if (!menu) return;
  renderLinuxDistroMenu();
  menu.hidden = !menu.hidden;
}
function hideLinuxDistroMenu() {
  const menu = document.getElementById('linuxDistroMenu');
  if (menu) menu.hidden = true;
}
function applyLinuxDistro(id) {
  linuxDistroState = (id && linuxDistros.some(d => d.id === id)) ? id : 'ubuntu';
  if (!document.querySelector('#linux [data-kbd]')) {
    document.querySelectorAll('#linux tbody td:first-child').forEach(td => {
      const k = (td.getAttribute('data-i18n') || '').replace('action.', '');
      if (k in LINUX_KBD_DEFAULTS) { const kb = td.parentElement.querySelectorAll('td')[1]; if (kb) kb.dataset.kbd = k; }
    });
  }
  const dist = linuxDistros.find(d => d.id === linuxDistroState) || linuxDistros[0];
  const distroSuffix = document.getElementById('linuxTabDistro');
  if (distroSuffix) distroSuffix.textContent = ' - ' + dist.label;
  const overrides = dist.overrides || {};
  document.querySelectorAll('#linux [data-kbd]').forEach(td => {
    const v = dist.none ? LINUX_NO_DEFAULT
      : (Object.prototype.hasOwnProperty.call(overrides, td.dataset.kbd) ? overrides[td.dataset.kbd] : LINUX_KBD_DEFAULTS[td.dataset.kbd]);
    td.innerHTML = v === LINUX_NO_DEFAULT
      ? '<span class="kbd-none">' + tx('linux.no-default') + '</span>'
      : v;
  });
  renderLinuxDistroMenu();
}
const _linuxTabBtn = document.querySelector('.tab[data-tab="linux"]');
if (_linuxTabBtn) {
  _linuxTabBtn.addEventListener('click', () => toggleLinuxDistroMenu());
}
document.addEventListener('click', e => {
  const menu = document.getElementById('linuxDistroMenu');
  if (!menu || menu.hidden) return;
  const wrap = document.getElementById('linuxTabWrap');
  if (wrap && !wrap.contains(e.target)) hideLinuxDistroMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    hideLinuxDistroMenu();
    hideAppsMenu();
  }
});

const APPS_MENU = ['vscode','figma','photoshop','terminal-app','slack','devtools','obsidian','jetbrains','gmail','youtube','notion','linear','blender','resolve','krita','audacity','discord','outlook','gimp','obs','powerpoint','excel','gdocs','gsheets','premiere','aftereffects','androidstudio','sublime'];
let appsFilterState = 'all';
function tagAppsRows() {
  const panel = document.getElementById('apps');
  if (!panel || panel.dataset.tagged) return;
  panel.dataset.tagged = '1';
  let cur = 'none';
  panel.querySelectorAll('tbody tr').forEach(tr => {
    if (tr.hasAttribute('data-custom-app')) return;
    const td = tr.querySelector('td[data-i18n]');
    const key = td ? (td.getAttribute('data-i18n') || '') : (tr.getAttribute('data-i18n') || '');
    if (tr.classList.contains('category') && key.indexOf('cat.') === 0) {
      cur = key.slice(4);
      tr.dataset.app = cur;
    } else {
      tr.dataset.app = cur;
    }
  });
}
function renderAppsMenu() {
  const menu = document.getElementById('appsMenu');
  if (!menu) return;
  if (!menu.dataset.rendered) {
    menu.dataset.rendered = '1';
    const head = document.createElement('div');
    head.style.cssText = 'padding:.25rem .6rem;font-size:.65rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-variant)';
    head.textContent = tx('tab.apps');
    menu.appendChild(head);
    ['all'].concat(APPS_MENU).forEach(id => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'linux-distro-option';
      b.dataset.appOption = id;
      b.textContent = id === 'all' ? tx('apps.all') : (tx('cat.' + id) || id);
      b.addEventListener('click', () => {
        appsFilterState = id;
        hideAppsMenu();
        setAppsTabLabel();
        applyView();
        saveSettings();
        const t = document.querySelector('.tab[data-tab="apps"]');
        if (t && !t.classList.contains('active')) t.click();
      });
      menu.appendChild(b);
    });
    if (customApps.length) {
      const sep = document.createElement('div');
      sep.style.cssText = 'padding:.25rem .6rem;font-size:.65rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-variant);border-top:1px solid var(--outline-variant);margin-top:.35rem';
      sep.textContent = tx('custom-apps.title');
      menu.appendChild(sep);
      customApps.forEach(app => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'linux-distro-option';
        b.dataset.appOption = 'custom:' + app.id;
        b.textContent = app.name;
        b.addEventListener('click', () => {
          appsFilterState = 'custom:' + app.id;
          hideAppsMenu();
          setAppsTabLabel();
          applyView();
          saveSettings();
          const t = document.querySelector('.tab[data-tab="apps"]');
          if (t && !t.classList.contains('active')) t.click();
        });
        menu.appendChild(b);
      });
    }
  }
  menu.querySelectorAll('.linux-distro-option').forEach(b => {
    b.classList.toggle('active', b.dataset.appOption === appsFilterState);
  });
}
function toggleAppsMenu() {
  const menu = document.getElementById('appsMenu');
  if (!menu) return;
  renderAppsMenu();
  menu.hidden = !menu.hidden;
}
function hideAppsMenu() {
  const menu = document.getElementById('appsMenu');
  if (menu) menu.hidden = true;
}
function setAppsTabLabel() {
  const suffix = document.getElementById('appsTabApp');
  if (!suffix) return;
  let label = '';
  if (appsFilterState && appsFilterState !== 'all') {
    if (appsFilterState.indexOf('custom:') === 0) {
      const app = customApps.find(a => a.id === appsFilterState.slice(7));
      label = app ? ' - ' + app.name : '';
    } else {
      label = ' - ' + (tx('cat.' + appsFilterState) || appsFilterState);
    }
  }
  suffix.textContent = label;
}
const _appsTabBtn = document.querySelector('.tab[data-tab="apps"]');
if (_appsTabBtn) {
  _appsTabBtn.addEventListener('click', () => toggleAppsMenu());
}
document.addEventListener('click', e => {
  const menu = document.getElementById('appsMenu');
  if (!menu || menu.hidden) return;
  const wrap = document.getElementById('appsTabWrap');
  if (wrap && !wrap.contains(e.target)) hideAppsMenu();
});
function applyAppsFilter() {
  tagAppsRows();
  setAppsTabLabel();
}

// Transparency is a body-level class so it can scale the frosting on every
// design style at once. 'normal' keeps whatever the style already ships.
const _akGlassLevels = ['normal', 'off', 'subtle'];
function applyGlassLevel(level) {
  const v = _akGlassLevels.includes(level) ? level : 'normal';
  document.body.classList.remove('glass-normal', 'glass-off', 'glass-subtle');
  document.body.classList.add('glass-' + v);
  document.querySelectorAll('[data-glass]').forEach(b => b.classList.toggle('active', b.dataset.glass === v));
}

function saveSettings() {
  const activeAccent = document.querySelector('.accent-opt.active');
  const customBtn = document.getElementById('customAccentBtn');
  const isCustom = customBtn?.classList.contains('active');
  const data = {
    theme: document.querySelector('[data-theme].active')?.dataset.theme || 'light',
    mode: document.body.classList.contains('dark') ? 'dark' : 'light',
    size: document.querySelector('[data-size].active')?.dataset.size || 'medium',
    font: document.querySelector('[data-font].active')?.dataset.font || 'google-sans',
    language: document.querySelector('[data-lang].active')?.dataset.lang || 'auto',
    accent: document.querySelector('.gradient-opt.active') ? 'gold' : (activeAccent?.dataset.accent || (isCustom ? 'custom' : 'gold')),
    blur: document.getElementById('toggleBlur')?.classList.contains('on') ?? true,
    glass: document.querySelector('[data-glass].active')?.dataset.glass || 'normal',
    keyStyle: document.querySelector('[data-key-style].active')?.dataset.keyStyle || 'spaced',
    modStyle: document.querySelector('[data-mod-style].active')?.dataset.modStyle || 'text',
    compact: document.body.classList.contains('compact'),
    noAnim: document.body.classList.contains('no-anim'),
    perfMode: document.body.classList.contains('perf-mode'),
    tip: document.getElementById('toggleTip')?.classList.contains('on') ?? true,
    linuxDistro: linuxDistroState || 'ubuntu',
    appsApp: appsFilterState || 'all',
    everywhere: searchEverywhere,
    splashDetails: document.getElementById('toggleSplashDetails')?.classList.contains('on') ?? false,
    splashPreset: document.querySelector('#splashPresetBar .pill.active')?.dataset.preset || 'default'
  };
  if (data.accent === 'custom' || (activeAccent && !activeAccent.dataset.accent)) {
    data.customAccentHex = document.body.style.getPropertyValue('--accent-1').trim() || '#f7971e';
  }
  const gradBtn = document.querySelector('.gradient-opt.active');
  if (gradBtn) data.gradientAccent = gradBtn.dataset.gradient;
  lsSet('anthkeys-settings', JSON.stringify(data));
  scheduleSyncPublish();
}

function loadSettings() {
  try {
    const data = JSON.parse(lsGet('anthkeys-settings'));
    if (!data) return;

    if (data.theme) {
      document.querySelectorAll('.theme-opt[data-theme]').forEach(t => t.classList.remove('active'));
      const tBtn = document.querySelector('.theme-opt[data-theme="' + data.theme + '"]');
      if (tBtn) {
        tBtn.classList.add('active');
        withBgCrossfade(() => {
          document.body.classList.remove('light','dark','ocean','forest','sunset','lavender','midnight','coral','mint','sky','rose','amber','slate','cherry','tundra','nebula','sakura','emerald','peach','storm','desert','glade','aurora','cocoa','twilight','arctic','meadow','volcano','lagoon','autumn','blossom','canyon','frost','galaxy');
          if (WP_THEMES.includes(data.theme)) {
            if (data.mode === 'dark') document.body.classList.add('dark');
            else if (data.mode === 'light') document.body.classList.add('light');
            document.body.classList.add(data.theme);
          } else if (data.theme === 'light') {
            document.body.classList.add('light');
          } else if (data.theme === 'dark') {
            document.body.classList.add('dark');
          } else if (data.theme === 'device') {
            document.body.classList.add(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
          } else if (data.theme === 'auto') {
            applyAutoTheme();
          }
          syncAccentWp(data.theme);
        });
      }
    }

    if (data.size) {
      document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
      const szBtn = document.querySelector('[data-size="' + data.size + '"]');
      if (szBtn) {
        szBtn.classList.add('active');
        document.body.classList.remove('size-small','size-medium','size-large','size-xlarge','size-huge');
        document.body.classList.add('size-' + data.size);
      }
    }

    if (data.font) {
      document.querySelectorAll('[data-font]').forEach(b => b.classList.remove('active'));
      const fBtn = document.querySelector('[data-font="' + data.font + '"]');
      if (fBtn) {
        fBtn.classList.add('active');
        document.body.classList.remove('font-google-sans','font-inter','font-roboto','font-open-sans','font-nunito','font-lato','font-montserrat','font-work-sans','font-rubik','font-poppins','font-source-sans','font-ibm-plex','font-fira-sans','font-jetbrains');
        document.body.classList.add('font-' + data.font);
      }
    }

    if (data.language) {
      const lang = data.language;
      document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('active'));
      const lBtn = document.querySelector('[data-lang="' + lang + '"]');
      if (lBtn) {
        lBtn.classList.add('active');
        if (lang === 'auto') applyLanguage(navigator.language.split('-')[0] || 'en');
        else applyLanguage(lang);
      }
    }

    if (data.customAccentHex) {
      const hex = data.customAccentHex;
      const r = parseInt(hex.slice(1,3), 16);
      const g = parseInt(hex.slice(3,5), 16);
      const b = parseInt(hex.slice(5,7), 16);
      const r2 = Math.min(255, r + 40);
      const g2 = Math.min(255, g + 40);
      const b2 = Math.min(255, b + 40);
      const hex2 = '#' + [r2,g2,b2].map(v => v.toString(16).padStart(2,'0')).join('');
      document.querySelectorAll('.accent-opt').forEach(a => a.classList.remove('active'));
      document.querySelectorAll('.gradient-opt').forEach(a => a.classList.remove('active'));
      const accentBtn = document.getElementById('customAccentBtn');
      if (accentBtn) accentBtn.classList.add('active');
      const sw = document.getElementById('customAccentSwatch');
      if (sw) sw.style.background = 'linear-gradient(135deg,' + hex + ',' + hex2 + ')';
      document.body.style.setProperty('--accent-1', hex);
      document.body.style.setProperty('--accent-2', hex2);
      document.body.style.setProperty('--accent-rgb', [r,g,b].join(','));
      document.body.style.setProperty('--accent-2-rgb', [r2,g2,b2].join(','));
      document.body.style.setProperty('--primary', hex);
      syncHslSliders(hex);
      updateAccentPreview();
    } else if (data.gradientAccent && gradientAccents[data.gradientAccent]) {
      document.querySelectorAll('.accent-opt').forEach(a => a.classList.remove('active'));
      document.querySelectorAll('.gradient-opt').forEach(a => a.classList.remove('active'));
      const custBtn = document.getElementById('customAccentBtn');
      if (custBtn) custBtn.classList.remove('active');
      const gradSel = document.querySelector('.gradient-opt[data-gradient="' + data.gradientAccent + '"]');
      if (gradSel) gradSel.classList.add('active');
      const gc = gradientAccents[data.gradientAccent];
      document.body.style.setProperty('--accent-1', gc[0]);
      document.body.style.setProperty('--accent-2', gc[1]);
      document.body.style.setProperty('--accent-rgb', _hexRgb(gc[0]));
      document.body.style.setProperty('--accent-2-rgb', _hexRgb(gc[1]));
      document.body.style.setProperty('--primary', gc[0]);
      updateAccentPreview();
    } else if (data.accent && accents[data.accent]) {
      document.querySelectorAll('.accent-opt').forEach(a => a.classList.remove('active'));
      document.querySelectorAll('.gradient-opt').forEach(a => a.classList.remove('active'));
      const aBtn = document.querySelector('.accent-opt[data-accent="' + data.accent + '"]');
      if (aBtn) aBtn.classList.add('active');
      const c = accents[data.accent];
      document.body.style.setProperty('--accent-1', c[0]);
      document.body.style.setProperty('--accent-2', c[1]);
      document.body.style.setProperty('--accent-rgb', c[2]);
      document.body.style.setProperty('--accent-2-rgb', c[3]);
      document.body.style.setProperty('--primary', c[0]);
      updateAccentPreview();
    }

    if (data.linuxDistro) applyLinuxDistro(LINUX_DISTRO_ALIASES[data.linuxDistro] || data.linuxDistro);

    if (data.blur !== undefined) {
      const blurToggle = document.getElementById('toggleBlur');
      if (blurToggle) {
        blurToggle.classList.toggle('on', data.blur);
        blurToggle.setAttribute('aria-checked', data.blur);
        document.body.classList.toggle('noblur', !data.blur);
      }
    }

    applyGlassLevel(data.glass);

    if (data.keyStyle) {
      document.querySelectorAll('[data-key-style]').forEach(b => b.classList.remove('active'));
      const ksBtn = document.querySelector('[data-key-style="' + data.keyStyle + '"]');
      if (ksBtn) ksBtn.classList.add('active');
    }

    if (data.modStyle) {
      document.querySelectorAll('[data-mod-style]').forEach(b => b.classList.remove('active'));
      const msBtn = document.querySelector('[data-mod-style="' + data.modStyle + '"]');
      if (msBtn) msBtn.classList.add('active');
    }

    if (typeof renderAnthkeys === 'function') renderAnthkeys();

    if (data.compact) {
      document.body.classList.add('compact');
      const toggleCompact = document.getElementById('toggleCompact');
      if (toggleCompact) {
        toggleCompact.classList.add('on');
        toggleCompact.setAttribute('aria-checked', 'true');
      }
    }

    if (data.noAnim) {
      document.body.classList.add('no-anim');
      const toggleAnim = document.getElementById('toggleAnim');
      if (toggleAnim) {
        toggleAnim.classList.add('on');
        toggleAnim.setAttribute('aria-checked', 'true');
      }
    }

    if (data.perfMode) {
      document.body.classList.add('perf-mode');
      const togglePerf = document.getElementById('togglePerf');
      if (togglePerf) {
        togglePerf.classList.add('on');
        togglePerf.setAttribute('aria-checked', 'true');
      }
    }

    if (data.splashDetails !== undefined) {
      const on = !!data.splashDetails;
      const t = document.getElementById('toggleSplashDetails');
      if (t) {
        t.classList.toggle('on', on);
        t.setAttribute('aria-checked', on);
      }
      document.body.classList.toggle('splash-details-on', on);
    }

    if (data.splashPreset) {
      const bar = document.getElementById('splashPresetBar');
      if (bar) {
        bar.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        const p = bar.querySelector('[data-preset="' + data.splashPreset + '"]');
        if (p) p.classList.add('active');
      }
      const el = document.getElementById('splash');
      if (el) {
        el.classList.remove('splash-preset-default','splash-preset-minimal','splash-preset-bounce','splash-preset-spin','splash-preset-glow','splash-preset-pulse','splash-preset-shake','splash-preset-flash','splash-preset-wave');
        el.classList.add('splash-preset-' + data.splashPreset);
      }
    }

    if (data.appsApp) {
      appsFilterState = data.appsApp;
      setAppsTabLabel();
      tagAppsRows();
    }

    if (data.everywhere !== undefined && typeof setSearchEverywhere === 'function') {
      setSearchEverywhere(!!data.everywhere);
    }

    if (data.tip !== undefined && data.tip === false) {
      const toggleTip = document.getElementById('toggleTip');
      if (toggleTip) {
        toggleTip.classList.remove('on');
        toggleTip.setAttribute('aria-checked', 'false');
      }
      const dailyTip = document.getElementById('dailyTip');
      if (dailyTip) dailyTip.style.display = 'none';
    }

  } catch(e) { }
}

/** To add a new language:
   1. Add an entry to the i18n object above with all keys translated
   2. Add a metadata entry below so the button auto-generates
   3. Add the language code to the langCodes array if not auto-detected
*/
const langMeta = {
  en: { name: 'English', flag: '\ud83c\uddec\ud83c\udde7', swatch: 'linear-gradient(135deg,#1a6fb5,#f0f0f0)' },
  es: { name: 'Espa\u00f1ol', flag: '\ud83c\uddea\ud83c\uddf8', swatch: 'linear-gradient(135deg,#c60b1e,#ffc400)' },
  fr: { name: 'Fran\u00e7ais', flag: '\ud83c\uddeb\ud83c\uddf7', swatch: 'linear-gradient(135deg,#002395,#ED2939)' },
  de: { name: 'Deutsch', flag: '\ud83c\udde9\ud83c\uddea', swatch: 'linear-gradient(135deg,#000,#DD0000,#FFCE00)' },
  ja: { name: '\u65e5\u672c\u8a9e', flag: '\ud83c\uddef\ud83c\uddf5', swatch: 'linear-gradient(135deg,#fff,#bc002d)' },

  it: { name: 'Italiano', flag: '\ud83c\uddee\ud83c\uddf9', swatch: 'linear-gradient(135deg,#009246,#ffffff,#ce2b37)' },
  pt: { name: 'Portugu\u00eas', flag: '\ud83c\uddf5\ud83c\uddf9', swatch: 'linear-gradient(135deg,#009739,#ffce00)' },
  nl: { name: 'Nederlands', flag: '\ud83c\uddf3\ud83c\uddf1', swatch: 'linear-gradient(135deg,#AE1C28,#FFFFFF,#21468B)' },
  ko: { name: '\ud55c\uad6d\uc5b4', flag: '\ud83c\uddf0\ud83c\uddf7', swatch: 'linear-gradient(135deg,#ffffff,#003478,#cd2e3a)' },
  ru: { name: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439', flag: '\ud83c\uddf7\ud83c\uddfa', swatch: 'linear-gradient(135deg,#FFFFFF,#0039A6,#D52B1E)' },
  pl: { name: 'Polski', flag: '\ud83c\uddf5\ud83c\uddf1', swatch: 'linear-gradient(135deg,#FFFFFF,#DC143C)' },
  tr: { name: 'T\u00fcrk\u00e7e', flag: '\ud83c\uddf9\ud83c\uddf7', swatch: 'linear-gradient(135deg,#E30A17,#FFFFFF)' },
  vi: { name: 'Ti\u1ebfng Vi\u1ec7t', flag: '\ud83c\uddfb\ud83c\uddf3', swatch: 'linear-gradient(135deg,#DA251D,#FFDA1F)' },
  ar: { name: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629', flag: '\ud83c\uddf8\ud83c\udde6', swatch: 'linear-gradient(135deg,#006C35,#FFFFFF,#CE1126)' },
  hi: { name: '\u0939\u093f\u0928\u094d\u0926\u0940', flag: '\ud83c\uddee\ud83c\uddf3', swatch: 'linear-gradient(135deg,#FF9933,#FFFFFF,#138808)' },
  sv: { name: 'Svenska', flag: '\ud83c\uddf8\ud83c\uddea', swatch: 'linear-gradient(135deg,#00599C,#FECC02)' },
  da: { name: 'Dansk', flag: '\ud83c\udde9\ud83c\uddf0', swatch: 'linear-gradient(135deg,#C8102E,#FFFFFF)' },
  fi: { name: 'Suomi', flag: '\ud83c\uddeb\ud83c\uddee', swatch: 'linear-gradient(135deg,#FFFFFF,#002F6C)' },
  no: { name: 'Norsk', flag: '\ud83c\uddf3\ud83c\uddf4', swatch: 'linear-gradient(135deg,#EF2B2D,#FFFFFF,#002868)' },
  cs: { name: '\u010ce\u0161tina', flag: '\ud83c\udde8\ud83c\uddff', swatch: 'linear-gradient(135deg,#11457E,#E8002B)' },
  hu: { name: 'Magyar', flag: '\ud83c\udded\ud83c\uddfa', swatch: 'linear-gradient(135deg,#477050,#FFFFFF,#CE2939)' }
};
const langCodes = Object.keys(langMeta);
const langGrid = document.getElementById('langGrid');
langCodes.forEach(code => {
  const m = langMeta[code];
  const btn = document.createElement('button');
  btn.className = 'theme-opt';
  btn.dataset.lang = code;
  btn.innerHTML = '<span class="theme-swatch" style="background:' + m.swatch + '"></span> ' + m.flag + ' ' + m.name;
  langGrid.appendChild(btn);
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    applyLanguage(code);
    saveSettings();
    setTimeout(() => location.reload(), 100);
  });
});
const autoLang = document.querySelector('[data-lang="auto"]');
if (autoLang) {
  autoLang.addEventListener('click', function() {
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    applyLanguage(navigator.language.split('-')[0] || 'en');
    saveSettings();
    setTimeout(() => location.reload(), 100);
  });
}

// ---- Settings "Help / About" tab: on touch devices Help is hidden, so label the tab "About" ----
(function() {
  if (isTouchDevice()) {
    const aboutTabLabel = document.querySelector('.settings-tab[data-settings-tab="about"] [data-i18n]');
    if (aboutTabLabel) aboutTabLabel.setAttribute('data-i18n', 'setting.about');
  }
})();

// ---- Notifications (daily tip + new version) ----
function currentLang() {
  const sel = document.querySelector('[data-lang].active')?.dataset.lang || 'auto';
  if (sel !== 'auto') return sel;
  const nav = (navigator.language || 'en').split('-')[0];
  return (typeof i18n !== 'undefined' && i18n[nav]) ? nav : 'en';
}

const NOTIFY = {
  read() {
    try { return JSON.parse(lsGet('anthkeys-notify') || '{}') || {}; } catch(e) { return {}; }
  },
  isEnabled() { return NOTIFY.read().enabled === true; },
  roomsEnabled() { return NOTIFY.read().rooms !== false; },
  roomsOn() { return NOTIFY.isEnabled() && NOTIFY.roomsEnabled(); },
  set(patch) {
    lsSet('anthkeys-notify', JSON.stringify(Object.assign(NOTIFY.read(), patch)));
  }
};

const notifySupported = 'Notification' in window && 'serviceWorker' in navigator;

function notifyState() {
  if (!notifySupported) return 'unsupported';
  return Notification.permission;
}

function notifyText(key, fallback) {
  const d = (typeof i18n !== 'undefined' && i18n[currentLang()]) || {};
  const en = (typeof i18n !== 'undefined' && i18n.en) || {};
  return d[key] || en[key] || fallback;
}

async function sendNotification(id, title, body, tag, force) {
  if (!force && !NOTIFY.isEnabled()) return false;
  if (notifyState() !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    const opts = {
      body: body,
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: tag || id,
      renotify: false,
      data: { url: 'anthkeys.html' }
    };
    if (document.body.classList.contains('dark')) opts.theme = 'dark';
    await reg.showNotification(title, opts);
    return true;
  } catch(e) {
    return false;
  }
}

async function requestNotifyPermission() {
  if (!notifySupported) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch(e) {
    return Notification.permission;
  }
}

function randomTip() {
  const panel = document.querySelector('.panel.active') || document.getElementById('windows');
  const tips = [];
  let curApp = '';
  const inApps = panel && panel.id === 'apps';
  if (panel) {
    panel.querySelectorAll('tbody tr').forEach(tr => {
      if (tr.classList.contains('category')) {
        if (inApps) {
          const c = tr.querySelector('td');
          if (c) curApp = c.textContent.trim();
        }
        return;
      }
      const a = tr.querySelector('td:first-child');
      const k = tr.querySelector('td:last-child');
      if (!a || !k) return;
      const action = a.textContent.trim();
      const anthkey = k.textContent.trim();
      if (action && anthkey) tips.push(inApps && curApp ? curApp + ' — ' + action + ' — ' + anthkey : action + ' — ' + anthkey);
    });
  }
  if (!tips.length) return null;
  return tips[Math.floor(Math.random() * tips.length)];
}

// Post to the registration's own worker rather than
// navigator.serviceWorker.controller: `ready` resolves as soon as a worker is
// active, which can happen a tick or two before it controls this page, and
// controller is still null at that point.
function activeWorker() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.ready
    .then(reg => reg.active || reg.waiting || reg.installing || navigator.serviceWorker.controller || null)
    .catch(() => null);
}

// Tell the worker which build this page is running, sent on every load so the
// manual "Check for updates now" button always compares against reality.
function reportVersionToSW() {
  if (!notifySupported || !APP_VERSION) return Promise.resolve(false);
  return activeWorker().then(sw => {
    if (!sw) return false;
    try {
      sw.postMessage({
        type: 'REPORT_VERSION',
        version: APP_VERSION,
        dark: document.body.classList.contains('dark')
      });
      return true;
    } catch(e) {
      return false;
    }
  }).catch(() => false);
}

// Ask the worker to run the very same background check on demand.
function askSWForUpdate(timeoutMs, manual) {
  return activeWorker().then(sw => {
    if (!sw) return { state: 'no-worker' };
    return new Promise(resolve => {
      let settled = false;
      const finish = res => {
        if (settled) return;
        settled = true;
        resolve(res || { state: 'error' });
      };
      const timer = setTimeout(() => finish({ state: 'timeout' }), timeoutMs || 12000);
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = ev => {
          clearTimeout(timer);
          finish(ev.data);
        };
        sw.postMessage({ type: 'CHECK_UPDATE_NOW', manual: !!manual }, [ch.port2]);
      } catch(e) {
        clearTimeout(timer);
        finish({ state: 'error' });
      }
    });
  }).catch(() => ({ state: 'error' }));
}

// ---- Installing the app ----
// Chrome only lets a Periodic Background Sync worker run while the app is
// closed if Anthkeys is installed, so offer the install prompt next to the
// update controls. Without this the worker simply never wakes up.
let _akInstallPrompt = null;
let _akVisibilityHook = false;
function akIsStandalone() {
  const modes = ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'];
  return modes.some(m => window.matchMedia('(display-mode: ' + m + ')').matches) || window.navigator.standalone === true;
}
window.addEventListener('beforeinstallprompt', function(e) {
  e.preventDefault();
  _akInstallPrompt = e;
  if (akIsStandalone()) return; // already installed as an app — nothing to install
  if (lsGet('anthkeys-installed', '') === '1') return; // remembered install — never promote again
  const row = document.getElementById('installAppRow');
  if (!row) return;
  // Some home-screen shortcuts open in a browser-ish context where display-mode
  // lies, so also ask the browser directly whether Anthkeys is installed.
  if (navigator.getInstalledRelatedApps) {
    navigator.getInstalledRelatedApps().then(function(apps) {
      if (akIsStandalone() || (apps && apps.length)) return;
      row.hidden = false;
    }).catch(function() { row.hidden = false; });
  } else {
    row.hidden = false;
  }
});
window.addEventListener('appinstalled', function() {
  _akInstallPrompt = null;
  lsSet('anthkeys-installed', '1');
  akHideInstallAffordances();
});
function akBrowserKind() {
  const ua = navigator.userAgent || '';
  const isIOS = (/iPad|iPhone|iPod/.test(ua)) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Firefox\//.test(ua)) return /Android|Mobile/.test(ua) ? 'firefox-mobile' : 'firefox';
  if (/Edg\//.test(ua) || /Chrome\//.test(ua) || /Chromium/.test(ua) || /SamsungBrowser/.test(ua)) return 'chromium';
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}
// Firefox and iOS never fire beforeinstallprompt, so offer the button manually:
// after a short wait, show it in those browsers unless the app is already installed.
function akMaybeShowInstallRow() {
  if (_akInstallPrompt || akIsStandalone() || lsGet('anthkeys-installed', '') === '1') return;
  const kind = akBrowserKind();
  if (kind !== 'firefox' && kind !== 'firefox-mobile' && kind !== 'ios') return;
  const row = document.getElementById('installAppRow');
  if (row) row.hidden = false;
}
setTimeout(akMaybeShowInstallRow, 4000);
function akBrowserName() {
  const ua = navigator.userAgent || '';
  if (/Edg\//.test(ua)) return 'Edge';
  if (/OPR\//.test(ua) || /Opera/.test(ua)) return 'Opera';
  if (/Vivaldi/.test(ua)) return 'Vivaldi';
  if (/SamsungBrowser/.test(ua)) return 'Samsung Internet';
  if (/Firefox\//.test(ua)) return /Android|Mobile/.test(ua) ? 'Firefox (Android)' : 'Firefox';
  const isIOS = (/iPad|iPhone|iPod/.test(ua)) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'iPhone / iPad';
  if (/Chrome\//.test(ua) || /Chromium/.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari (Mac)';
  return '';
}
function akUpdateInstallSupportYourBrowser() {
  const el = document.getElementById('installSupportYours');
  if (!el) return;
  const name = akBrowserName();
  const kind = akBrowserKind();
  const statusKey = kind === 'chromium' ? 'install.support.onetap'
    : (kind === 'firefox' || kind === 'firefox-mobile' || kind === 'ios') ? 'install.support.manual'
    : 'install.support.no';
  el.textContent = tx('install.support.yours') + ': ' + (name || tx('install.support.other')) + ' \u2014 ' + tx(statusKey);
}
// Belt and braces: if Anthkeys is installed (webapp entry, remembered install or
// standalone display), keep every install affordance hidden.
function akHideInstallAffordances() {
  const row = document.getElementById('installAppRow');
  if (row) row.hidden = true;
  const banner = document.getElementById('installBanner');
  if (banner) banner.hidden = true;
}
(function() {
  if (!akIsStandalone() && lsGet('anthkeys-installed', '') !== '1') return;
  akHideInstallAffordances();
})();
(function() {
  if (!navigator.getInstalledRelatedApps) return;
  navigator.getInstalledRelatedApps().then(function(apps) {
    if (apps && apps.length) {
      _akInstallPrompt = null;
      lsSet('anthkeys-installed', '1');
      akHideInstallAffordances();
    }
  }).catch(function() {});
})();
// Tiny diagnostics line in About: what this device reports about installation.
(function() {
  const el = document.getElementById('installDiag');
  if (!el) return;
  function fill(related) {
    const modes = ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay', 'browser'];
    let mode = 'none';
    for (const m of modes) {
      if (window.matchMedia('(display-mode: ' + m + ')').matches) { mode = m; break; }
    }
    let flag = '';
    try { flag = lsGet('anthkeys-installed', ''); } catch (e) {}
    el.textContent = 'Install: display:' + mode
      + (window.navigator.standalone === true ? ' \u00b7 ios-standalone' : '')
      + ' \u00b7 remembered:' + (flag || 'none')
      + ' \u00b7 related:' + related;
  }
  if (navigator.getInstalledRelatedApps) {
    navigator.getInstalledRelatedApps().then(function(a) { fill(a.length); }).catch(function() { fill('err'); });
  } else {
    fill('n/a');
  }
})();
function showInstallHint() {
  const hint = document.getElementById('installHint');
  if (!hint) return;
  const steps = {
    'firefox': 'To install in Firefox: use the install icon in the address bar, or the \u2630 menu \u2192 Install.',
    'firefox-mobile': 'To install in Firefox: open the \u2630 menu and tap Install (Add to Home screen).',
    'ios': 'To install on iPhone/iPad: in Safari, tap the Share icon, then Add to Home Screen.'
  };
  hint.textContent = steps[akBrowserKind()] || 'To install: look for Install / Add to Home Screen in your browser\u2019s menu.';
  hint.hidden = false;
  setTimeout(function() { hint.hidden = true; }, 8000);
}
document.addEventListener('click', function(e) {
  const btn = e.target.closest ? e.target.closest('#btnInstallApp') : null;
  if (!btn) return;
  const row = document.getElementById('installAppRow');
  if (lsGet('anthkeys-installed', '') === '1' || akIsStandalone()) {
    if (row) row.hidden = true;
    return;
  }
  if (!_akInstallPrompt) { showInstallHint(); return; }
  const prompt = _akInstallPrompt;
  _akInstallPrompt = null;
  btn.disabled = true;
  const finish = function(accepted) {
    btn.disabled = false;
    if (accepted) lsSet('anthkeys-installed', '1');
    if (row) row.hidden = true;
  };
  try {
    prompt.prompt();
    prompt.userChoice.then(function(choice) { finish(choice && choice.outcome === 'accepted'); }, function() { finish(false); });
  } catch (err) {
    // The prompt can be refused (e.g. the app is already installed) — never leave the button stuck.
    finish(false);
  }
});


function notifyRoomName(id) {
  if (!id || id === synDeviceId()) return notifyText('sync.unknown', 'Unknown device');
  return syncPeerName(id) || notifyText('sync.unknown', 'Unknown device');
}

function notifyRoomJoin(name) {
  if (!notifySupported || !NOTIFY.roomsOn() || notifyState() !== 'granted') return;
  sendNotification(
    'room-join-' + Date.now(),
    notifyText('notify.room.join.title', 'Device joined'),
    notifyText('notify.room.join.body', '{0} joined your room').replace('{0}', name),
    'room-join'
  );
}

function notifyRoomRing(name) {
  if (!notifySupported || !NOTIFY.roomsOn() || notifyState() !== 'granted') return;
  sendNotification(
    'room-ring-' + Date.now(),
    notifyText('notify.room.ring.title', 'Ring'),
    notifyText('notify.room.ring.body', '{0} is looking for you').replace('{0}', name),
    'room-ring'
  );
}

function notifyRoomLeave(name) {
  if (!notifySupported || !NOTIFY.roomsOn() || notifyState() !== 'granted') return;
  sendNotification(
    'room-leave-' + Date.now(),
    notifyText('notify.room.leave.title', 'Device left'),
    notifyText('notify.room.leave.body', '{0} left your room').replace('{0}', name),
    'room-leave'
  );
}

function notifyRoomBatt(name, lvl) {
  if (!notifySupported || !NOTIFY.roomsOn() || notifyState() !== 'granted') return;
  sendNotification(
    'room-batt-' + Date.now(),
    notifyText('notify.room.batt.title', 'Battery low'),
    notifyText('notify.room.batt.body', '{0} is on {1}%').replace('{0}', name).replace('{1}', String(lvl)),
    'room-batt'
  );
}

function notifyRoomNote(from, text) {
  if (!notifySupported || !NOTIFY.roomsOn() || notifyState() !== 'granted') return;
  sendNotification(
    'room-note-' + Date.now(),
    notifyText('notify.room.note.title', 'Room note'),
    notifyText('notify.room.note.body', '{0}: {1}').replace('{0}', from).replace('{1}', text),
    'room-note'
  );
}

function renderNotifyUI() {
  const toggle = document.getElementById('toggleNotify');
  const status = document.getElementById('notifyStatus');
  const testBtn = document.getElementById('btnNotifyTest');
  const roomWrap = document.getElementById('notifyRoomWrap');
  const roomToggle = document.getElementById('toggleNotifyRoom');
  const state = notifyState();
  const on = NOTIFY.isEnabled() && state === 'granted';
  const roomsOn = on && NOTIFY.roomsEnabled();
  if (toggle) {
    toggle.classList.toggle('on', on);
    toggle.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  if (status) {
    const key = (state === 'granted' && !NOTIFY.isEnabled()) ? 'notify.state.off' : 'notify.state.' + state;
    status.textContent = notifyText(key, '');
  }
  if (roomWrap) roomWrap.hidden = !on;
  if (roomToggle) {
    roomToggle.classList.toggle('on', roomsOn);
    roomToggle.setAttribute('aria-checked', roomsOn ? 'true' : 'false');
  }
  if (testBtn) testBtn.hidden = state !== 'granted';
}


onId('toggleNotify', 'click', async function() {
  const want = !this.classList.contains('on');
  if (want) {
    const res = await requestNotifyPermission();
    if (res !== 'granted') {
      NOTIFY.set({ enabled: false });
      renderNotifyUI();
      return;
    }
    NOTIFY.set({ enabled: true });
  } else {
    NOTIFY.set({ enabled: false });
  }
  renderNotifyUI();
});

onId('toggleNotifyRoom', 'click', function() {
  NOTIFY.set({ rooms: !NOTIFY.roomsEnabled() });
  renderNotifyUI();
});


function showUpdateCheckResult(text) {
  const el = document.getElementById('updateCheckResult');
  if (!el) return;
  el.textContent = text || '';
  el.hidden = !text;
}

onId('btnCheckUpdate', 'click', async function() {
  const btn = this;
  const prev = btn.disabled;
  btn.disabled = true;
  showUpdateCheckResult(notifyText('notify.check.working', 'Checking\u2026'));
  // This button sits in About and works whether or not notifications are on,
  // so make sure the worker knows which build to compare against first.
  reportVersionToSW();
  const res = await askSWForUpdate(15000, true);
  btn.disabled = prev;
  const newer = res && res.state === 'available';
  if (newer) {
    showUpdateCheckResult(notifyText('notify.check.newer', 'v{ver} is ready. Open Anthkeys to update.').replace('{ver}', res.latest));
  } else if (res && res.state === 'current') {
    showUpdateCheckResult(notifyText('notify.check.upToDate', 'You are on the latest version.'));
  } else {
    showUpdateCheckResult(notifyText('notify.check.failed', 'Could not check just now. Try again later.'));
  }
});

onId('btnNotifyTest', 'click', async function() {
  const tip = randomTip();
  await sendNotification(
    'notify-test',
    notifyText('notify.test.title', 'Test notification'),
    tip || notifyText('notify.test.body', 'Notifications are working.'),
    'notify-test-' + Date.now(),
    true
  );
});

// ---- Register service worker (PWA) + update detection ----
let reloadOnUpdate = false;
if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.register('sw.js?v=44').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!reloadOnUpdate || refreshing) return;
    refreshing = true;
    reloadOnUpdate = false;
    location.reload();
  });
}

applyLanguage('en');

// ---- Refresh for updates ----
function refreshForUpdates() {
  reloadOnUpdate = true;
  const reload = () => location.reload();
  if (!('serviceWorker' in navigator)) { reload(); return; }
  navigator.serviceWorker.getRegistration().then(reg => {
    if (!reg) { reload(); return; }
    if (reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      return;
    }
    reg.update().then(reload).catch(reload);
  }).catch(reload);
}
onId('btnRefresh', 'click', refreshForUpdates);

// ---- Install prompt ----
(function() {
  const banner = document.getElementById('installBanner');
  if (!banner) return;
  if (akIsStandalone()) return;
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    banner.hidden = false;
  });
  document.getElementById('btnInstall')?.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    try {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch (err) { /* prompt refused — just hide */ }
    deferredPrompt = null;
    banner.hidden = true;
  });
  document.getElementById('btnInstallDismiss')?.addEventListener('click', () => {
    banner.hidden = true;
  });
})();

// ---- Custom anthkeys ----
let customAnthkeys = [];
function loadCustomAnthkeys() {
  try { customAnthkeys = JSON.parse(lsGet('anthkeys-custom') || '[]'); } catch(e) { customAnthkeys = []; }
}
function saveCustomAnthkeys() { lsSet('anthkeys-custom', JSON.stringify(customAnthkeys)); scheduleSyncPublish(); }
function renderCustomAnthkeys() {
  const list = document.getElementById('customAnthkeysList');
  if (!list) return;
  if (customAnthkeys.length === 0) {
    list.innerHTML = '<p style="font-size:.8rem;color:var(--text-variant);padding:.4rem 0" data-i18n="custom.none">No custom anthkeys yet</p>';
    return;
  }
  list.innerHTML = customAnthkeys.map((s, i) =>
    '<div style="display:flex;align-items:center;gap:.4rem;padding:.3rem 0;font-size:.8rem"><span style="flex:1;color:var(--text)">' + escHtml(s.action) + '</span><code style="background:var(--surface);padding:.15rem .4rem;border-radius:4px;color:var(--primary)">' + escHtml(s.anthkey) + '</code><button class="del-custom" data-idx="' + i + '" style="background:none;border:none;color:var(--error,#dc2626);cursor:pointer;font-size:.85rem;padding:.1rem">\u00d7</button></div>'
  ).join('');
  list.querySelectorAll('.del-custom').forEach(btn => {
    btn.addEventListener('click', () => {
      customAnthkeys.splice(parseInt(btn.dataset.idx), 1);
      saveCustomAnthkeys();
      renderCustomAnthkeys();
      renderAnthkeys();
    });
  });
}
var _escDiv = null;
function escHtml(s) { if (!_escDiv) _escDiv = document.createElement('div'); _escDiv.textContent = s; return _escDiv.innerHTML; }

// ---- Custom apps (your own app sections inside the Apps tab) ----
let customApps = [];
function loadCustomApps() {
  try { customApps = JSON.parse(lsGet('anthkeys-custom-apps') || '[]'); } catch(e) { customApps = []; }
}
function saveCustomApps() {
  lsSet('anthkeys-custom-apps', JSON.stringify(customApps));
  scheduleSyncPublish();
}
function customKbdHtml(raw) {
  const norm = String(raw || '').trim().replace(/\s*\+\s*/g, '+');
  if (!norm) return '';
  return norm.split(/\s+/).map(ch => ch.split('+').map(k => '<kbd>' + escHtml(k) + '</kbd>').join(' + ')).join(' ');
}
function renderCustomAppsRows() {
  const panel = document.getElementById('apps');
  if (!panel) return;
  panel.querySelectorAll('tr[data-custom-app]').forEach(tr => tr.remove());
  const tbody = panel.querySelector('tbody');
  if (!tbody || !customApps.length) return;
  const frag = document.createDocumentFragment();
  customApps.forEach(app => {
    const cat = document.createElement('tr');
    cat.className = 'category';
    cat.setAttribute('data-custom-app', app.id);
    const catTd = document.createElement('td');
    catTd.colSpan = 2;
    catTd.textContent = app.name;
    cat.appendChild(catTd);
    frag.appendChild(cat);
    (app.shortcuts || []).forEach(s => {
      const tr = document.createElement('tr');
      tr.setAttribute('data-custom-app', app.id);
      tr.setAttribute('data-app', 'custom:' + app.id);
      const tdA = document.createElement('td');
      tdA.textContent = s.action;
      const tdB = document.createElement('td');
      const html = customKbdHtml(s.anthkey);
      tdB.dataset.raw = html;
      tdB.innerHTML = html;
      tr.appendChild(tdA);
      tr.appendChild(tdB);
      decorateAppRow(tr);
      frag.appendChild(tr);
    });
  });
  tbody.appendChild(frag);
  if (typeof renderAnthkeys === 'function') renderAnthkeys();
}
function refreshAppsMenu() {
  const menu = document.getElementById('appsMenu');
  if (!menu) return;
  menu.innerHTML = '';
  delete menu.dataset.rendered;
  renderAppsMenu();
}
const _customAppsListEl = document.getElementById('customAppsList');
function renderCustomApps() {
  const list = document.getElementById('customAppsList');
  if (!list) return;
  if (!customApps.length) {
    list.innerHTML = '<p style="font-size:.8rem;color:var(--text-variant);padding:.4rem 0" data-i18n="custom-apps.none">No custom apps yet</p>';
    return;
  }
  const delAppT = tx('custom-apps.delete-app');
  const addScT = tx('custom-apps.add-shortcut');
  const inStyle = 'flex:1;min-width:0;box-sizing:border-box;padding:.35rem .5rem;font-size:.8rem;border:1px solid var(--outline-variant);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:var(--size) var(--font)';
  const delBtn = 'background:none;border:none;color:var(--error,#dc2626);cursor:pointer;font-size:.85rem;padding:.1rem';
  list.innerHTML = customApps.map((app, i) => {
    const rows = (app.shortcuts || []).map((s, j) =>
      '<div style="display:flex;align-items:center;gap:.4rem;padding:.15rem 0;font-size:.8rem">' +
      '<span style="flex:1;color:var(--text)">' + escHtml(s.action) + '</span>' +
      '<code style="background:var(--surface);padding:.15rem .4rem;border-radius:4px;color:var(--primary)">' + escHtml(s.anthkey) + '</code>' +
      '<button type="button" class="del-ca-shortcut" data-app="' + i + '" data-idx="' + j + '" title="' + escHtml(tx('custom-apps.add-shortcut')) + '" aria-label="' + escHtml(tx('custom-apps.add-shortcut')) + '" style="' + delBtn + '">\u00d7</button></div>'
    ).join('');
    return '<div style="border-bottom:1px solid var(--outline-variant);padding:.35rem 0">' +
      '<div style="display:flex;align-items:center;gap:.4rem;font-size:.85rem">' +
      '<strong style="flex:1;color:var(--text)">' + escHtml(app.name) + '</strong>' +
      '<button type="button" class="del-ca-app" data-idx="' + i + '" data-i18n-title="custom-apps.delete-app" title="' + escHtml(delAppT) + '" aria-label="' + escHtml(delAppT) + '" style="' + delBtn + '">\u00d7</button></div>' +
      rows +
      '<div class="ca-add-row" style="display:flex;gap:.4rem;padding:.25rem 0">' +
      '<input class="ca-action" data-i18n-placeholder="custom.action-placeholder" placeholder="Action name" style="' + inStyle + '">' +
      '<input class="ca-anthkey" data-i18n-placeholder="custom.anthkey-placeholder" placeholder="Shortcut (e.g. Ctrl+Shift+Z)" style="' + inStyle + '">' +
      '<button type="button" class="ca-add theme-opt" data-app="' + i + '" data-i18n-title="custom-apps.add-shortcut" title="' + escHtml(addScT) + '" aria-label="' + escHtml(addScT) + '" style="flex:0 0 auto;width:auto;justify-content:center;padding:.35rem .6rem">+</button></div></div>';
  }).join('');
}
function onCustomAppsChanged() {
  saveCustomApps();
  renderCustomApps();
  renderCustomAppsRows();
  refreshAppsMenu();
}
onId('btnAddCustomApp', 'click', () => {
  const input = document.getElementById('customAppNameInput');
  if (!input) return;
  const name = input.value.trim();
  if (!name) return;
  customApps.push({ id: 'app' + Date.now().toString(36), name: name, shortcuts: [] });
  onCustomAppsChanged();
  input.value = '';
});
if (_customAppsListEl) {
  _customAppsListEl.addEventListener('click', ev => {
    const t = ev.target;
    const delApp = t && t.closest ? t.closest('.del-ca-app') : null;
    const delSc = t && t.closest ? t.closest('.del-ca-shortcut') : null;
    const addSc = t && t.closest ? t.closest('.ca-add') : null;
    if (delApp) {
      const idx = parseInt(delApp.dataset.idx, 10);
      if (!isNaN(idx) && customApps[idx]) { customApps.splice(idx, 1); onCustomAppsChanged(); }
      return;
    }
    if (delSc) {
      const app = customApps[parseInt(delSc.dataset.app, 10)];
      const idx = parseInt(delSc.dataset.idx, 10);
      if (app && !isNaN(idx)) { app.shortcuts.splice(idx, 1); onCustomAppsChanged(); }
      return;
    }
    if (addSc) {
      const app = customApps[parseInt(addSc.dataset.app, 10)];
      if (!app) return;
      const wrap = addSc.closest('.ca-add-row');
      const a = wrap ? wrap.querySelector('.ca-action').value.trim() : '';
      const k = wrap ? wrap.querySelector('.ca-anthkey').value.trim() : '';
      if (!a || !k) return;
      app.shortcuts.push({ action: a, anthkey: k });
      onCustomAppsChanged();
    }
  });
  _customAppsListEl.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') {
      const row = ev.target.closest ? ev.target.closest('.ca-add-row') : null;
      if (row) { ev.preventDefault(); const btn = row.querySelector('.ca-add'); if (btn) btn.click(); }
    }
  });
}
function mergeCustomApps(localA, incomingA) {
  const out = localA.slice();
  (incomingA || []).forEach(inc => {
    if (!inc || typeof inc !== 'object' || !inc.id) return;
    const i = out.findIndex(a => a.id === inc.id);
    if (i === -1) {
      out.push({ id: inc.id, name: inc.name || '', shortcuts: (inc.shortcuts || []).slice() });
      return;
    }
    const known = new Set((out[i].shortcuts || []).map(s => String(s.action || '').toLowerCase()));
    (inc.shortcuts || []).forEach(s => {
      const k = String(s.action || '').toLowerCase();
      if (!k || known.has(k)) return;
      out[i].shortcuts.push(s);
      known.add(k);
    });
    if (!out[i].name && inc.name) out[i].name = inc.name;
  });
  return out;
}

// ---- Search across all platforms (#13) ----
let searchEverywhere = false;
const searchEverywhereBtn = document.getElementById('searchEverywhere');
function setSearchEverywhere(on) {
  searchEverywhere = !!on;
  if (searchEverywhereBtn) {
    searchEverywhereBtn.classList.toggle('active', searchEverywhere);
    searchEverywhereBtn.setAttribute('aria-pressed', searchEverywhere ? 'true' : 'false');
  }
  applyView();
}
if (searchEverywhereBtn) {
  searchEverywhereBtn.addEventListener('click', () => {
    setSearchEverywhere(!searchEverywhere);
    saveSettings();
  });
}

// ---- Init ----
loadCustomAnthkeys();
renderCustomAnthkeys();
loadCustomApps();
renderCustomApps();

// ---- Version badge + update notification ----
let APP_VERSION = '';
function verCmp(a, b) {
  const pa = String(a || '').split('.').map(x => parseInt(x) || 0);
  const pb = String(b || '').split('.').map(x => parseInt(x) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}
(function() {
  const verEl = document.getElementById('appVersion');
  const verScript = document.querySelector('script[src*="anthkeys.js"]');
  if (verEl && verScript) {
    const m = verScript.getAttribute('src').match(/[?&]v=(\d+(?:\.\d+){0,2})/);
    if (m) {
      APP_VERSION = m[1];
      const span = verEl.querySelector('span') || verEl;
      span.textContent = 'v' + APP_VERSION;
      // The manual check lives in About, so name the running build there too.
      const inlineVer = document.getElementById('appVersionInline');
      if (inlineVer) inlineVer.textContent = 'v' + APP_VERSION;
      const helpChip = Array.from(document.querySelectorAll('.help-tip kbd')).find(k => /^v\d/.test(k.textContent));
      if (helpChip) {
        helpChip.textContent = 'v' + APP_VERSION;
      }
      let hl = lsGet('anthkeys-highlight-version', '');
      if (verCmp(hl, APP_VERSION) !== 0 && lsGet('anthkeys-last-version') === String(APP_VERSION)) {
        hl = String(APP_VERSION);
        lsSet('anthkeys-highlight-version', hl);
        lsSet('anthkeys-highlight-at', String(Date.now()));
      }
      if (verCmp(hl, APP_VERSION) === 0) {
        const hlAt = parseInt(lsGet('anthkeys-highlight-at', '0'), 10) || 0;
        if (!hlAt || Date.now() - hlAt < 259200000) {
          verEl.classList.add('pill-new');
          const badge = document.getElementById('settingsBadge');
          if (badge) {
            badge.hidden = false;
            badge.title = wnBadgeTitle();
          }
        }
      }
    }
    verEl.addEventListener('click', onVersionBadgeClick);
    // The settings dot is its own control: tapping it goes straight to What's new.
    const dot = document.getElementById('settingsBadge');
    if (dot) dot.addEventListener('click', e => { e.stopPropagation(); openWhatsNew(); });
  }
})();
function wnBadgeTitle() {
  return 'Check out what\u2019s new in Anthkeys v' + APP_VERSION;
}
var VERSION_ANIMS = ['vx-squash', 'vx-wiggle', 'vx-spin', 'vx-flip', 'vx-flop', 'vx-pulse', 'vx-jiggle', 'vx-swing', 'vx-bounce', 'vx-teeter', 'vx-squeeze', 'vx-stretch', 'vx-shakex', 'vx-shakey', 'vx-flash', 'vx-heart', 'vx-wobble', 'vx-rattle', 'vx-zoom', 'vx-roll', 'vx-leap', 'vx-blob'];
function playVersionAnim(el) {
  if (!el) return;
  const anim = VERSION_ANIMS[Math.floor(Math.random() * VERSION_ANIMS.length)];
  const v = anim + ' .6s cubic-bezier(.34,1.56,.64,1)';
  el.style.animation = 'none';
  el.style.setProperty('--vx-anim', 'none');
  void el.offsetWidth;
  el.style.animation = v;
  el.style.setProperty('--vx-anim', v);
}
function onVersionBadgeClick() {
  const pill = document.getElementById('appVersion');
  if (pill) playVersionAnim(pill.querySelector('span') || pill);
  openWhatsNew();
}
function openWhatsNew() {
  showSettings();
  const aboutTab = document.querySelector('.settings-tab[data-settings-tab="about"]');
  if (aboutTab && !aboutTab.classList.contains('active')) {
    aboutTab.click();
  }
  const about = document.getElementById('setting-about');
  if (about) {
    about.classList.add('open');
  }
  const pill = document.getElementById('appVersion');
  if (pill) {
    pill.classList.remove('pill-new');
  }
  if (APP_VERSION) lsSet('anthkeys-seen-version', String(APP_VERSION));
  const badge = document.getElementById('settingsBadge');
  if (badge) badge.hidden = true;
}
function initWhatsNewSelect() {
  const sel = document.getElementById('whatsnewSelect');
  if (!sel) return;
  const entries = Array.from(sel.parentElement.querySelectorAll('.wn-entry'));
  if (!entries.length) return;
  const verOf = e => (e.querySelector('.wn-ver')?.childNodes[0]?.textContent || '').trim();
  entries.forEach((e, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = verOf(e);
    sel.appendChild(opt);
  });
  const show = i => entries.forEach((e, idx) => e.style.display = idx === i ? '' : 'none');
  sel.addEventListener('change', () => show(parseInt(sel.value)));
  show(0);
}
initWhatsNewSelect();
function cachedJsVersion() {
  if (!('caches' in window)) return Promise.resolve(null);
  return caches.keys()
    .then(names => Promise.all(names.map(n => caches.open(n).then(c => c.keys()))))
    .then(keysArr => {
      for (const keys of keysArr) {
        for (const req of keys) {
          const m = req.url.match(/js\/anthkeys\.js\?v=(\d+(?:\.\d+){0,2})/);
          if (m) return m[1];
        }
      }
      return null;
    })
    .catch(() => null);
}
function showUpdateNotification() {
  // Silent by design: the service worker swaps the new build in on its own, so
  // there is nothing to announce. All that is left is marking the version pill
  // and the What's New entry so the change is findable when they look.
  const badge = document.getElementById('settingsBadge');
  if (badge) {
    badge.hidden = false;
    badge.title = wnBadgeTitle();
  }
  lsSet('anthkeys-last-version', String(APP_VERSION));
  lsSet('anthkeys-highlight-version', String(APP_VERSION));
  lsSet('anthkeys-highlight-at', String(Date.now()));
  const pill = document.getElementById('appVersion');
  if (pill) pill.classList.add('pill-new');
}
function checkForUpdate() {
  if (!APP_VERSION) return;
  let last = '';
  try { last = lsGet('anthkeys-last-version') || ''; } catch(e) { }
  if (last && verCmp(last, APP_VERSION) >= 0) return;
  if (last) { showUpdateNotification(); return; }
  cachedJsVersion().then(seed => {
    if (seed && verCmp(seed, APP_VERSION) < 0) showUpdateNotification();
    else lsSet('anthkeys-last-version', String(APP_VERSION));
  });
}

document.querySelectorAll('.panel table tr:not(.category) td:last-child, .note kbd').forEach(el => {
  if (el.tagName === 'TD') el.dataset.raw = el.innerHTML;
  else if (el.tagName === 'KBD') el.dataset.raw = el.textContent;
});
renderAnthkeys();

// ---- Load saved settings ----
// (moved below click handlers and accents init)

// ---- Event listeners ----
const AK_TAB_IDS = ['windows', 'macos', 'linux', 'chromeos', 'apps'];
function selectPlatformTab(tab, smoothScroll) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  tab.classList.add('active');
  const pnl = document.getElementById(tab.dataset.tab);
  if (pnl) pnl.classList.add('active');
  const scrollArea = document.querySelector('.scroll-area');
  if (scrollArea && smoothScroll) scrollArea.scrollTo({ top: 0, behavior: 'smooth' });
  updateCompareOptions();
  buildModBar();
  applyCategoryFilter();
  showDailyTip();
  lsSet('anthkeys-last-tab', tab.dataset.tab);
}
// Reopen on whichever platform the reader was last looking at.
function restorePlatformTab() {
  const saved = lsGet('anthkeys-last-tab', '');
  if (AK_TAB_IDS.indexOf(saved) === -1) return;
  const tab = document.querySelector('.tab[data-tab="' + saved + '"]');
  if (tab) selectPlatformTab(tab, false);
}
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => selectPlatformTab(tab, true));
});

// ---- Back to top ----
(function () {
  const btn = document.getElementById('backToTop');
  const sc = document.querySelector('.scroll-area');
  if (!btn || !sc) return;
  sc.addEventListener('scroll', () => {
    btn.classList.toggle('show', sc.scrollTop > 320);
  }, { passive: true });
  btn.addEventListener('click', () => {
    sc.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

// ---- Compare mode ----
onId('btnCompare', 'click', () => {
  const btn = document.getElementById('btnCompare');
  const pick = document.getElementById('comparePick');
  if (!btn) return;
  const on = btn.classList.toggle('active');
  if (pick) pick.hidden = !on;
  if (on) {
    const cur = document.querySelector('.tab.active')?.dataset.tab;
    const first = [...document.querySelectorAll('.cmp-opt')].find(o => o.dataset.cmp !== cur);
    comparePlatform = first ? first.dataset.cmp : null;
  } else {
    comparePlatform = null;
  }
  updateCompareOptions();
  applyCategoryFilter();
});
document.querySelectorAll('.cmp-opt').forEach(o => {
  o.addEventListener('click', () => {
    if (o.disabled) return;
    document.querySelectorAll('.cmp-opt').forEach(x => x.classList.remove('active'));
    o.classList.add('active');
    comparePlatform = o.dataset.cmp;
    applyCategoryFilter();
  });
});

document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.addEventListener('click', () => {
    document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    const settingsPanel = document.getElementById('settings-' + tab.dataset.settingsTab);
    if (settingsPanel) {
      settingsPanel.classList.add('active');
      settingsPanel.querySelectorAll('.setting-group').forEach(g => g.classList.remove('open'));
    }
  });
});

function showSettings() {
  const overlay = document.getElementById('settingsOverlay');
  if (overlay) {
    const searchInput = document.getElementById('settingsSearch');
    if (searchInput) { searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); }
    overlay.querySelectorAll('.setting-group').forEach(g => g.classList.remove('open'));
    overlay.classList.add('open');
    const activeTab = overlay.querySelector('.settings-tab.active');
    if (activeTab) {
      const panel = document.getElementById('settings-' + activeTab.dataset.settingsTab);
      if (panel) {
        document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
        panel.classList.add('active');
      }
    }
  }
}
function hideSettings() {
  const overlay = document.getElementById('settingsOverlay');
  if (overlay) overlay.classList.remove('open');
}
onId('btnSettings', 'click', showSettings);
onId('settingsClose', 'click', hideSettings);
onId('settingsOverlay', 'click', e => {
  if (e.target === e.currentTarget) hideSettings();
});

// ---- Help (in Settings on desktop only; removed on mobile) ----
function isTouchDevice() {
  return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
}
function showHelp() {
  if (isTouchDevice()) return;
  showSettings();
  const aboutTab = document.querySelector('.settings-tab[data-settings-tab="about"]');
  if (aboutTab && !aboutTab.classList.contains('active')) {
    aboutTab.click();
  }
  const g = document.getElementById('setting-help');
  if (g) {
    g.classList.remove('open');
    void g.offsetHeight;
    g.classList.add('open');
    setTimeout(() => g.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
}

// ---- Dark mode quick toggle ----
function setThemeToggleIcon(isDark) {
  const btn = document.getElementById('btnThemeToggle');
  if (!btn) return;
  btn.innerHTML = isDark ? '&#127769;' : '&#9728;&#65039;';
}
onId('btnThemeToggle', 'click', () => {
  const isDark = document.body.classList.contains('dark');
  const wp = WP_THEMES.find(t => document.body.classList.contains(t));
  withBgCrossfade(() => {
    document.body.classList.remove('light','dark');
    document.body.classList.add(isDark ? 'light' : 'dark');
    if (wp) document.body.classList.add('has-accent-wp');
  });
  setThemeToggleIcon(isDark);
  if (!wp) {
    document.querySelectorAll('[data-theme].active').forEach(b => b.classList.remove('active'));
    const themeBtn = document.querySelector('[data-theme="' + (isDark ? 'light' : 'dark') + '"]');
    if (themeBtn) themeBtn.classList.add('active');
  }
  saveSettings();
});

// ---- Settings search ----
onId('settingsSearch', 'input', function() {
  const q = this.value.toLowerCase().trim();
  document.querySelectorAll('.settings-panel').forEach(panel => {
    panel.querySelectorAll('.setting-group').forEach(g => {
      if (!q) {
        g.style.display = '';
        return;
      }
      const text = (g.querySelector('h2')?.textContent || '') + ' ' + (g.querySelector('.setting-body')?.textContent || '');
      g.style.display = text.toLowerCase().includes(q) ? '' : 'none';
    });
  });
});

function isAutoDark() {
  const h = new Date().getHours();
  return h >= 19 || h < 7;
}
function applyAutoTheme() {
  document.body.classList.add(isAutoDark() ? 'dark' : 'light');
}
setInterval(() => {
  const active = document.querySelector('.theme-opt[data-theme].active');
  if (!active || active.dataset.theme !== 'auto') return;
  const wantDark = isAutoDark();
  if (document.body.classList.contains('dark') !== wantDark) {
    document.body.classList.remove('light', 'dark');
    document.body.classList.add(wantDark ? 'dark' : 'light');
  }
}, 60000);

const WP_THEMES = ['ocean','forest','sunset','lavender','midnight','coral','mint','sky','rose','amber','slate','cherry','tundra','nebula','sakura','emerald','peach','storm','desert','glade','aurora','cocoa','twilight','arctic','meadow','volcano','lagoon','autumn','blossom','canyon','frost','galaxy'];
function syncAccentWp(theme) {
  document.body.classList.toggle('has-accent-wp', WP_THEMES.includes(theme));
}
// Background transitions are plain CSS again (v52.10 style): body::before owns
// the layer and carries the background-colour / background-image transitions,
// so the theme handlers just swap classes and variables and the browser blends
// compatible backgrounds (gradients and colours) while images swap cleanly.
function withBgCrossfade(mutate) { mutate(); }
let preservedWp = null;
function preserveWallpaperForDark() {
  if (preservedWp) return;
  const accent = WP_THEMES.find(t => document.body.classList.contains(t));
  if (!accent) return;
  const img = getComputedStyle(document.body).getPropertyValue('--bg-img').trim();
  if (img && img !== 'none') {
    document.body.style.setProperty('--bg-img', img);
    preservedWp = img;
  }
}
function clearPreservedWp() {
  if (preservedWp && document.body.style.getPropertyValue('--bg-img').trim() === preservedWp) {
    document.body.style.removeProperty('--bg-img');
  }
  preservedWp = null;
}

document.querySelectorAll('.theme-opt[data-theme]').forEach(opt => {
  opt.addEventListener('click', () => {
    const theme = opt.dataset.theme;
    if (WP_THEMES.includes(theme)) {
      document.querySelectorAll('.theme-opt[data-theme]').forEach(t => t.classList.remove('active'));
      opt.classList.add('active');
      const wasDark = document.body.classList.contains('dark');
      withBgCrossfade(() => {
        clearPreservedWp();
        document.body.classList.remove('light','dark','ocean','forest','sunset','lavender','midnight','coral','mint','sky','rose','amber','slate','cherry','tundra','nebula','sakura','emerald','peach','storm','desert','glade','aurora','cocoa','twilight','arctic','meadow','volcano','lagoon','autumn','blossom','canyon','frost','galaxy');
        if (wasDark) document.body.classList.add('dark');
        document.body.classList.add(theme);
        syncAccentWp(theme);
      });
      refreshWallpaperAccent();
      saveSettings();
      return;
    }
    const wp = WP_THEMES.find(t => document.body.classList.contains(t));
    if (wp) {
      const wantDark = theme === 'dark' || (theme === 'device' && window.matchMedia('(prefers-color-scheme: dark)').matches) || (theme === 'auto' && isAutoDark());
      withBgCrossfade(() => {
        document.body.classList.remove('light','dark');
        document.body.classList.add(wantDark ? 'dark' : 'light');
        document.body.classList.add('has-accent-wp');
      });
      document.querySelectorAll('.theme-opt[data-theme]').forEach(t => t.classList.remove('active'));
      const wpBtn = document.querySelector('.theme-opt[data-theme="' + wp + '"]');
      if (wpBtn) wpBtn.classList.add('active');
      saveSettings();
      return;
    }
    document.querySelectorAll('.theme-opt[data-theme]').forEach(t => t.classList.remove('active'));
    opt.classList.add('active');
    withBgCrossfade(() => {
      preserveWallpaperForDark();
      const wantDark = theme === 'dark' || (theme === 'device' && window.matchMedia('(prefers-color-scheme: dark)').matches) || (theme === 'auto' && isAutoDark());
      document.body.classList.remove('light','dark','ocean','forest','sunset','lavender','midnight','coral','mint','sky','rose','amber','slate','cherry','tundra','nebula','sakura','emerald','peach','storm','desert','glade','aurora','cocoa','twilight','arctic','meadow','volcano','lagoon','autumn','blossom','canyon','frost','galaxy');
      if (theme === 'light') {
        document.body.classList.add('light');
      } else if (theme === 'dark') {
        document.body.classList.add('dark');
      } else if (theme === 'device') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.body.classList.add(prefersDark ? 'dark' : 'light');
      } else if (theme === 'auto') {
        applyAutoTheme();
      }
      syncAccentWp(theme);
      if (preservedWp) document.body.classList.add('has-accent-wp');
    });
    refreshWallpaperAccent();
    saveSettings();
  });
});

const accents = {
  gold: ['#C98910','#F2D896','201,137,16','242,216,150'],
  blue: ['#0A59DA','#93B8F6','10,89,218','147,184,246'],
  green: ['#16A34A','#8CE6B2','22,163,74','140,230,178'],
  pink: ['#D63384','#F2A9CE','214,51,132','242,169,206'],
  purple: ['#7C3AED','#C3A8F9','124,58,237','195,168,249'],
  red: ['#DC2626','#F2A5A5','220,38,38','242,165,165'],
  teal: ['#0D9488','#83E5DC','13,148,136','131,229,220'],
  orange: ['#EA580C','#F9B586','234,88,12','249,181,134'],
  indigo: ['#4F46E5','#B7B3F4','79,70,229','183,179,244'],
  cyan: ['#0891B2','#8ADFF2','8,145,178','138,223,242'],
  lime: ['#65A30D','#CDED8F','101,163,13','205,237,143'],
  fuchsia: ['#C026D3','#E9A6F0','192,38,211','233,166,240'],
  grape: ['#8E24C9','#D0A7EF','142,36,201','208,167,239'],
  tangerine: ['#F97316','#FCC08F','249,115,22','252,192,143'],
  'sky-blue': ['#0284C7','#93D5F5','2,132,199','147,213,245'],
  'warm-gray': ['#8A6D5C','#D6C6BA','138,109,92','214,198,186'],
  mocha: ['#A4511E','#F0BC8F','164,81,30','240,188,143'],
  'ocean-deep': ['#0369A1','#8FD0EE','3,105,161','143,208,238'],
  crimson: ['#B91C4C','#EFA9C2','185,28,76','239,169,194'],
  violet: ['#6D28D9','#C3A7F4','109,40,217','195,167,244'],
  amber: ['#D97706','#F8CB7F','217,119,6','248,203,127'],
  jade: ['#059669','#8BE8C4','5,150,105','139,232,196'],
  ruby: ['#BE123C','#F0ABC0','190,18,60','240,171,192'],
  candy: ['#E11D48','#F7A9BB','225,29,72','247,169,187'],
  azure: ['#2563EB','#A6C2F8','37,99,235','166,194,248'],
  peach: ['#F43F5E','#F9A9B6','244,63,94','249,169,182'],
  slate: ['#475569','#B9C4D0','71,85,105','185,196,208'],
  tulip: ['#9333EA','#D0A9F5','147,51,234','208,169,245']
};
// Expose accents for loadSettings
window.accents = accents;

function _hexRgb(hex) {
  return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)].join(',');
}
const gradientAccents = {
  sunset: ['#F97316','#D946EF'],
  ocean: ['#0EA5E9','#6366F1'],
  forest: ['#22C55E','#0D9488'],
  candy: ['#EC4899','#8B5CF6'],
  'gold-blaze': ['#F59E0B','#EF4444'],
  aurora: ['#34D399','#38BDF8'],
  royal: ['#6366F1','#A855F7'],
  ember: ['#F43F5E','#F97316'],
  'rose-gold': ['#FB7185','#F59E0B'],
  'grape-soda': ['#A855F7','#F472B6'],
  'mint-fresh': ['#4ADE80','#34D399'],
  iceberg: ['#38BDF8','#818CF8'],
  'peach-sorbet': ['#FDE047','#F97316'],
  serenity: ['#818CF8','#F472B6'],
  'lime-pop': ['#A3E635','#14B8A6'],
  twilight: ['#6366F1','#E879F9']
};
window.gradientAccents = gradientAccents;
function renderGradientAccents() {
  const g = document.getElementById('gradientAccents');
  if (!g || g.dataset.rendered) return;
  g.dataset.rendered = '1';
  Object.keys(gradientAccents).forEach(id => {
    const gc = gradientAccents[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gradient-opt';
    b.dataset.gradient = id;
    b.style.background = 'linear-gradient(135deg,' + gc[0] + ',' + gc[1] + ')';
    b.title = id;
    b.addEventListener('click', () => applyGradientAccent(id));
    g.appendChild(b);
  });
}
function applyGradientAccent(id) {
  const gc = gradientAccents[id];
  if (!gc) return;
  setWallpaperAccentFollow(false);
  document.querySelectorAll('.accent-opt').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.gradient-opt').forEach(b => b.classList.remove('active'));
  const cust = document.getElementById('customAccentBtn');
  if (cust) cust.classList.remove('active');
  const sel = document.querySelector('.gradient-opt[data-gradient="' + id + '"]');
  if (sel) sel.classList.add('active');
  document.body.style.setProperty('--accent-1', gc[0]);
  document.body.style.setProperty('--accent-2', gc[1]);
  document.body.style.setProperty('--accent-rgb', _hexRgb(gc[0]));
  document.body.style.setProperty('--accent-2-rgb', _hexRgb(gc[1]));
  document.body.style.setProperty('--primary', gc[0]);
  const hp = document.getElementById('customHslPanel');
  if (hp) hp.hidden = true;
  updateAccentPreview();
  saveSettings();
}
renderGradientAccents();
function clearAccentSelections() {
  document.querySelectorAll('.accent-opt').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.gradient-opt').forEach(b => b.classList.remove('active'));
  const cust = document.getElementById('customAccentBtn');
  if (cust) cust.classList.remove('active');
  const hp = document.getElementById('customHslPanel');
  if (hp) hp.hidden = true;
}

document.querySelectorAll('.accent-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    clearAccentSelections();
    btn.classList.add('active');
    setWallpaperAccentFollow(false);
    const c = accents[btn.dataset.accent];
    document.body.style.setProperty('--accent-1', c[0]);
    document.body.style.setProperty('--accent-2', c[1]);
    document.body.style.setProperty('--accent-rgb', c[2]);
    document.body.style.setProperty('--accent-2-rgb', c[3]);
    document.body.style.setProperty('--primary', c[0]);
    updateAccentPreview();
    saveSettings();
  });
});

function updateAccentPreview() {
  const el = document.getElementById('accentPreviewHex');
  if (!el) return;
  const c = getComputedStyle(document.body).getPropertyValue('--accent-1').trim() || '#D87C08';
  el.textContent = c.toUpperCase();
}
updateAccentPreview();

const _customAccentBtn = document.getElementById('customAccentBtn');
const _customAccentCopy = document.getElementById('customAccentCopy');
function applyCustomAccent(hex, keepWallpaperFollow) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  if (!keepWallpaperFollow) setWallpaperAccentFollow(false);
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  const r2 = Math.min(255, r + 40);
  const g2 = Math.min(255, g + 40);
  const b2 = Math.min(255, b + 40);
  const hex2 = '#' + [r2,g2,b2].map(v => v.toString(16).padStart(2,'0')).join('');
  document.querySelectorAll('.accent-opt').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.gradient-opt').forEach(b => b.classList.remove('active'));
  _customAccentBtn.classList.add('active');
  document.body.style.setProperty('--accent-1', hex);
  document.body.style.setProperty('--accent-2', hex2);
document.body.style.setProperty('--accent-rgb', [r,g,b].join(','));
    document.body.style.setProperty('--accent-2-rgb', [r2,g2,b2].join(','));
    document.body.style.setProperty('--primary', hex);
    const sw = document.getElementById('customAccentSwatch');
    if (sw) sw.style.background = 'linear-gradient(135deg,' + hex + ',' + hex2 + ')';
    syncHslSliders(hex);
    updateAccentPreview();
    saveSettings();
    return true;
}
const _customSwatch = document.getElementById('customAccentSwatch');
const _hslHue = document.getElementById('hslHue');
const _hslSat = document.getElementById('hslSat');
const _hslBright = document.getElementById('hslBright');
function currentCustomHex() {
  const body = document.body.style.getPropertyValue('--accent-1').trim();
  return /^#[0-9a-fA-F]{6}$/.test(body) ? body : '#f7971e';
}
function _hexToHsv(hex) {
  const r = parseInt(hex.slice(1,3),16) / 255;
  const g = parseInt(hex.slice(3,5),16) / 255;
  const b = parseInt(hex.slice(5,7),16) / 255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return [Math.round(h), Math.round(s), Math.round(v)];
}
function _hsvToHex(h, s, v) {
  s /= 100; v /= 100;
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  let rgb;
  if (h < 60) rgb = [c,x,0]; else if (h < 120) rgb = [x,c,0]; else if (h < 180) rgb = [0,c,x];
  else if (h < 240) rgb = [0,x,c]; else if (h < 300) rgb = [x,0,c]; else rgb = [c,0,x];
  const cn = n => Math.round((n + m) * 255).toString(16).padStart(2,'0');
  return '#' + cn(rgb[0]) + cn(rgb[1]) + cn(rgb[2]);
}
function syncHslSliders(hex) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) hex = currentCustomHex();
  const hsv = _hexToHsv(hex);
  const map = { hslHue: hsv[0], hslSat: hsv[1], hslBright: hsv[2] };
  Object.keys(map).forEach(id => {
    const el = document.getElementById(id);
    if (el && String(el.value) !== String(map[id])) el.value = map[id];
  });
  const nums = { hslNumHue: hsv[0], hslNumSat: hsv[1], hslNumBright: hsv[2] };
  Object.keys(nums).forEach(id => {
    const el = document.getElementById(id);
    if (el && el.textContent !== String(nums[id])) el.textContent = nums[id];
  });
}
function toggleHslPanel(force) {
  const p = document.getElementById('customHslPanel');
  if (!p) return;
  const wasHidden = p.hidden;
  if (force !== undefined) p.hidden = !force;
  else p.hidden = !wasHidden;
  if (p.hidden === false) syncHslSliders(currentCustomHex());
}
if (_customAccentBtn) {
  _customAccentBtn.addEventListener('click', () => {
    applyCustomAccent(currentCustomHex());
    toggleHslPanel(true);
  });
}
if (_customSwatch) {
  _customSwatch.addEventListener('click', () => toggleHslPanel());
}
[_hslHue, _hslSat, _hslBright].forEach(sl => {
  if (!sl) return;
  sl.addEventListener('input', () => {
    const hex = _hsvToHex(parseInt(_hslHue.value,10), parseInt(_hslSat.value,10), parseInt(_hslBright.value,10));
    const nId = sl === _hslHue ? 'hslNumHue' : sl === _hslSat ? 'hslNumSat' : 'hslNumBright';
    const n = document.getElementById(nId);
    if (n && n.textContent !== sl.value) n.textContent = sl.value;
    applyCustomAccent(hex);
  });
})
if (_customAccentCopy) {
  _customAccentCopy.addEventListener('click', () => {
    const hex = document.body.style.getPropertyValue('--accent-1').trim() || '#f7971e';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hex.toUpperCase()).then(() => showToastMsg(tx('msg.copied'))).catch(() => {});
    }
  });
}
function _clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
function _toHex(r, g, b) {
  const rr = _clamp255(r), gg = _clamp255(g), bb = _clamp255(b);
  if (rr === 0 && gg === 0 && bb === 0) return null;
  if (rr === 0 && gg === 255 && bb === 0) return null;
  if (rr === 0 && gg === 128 && bb === 0) return null;
  return '#' + [rr, gg, bb].map(v => v.toString(16).padStart(2, '0')).join('');
}
function _srgbFromLinear(v) {
  return v > 0.0031308 ? (1.055 * Math.pow(v, 1 / 2.4) - 0.055) : (12.92 * v);
}
function _labToRgb(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const fx3 = Math.pow(fx, 3), fz3 = Math.pow(fz, 3);
  const xr = fx3 > 0.008856 ? fx3 : (fx - 16 / 116) / 7.787;
  const yr = L > 8 ? Math.pow(fy, 3) : L / 903.3;
  const zr = fz3 > 0.008856 ? fz3 : (fz - 16 / 116) / 7.787;
  let X = xr * 0.96422, Y = yr, Z = zr * 0.82521;
  const X65 = 0.9554734527042182 * X + -0.023098536874261423 * Y + 0.0632593086610217 * Z;
  const Y65 = -0.028369706963208136 * X + 1.0099954580058226 * Y + 0.021041398966943008 * Z;
  const Z65 = 0.012314001688319899 * X + -0.020507696433477912 * Y + 1.3303659366080753 * Z;
  const r = 3.2404542 * X65 - 1.5371385 * Y65 - 0.4985314 * Z65;
  const g = -0.9692660 * X65 + 1.8760108 * Y65 + 0.0415560 * Z65;
  const b2 = 0.0556434 * X65 - 0.2040259 * Y65 + 1.0572252 * Z65;
  return [_srgbFromLinear(r), _srgbFromLinear(g), _srgbFromLinear(b2)].map(v => v * 255);
}
function _oklabToRgb(L, a, b) {
  const l = L + 0.3963377774 * a + 0.2158037573 * b;
  const m = L - 0.1055613458 * a - 0.0638541728 * b;
  const s = L - 0.0894841775 * a - 1.2914855480 * b;
  const ll = Math.pow(l, 3), mm = Math.pow(m, 3), ss = Math.pow(s, 3);
  const r = 4.0767416621 * ll - 3.3077115913 * mm + 0.2309699292 * ss;
  const g = -1.2684380046 * ll + 2.6097574011 * mm - 0.3413193965 * ss;
  const b2 = -0.0041960863 * ll - 0.7034186147 * mm + 1.7076147010 * ss;
  return [_srgbFromLinear(r), _srgbFromLinear(g), _srgbFromLinear(b2)].map(v => v * 255);
}
function _hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function _hwbToRgb(h, w, b) {
  w /= 100; b /= 100;
  const pure = _hslToRgb(h, 100, 50).map(v => v / 255);
  if (w + b >= 1) {
    const gray = w / (w + b + 1e-9);
    return [gray * 255, gray * 255, gray * 255];
  }
  const f = 1 - w - b;
  return pure.map(v => (v * f + w) * 255);
}
function convertColorToHex(str) {
  const c = String(str).trim().toLowerCase();
  const args = c.substring(c.indexOf('(') + 1, c.lastIndexOf(')'));
  const parts = args.split(/[,/\s]+/).map(s => s.trim()).filter(s => s !== '');
  const num = i => parseFloat(parts[i]);
  if (/^rgb/.test(c)) {
    const r = /%/.test(parts[0]) ? num(0) / 100 * 255 : num(0);
    const g = /%/.test(parts[1]) ? num(1) / 100 * 255 : num(1);
    const b = /%/.test(parts[2]) ? num(2) / 100 * 255 : num(2);
    return _toHex(r, g, b);
  }
  if (/^hsl/.test(c)) {
    const h = parseFloat(parts[0].replace(/deg$/i, ''));
    return _toHex.apply(null, _hslToRgb(h, parseFloat(parts[1]), parseFloat(parts[2])).map(v => v * 1));
  }
  if (/^hwb/.test(c)) return _toHex.apply(null, _hwbToRgb(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])).map(v => v * 1));
  if (/^oklch/.test(c)) {
    const h = parseFloat(parts[2]) * Math.PI / 180;
    return _toHex.apply(null, _oklabToRgb(parseFloat(parts[0]), parseFloat(parts[1]) * Math.cos(h), parseFloat(parts[1]) * Math.sin(h)));
  }
  if (/^oklab/.test(c)) return _toHex.apply(null, _oklabToRgb(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])));
  if (/^lch/.test(c)) {
    const h = parseFloat(parts[2]) * Math.PI / 180;
    return _toHex.apply(null, _labToRgb(parseFloat(parts[0]), parseFloat(parts[1]) * Math.cos(h), parseFloat(parts[1]) * Math.sin(h)));
  }
  if (/^lab/.test(c)) return _toHex.apply(null, _labToRgb(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])));
  if (/^color\(/.test(c)) {
    let cs = parts[0];
    const rgb01 = [parts[1], parts[2], parts[3]].map(p => /%$/.test(p) ? parseFloat(p) / 100 : parseFloat(p));
    if (/srgb-linear/.test(cs)) return _toHex.apply(null, rgb01.map(_srgbFromLinear).map(v => v * 255));
    return _toHex.apply(null, rgb01.map(v => v * 255));
  }
  return null;
}
function detectDeviceAccent() {
  const candidates = ['AccentColor', 'Highlight'];
  for (const kw of candidates) {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;background-color:' + kw;
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const hex = convertColorToHex(c);
    if (hex) return hex;
  }
  const el = document.createElement('span');
  el.textContent = 'Aa';
  el.style.cssText = 'position:absolute;top:-9999px;left:-9999px';
  document.body.appendChild(el);
  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  let bg = null;
  if (sel) {
    sel.removeAllRanges();
    sel.addRange(range);
    bg = getComputedStyle(el, '::selection').backgroundColor;
    sel.removeAllRanges();
  }
  el.remove();
  return convertColorToHex(bg);
}
const _btnMatchDeviceAccent = document.getElementById('btnMatchDeviceAccent');
if (_btnMatchDeviceAccent) {
  _btnMatchDeviceAccent.addEventListener('click', () => {
    const hex = detectDeviceAccent();
    if (hex && applyCustomAccent(hex)) showToastMsg(tx('accent.device-applied'));
    else showToastMsg(tx('accent.device-fail'));
  });
}

// ---- Match the accent to the wallpaper (Material You style dynamic colour) ----
const _wpFollowKey = 'anthkeys-accent-follow-wallpaper';
function wallpaperAccentFollow() { return lsGet(_wpFollowKey, '') === '1'; }
function setWallpaperAccentFollow(on) {
  if (on) lsSet(_wpFollowKey, '1');
  else lsRemove(_wpFollowKey);
  const btn = document.getElementById('btnMatchWallpaperAccent');
  if (btn) btn.classList.toggle('active', !!on);
}
// The wallpaper can be three things: an uploaded image (data URL), a design
// style's own photo (a cross-origin https URL, which taints a canvas), or a
// built-in CSS gradient. Read whichever one is actually in use.
function wallpaperBackdrop() {
  const saved = lsGet('anthkeys-wallpaper', '');
  if (saved) return { kind: 'image', src: saved };
  const css = (getComputedStyle(document.body).getPropertyValue('--bg-img') || '').trim();
  if (!css || css === 'none') return null;
  const m = css.match(/^url\(([\s\S]*)\)$/);
  if (m) {
    const src = m[1].trim().replace(/^["']/, '').replace(/["']$/, '');
    return src ? { kind: 'image', src: src } : null;
  }
  if (/gradient\(/i.test(css)) return { kind: 'gradient', css: css };
  return null;
}
function _wpRgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return [h, s, l];
}
// Keep the wallpaper's hue, then pull it into the mid-tone band the presets use
// so the accent stays readable on both light and dark surfaces.
function _wpTuneAccent(r, g, b) {
  const hsl = _wpRgbToHsl(r, g, b);
  let s = hsl[1], l = hsl[2];
  if (s < 0.34) s = 0.34;
  if (s > 0.80) s = 0.80;
  if (l < 0.40) l = 0.40;
  if (l > 0.56) l = 0.56;
  // _hslToRgb takes percentages, not 0-1 fractions.
  const rgb = _hslToRgb(hsl[0], s * 100, l * 100).map(v => Math.max(0, Math.min(255, Math.round(v))));
  return '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
}
function _wpBitmapFromBlob(blob, size) {
  // Decoding a phone photo at full size is slow and memory hungry, so ask for
  // a small copy where the browser can. Not every engine supports the resize
  // options, hence the plain retry.
  if (!window.createImageBitmap) return Promise.resolve(null);
  return createImageBitmap(blob, { resizeWidth: size, resizeQuality: 'low', imageOrientation: 'from-image' })
    .catch(function() { return createImageBitmap(blob); })
    .catch(function() { return null; });
}
function _wpLoadImage(src, size) {
  return new Promise(function(resolve) {
    if (/^(data:|blob:)/.test(src)) {
      const img = new Image();
      img.onload = function() { resolve(img); };
      img.onerror = function() { resolve(null); };
      img.src = src;
      return;
    }
    // A design style's photo lives on another origin: fetch it as a blob so the
    // canvas stays readable, then decode that.
    if (typeof fetch !== 'function') return resolve(null);
    fetch(src, { mode: 'cors', credentials: 'omit' })
      .then(function(r) { return r && r.ok ? r.blob() : null; })
      .catch(function() { return null; })
      .then(function(blob) { return blob ? _wpBitmapFromBlob(blob, size) : null; })
      .then(resolve, function() { resolve(null); });
  });
}
function _wpSamplePixels(src, size, cb) {
  _wpLoadImage(src, size).then(function(img) {
    if (!img) return cb(null);
    try {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return cb(null);
      const scale = size / Math.max(w, h);
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * scale));
      cv.height = Math.max(1, Math.round(h * scale));
      const cx = cv.getContext('2d', { willReadFrequently: true });
      if (!cx) return cb(null);
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      if (img.close) img.close();
      cb(cx.getImageData(0, 0, cv.width, cv.height).data);
    } catch (err) { cb(null); }
  }, function() { cb(null); });
}
// Quantize into colour families, then favour the most colourful popular family,
// the way Material You pulls its seed colour out of a wallpaper.
function extractWallpaperAccent(src) {
  return new Promise(function(resolve) {
    _wpSamplePixels(src, 48, function(data) {
      if (!data) return resolve(null);
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 125) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
        let e = buckets.get(key);
        if (!e) { e = { n: 0, r: 0, g: 0, b: 0 }; buckets.set(key, e); }
        e.n++; e.r += r; e.g += g; e.b += b;
      }
      let best = null, bestScore = -1;
      buckets.forEach(function(e) {
        const hsl = _wpRgbToHsl(e.r / e.n, e.g / e.n, e.b / e.n);
        if (hsl[2] < 0.10 || hsl[2] > 0.94) return;
        const score = e.n * (0.28 + hsl[1] * 1.72);
        if (score > bestScore) {
          bestScore = score;
          best = [e.r / e.n, e.g / e.n, e.b / e.n];
        }
      });
      resolve(best ? _wpTuneAccent(best[0], best[1], best[2]) : null);
    });
  });
}
// A built-in gradient has no pixels to sample, so use its colour stops and let
// the most colourful one win.
function _wpHexToken(token) {
  // convertColorToHex only understands rgb()/hsl()/oklch() notation, so plain
  // hex stops are expanded here.
  const m = String(token).trim().match(/^#([0-9a-fA-F]{3,8})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3 || h.length === 4) h = h.split('').map(function(c) { return c + c; }).join('');
  if (h.length === 6) h += 'ff';
  if (h.length !== 8) return null;
  return '#' + h.slice(0, 6).toLowerCase();
}
function accentFromGradient(css) {
  const re = /(#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|hwb\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|lch\([^)]*\)|lab\([^)]*\)|color\([^)]*\))/g;
  const found = css.match(re) || [];
  let best = null, bestScore = -1;
  found.forEach(function(token, i) {
    const hex = token.charAt(0) === '#' ? _wpHexToken(token) : convertColorToHex(token);
    if (!hex) return;
    const hsl = _wpRgbToHsl(
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16));
    if (hsl[2] < 0.10 || hsl[2] > 0.94) return;
    // The first and last stops cover the most area, so nudge them ahead.
    const edge = (i === 0 || i === found.length - 1) ? 1.25 : 1;
    const score = hsl[1] * edge;
    if (score > bestScore) {
      bestScore = score;
      best = hex;
    }
  });
  if (!best) return null;
  return _wpTuneAccent(
    parseInt(best.slice(1, 3), 16),
    parseInt(best.slice(3, 5), 16),
    parseInt(best.slice(5, 7), 16));
}
function applyWallpaperAccent(silent) {
  const bd = wallpaperBackdrop();
  const fail = function() {
    if (!silent) showToastMsg(tx('accent.wallpaper-fail'));
    return false;
  };
  if (!bd) {
    if (!silent) showToastMsg(tx('accent.wallpaper-none'));
    return Promise.resolve(false);
  }
  if (bd.kind === 'gradient') {
    const hex = accentFromGradient(bd.css);
    if (!hex) return Promise.resolve(fail());
    setWallpaperAccentFollow(true);
    applyCustomAccent(hex.toUpperCase(), true);
    if (!silent) showToastMsg(tx('accent.wallpaper-applied'));
    return Promise.resolve(true);
  }
  return extractWallpaperAccent(bd.src).then(function(hex) {
    if (!hex) return fail();
    setWallpaperAccentFollow(true);
    applyCustomAccent(hex.toUpperCase(), true);
    if (!silent) showToastMsg(tx('accent.wallpaper-applied'));
    return true;
  });
}
const _btnMatchWallpaperAccent = document.getElementById('btnMatchWallpaperAccent');
if (_btnMatchWallpaperAccent) {
  _btnMatchWallpaperAccent.addEventListener('click', function() {
    const btn = _btnMatchWallpaperAccent;
    btn.disabled = true;
    Promise.resolve()
      .then(function() { return applyWallpaperAccent(false); })
      .catch(function() { showToastMsg(tx('accent.wallpaper-fail')); })
      .then(function() { btn.disabled = false; });
  });
}
// Re-derive the accent whenever the wallpaper behind us changes, but only
// while the user still wants it matched.
function refreshWallpaperAccent() {
  if (wallpaperAccentFollow()) applyWallpaperAccent(true);
}

// ---- Accent color presets ----
const accentPresetsContainer = document.getElementById('accentPresets');
let accentPresets = (() => { try { return JSON.parse(lsGet('anthkeys-accent-presets') || '[]'); } catch (e) { return []; } })();
function saveAccentPresets() { lsSet('anthkeys-accent-presets', JSON.stringify(accentPresets)); }
function renderAccentPresets() {
  if (!accentPresetsContainer) return;
  if (accentPresets.length === 0) { accentPresetsContainer.style.display = 'none'; return; }
  accentPresetsContainer.style.display = 'flex';
  accentPresetsContainer.innerHTML = accentPresets.map((p, i) =>
    '<button class="accent-opt" data-accent-preset="' + i + '" style="background:' + p.hex + ';position:relative" title="' + p.name.replace(/"/g,'&quot;') + '">' +
    '<span style="position:absolute;top:-2px;right:-2px;font-size:9px;cursor:pointer;background:var(--surface);border-radius:50%;width:14px;height:14px;display:flex;align-items:center;justify-content:center;color:var(--error);line-height:1;border:1px solid var(--outline-variant)" data-remove-preset="' + i + '">&times;</span></button>'
  ).join('');
}
onId('savePresetBtn', 'click', () => {
  const name = prompt('Preset name:');
  if (!name || !name.trim()) return;
  const activeBtn = document.querySelector('.accent-opt.active') || document.querySelector('#customAccentBtn.active');
  const hex = activeBtn ? (getComputedStyle(document.body).getPropertyValue('--accent-1').trim() || '#f7971e') : '#f7971e';
  accentPresets = accentPresets.filter(p => p.name !== name.trim());
  accentPresets.push({ name: name.trim(), hex: hex });
  saveAccentPresets();
  renderAccentPresets();
});
if (accentPresetsContainer) {
  accentPresetsContainer.addEventListener('click', e => {
    const presetBtn = e.target.closest('.accent-opt[data-accent-preset]');
    const removeBtn = e.target.closest('[data-remove-preset]');
    if (removeBtn) {
      const idx = parseInt(removeBtn.dataset.removePreset);
      accentPresets.splice(idx, 1);
      saveAccentPresets();
      renderAccentPresets();
      return;
    }
    if (presetBtn) {
      const idx = parseInt(presetBtn.dataset.accentPreset);
      const p = accentPresets[idx];
      if (!p) return;
      const hex = p.hex;
      setWallpaperAccentFollow(false);
      const r = parseInt(hex.slice(1,3), 16);
      const g = parseInt(hex.slice(3,5), 16);
      const b = parseInt(hex.slice(5,7), 16);
      const r2 = Math.min(255, r + 40);
      const g2 = Math.min(255, g + 40);
      const b2 = Math.min(255, b + 40);
      const hex2 = '#' + [r2,g2,b2].map(v => v.toString(16).padStart(2,'0')).join('');
      clearAccentSelections();
      presetBtn.classList.add('active');
      document.body.style.setProperty('--accent-1', hex);
      document.body.style.setProperty('--accent-2', hex2);
      document.body.style.setProperty('--accent-rgb', [r,g,b].join(','));
      document.body.style.setProperty('--accent-2-rgb', [r2,g2,b2].join(','));
      document.body.style.setProperty('--primary', hex);
      updateAccentPreview();
      saveSettings();
    }
  });
}
renderAccentPresets();

// ---- Load saved settings (after accents init & click handlers) ----
loadSettings();
applyLinuxDistro(linuxDistroState || 'ubuntu');
applyAppsFilter();
// ---- What's-new + welcome banners (v54.8) ----
// The update banner appears when the running build is newer than the last one
// the visitor was told about (anthkeys-seen-version); it lists the bullets of
// every What's-new entry released since. The welcome banner appears only on a
// true first launch (no stored version or settings at all). Dismissing either
// records the running version so the banner stays gone.
function wnVersionOf(entry) {
  const verEl = entry.querySelector('.wn-ver');
  if (!verEl) return '';
  const tn = verEl.childNodes[0];
  const txt = (tn && tn.nodeType === 3) ? tn.nodeValue : verEl.textContent;
  return (txt || '').trim().replace(/^v/, '');
}
function updateBannerBody(seen) {
  const list = document.getElementById('updateBannerList');
  if (!list) return;
  list.innerHTML = '';
  const entries = Array.from(document.querySelectorAll('.whatsnew .wn-entry'));
  let count = 0;
  for (const e of entries) {
    const v = wnVersionOf(e);
    if (!v || !seen || verCmp(v, seen) <= 0) continue;
    const ul = e.querySelector('ul');
    if (!ul) continue;
    for (const li of Array.from(ul.children)) {
      if (count >= 4) break;
      const n = document.createElement('li');
      n.innerHTML = li.innerHTML;
      list.appendChild(n);
      count++;
    }
    if (count >= 4) break;
  }
  list.hidden = count === 0;
}
function showUpdateBanner() {
  const banner = document.getElementById('updateBanner');
  if (!banner || !APP_VERSION) return;
  const chip = document.getElementById('updateBannerVer');
  if (chip) chip.textContent = 'v' + APP_VERSION;
  updateBannerBody(lsGet('anthkeys-seen-version', ''));
  banner.hidden = false;
}
function dismissUpdateBanner() {
  if (APP_VERSION) lsSet('anthkeys-seen-version', String(APP_VERSION));
  const banner = document.getElementById('updateBanner');
  if (banner) banner.hidden = true;
}
function dismissWelcomeBanner() {
  if (APP_VERSION) lsSet('anthkeys-seen-version', String(APP_VERSION));
  lsSet('anthkeys-welcome-done', '1');
  const banner = document.getElementById('welcomeBanner');
  if (banner) banner.hidden = true;
}
function refreshWhatsNewBanner() {
  const banner = document.getElementById('updateBanner');
  if (!banner || banner.hidden) return;
  updateBannerBody(lsGet('anthkeys-seen-version', ''));
}
(function initVersionBanners() {
  if (!APP_VERSION) return;
  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('btnWelcomeStart', dismissWelcomeBanner);
  bind('btnWelcomeDismiss', () => dismissWelcomeBanner());
  bind('btnUpdateDismiss', () => dismissUpdateBanner());
  // The banner's version chip plays the same tap animations as the About badge.
  bind('updateBannerVer', () => playVersionAnim(document.getElementById('updateBannerVer')));
  let seen = lsGet('anthkeys-seen-version', '');
  if (!seen && lsGet('anthkeys-welcome-done', '') !== '1' && !lsGet('anthkeys-last-version', '')) {
    // True first launch: introduce the site instead of announcing changes.
    const banner = document.getElementById('welcomeBanner');
    if (banner) banner.hidden = false;
    return;
  }
  if (!seen) seen = lsGet('anthkeys-last-version', '');
  if (seen && verCmp(seen, APP_VERSION) < 0) showUpdateBanner();
})();

checkForUpdate();

// Hand the worker the running version so it can watch for newer builds on its
// own, then nudge it once now that a controller is likely attached.
(function reportAndCheck() {
  reportVersionToSW();
  if (!notifySupported) return;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(() => {
      reportVersionToSW();
      // A cached page can be behind the deployed one, so let the worker's
      // own comparison speak rather than trusting the loaded build blindly.
      askSWForUpdate(12000).then(res => {
        if (res && res.state === 'available') checkForUpdate();
      });
    }).catch(() => { });
    // The worker only starts controlling this page after it activates, which
    // is exactly when the first report would otherwise have been dropped.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      reportVersionToSW();
    });
  }
  // Coming back to a tab that has been sitting open, or reconnecting after
  // being offline, are the moments a new version is most likely to exist.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      reportVersionToSW();
    }
  });
  window.addEventListener('online', () => {
    reportVersionToSW();
    askSWForUpdate(12000);
  });
})();

function applyWallpaper(dataUrl) {
  preservedWp = null;
  withBgCrossfade(() => {
    document.body.style.setProperty('--bg-img', `url(${dataUrl})`);
    document.body.classList.add('has-wallpaper');
  });
  lsSet('anthkeys-wallpaper', dataUrl);
  // Dynamic colour: re-derive the accent whenever the wallpaper changes.
  refreshWallpaperAccent();
}
function loadWallpaper() {
  const saved = lsGet('anthkeys-wallpaper', '');
  if (saved && saved.indexOf('gallery:') !== 0) applyWallpaper(saved);
  else if (saved) lsRemove('anthkeys-wallpaper');
}
loadWallpaper();
if (wallpaperAccentFollow()) applyWallpaperAccent(true);
showDailyTip();

const wallpaperInput = document.getElementById('wallpaperInput');
const dropZone = document.getElementById('dropZone');
if (wallpaperInput) {
  wallpaperInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) { applyWallpaper(ev.target.result); };
    reader.readAsDataURL(file);
  });
}
if (dropZone) {
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = function(ev) { applyWallpaper(ev.target.result); };
    reader.readAsDataURL(file);
  });
  dropZone.addEventListener('click', () => { if (wallpaperInput) wallpaperInput.click(); });
}

const removeBtn = document.getElementById('removeWallpaper');
if (removeBtn) {
  removeBtn.addEventListener('click', () => {
    lsRemove('anthkeys-wallpaper');
    withBgCrossfade(() => {
      document.body.classList.remove('has-wallpaper');
      document.body.style.removeProperty('--bg-img');
    });
    preservedWp = null;
  });
}

document.querySelectorAll('[data-size]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.body.classList.remove('size-small','size-medium','size-large','size-xlarge','size-huge');
    document.body.classList.add('size-' + btn.dataset.size);
    saveSettings();
  });
});
document.querySelectorAll('[data-font]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-font]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.body.classList.remove('font-google-sans','font-inter','font-roboto','font-open-sans','font-nunito','font-lato','font-montserrat','font-work-sans','font-rubik','font-poppins','font-source-sans','font-ibm-plex','font-fira-sans','font-jetbrains');
    document.body.classList.add('font-' + btn.dataset.font);
    saveSettings();
  });
document.querySelectorAll('[data-glass]').forEach(btn => {
  btn.addEventListener('click', () => {
    applyGlassLevel(btn.dataset.glass);
    saveSettings();
  });
});
});

onId('toggleAnim', 'click', function() {
  const on = document.body.classList.toggle('no-anim');
  this.classList.toggle('on', on);
  this.setAttribute('aria-checked', String(on));
  saveSettings();
});

const modSymbols = { 'Ctrl':'\u2303','Cmd':'\u2318','Shift':'\u21E7','Alt':'\u2325','Opt':'\u2325','Super':'\u25C6','Win':'\u25C6','Search':'\u25C6','Space':'\u2423','Tab':'\u21E5','Esc':'\u238B','Return':'\u23CE','Enter':'\u23CE','Delete':'\u232B','Backspace':'\u232B','Print Screen':'\u2399','Print':'\u2399','F1':'F1','F2':'F2','F3':'F3','F4':'F4','F5':'F5','F6':'F6','F7':'F7','F8':'F8','F9':'F9','F10':'F10','F11':'F11','F12':'F12','\u2190':'\u2190','\u2192':'\u2192','\u2191':'\u2191','\u2193':'\u2193' };
function renderAnthkeys() {
  const sep = document.querySelector('[data-key-style].active')?.dataset.keyStyle;
  const mod = document.querySelector('[data-mod-style].active')?.dataset.modStyle;
  document.querySelectorAll('.panel table tr:not(.category) td:last-child').forEach(td => {
    let html = td.dataset.raw;
    if (mod === 'symbol') {
      html = html.replace(/<kbd>([^<]+)<\/kbd>/g, (m, k) => '<kbd>' + (modSymbols[k.trim()] || k) + '</kbd>');
    }
    if (sep === 'compact') {
      html = html.replace(/ \+ /g, '+');
    } else if (sep === 'hyphen') {
      html = html.replace(/ \+ /g, '&#8209;');
    }
    td.innerHTML = html;
  });
  document.querySelectorAll('.note kbd').forEach(kbd => {
    const raw = kbd.dataset.raw;
    if (mod === 'symbol') kbd.textContent = modSymbols[raw] || raw;
    else kbd.textContent = raw;
  });
}
document.querySelectorAll('[data-key-style]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-key-style]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderAnthkeys();
    saveSettings();
  });
});
document.querySelectorAll('[data-mod-style]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-mod-style]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderAnthkeys();
    saveSettings();
  });
});
document.querySelectorAll('.setting-group h2').forEach(h => {
  h.addEventListener('click', () => {
    const group = h.parentElement;
    const open = group.classList.contains('open');
    group.closest('.settings-panel').querySelectorAll('.setting-group.open').forEach(g => g.classList.remove('open'));
    if (!open) group.classList.add('open');
  });
});
document.querySelector('.setting-group h2')?.click();

onId('dictToggle', 'click', function() {
  this.classList.toggle('open');
  const dictPanel = document.getElementById('dictPanel');
  if (dictPanel) dictPanel.classList.toggle('open');
});
onId('dictClose', 'click', function() {
  document.getElementById('dictToggle')?.classList.remove('open');
  document.getElementById('dictPanel')?.classList.remove('open');
});
onId('toggleBlur', 'click', function() {
  const on = this.classList.toggle('on');
  this.setAttribute('aria-checked', on);
  document.body.classList.toggle('noblur', !on);
  saveSettings();
});

onId('togglePerf', 'click', function() {
  const on = this.classList.toggle('on');
  this.setAttribute('aria-checked', on);
  document.body.classList.toggle('perf-mode', on);
  saveSettings();
});

onId('toggleCompact', 'click', function() {
  const on = this.classList.toggle('on');
  this.setAttribute('aria-checked', on);
  document.body.classList.toggle('compact', on);
  saveSettings();
});

onId('toggleTip', 'click', function() {
  const on = this.classList.toggle('on');
  this.setAttribute('aria-checked', on);
  document.getElementById('dailyTip').style.display = on ? '' : 'none';
  saveSettings();
});

onId('toggleSplashDetails', 'click', function() {
  const on = this.classList.toggle('on');
  this.setAttribute('aria-checked', on);
  document.body.classList.toggle('splash-details-on', on);
  saveSettings();
});

document.querySelectorAll('#splashPresetBar .pill').forEach(function(pill) {
  pill.addEventListener('click', function() {
    const preset = this.dataset.preset;
    document.querySelectorAll('#splashPresetBar .pill').forEach(p => p.classList.remove('active'));
    this.classList.add('active');
    const el = document.getElementById('splash');
    if (el) {
      el.classList.remove('splash-preset-default','splash-preset-minimal','splash-preset-bounce','splash-preset-spin','splash-preset-glow','splash-preset-pulse','splash-preset-shake','splash-preset-flash','splash-preset-wave');
      el.classList.add('splash-preset-' + preset);
    }
    saveSettings();
  });
});

onId('btnAddCustom', 'click', () => {
  const actionInput = document.getElementById('customActionInput');
  const anthkeyInput = document.getElementById('customAnthkeyInput');
  if (!actionInput || !anthkeyInput) return;
  const action = actionInput.value.trim();
  const anthkey = anthkeyInput.value.trim();
  if (!action || !anthkey) return;
  customAnthkeys.push({ action, anthkey });
  saveCustomAnthkeys();
  renderCustomAnthkeys();
  actionInput.value = '';
  anthkeyInput.value = '';
});

onId('btnReset', 'click', () => {
  if (confirm('Reset all to defaults?')) {
    lsRemove('anthkeys-settings');
    lsRemove('anthkeys-custom');
    lsRemove('anthkeys-custom-apps');
    location.reload();
  }
});

document.querySelectorAll('.reset-btn').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const setting = btn.dataset.reset;
    const defaults = {
      language: 'auto',       keyStyle: 'spaced', modStyle: 'text',
      blur: true, compact: false, noAnim: false, perfMode: false, tip: true,
    glass: 'normal',
      theme: 'light', accent: 'gold', style: 'm3',
      size: 'medium', font: 'google-sans'
    };
    const val = defaults[setting];
    if (val === undefined) return;

    if (setting === 'language') {
      document.querySelectorAll('[data-lang]').forEach(b => b.classList.remove('active'));
      const autoBtn = document.querySelector('[data-lang="auto"]');
      if (autoBtn) autoBtn.classList.add('active');
      applyLanguage(navigator.language.split('-')[0] || 'en');
    } else if (setting === 'blur' || setting === 'compact' || setting === 'noAnim' || setting === 'tip') {
      const toggleId = setting === 'blur' ? 'toggleBlur' : setting === 'compact' ? 'toggleCompact' : setting === 'noAnim' ? 'toggleAnim' : 'toggleTip';
      const toggle = document.getElementById(toggleId);
      if (toggle) {
        toggle.classList.toggle('on', val);
        toggle.setAttribute('aria-checked', val);
      }
      if (setting === 'blur') document.body.classList.toggle('noblur', !val);
      if (setting === 'compact') document.body.classList.toggle('compact', val);
      if (setting === 'noAnim') document.body.classList.toggle('no-anim', val);
      if (setting === 'tip') {
        const dailyTip = document.getElementById('dailyTip');
        if (dailyTip) dailyTip.style.display = val ? '' : 'none';
      }
    } else if (setting === 'perfMode') {
      const toggle = document.getElementById('togglePerf');
      if (toggle) {
        toggle.classList.toggle('on', val);
        toggle.setAttribute('aria-checked', val);
      }
      document.body.classList.toggle('perf-mode', val);
    } else if (setting === 'theme') {
      document.querySelectorAll('.theme-opt[data-theme]').forEach(t => t.classList.remove('active'));
      const defBtn = document.querySelector('.theme-opt[data-theme="light"]');
      if (defBtn) defBtn.classList.add('active');
      withBgCrossfade(() => {
        document.body.classList.remove('light','dark','ocean','forest','sunset','lavender','midnight','coral','mint','sky','rose','amber','slate','cherry','tundra','nebula','sakura','emerald','peach','storm','desert','glade','aurora','cocoa','twilight','arctic','meadow','volcano','lagoon','autumn','blossom','canyon','frost','galaxy');
        document.body.classList.add('light');
        clearPreservedWp();
        syncAccentWp('light');
      });
    } else if (setting === 'accent') {
      const goldBtn = document.querySelector('.accent-opt[data-accent="gold"]');
      if (goldBtn) goldBtn.click();
    } else if (setting === 'size') {
      document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
      const defBtn = document.querySelector('[data-size="medium"]');
      if (defBtn) defBtn.click();
    } else if (setting === 'font') {
      document.querySelectorAll('[data-font]').forEach(b => b.classList.remove('active'));
      const defBtn = document.querySelector('[data-font="google-sans"]');
      if (defBtn) defBtn.click();
    } else if (setting === 'glass') {
      applyGlassLevel('normal');
      saveSettings();
    } else if (setting === 'keyStyle') {
      document.querySelectorAll('[data-key-style]').forEach(b => b.classList.remove('active'));
      const defBtn = document.querySelector('[data-key-style="spaced"]');
      if (defBtn) defBtn.click();
    } else if (setting === 'modStyle') {
      document.querySelectorAll('[data-mod-style]').forEach(b => b.classList.remove('active'));
      const defBtn = document.querySelector('[data-mod-style="text"]');
      if (defBtn) defBtn.click();
    }
    saveSettings();
  });
});

onId('btnPrint', 'click', () => {
  // Expand all categories before printing
  toggleAllCategories(true);
  setTimeout(() => window.print(), 100);
});
// Restore collapsed state after printing
window.addEventListener('afterprint', () => {
  // Re-apply category filter after print
  applyCategoryFilter();
});



onId('btnExport', 'click', () => {
  const data = {
    settings: JSON.parse(lsGet('anthkeys-settings') || '{}'),
    custom: JSON.parse(lsGet('anthkeys-custom') || '[]'),
    customApps: JSON.parse(lsGet('anthkeys-custom-apps') || '[]')
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'anthkeys-settings.json';
  a.click();
  URL.revokeObjectURL(url);
});

const btnImport = document.getElementById('btnImport');
const importFileInput = document.getElementById('importFileInput');
if (btnImport && importFileInput) {
  btnImport.addEventListener('click', () => importFileInput.click());
  importFileInput.addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    try {
      const data = JSON.parse(ev.target.result);
      if (data.settings) lsSet('anthkeys-settings', JSON.stringify(data.settings));
      if (data.custom) lsSet('anthkeys-custom', JSON.stringify(data.custom));
      if (data.customApps) lsSet('anthkeys-custom-apps', JSON.stringify(data.customApps));
      location.reload();
    } catch(err) {
      alert('Invalid settings file.');
    }
  };
  reader.readAsText(file);
  this.value = '';
  });
}

// (Keyboard shortcuts are handled centrally further down this file.)

// ---- localStorage safety wrapper (prevents file:// console errors) ----
function lsGet(key, def) {
  try { var v = localStorage.getItem(key); return v !== null ? v : def; } catch(e) { return def; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, val); } catch(e) {}
}
function lsRemove(key) {
  try { localStorage.removeItem(key); } catch(e) {}
}
// ---- Collapsible categories (respects pill filter and active search) ----
function searchMatches(r) {
  const input = document.getElementById('searchInput');
  const q = input ? input.value.trim().toLowerCase() : '';
  return !q || r.textContent.toLowerCase().includes(q);
}
document.querySelectorAll('.category').forEach(cat => {
  cat.addEventListener('click', () => {
    const rows = Array.from(cat.closest('tbody').querySelectorAll('tr'));
    const idx = rows.indexOf(cat);
    let end = idx + 1;
    while (end < rows.length && !rows[end].classList.contains('category')) end++;
    const body = rows.slice(idx + 1, end);
    const collapsed = cat.classList.toggle('collapsed');
    body.forEach(r => {
      if (r.dataset.filtered) { r.style.display = 'none'; return; }
      if (collapsed || !searchMatches(r)) { r.style.display = 'none'; return; }
      r.style.display = '';
    });
  });
});

// ---- Collapse / expand all categories ----
function toggleAllCategories(expand) {
  document.querySelectorAll('.category').forEach(cat => {
    const rows = Array.from(cat.closest('tbody').querySelectorAll('tr'));
    const idx = rows.indexOf(cat);
    let end = idx + 1;
    while (end < rows.length && !rows[end].classList.contains('category')) end++;
    const body = rows.slice(idx + 1, end);
    if (expand) {
      cat.classList.remove('collapsed');
      body.forEach(r => {
        if (r.dataset.filtered) { r.style.display = 'none'; return; }
        r.style.display = searchMatches(r) ? '' : 'none';
      });
    } else {
      cat.classList.add('collapsed');
      body.forEach(r => { r.style.display = 'none'; });
    }
  });
}

function getRowCategory(row) {
  let el = row.previousElementSibling;
  while (el && !el.querySelector('td[colspan="2"]')) el = el.previousElementSibling;
  if (!el) return null;
  const td = el.querySelector('td[colspan="2"]');
  return td ? td.getAttribute('data-i18n') : null;
}

// ---- Favorites / pinned shortcuts ----
let pinnedIds = (() => { try { return JSON.parse(lsGet('anthkeys-pinned') || '[]'); } catch (e) { return []; } })();
function savePinned() { lsSet('anthkeys-pinned', JSON.stringify(pinnedIds)); }
function getPinId(tr) {
  const panel = tr.closest('.panel');
  const actionTd = tr.querySelector('td:first-child');
  if (!panel || !actionTd) return '';
  return panel.id + ':' + (actionTd.getAttribute('data-i18n') || actionTd.textContent.trim());
}
// Add star buttons
function decorateRow(tr) {
  if (tr.dataset.decorated) return;
  tr.dataset.decorated = '1';
  const td = tr.querySelector('td:first-child');
  if (!td) return;
  const star = document.createElement('span');
  star.className = 'star-btn';
  const id = getPinId(tr);
  if (pinnedIds.includes(id)) { star.classList.add('active'); star.textContent = '\u2605'; }
  else { star.textContent = '\u2606'; }
  star.addEventListener('click', e => {
    e.stopPropagation();
    const id2 = getPinId(tr);
    if (!id2) return;
    const idx = pinnedIds.indexOf(id2);
    if (idx >= 0) { pinnedIds.splice(idx, 1); star.classList.remove('active'); star.textContent = '\u2606'; }
    else { pinnedIds.push(id2); star.classList.add('active'); star.textContent = '\u2605'; }
    savePinned();
    if (document.querySelector('[data-fav-active]')) applyCategoryFilter();
  });
  td.insertBefore(star, td.firstChild);
  // Drag to reorder pinned items
  tr.draggable = true;
  tr.addEventListener('dragstart', e => {
    if (!pinnedIds.includes(getPinId(tr))) { e.preventDefault(); return; }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', getPinId(tr));
    tr.classList.add('dragging');
  });
  tr.addEventListener('dragend', () => {
    tr.classList.remove('dragging');
    document.querySelectorAll('tr.drag-over').forEach(r => r.classList.remove('drag-over'));
  });
  tr.addEventListener('dragover', e => {
    if (!pinnedIds.includes(getPinId(tr))) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('tr.drag-over').forEach(r => r.classList.remove('drag-over'));
    tr.classList.add('drag-over');
  });
  tr.addEventListener('dragleave', () => tr.classList.remove('drag-over'));
  tr.addEventListener('drop', e => {
    e.preventDefault();
    tr.classList.remove('drag-over');
    const fromId = e.dataTransfer.getData('text/plain');
    const toId = getPinId(tr);
    if (!fromId || !toId || fromId === toId) return;
    const fromIdx = pinnedIds.indexOf(fromId);
    const toIdx = pinnedIds.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const draggedTr = document.querySelector('.dragging');
    pinnedIds.splice(fromIdx, 1);
    const newToIdx = pinnedIds.indexOf(toId);
    pinnedIds.splice(newToIdx, 0, fromId);
    savePinned();
    if (document.querySelector('[data-fav-active]') && draggedTr && draggedTr.parentNode === tr.parentNode) {
      const rect = tr.getBoundingClientRect();
      tr.parentNode.insertBefore(draggedTr, e.clientY > rect.top + rect.height / 2 ? tr.nextSibling : tr);
    }
  });
}
document.querySelectorAll('.panel tbody tr:not(.category)').forEach(decorateRow);

// Reorder pinned items to match saved order on load
document.querySelectorAll('.panel tbody').forEach(tbody => {
  const panel = tbody.closest('.panel');
  if (!panel) return;
  const pinnedRows = [];
  tbody.querySelectorAll('tr:not(.category)').forEach(tr => {
    const id = getPinId(tr);
    const idx = pinnedIds.indexOf(id);
    if (idx >= 0) pinnedRows.push({ tr, idx });
  });
  pinnedRows.sort((a, b) => a.idx - b.idx);
  pinnedRows.forEach(({ tr }) => {
    const cat = tr.previousElementSibling;
    if (cat && cat.classList.contains('category')) {
      tbody.insertBefore(tr, cat.nextSibling);
    }
  });
});

// ---- Search history ----
const searchHistory = document.getElementById('searchHistory');
let searchTerms = (() => { try { return JSON.parse(lsGet('anthkeys-search-history') || '[]'); } catch (e) { return []; } })();
let recentShortcuts = (() => { try { return JSON.parse(lsGet('anthkeys-recent-shortcuts') || '[]'); } catch (e) { return []; } })();
function saveSearchHistory() { lsSet('anthkeys-search-history', JSON.stringify(searchTerms.slice(0, 10))); }
function saveRecentShortcuts() { lsSet('anthkeys-recent-shortcuts', JSON.stringify(recentShortcuts.slice(0, 6))); }
function recordCopiedShortcut(key, desc) {
  if (!key) return;
  recentShortcuts = recentShortcuts.filter(s => s.k !== key);
  recentShortcuts.unshift({ k: key, d: desc || '' });
  saveRecentShortcuts();
}
function renderSearchHistory() {
  if (!searchHistory) return;
  const value = document.getElementById('searchInput').value.trim();
  if (!value) {
    const hasR = recentShortcuts.length > 0;
    const terms = searchTerms;
    if (!hasR && terms.length === 0) { searchHistory.classList.remove('show'); return; }
    let html = '';
    if (hasR) {
      html += '<div class="search-history-title">' + escHtml(tx('recent.copied')) + '</div>' +
        recentShortcuts.map(s => '<div class="search-history-item" data-recent="1" data-shortcut="' + escHtml(s.k) + '" title="' + escHtml(s.d) + '" style="display:flex;gap:.5rem;align-items:center"><span style="color:var(--accent-1,#f7971e);flex:none">' + escHtml(s.k) + '</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(s.d) + '</span></div>').join('');
    }
    if (terms.length) {
      html += terms.map(t => '<div class="search-history-item">' + t.replace(/</g, '&lt;') + '</div>').join('');
    }
    html += '<div class="search-history-item" data-action="clear" style="color:var(--error);font-size:.75rem;border-bottom:0">' + '<strong>Clear history</strong>' + '</div>';
    searchHistory.innerHTML = html;
    searchHistory.classList.add('show');
  } else {
    if (searchTerms.length === 0) { searchHistory.classList.remove('show'); return; }
    searchHistory.innerHTML = searchTerms.filter(t => t.toLowerCase().indexOf(value.toLowerCase()) !== -1).map(t => '<div class="search-history-item">' + t.replace(/</g, '&lt;') + '</div>').join('');
    searchHistory.classList.add('show');
  }
}
onId('searchInput', 'focus', renderSearchHistory);
onId('searchInput', 'blur', () => setTimeout(() => searchHistory?.classList.remove('show'), 200));
if (searchHistory) {
  searchHistory.addEventListener('click', e => {
    const item = e.target.closest('.search-history-item');
    if (!item) return;
    if (item.dataset.action === 'clear') { searchTerms = []; recentShortcuts = []; saveSearchHistory(); saveRecentShortcuts(); searchHistory.classList.remove('show'); return; }
    searchHistory.classList.remove('show');
    if (item.dataset.recent === '1') {
      const k = item.dataset.shortcut || '';
      const rec = recentShortcuts.find(r => r.k === k) || { d: '' };
      const q = rec.d || k || '';
      const qi = document.getElementById('searchInput');
      qi.value = q;
      qi.dispatchEvent(new Event('input'));
    } else {
      document.getElementById('searchInput').value = item.textContent;
      document.getElementById('searchInput').dispatchEvent(new Event('input'));
    }
  });
}
// Save search term on enter
onId('searchInput', 'keydown', e => {
  if (e.key === 'Enter') {
    const val = document.getElementById('searchInput').value.trim();
    if (val) {
      searchTerms = searchTerms.filter(t => t !== val);
      searchTerms.unshift(val);
      saveSearchHistory();
    }
  }
});

// ---- Collapse / expand buttons ----
onId('collapseAll', 'click', () => {
  const allCollapsed = document.querySelectorAll('.category.collapsed').length === document.querySelectorAll('.category').length;
  const cur = document.querySelector('[data-lang].active')?.dataset.lang || 'en';
  const ld = i18n[cur === 'auto' ? 'en' : cur] || i18n.en;
  const btn = document.getElementById('collapseAll');
  if (allCollapsed) {
    btn.textContent = '\u25be ' + (ld['cat.collapse'] || 'Collapse all');
    toggleAllCategories(true);
  } else {
    btn.textContent = '\u25b8 ' + (ld['cat.expand'] || 'Expand all');
    toggleAllCategories(false);
  }
});

// ---- Filter menu dropdown ----
const filterMenuBtn = document.getElementById('filterMenuBtn');
const filterMenuEl = document.getElementById('filterMenu');
if (filterMenuBtn && filterMenuEl) {
  filterMenuBtn.addEventListener('click', e => {
    e.stopPropagation();
    const open = filterMenuEl.classList.toggle('open');
    filterMenuBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', e => {
    if (filterMenuEl.classList.contains('open') && !filterMenuEl.contains(e.target)) {
      filterMenuEl.classList.remove('open');
      filterMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && filterMenuEl.classList.contains('open')) {
      filterMenuEl.classList.remove('open');
      filterMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

// ---- Category filter pills ----
const PILL_CATS = ['cat.editing', 'cat.navigation', 'cat.system', 'cat.browser', 'cat.terminal', 'cat.code-editor'];
const pillBar = document.getElementById('pillBar');
if (pillBar) {
  const allBtn = document.createElement('button');
  allBtn.className = 'pill active';
  allBtn.dataset.cat = 'all';
  allBtn.dataset.i18n = 'cat.all';
  allBtn.textContent = i18n.en['cat.all'] || 'All';
  pillBar.appendChild(allBtn);

  const favBtn = document.createElement('button');
  favBtn.className = 'pill';
  favBtn.dataset.cat = 'favorites';
  favBtn.innerHTML = '\u2605 <span data-i18n="cat.favorites">Favorites</span>';
  pillBar.appendChild(favBtn);

  PILL_CATS.forEach(key => {
    const btn = document.createElement('button');
    btn.className = 'pill active';
    btn.dataset.cat = key;
    btn.innerHTML = '<span data-i18n="' + key + '">' + (i18n.en[key] || key) + '</span>';
    pillBar.appendChild(btn);
  });
  // Translate pill labels to current language
  const curLang = document.querySelector('[data-lang].active')?.dataset.lang || 'en';
  if (curLang !== 'en') applyLanguage(curLang);

  pillBar.addEventListener('click', e => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    if (pill.dataset.cat === 'all') {
      document.querySelectorAll('.pill[data-cat]').forEach(p => p.classList.add('active'));
      const favPill = document.querySelector('.pill[data-cat="favorites"]');
      if (favPill) favPill.classList.remove('active');
    } else if (pill.dataset.cat === 'favorites') {
      if (pill.classList.contains('active')) {
        document.querySelectorAll('.pill[data-cat]').forEach(p => p.classList.add('active'));
        pill.classList.remove('active');
      } else {
        document.querySelectorAll('.pill[data-cat]').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      }
    } else {
      const catPills = document.querySelectorAll('.pill[data-cat]:not([data-cat="all"]):not([data-cat="favorites"])');
      const onlyThisActive = [...catPills].every(p => (p === pill) === p.classList.contains('active'));
      if (onlyThisActive) {
        catPills.forEach(p => p.classList.add('active'));
        allBtn.classList.add('active');
      } else {
        catPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        allBtn.classList.remove('active');
      }
    }
    applyCategoryFilter();
  });
}

function applyCategoryFilter() {
  applyView();
}

// ---- Modifier filter pills ----
const MOD_LABELS = { ctrl: 'Ctrl', cmd: 'Cmd', alt: 'Alt', option: 'Option', shift: 'Shift', win: 'Win', super: 'Super', search: 'Search', fn: 'Fn' };
const MOD_ORDER = ['ctrl', 'cmd', 'alt', 'option', 'shift', 'win', 'super', 'search', 'fn'];
const MOD_KNOWN = new Set(MOD_ORDER);
function rowModifiers(tr) {
  if (tr.dataset.filterMods) return tr.dataset.filterMods;
  const td = tr.querySelector('td:last-child');
  const kbs = ((td && td.dataset.raw) || '').match(/<kbd>[^<]*<\/kbd>/g) || [];
  if (!kbs.length && td) td.querySelectorAll('kbd').forEach(k => kbs.push('<kbd>' + k.textContent + '</kbd>'));
  const found = new Set();
  kbs.forEach(m => {
    const t = m.replace(/<[^>]*>/g, '').trim().toLowerCase();
    if (MOD_KNOWN.has(t)) found.add(t);
  });
  const mods = MOD_ORDER.filter(m => found.has(m));
  tr.dataset.filterMods = mods.join(',');
  return tr.dataset.filterMods;
}
function buildModBar() {
  const bar = document.getElementById('modBar');
  if (!bar) return;
  const panel = document.querySelector('.panel.active');
  const found = new Set();
  if (panel) {
    panel.querySelectorAll('tbody tr:not(.category)').forEach(tr => {
      rowModifiers(tr).split(',').filter(Boolean).forEach(m => found.add(m));
    });
  }
  bar.querySelectorAll('button.pill').forEach(b => b.remove());
  MOD_ORDER.forEach(m => {
    if (!found.has(m)) return;
    const btn = document.createElement('button');
    btn.className = 'pill';
    btn.dataset.mod = m;
    btn.textContent = MOD_LABELS[m] || m;
    bar.appendChild(btn);
  });
}
const modBarEl = document.getElementById('modBar');
if (modBarEl) {
  modBarEl.addEventListener('click', e => {
    const pill = e.target.closest('.pill');
    if (!pill || !pill.dataset.mod) return;
    pill.classList.toggle('active');
    applyCategoryFilter();
  });
}
buildModBar();

// ---- Filtering: search + pills apply to the active tab only ----
let comparePlatform = null;
function getActionKey(tr) {
  return tr.querySelector('td[data-i18n]')?.getAttribute('data-i18n') || null;
}
function normalizeShortcut(str) {
  return (str || '').replace(/<[^>]*>/g, '').replace(/[\s\u00a0]+/g, '').toLowerCase();
}
function buildShortcutMap(platformId) {
  const panel = document.getElementById(platformId);
  const map = {};
  if (!panel) return map;
  panel.querySelectorAll('tbody tr:not(.category)').forEach(tr => {
    const key = getActionKey(tr);
    if (!key) return;
    const td = tr.querySelector('td:last-child');
    map[key] = normalizeShortcut(td ? (td.dataset.raw || td.textContent) : '');
  });
  return map;
}
function updateCompareOptions() {
  const cur = document.querySelector('.tab.active')?.dataset.tab;
  const opts = document.querySelectorAll('.cmp-opt');
  let first = null;
  opts.forEach(o => {
    o.disabled = o.dataset.cmp === cur;
    if (o.dataset.cmp !== cur && !first) first = o;
  });
  if (comparePlatform && cur && comparePlatform === cur) {
    comparePlatform = first ? first.dataset.cmp : null;
  }
  opts.forEach(o => o.classList.toggle('active', comparePlatform === o.dataset.cmp));
}
function updateCompareCount(panel) {
  const cc = document.getElementById('compareCount');
  if (!cc) return;
  if (!comparePlatform) { cc.textContent = ''; return; }
  const rows = [...panel.querySelectorAll('tbody tr:not(.category)')];
  const cnt = rows.filter(r => r.style.display !== 'none').length;
  cc.textContent = cnt + '/' + rows.length + ' differ';
}

function applyHighlight(tr, q) {
  const td = tr.querySelector('td[data-i18n]');
  if (!td) return;
  const key = td.getAttribute('data-i18n');
  const cur = document.querySelector('[data-lang].active')?.dataset.lang || 'en';
  const base = (i18n[cur === 'auto' ? 'en' : cur] || i18n.en)[key];
  const text = base || td.textContent;
  if (!q) {
    if (td._hl) { td.textContent = text; td._hl = false; }
    return;
  }
  const low = text.toLowerCase();
  if (!low.includes(q)) {
    if (td._hl) { td.textContent = text; td._hl = false; }
    return;
  }
  const esc = function(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  };
  let out = '', i = 0;
  while (true) {
    const idx = low.indexOf(q, i);
    if (idx === -1) { out += esc(text.slice(i)); break; }
    out += esc(text.slice(i, idx)) + '<mark class="hl">' + esc(text.slice(idx, idx + q.length)) + '</mark>';
    i = idx + q.length;
  }
  td.innerHTML = out;
  td._hl = true;
}

function updateSearchClear() {
  const input = document.getElementById('searchInput');
  const btn = document.getElementById('searchClear');
  if (!input || !btn) return;
  btn.hidden = input.value.trim().length === 0;
}

function applyView() {
  const input = document.getElementById('searchInput');
  const q = input ? input.value.trim().toLowerCase() : '';
  const active = new Set([...document.querySelectorAll('.pill[data-cat].active')].map(p => p.dataset.cat));
  const showAll = active.has('all');
  const favOnly = active.has('favorites');
  const activeCats = new Set([...active].filter(c => c !== 'all' && c !== 'favorites'));
  const activeMods = new Set([...document.querySelectorAll('#modBar .pill.active')].map(p => p.dataset.mod));
  const panel = document.querySelector('.panel.active');
  const ever = searchEverywhere && !!q;
  document.body.classList.toggle('search-everywhere', ever);
  const views = ever ? Array.from(document.querySelectorAll('.panel')) : [panel];
  if (!views[0]) return;
  const compareMap = (!ever && comparePlatform) ? buildShortcutMap(comparePlatform) : null;

  views.forEach(pnl => {
    pnl.querySelectorAll('tbody tr:not(.category)').forEach(tr => {
      const cat = getRowCategory(tr);
      if (pnl.id === 'apps' && appsFilterState && appsFilterState !== 'all' && tr.dataset.app !== appsFilterState) {
        tr.style.display = 'none';
        tr.dataset.filtered = '1';
        return;
      }
      const pinned = pinnedIds.includes(getPinId(tr));
      const catOk = favOnly ? pinned : (showAll || (cat && activeCats.has(cat)));
      const modOk = !activeMods.size || rowModifiers(tr).split(',').filter(Boolean).some(m => activeMods.has(m));
      const rowOk = catOk && (!favOnly || pinned) && modOk && (!compareMap || (compareMap[getActionKey(tr)] !== normalizeShortcut(tr.querySelector('td:last-child')?.dataset.raw || '')));
      tr.dataset.filtered = rowOk ? '' : '1';
      if (!rowOk) { tr.style.display = 'none'; return; }
      if (q) {
        if (!tr.textContent.toLowerCase().includes(q)) { tr.style.display = 'none'; return; }
      } else {
        const prev = tr.previousElementSibling;
        const hidden = prev && prev.classList.contains('category') && prev.classList.contains('collapsed');
        if (hidden) { tr.style.display = 'none'; return; }
      }
      tr.style.display = '';
      applyHighlight(tr, q);
    });
    pnl.querySelectorAll('.category').forEach(cat => {
      if (cat.classList.contains('collapsed')) return;
      const tbody = cat.closest('tbody');
      const rows = Array.from(tbody.querySelectorAll('tr'));
      const idx = rows.indexOf(cat);
      let end = idx + 1;
      while (end < rows.length && !rows[end].classList.contains('category')) end++;
      const ch = rows.slice(idx + 1, end);
      cat.style.display = ch.some(r => r.style.display !== 'none') ? '' : 'none';
    });
  });

  if (ever) {
    views.forEach(pnl => {
      const visible = Array.from(pnl.querySelectorAll('tbody tr:not(.category)')).some(tr => tr.style.display !== 'none');
      pnl.classList.toggle('ev-show', visible);
      pnl.dataset.label = tx('tab.' + pnl.id);
    });
  } else {
    document.querySelectorAll('.panel.ev-show').forEach(p => p.classList.remove('ev-show'));
  }

  const favPillEl = document.querySelector('.pill[data-cat="favorites"]');
  document.querySelector('[data-fav-active]')?.removeAttribute('data-fav-active');
  const pillBarEl = document.getElementById('pillBar');
  if (pillBarEl) pillBarEl.classList.remove('fav-mode');
  if (favOnly) {
    favPillEl?.setAttribute('data-fav-active', '');
    if (pillBarEl) pillBarEl.classList.add('fav-mode');
  }
  updateSearchCount();
  updateSearchClear();
  updateCompareCount(panel);
}

// ---- Click (desktop) / long-press (touch) to copy anthkey ----
let _lpActive = false;
const _isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
function bindTdCopy(td) {
  if (td.dataset.copied) return;
  td.dataset.copied = '1';
  td.style.cursor = 'copy';

  function copyAnthkey() {
    const text = td.textContent.trim();
    const row = td.closest('tr');
    const desc = row && row.cells && row.cells[0] ? row.cells[0].textContent.trim() : '';
    navigator.clipboard.writeText(text).catch(() => {});
    recordCopiedShortcut(text, desc);
    const toast = document.getElementById('toast');
    if (toast) {
      toast.classList.remove('show');
      void toast.offsetHeight;
      toast.classList.add('show');
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => toast.classList.remove('show'), 1500);
    }
  }

  if (_isCoarsePointer) {
    let lpTimer = null;
    let sx = 0, sy = 0;
    td.addEventListener('touchstart', function(e) {
      const t = e.touches[0];
      sx = t.clientX; sy = t.clientY;
      lpTimer = setTimeout(function() {
        _lpActive = true;
        copyAnthkey();
        lpTimer = null;
      }, 500);
    }, { passive: true });
    td.addEventListener('touchmove', function(e) {
      if (lpTimer == null) return;
      const t = e.touches[0];
      if (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10) {
        clearTimeout(lpTimer);
        lpTimer = null;
      }
    }, { passive: true });
    td.addEventListener('touchend', function() {
      if (lpTimer != null) { clearTimeout(lpTimer); lpTimer = null; }
    });
    td.addEventListener('click', function(e) {
      _lpActive = false;
      e.preventDefault();
    });
  } else {
    td.addEventListener('click', copyAnthkey);
  }
}
document.querySelectorAll('.panel table tr:not(.category) td:last-child').forEach(bindTdCopy);
function decorateAppRow(tr) {
  if (typeof decorateRow === 'function') decorateRow(tr);
  const tdB = tr.querySelector('td:last-child');
  if (tdB && typeof bindTdCopy === 'function') bindTdCopy(tdB);
}
if (_isCoarsePointer) {
  document.addEventListener('contextmenu', function(e) {
    if (_lpActive) {
      e.preventDefault();
      e.stopPropagation();
      _lpActive = false;
    }
  }, true);
}

// ---- Search (matches shortcuts in the active tab only) ----
let _searchTimer = null;
onId('searchInput', 'input', function() {
  updateSearchClear();
  clearTimeout(_searchTimer);
  _searchTimer = setTimeout(function() {
    applyView();
  }, 150);
});

onId('searchClear', 'click', function() {
  const input = document.getElementById('searchInput');
  input.value = '';
  updateSearchClear();
  applyView();
  input.focus();
});

function updateSearchCount() {
  const q = document.getElementById('searchInput').value.trim();
  const el = document.getElementById('searchCount');
  if (!el) { updateSearchSuggestion(q); return; }
  if (!q) { el.textContent = ''; updateSearchSuggestion(''); return; }
  const ever = searchEverywhere;
  const panels = ever ? Array.from(document.querySelectorAll('.panel')) : [document.querySelector('.panel.active')];
  const allRows = [];
  panels.forEach(p => { if (p) allRows.push(...p.querySelectorAll('tbody tr:not(.category)')); });
  const visible = allRows.filter(r => r.style.display !== 'none').length;
  if (visible === 0) { el.textContent = t('search.noresults'); updateSearchSuggestion(q); return; }
  el.textContent = t('search.results').replace('{n}', visible);
  updateSearchSuggestion('');
}

// (Search focus with / is handled centrally further down this file.)

// ---- Offline indicator ----
function showToastMsg(text) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = text;
  toast.classList.remove('show');
  void toast.offsetHeight;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(function() { toast.classList.remove('show'); }, 2000);
}

let _offPillTimer = null;
let _pillSuppressed = false;
function updateNetStatus(off) {
  const dot = document.getElementById('netDot');
  const onT = document.getElementById('netTextOnline');
  const offT = document.getElementById('netTextOffline');
  if (dot) dot.style.background = off ? 'var(--error)' : '#34a853';
  if (onT) onT.hidden = off;
  if (offT) offT.hidden = !off;
}
function setOfflineIndicator(off) {
  updateNetStatus(off);
  const pill = document.getElementById('offlinePill');
  if (!pill) return;
  if (off) {
    if (_pillSuppressed) return;
    if (_offPillTimer) clearTimeout(_offPillTimer);
    pill.hidden = false;
    _offPillTimer = setTimeout(function() {
      pill.hidden = true;
      _pillSuppressed = true;
    }, 10000);
  } else {
    if (_offPillTimer) { clearTimeout(_offPillTimer); _offPillTimer = null; }
    _pillSuppressed = false;
    pill.hidden = true;
  }
}
function probeConnectivity() {
  const ctrl = new AbortController();
  const t = setTimeout(function() { ctrl.abort(); }, 6000);
  fetch('sw.js?probe=' + Date.now(), { cache: 'no-store', mode: 'no-cors', signal: ctrl.signal })
    .then(function() { clearTimeout(t); setOfflineIndicator(false); })
    .catch(function() { clearTimeout(t); setOfflineIndicator(true); });
}
window.addEventListener('online', function() { setOfflineIndicator(false); probeConnectivity(); });
window.addEventListener('offline', function() { setOfflineIndicator(true); });
setInterval(probeConnectivity, 15000);
probeConnectivity();
function openWifiSettings() {
  var ua = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isMac = !isIOS && /Mac/.test(navigator.platform);
  if (isIOS) {
    var a = document.createElement('a');
    a.href = 'App-Prefs:root=WIFI';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  if (isMac) {
    var b = document.createElement('a');
    b.href = 'x-apple.systempreferences:com.apple.settings.Wi-Fi';
    document.body.appendChild(b);
    b.click();
    b.remove();
    return;
  }
  if (/Android/i.test(ua)) {
    showToastMsg(t('net.android'));
    return;
  }
  showToastMsg(t('net.toast'));
}
onId('offlinePill', 'click', function() {
  showToastMsg(t('offline.toast'));
  this.hidden = true;
  if (_offPillTimer) { clearTimeout(_offPillTimer); _offPillTimer = null; }
  _pillSuppressed = true;
});
onId('btnOpenWifi', 'click', openWifiSettings);

// ---- Right-click context menu ----
const ctxMenu = document.getElementById('ctxMenu');
if (ctxMenu) {
  document.querySelectorAll('.panel table tr:not(.category) td:last-child').forEach(td => {
    td.addEventListener('contextmenu', e => {
      e.preventDefault();
      const rect = td.getBoundingClientRect();
      ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - ctxMenu.offsetWidth - 8) + 'px';
      ctxMenu.style.top = Math.min(e.clientY, window.innerHeight - ctxMenu.offsetHeight - 8) + 'px';
      ctxMenu.dataset.action = td.textContent.trim();
      ctxMenu.dataset.label = td.closest('tr').querySelector('td:first-child').textContent.trim();
      ctxMenu.classList.add('show');
    });
  });
  ctxMenu.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const anthkey = ctxMenu.dataset.action;
    const label = ctxMenu.dataset.label;
    let text = anthkey;
    if (btn.dataset.action === 'copy-action') text = label + ' ' + anthkey;
    ctxMenu.classList.remove('show');
    navigator.clipboard.writeText(text).catch(() => {});
    const toast = document.getElementById('toast');
    if (toast) {
      toast.classList.remove('show');
      void toast.offsetHeight;
      toast.classList.add('show');
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => toast.classList.remove('show'), 1500);
    }
  });
}
if (ctxMenu) {
  document.addEventListener('click', () => ctxMenu.classList.remove('show'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') ctxMenu.classList.remove('show'); });
}
// Init theme toggle icon
setThemeToggleIcon(document.body.classList.contains('dark'));

// ---- Shortcut Quiz ----
let quizData = [];
let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;
let quizTotal = 0;
let quizDifficulty = 'easy';
const QUIZ_COUNT = 10;

function collectQuizData() {
  quizData = [];
  const catOrder = [];
  document.querySelectorAll('.panel .category').forEach(c => catOrder.push(c.getAttribute('data-i18n')));
  document.querySelectorAll('.panel tbody tr:not(.category)').forEach(tr => {
    const actionEl = tr.querySelector('td:first-child');
    const anthkeyEl = tr.querySelector('td:last-child');
    if (!actionEl || !anthkeyEl) return;
    const action = (actionEl.getAttribute('data-i18n') || actionEl.textContent).trim();
    let anthkey = anthkeyEl.textContent.trim();
    const curLang = document.querySelector('[data-lang].active')?.dataset.lang || 'en';
    const langData = i18n[curLang === 'auto' ? 'en' : curLang] || i18n.en;
    const humanLabel = actionEl.textContent.trim();
    const displayAction = langData[action] || i18n.en[action] || humanLabel || action;
    const cat = getRowCategory(tr);
    quizData.push({ action, displayAction, anthkey, category: cat });
  });
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function t(key) {
  const curLang = document.querySelector('[data-lang].active')?.dataset.lang || 'en';
  const langData = i18n[curLang === 'auto' ? 'en' : curLang] || i18n.en;
  return langData[key] || i18n.en[key] || key;
}

function showQuizQuestion() {
  if (quizIndex >= quizTotal || quizIndex >= quizData.length) {
    finishQuiz();
    return;
  }
  quizAnswered = false;
  const q = quizData[quizIndex];

  document.getElementById('quizCounter').textContent = (quizIndex + 1) + '/' + quizTotal;
  const catEl = document.getElementById('quizCategory');
  if (q.category && t(q.category) !== q.category) {
    catEl.textContent = t(q.category);
    catEl.style.display = '';
  } else {
    catEl.style.display = 'none';
  }

  const promptEl = document.getElementById('quizPrompt');
  const optsDiv = document.getElementById('quizOptions');
  const inputArea = document.getElementById('quizInputArea');
  const questionEl = document.getElementById('quizQuestion');
  const inputEl = document.getElementById('quizInput');
  const fb = document.getElementById('quizFeedback');
  fb.textContent = '';
  fb.style.color = '';
  document.getElementById('quizNext').style.display = 'none';
  document.getElementById('quizRestart').style.display = 'none';
  const score = t('quiz.score').replace('{0}', quizScore).replace('{1}', quizTotal);
  document.getElementById('quizScore').textContent = score;
  const hs = parseInt(lsGet('anthkeys-quiz-high', '0'));
  document.getElementById('quizHighScore').textContent = hs > 0 ? t('quiz.highscore').replace('{0}', hs) : '';

  if (quizDifficulty === 'easy') {
    promptEl.textContent = t('quiz.choose');
    optsDiv.style.display = '';
    inputArea.style.display = 'none';
    questionEl.textContent = q.anthkey;

    const correctAction = q.displayAction;
    const distractorActions = quizData
      .filter(d => d.displayAction !== correctAction)
      .map(d => d.displayAction);
    shuffleArray(distractorActions);
    const options = [correctAction, ...distractorActions.slice(0, 3)];
    shuffleArray(options);

    optsDiv.innerHTML = options.map(opt =>
      '<button class="quiz-opt" data-action="' + escHtml(opt).replace(/"/g,'&quot;') + '">' + escHtml(opt) + '</button>'
    ).join('');

    optsDiv.querySelectorAll('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', function() {
        if (quizAnswered) return;
        quizAnswered = true;
        const selected = this.dataset.action;
        const correct = correctAction;
        if (selected === correct) {
          quizScore++;
          this.classList.add('correct');
          fb.textContent = '\u2713 ' + t('quiz.correct');
          fb.style.color = '#16a34a';
        } else {
          this.classList.add('wrong');
          optsDiv.querySelector('[data-action="' + escHtml(correct).replace(/"/g,'&quot;') + '"]')?.classList.add('correct');
          fb.textContent = '\u2717 ' + t('quiz.wrong') + ' \u2014 ' + escHtml(correct);
          fb.style.color = '#dc2626';
        }
        optsDiv.querySelectorAll('.quiz-opt').forEach(b => b.disabled = true);
        showQuizNextRestart();
      });
    });
  } else {
    optsDiv.style.display = 'none';
    inputArea.style.display = '';
    inputEl.value = '';
    inputEl.focus();

    if (quizDifficulty === 'medium') {
      promptEl.textContent = t('quiz.type-action');
      questionEl.textContent = q.anthkey;
    } else {
      promptEl.textContent = t('quiz.type-shortcut');
      questionEl.textContent = q.displayAction;
    }
  }
}

function submitQuizAnswer() {
  if (quizAnswered) return;
  quizAnswered = true;
  const input = document.getElementById('quizInput');
  const userAnswer = input.value.trim().replace(/\s+/g, ' ').toLowerCase();
  const q = quizData[quizIndex];
  const correctAnswer = (quizDifficulty === 'medium' ? q.displayAction : q.anthkey).replace(/\s+/g, ' ').toLowerCase();
  const fb = document.getElementById('quizFeedback');

  if (userAnswer === correctAnswer) {
    quizScore++;
    fb.textContent = '\u2713 ' + t('quiz.correct');
    fb.style.color = '#16a34a';
  } else {
    fb.textContent = '\u2717 ' + t('quiz.wrong') + ' \u2014 ' + (quizDifficulty === 'medium' ? q.displayAction : q.anthkey);
    fb.style.color = '#dc2626';
  }
  input.disabled = true;
  showQuizNextRestart();
}

function showQuizNextRestart() {
  const ns = t('quiz.score').replace('{0}', quizScore).replace('{1}', quizTotal);
  document.getElementById('quizScore').textContent = ns;
  if (quizIndex + 1 >= quizTotal) {
    document.getElementById('quizRestart').style.display = '';
  } else {
    document.getElementById('quizNext').style.display = '';
  }
}

function dayStamp(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function getQuizStats() {
  try {
    const s = JSON.parse(lsGet('anthkeys-quiz-stats') || 'null');
    return (s && typeof s === 'object') ? s : {};
  } catch(e) { return {}; }
}

function saveQuizStats(s) {
  lsSet('anthkeys-quiz-stats', JSON.stringify(s));
}

function renderQuizStats() {
  const s = getQuizStats();
  const streak = s.streak || 0;
  const best = Math.max(s.best || 0, parseInt(lsGet('anthkeys-quiz-high', '0'), 10) || 0);
  const acc = s.total ? Math.round(100 * (s.correct || 0) / s.total) : 0;
  const set = (id, txt) => { const n = document.getElementById(id); if (n) n.textContent = txt; };
  set('statStreak', (streak > 0 ? '\uD83D\uDD25 ' : '') + streak);
  set('statBest', String(best));
  set('statAcc', acc + '%');
  set('statGames', String(s.games || 0));
}

function recordQuizStats() {
  const s = getQuizStats();
  const today = dayStamp(new Date());
  const yest = new Date(); yest.setDate(yest.getDate() - 1);
  if (s.last !== today) {
    s.streak = (s.last === dayStamp(yest)) ? (s.streak || 0) + 1 : 1;
    s.last = today;
  }
  s.games = (s.games || 0) + 1;
  s.correct = (s.correct || 0) + quizScore;
  s.total = (s.total || 0) + quizTotal;
  s.best = Math.max(s.best || 0, quizScore);
  saveQuizStats(s);
  renderQuizStats();
}

function finishQuiz() {
  recordQuizStats();
  const highScore = parseInt(lsGet('anthkeys-quiz-high', '0'));
  const isNew = quizScore > highScore;
  if (isNew) lsSet('anthkeys-quiz-high', String(quizScore));
  const best = Math.max(highScore, quizScore);
  document.getElementById('quizCounter').textContent = t('quiz.done');
  document.getElementById('quizCategory').style.display = 'none';
  document.getElementById('quizQuestion').textContent = t('quiz.done');
  document.getElementById('quizPrompt').textContent = '';
  document.getElementById('quizOptions').innerHTML = '';
  document.getElementById('quizOptions').style.display = '';
  document.getElementById('quizInputArea').style.display = 'none';
  document.getElementById('quizFeedback').textContent = t('quiz.score').replace('{0}', quizScore).replace('{1}', quizTotal) + (isNew ? ' \u2014 New Best!' : '');
  document.getElementById('quizFeedback').style.color = 'var(--primary)';
  document.getElementById('quizNext').style.display = 'none';
  document.getElementById('quizRestart').style.display = '';
  document.getElementById('quizScore').textContent = '';
  document.getElementById('quizHighScore').textContent = t('quiz.highscore').replace('{0}', best);
}

function startQuiz() {
  const activeDiff = document.querySelector('.diff-btn.active');
  quizDifficulty = activeDiff ? activeDiff.dataset.diff : 'easy';
  collectQuizData();
  const filtered = quizData.filter(d => d.anthkey && d.action);
  if (filtered.length < 4) {
    document.getElementById('quizCounter').textContent = '--';
    document.getElementById('quizCategory').style.display = 'none';
    document.getElementById('quizQuestion').textContent = t('quiz.no-data');
    document.getElementById('quizPrompt').textContent = '';
    document.getElementById('quizOptions').innerHTML = '';
    document.getElementById('quizInputArea').style.display = 'none';
    document.getElementById('quizFeedback').textContent = '';
    document.getElementById('quizNext').style.display = 'none';
    document.getElementById('quizRestart').style.display = '';
    document.getElementById('quizScore').textContent = '';
    document.getElementById('quizHighScore').textContent = '';
    return;
  }
  shuffleArray(filtered);
  quizData = filtered;
  quizTotal = Math.min(QUIZ_COUNT, quizData.length);
  quizIndex = 0;
  quizScore = 0;
  document.getElementById('quizInput').disabled = false;
  showQuizQuestion();
}

onId('btnQuiz', 'click', () => {
  const overlay = document.getElementById('quizOverlay');
  if (overlay) {
    document.querySelectorAll('.setting-group').forEach(g => g.classList.remove('open'));
    overlay.classList.add('open');
    renderQuizStats();
    startQuiz();
  }
});
onId('quizClose', 'click', () => {
  document.getElementById('quizOverlay')?.classList.remove('open');
});
document.getElementById('quizOverlay')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) document.getElementById('quizOverlay')?.classList.remove('open');
});
onId('quizNext', 'click', () => {
  quizIndex++;
  showQuizQuestion();
});
onId('quizRestart', 'click', startQuiz);
renderQuizStats();

document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    if (quizData.length > 0 && quizIndex > 0) return;
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
  });
});

onId('quizSubmit', 'click', submitQuizAnswer);
document.getElementById('quizInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') submitQuizAnswer();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.getElementById('quizOverlay')?.classList.remove('open');
  }
});

// ---- Daily Tip ----
var lastShownTip = null;
function showDailyTip() {
  const tipEl = document.getElementById('dailyTip');
  const contentEl = document.getElementById('tipContent');
  if (!tipEl || !contentEl) return;

  let tipEnabled = true;
  try {
    tipEnabled = JSON.parse(lsGet('anthkeys-settings') || '{}').tip !== false;
  } catch(e) { }
  if (!tipEnabled) return;

  const activePanel = document.querySelector('.panel.active');
  if (!activePanel) return;
  const inApps = activePanel.id === 'apps';
  const tips = [];
  let curApp = '';
  activePanel.querySelectorAll('tbody tr').forEach(tr => {
    if (tr.classList.contains('category')) {
      if (inApps) {
        const c = tr.querySelector('td');
        if (c) curApp = c.textContent.trim();
      }
      return;
    }
    const actionEl = tr.querySelector('td:first-child');
    const anthkeyEl = tr.querySelector('td:last-child');
    if (!actionEl || !anthkeyEl) return;
    const action = actionEl.textContent.trim();
    const anthkey = anthkeyEl.textContent.trim();
    if (action && anthkey) {
      tips.push(inApps && curApp ? curApp + ' \u2014 ' + action + ' \u2014 ' + anthkey : action + ' \u2014 ' + anthkey);
    }
  });

  if (tips.length === 0) return;
  let pick = tips[Math.floor(Math.random() * tips.length)];
  let guard = 0;
  while (pick === lastShownTip && tips.length > 1 && guard < 8) {
    pick = tips[Math.floor(Math.random() * tips.length)];
    guard++;
  }
  lastShownTip = pick;
  contentEl.textContent = pick;
  tipEl.style.display = '';
}

onId('tipClose', 'click', () => {
  document.getElementById('dailyTip').style.display = 'none';
});

// ---- Cloud Sync via GitHub Gist ----
function loadCloudCreds() {
  const token = lsGet('anthkeys-cloud-token', '');
  const gistId = lsGet('anthkeys-cloud-gist', '');
  const tokenInput = document.getElementById('cloudToken');
  const gistInput = document.getElementById('cloudGistId');
  if (tokenInput) tokenInput.value = token;
  if (gistInput) gistInput.value = gistId;
}

function saveCloudCreds() {
  const tokenInput = document.getElementById('cloudToken');
  const gistInput = document.getElementById('cloudGistId');
  if (tokenInput) lsSet('anthkeys-cloud-token', tokenInput.value);
  if (gistInput) lsSet('anthkeys-cloud-gist', gistInput.value);
}

onId('cloudToken', 'input', saveCloudCreds);
onId('cloudGistId', 'input', saveCloudCreds);
loadCloudCreds();

onId('btnCloudUpload', 'click', async () => {
  const token = document.getElementById('cloudToken')?.value.trim();
  if (!token) { alert('Enter a GitHub token first.'); return; }
  const data = {
    settings: JSON.parse(lsGet('anthkeys-settings') || '{}'),
    custom: JSON.parse(lsGet('anthkeys-custom') || '[]'),
    customApps: JSON.parse(lsGet('anthkeys-custom-apps') || '[]')
  };
  const content = JSON.stringify(data, null, 2);
  const gistId = document.getElementById('cloudGistId')?.value.trim();
  try {
    let url, method;
    if (gistId) {
      url = 'https://api.github.com/gists/' + gistId;
      method = 'PATCH';
    } else {
      url = 'https://api.github.com/gists';
      method = 'POST';
    }
    const body = {
      description: 'Anthkeys settings backup',
      public: false,
      files: { 'anthkeys-settings.json': { content } }
    };
    const res = await fetch(url, {
      method,
      headers: { 'Authorization': 'token ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) { const err = await res.json(); throw new Error(err.message || res.status); }
    const gist = await res.json();
    const gistInput = document.getElementById('cloudGistId');
    if (gistInput) {
      gistInput.value = gist.id;
      lsSet('anthkeys-cloud-gist', gist.id);
    }
    alert('Uploaded! Gist ID: ' + gist.id);
  } catch(e) {
    alert('Upload failed: ' + e.message);
  }
});

onId('btnCloudDownload', 'click', async () => {
  const gistId = document.getElementById('cloudGistId')?.value.trim();
  if (!gistId) { alert('Enter a Gist ID or URL first.'); return; }
  const match = gistId.match(/[a-f0-9]{32,}/);
  const id = match ? match[0] : gistId;
  try {
    const res = await fetch('https://api.github.com/gists/' + id);
    if (!res.ok) throw new Error('Gist not found');
    const gist = await res.json();
    const file = gist.files && gist.files['anthkeys-settings.json'];
    if (!file) throw new Error('No anthkeys-settings.json found in this gist');
    const raw = await fetch(file.raw_url);
    const data = await raw.json();
    if (data.settings) lsSet('anthkeys-settings', JSON.stringify(data.settings));
    if (data.custom) lsSet('anthkeys-custom', JSON.stringify(data.custom));
    if (data.customApps) lsSet('anthkeys-custom-apps', JSON.stringify(data.customApps));
    alert('Settings restored from Gist! Reloading...');
    location.reload();
  } catch(e) {
    alert('Download failed: ' + e.message);
  }
});

// Accessibility: expose title as aria-label for icon-only buttons
document.querySelectorAll('button[title]:not([aria-label])').forEach(btn => {
  if (!btn.textContent.trim()) btn.setAttribute('aria-label', btn.title);
});

// ---- Site tour ----
(function () {
  const overlay = document.getElementById('tourOverlay');
  const spot = document.getElementById('tourSpot');
  const card = document.getElementById('tourCard');
  const titleEl = document.getElementById('tourTitle');
  const textEl = document.getElementById('tourText');
  const stepEl = document.getElementById('tourStepIndex');
  const prevBtn = document.getElementById('tourPrev');
  const nextBtn = document.getElementById('tourNext');
  const doneBtn = document.getElementById('tourDone');
  const dotsEl = document.getElementById('tourDots');
  const btn = document.getElementById('btnTour');
  if (!overlay || !spot || !card || !btn) return;

  const steps = [
    { sel: '#btnTour', title: 'tour.s1.title', text: 'tour.s1.text' },
    { sel: '#searchInput', title: 'tour.s2.title', text: 'tour.s2.text' },
    { sel: '#filterMenuBtn', title: 'tour.s3.title', text: 'tour.s3.text' },
    { sel: '.tabs', title: 'tour.s4.title', text: 'tour.s4.text' },
    { sel: '.scroll-area', title: 'tour.s5.title', text: 'tour.s5.text' },
    { sel: '#btnQuiz', title: 'tour.s6.title', text: 'tour.s6.text' },
    { sel: '#btnSettings', title: 'tour.s7.title', text: 'tour.s7.text' },
    { sel: '#btnPrint', title: 'tour.s8.title', text: 'tour.s8.text' },
    { sel: '#btnThemeToggle', title: 'tour.s9.title', text: 'tour.s9.text' },
    { sel: '#btnRefresh', title: 'tour.s10.title', text: 'tour.s10.text' },
    { sel: '#dictToggle', title: 'tour.s11.title', text: 'tour.s11.text' }
  ];

  let idx = 0;

  function elem() {
    try { return document.querySelector(steps[idx].sel); } catch (e) { return null; }
  }

  function show() {
    const total = steps.length;
    stepEl.textContent = (idx + 1) + '/' + total;
    titleEl.textContent = t(steps[idx].title);
    textEl.textContent = t(steps[idx].text);
    prevBtn.style.visibility = idx === 0 ? 'hidden' : 'visible';
    nextBtn.style.display = idx === total - 1 ? 'none' : '';
    doneBtn.style.display = idx === total - 1 ? 'inline-block' : 'none';
    dotsEl.textContent = '';
    for (let i = 0; i < total; i++) {
      const d = document.createElement('button');
      d.className = 'tour-dot' + (i === idx ? ' active' : '');
      d.title = String(i + 1);
      d.addEventListener('click', () => goto(i));
      dotsEl.appendChild(d);
    }
    place();
  }

  function place() {
    const el = elem();
    if (!el) { spot.style.display = 'none'; card.style.display = 'none'; return; }
    spot.style.display = '';
    const r = el.getBoundingClientRect();
    spot.style.left = (r.left - 6) + 'px';
    spot.style.top = (r.top - 6) + 'px';
    spot.style.width = (r.width + 12) + 'px';
    spot.style.height = (r.height + 12) + 'px';
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const cl = r.left + r.width / 2;
    const cb = r.bottom;
    let left = Math.min(Math.max(cl - 180, 8), window.innerWidth - 368);
    let top = cb + 14;
    if (top + card.offsetHeight > window.innerHeight - 8 || cb + 40 > window.innerHeight * .7) {
      top = Math.max(8, r.top - card.offsetHeight - 14);
    }
    card.style.left = left + 'px';
    card.style.top = top + 'px';
    card.style.display = '';
  }

  function open() {
    idx = 0;
    show();
    overlay.hidden = false;
  }
  function close() {
    overlay.hidden = true;
  }
  function goto(i) {
    idx = Math.max(0, Math.min(steps.length - 1, i));
    show();
  }

  btn.addEventListener('click', e => {
    e.stopPropagation();
    open();
  });
  prevBtn.addEventListener('click', () => goto(idx - 1));
  nextBtn.addEventListener('click', () => goto(idx + 1));
  doneBtn.addEventListener('click', close);
  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', e => {
    if (overlay.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') goto(idx + 1);
    if (e.key === 'ArrowLeft') goto(idx - 1);
  });
  addEventListener('resize', () => { if (!overlay.hidden) place(); });
})();

// ---- Live sync rooms (MQTT) + offline sync codes ----
const SYNC_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt'
];
const SYNC_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let syncClient = null;
let syncRoom = '';
let syncConnected = false;
let syncRetainedT = 0;
let syncPeers = {};
let syncPresenceTimer = null;
let syncPublishTimer = null;
let syncPass = lsGet('anthkeys-sync-pass', '');
let syncWarned = {};
let syncLockedFlagged = false;
let _syncKeyCache = null;
let _syncKeyRoom = '';
let _syncKeyPass = '';

function synDeviceId() {
  let id = lsGet('anthkeys-sync-device', '');
  if (!id) {
    id = 'd' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
    lsSet('anthkeys-sync-device', id);
  }
  return id;
}

function synDeviceName() {
  let n = lsGet('anthkeys-sync-name', '');
  if (!n) {
    n = 'Anthkeys ' + Math.floor(100 + Math.random() * 900);
    lsSet('anthkeys-sync-name', n);
  }
  return n;
}

function detectDeviceName() {
  const ua = navigator.userAgent || '';
  let m = ua.match(/;\s*([^;()]+?)\s+Build\/[A-Z]{1,20}/i);
  if (m && m[1].trim().length >= 2) {
    const nm = m[1].trim().split('/')[0].trim();
    if (nm.length <= 40) return nm;
  }
  m = ua.match(/Android [\d.]+;\s*([\w ]{2,40})/i);
  if (m && m[1].trim().length >= 2) {
    const nm = m[1].trim().split(/\s+(?:Build|V|RV|SP1A)/i)[0].trim();
    if (nm.length <= 40 && !/^(en|en-|zh|de|fr|es|pt|it|ja|ko|ru|tr|nl|no|da|sv|fi|hi|cs|pl|vi|ar)\b/i.test(nm)) return nm;
  }
  m = ua.match(/\((iPhone|iPad|iPod)[A-Za-z0-9,]+/i);
  if (m) return m[1];
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  return '';
}

let _deviceNameReady = null;
function ensureDeviceName() {
  if (_deviceNameReady) return _deviceNameReady;
  _deviceNameReady = new Promise(resolve => {
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
      navigator.userAgentData.getHighEntropyValues(['model']).then(sug => {
        let real = (sug && sug.model) ? sug.model : detectDeviceName();
        if (!real) real = detectDeviceName();
        if (real) lsSet('anthkeys-sync-name', real);
        resolve();
      }).catch(() => {
        const real = detectDeviceName();
        if (real) lsSet('anthkeys-sync-name', real);
        resolve();
      });
      return;
    }
    const real = detectDeviceName();
    if (real) lsSet('anthkeys-sync-name', real);
    resolve();
  });
  return _deviceNameReady;
}

function tx(key) {
  const langBtn = document.querySelector('[data-lang].active');
  const lang = langBtn ? langBtn.dataset.lang : 'auto';
  const l = lang === 'auto' ? (navigator.language || 'en').split('-')[0] : lang;
  return (i18n[l] && i18n[l][key]) || (I18N_RECENT[l] && I18N_RECENT[l][key]) || i18n.en[key] || key;
}

function syncNormCode(input) {
  const c = String(input || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length >= 6) return c.slice(0, 3) + '-' + c.slice(3, 6);
  return c;
}
function syncCodeValid(code) { return /^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(code || ''); }
function syncGenCode() {
  const pick = () => Array.from({ length: 3 }, () => SYNC_CODE_ALPHABET[Math.floor(Math.random() * SYNC_CODE_ALPHABET.length)]).join('');
  return pick() + '-' + pick();
}
function syncTopic(sub) { return 'anthkeys/room/' + syncRoom + '/' + sub; }

function syncSnap() {
  let settings = {}, custom = [], customApps = [];
  try { settings = JSON.parse(lsGet('anthkeys-settings') || '{}'); } catch (e) {}
  try { custom = JSON.parse(lsGet('anthkeys-custom') || '[]'); } catch (e) {}
  try { customApps = JSON.parse(lsGet('anthkeys-custom-apps') || '[]'); } catch (e) {}
  return { v: 1, t: Date.now(), d: synDeviceId(), n: synDeviceName(), settings: settings, custom: custom, customApps: customApps };
}

function syncSetStatus(color, text) {
  const dot = document.getElementById('syncDot');
  const st = document.getElementById('syncStatus');
  if (dot) dot.style.background = color;
  if (st) st.textContent = text;
}

function syncPrunePeers() {
  const now = Date.now();
  Object.keys(syncPeers).forEach(id => {
    if (id !== synDeviceId() && now - syncPeers[id].t > 45000) delete syncPeers[id];
  });
}
let syncSeenPeers = null;
let syncNotifiedAt = {};
let syncPendingLeave = {};

function syncNotifyNewPeers(ids) {
  if (!syncSeenPeers) return;
  const mine = synDeviceId();
  const now = Date.now();
  const present = {};
  const active = NOTIFY.roomsOn() && document.visibilityState === 'hidden';

  ids.forEach(id => {
    if (id === mine) return;
    present[id] = { t: now, n: syncPeerName(id) };
  });

  Object.keys(present).forEach(id => {
    if (syncSeenPeers[id]) return;
    if (now - (syncNotifiedAt[id] || 0) < 30000) return;
    syncNotifiedAt[id] = now;
    if (active) notifyRoomJoin(present[id].n);
  });

  Object.keys(syncSeenPeers).forEach(id => {
    if (id === mine || present[id]) return;
    if (!syncPendingLeave[id]) syncPendingLeave[id] = { n: syncSeenPeers[id].n };
  });

  Object.keys(syncPendingLeave).forEach(id => {
    if (present[id]) { delete syncPendingLeave[id]; return; }
    if (now - (syncNotifiedAt[id] || 0) < 30000) return;
    syncNotifiedAt[id] = now;
    const n = syncPendingLeave[id].n;
    delete syncPendingLeave[id];
    if (active) notifyRoomLeave(n || notifyText('sync.unknown'));
  });

  syncSeenPeers = present;
}

function syncUpdatePeers() {
  const box = document.getElementById('syncDevices');
  const myId = synDeviceId();
  syncPeers[myId] = { n: synDeviceName(), t: Date.now(), b: (syncPeers[myId] && syncPeers[myId].b != null) ? syncPeers[myId].b : null, c: !!(syncPeers[myId] && syncPeers[myId].c) };
  const now = Date.now();
  const ids = Object.keys(syncPeers)
    .filter(id => now - syncPeers[id].t < 45000)
    .sort((a, b) => (a === myId ? -1 : (b === myId ? 1 : 0)));
  if (syncSeenPeers) syncNotifyNewPeers(ids);
  if (!box) return;
  if (!ids.length) { box.textContent = tx('sync.none'); return; }
  const rows = ids.map(id => {
    const self = id === myId;
    const showName = syncPeerName(id);
    const batt = (syncPeers[id].b != null) ? (syncPeers[id].b + '%' + (syncPeers[id].c ? ' ' + escHtml(tx('sync.charging')) : '')) : '';
    const ago = self ? tx('sync.justnow') : fmtAgo(syncPeers[id].t);
    return '<div style="display:flex;align-items:flex-start;gap:.4rem;padding:.15rem 0">'
      + '<span style="width:.4rem;height:.4rem;border-radius:50%;background:' + (self ? '#34a853' : 'var(--accent-1,#f7971e)') + ';flex:none;margin-top:.3rem"></span>'
      + '<div style="flex:1;min-width:0">'
      + '<div style="display:flex;align-items:center;gap:.45rem">'
      + '<span data-name="' + id + '" title="' + escHtml(tx('sync.rename')) + '" style="color:var(--text);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0">' + escHtml(showName) + '</span>'
      + (self ? '<span style="font-size:.66rem;color:var(--text-variant);flex:none">' + escHtml(tx('sync.self')) + '</span>' : '')
      + (self ? '' : '<button data-ping="' + id + '" style="flex:none;font-size:.66rem;padding:.1rem .4rem;border:1px solid var(--outline-variant);border-radius:8px;background:var(--surface-variant);color:var(--accent-1,#f7971e);cursor:pointer">' + escHtml(tx('sync.ping')) + '</button>')
      + '<span style="margin-left:auto;flex:none;font-size:.66rem;color:var(--text-variant)">' + batt + '</span>'
      + '</div>'
      + '<div style="font-size:.62rem;color:var(--text-variant);opacity:.8">' + escHtml(ago) + '</div>'
      + '</div>'
      + '</div>';
  }).join('');
  box.innerHTML = '<div style="font-size:.7rem;color:var(--text-variant);margin-bottom:.2rem">' + escHtml(tx('sync.linked').replace('{0}', ids.length)) + '</div>' + rows;
  syncCheckBattery();
  const noteSel = document.getElementById('syncNoteTo');
  if (noteSel) {
    const cur = noteSel.value;
    const opts = '<option value="">' + escHtml(tx('sync.to-all')) + '</option>'
      + ids.filter(id => id !== myId).map(id => '<option value="' + id + '">' + escHtml(syncPeerName(id)) + '</option>').join('');
    if (noteSel.innerHTML !== opts) { noteSel.innerHTML = opts; if (cur) noteSel.value = cur; }
  }
}

function getBatteryInfo() {
  if (!navigator.getBattery || typeof navigator.getBattery !== 'function') return Promise.resolve(null);
  try {
    return navigator.getBattery().then(bm => ({
      lv: Math.min(100, Math.max(0, Math.round((bm.level || 0) * 100))),
      ch: !!bm.charging
    })).catch(() => null);
  } catch (e) { return Promise.resolve(null); }
}

function syncBytesToB64u(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function syncB64uToBytes(s) {
  let x = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (x.length % 4) x += '=';
  const bin = atob(x);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function syncGetKey() {
  const code = syncRoom, pass = syncPass || '';
  if (_syncKeyCache && _syncKeyRoom === code && _syncKeyPass === pass) return _syncKeyCache;
  _syncKeyCache = null;
  if (!pass || !crypto || !crypto.subtle) return null;
  try {
    const enc = new TextEncoder();
    const material = await crypto.subtle.importKey('raw', enc.encode('anthkeys-room:' + code), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('anthkeys-salt-' + code), iterations: 100000, hash: 'SHA-256' },
      material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    _syncKeyCache = key; _syncKeyRoom = code; _syncKeyPass = pass;
    return key;
  } catch (e) { return null; }
}
async function syncEncryptStr(str) {
  const key = await syncGetKey();
  if (!key) return null;
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(str));
    const buf = new Uint8Array(ct);
    const out = new Uint8Array(iv.length + buf.length);
    out.set(iv, 0); out.set(buf, iv.length);
    return JSON.stringify({ e: syncBytesToB64u(out) });
  } catch (e) { return null; }
}
function syncJson(body) {
  try { return JSON.parse(body); } catch (e) { return null; }
}
function syncMarkLocked() {
  if (syncLockedFlagged) return;
  syncLockedFlagged = true;
  showToastMsg(tx('sync.locked'));
}
async function syncDecryptObj(obj) {
  if (!obj || !obj.e) return obj;
  if (!syncPass) { syncMarkLocked(); return null; }
  const key = await syncGetKey();
  if (!key) { syncMarkLocked(); return null; }
  try {
    const bytes = syncB64uToBytes(obj.e);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch (e) { syncMarkLocked(); return null; }
}
function syncPeerName(id) {
  if (id === synDeviceId()) return synDeviceName();
  let aliases = {};
  try { aliases = JSON.parse(lsGet('anthkeys-sync-aliases', '{}')); } catch (e) {}
  const a = aliases[id];
  if (a && String(a).trim()) return String(a).trim();
  return (syncPeers[id] && (syncPeers[id].n || syncPeers[id].d)) || '';
}
function syncPublishPresence() {
  if (!syncClient || !syncConnected || !syncRoom) return;
  getBatteryInfo().then(bt => {
    const myId = synDeviceId();
    syncPeers[myId] = { n: synDeviceName(), t: Date.now(), b: bt ? bt.lv : null, c: bt ? bt.ch : false };
    if (!syncClient || !syncConnected || !syncRoom) return;
    const raw = JSON.stringify({ d: myId, n: synDeviceName(), t: Date.now(), b: bt ? bt.lv : null, c: bt ? bt.ch : null });
    const send = payload => {
      if (syncClient && syncConnected && syncRoom) {
        syncClient.publish(syncTopic('presence') + '/' + myId, payload, { qos: 1, retain: true });
        syncUpdatePeers();
      }
    };
    if (syncPass) syncEncryptStr(raw).then(enc => { send(enc || raw); });
    else send(raw);
  });
}
async function syncPublishNow() {
  if (!syncClient || !syncConnected || !syncRoom) return;
  const snap = syncSnap();
  const raw = JSON.stringify(snap);
  let payload = raw;
  if (syncPass) { const enc = await syncEncryptStr(raw); payload = enc || raw; }
  syncClient.publish(syncTopic('updates'), payload, { qos: 1 });
  if (syncRetainedT < snap.t) {
    syncClient.publish(syncTopic('state'), payload, { qos: 1, retain: true });
    syncRetainedT = snap.t;
  }
  lsSet('anthkeys-sync-ts', String(snap.t));
}
async function syncPublishAnnounce() {
  if (!syncClient || !syncConnected || !syncRoom) return;
  const raw = JSON.stringify(syncSnap());
  let payload = raw;
  if (syncPass) { const enc = await syncEncryptStr(raw); payload = enc || raw; }
  syncClient.publish(syncTopic('updates'), payload, { qos: 1 });
}
async function syncPublishNote(text, target) {
  if (!syncClient || !syncConnected || !syncRoom) return;
  const raw = JSON.stringify({ d: synDeviceId(), n: synDeviceName(), t: Date.now(), text: text });
  let payload = raw;
  if (syncPass) { const enc = await syncEncryptStr(raw); payload = enc || raw; }
  syncClient.publish(syncTopic('note') + (target ? '/' + target : ''), payload, { qos: 1 });
  syncChatPush({ d: synDeviceId(), n: synDeviceName(), t: Date.now(), text: text });
}
function syncChatAll() {
  try { return JSON.parse(lsGet('anthkeys-sync-chat', '{}')) || {}; } catch (e) { return {}; }
}
function syncChatGet() {
  return syncChatAll()[syncRoom] || [];
}
function syncChatPush(msg) {
  if (!syncRoom || !msg || !msg.text) return;
  const all = syncChatAll();
  const list = all[syncRoom] || [];
  list.push(msg);
  if (list.length > 60) list.splice(0, list.length - 60);
  all[syncRoom] = list;
  const rooms = Object.keys(all);
  if (rooms.length > 10) {
    rooms.sort((a, b) => {
      const la = all[a], lb = all[b];
      return (la.length ? la[la.length - 1].t : 0) - (lb.length ? lb[lb.length - 1].t : 0);
    });
    delete all[rooms[0]];
  }
  lsSet('anthkeys-sync-chat', JSON.stringify(all));
  syncChatRender();
}
function syncChatClear() {
  if (!syncRoom) return;
  const all = syncChatAll();
  delete all[syncRoom];
  lsSet('anthkeys-sync-chat', JSON.stringify(all));
  syncChatRender();
  showToastMsg(tx('sync.chat-cleared'));
}
function syncChatRender() {
  const log = document.getElementById('syncChatLog');
  if (!log) return;
  const list = syncChatGet();
  if (!list.length) {
    log.innerHTML = '<div style="color:var(--text-variant);opacity:.7;font-size:.7rem">' + escHtml(tx('sync.chat-empty')) + '</div>';
    return;
  }
  log.innerHTML = list.map(m => {
    const me = m.d === synDeviceId();
    const when = m.t ? new Date(parseInt(m.t, 10)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    return '<div data-chat-text="' + escHtml(String(m.text)) + '" title="' + escHtml(tx('sync.copy')) + '" style="margin-bottom:.35rem;word-break:break-word;cursor:pointer">'
      + '<span style="font-weight:600;color:' + (me ? 'var(--accent-1,#f7971e)' : 'var(--primary,#f7971e)') + '">' + escHtml(m.n || tx('sync.unknown')) + (me ? ' (' + escHtml(tx('sync.self')) + ')' : '') + '</span>'
      + '<span style="color:var(--text-variant);font-size:.62rem;margin-left:.35rem">' + escHtml(when) + '</span>'
      + '<br><span style="color:var(--text)">' + escHtml(m.text) + '</span></div>';
  }).join('');
  log.scrollTop = log.scrollHeight;
}
onId('btnSyncChatClear', 'click', syncChatClear);
onId('syncChatLog', 'click', e => {
  const msg = e.target.closest('[data-chat-text]');
  if (!msg) return;
  const text = msg.dataset.chatText;
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => showToastMsg(tx('msg.copied')));
});
function syncPublishPing(targetId) {
  if (!syncClient || !syncConnected || !syncRoom) { showToastMsg(tx('sync.notconnected')); return; }
  const msg = prompt(tx('sync.ping-prompt'), '');
  if (msg == null) return;
  const text = String(msg).trim();
  const p = { d: synDeviceId(), n: synDeviceName(), t: Date.now() };
  if (text) p.text = text;
  syncClient.publish(syncTopic('ping') + '/' + targetId, JSON.stringify(p), { qos: 1 });
  showToastMsg(tx('sync.ping-sent').replace('{0}', syncPeerName(targetId) || tx('sync.unknown')));
}
let _audioCtx = null;
function playRingSound() {
  try {
    if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (_audioCtx.state === 'suspended') _audioCtx.resume();
    const t0 = _audioCtx.currentTime;
    [0, 0.3, 0.6].forEach((off, i) => {
      const o = _audioCtx.createOscillator();
      const g = _audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(i === 1 ? 880 : 660, t0 + off);
      g.gain.setValueAtTime(0.001, t0 + off);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + off + 0.18);
      o.connect(g); g.connect(_audioCtx.destination);
      o.start(t0 + off); o.stop(t0 + off + 0.2);
    });
  } catch (e) {}
}
function fmtAgo(t) {
  const s = Math.max(0, ((Date.now() - t) / 1000) | 0);
  if (s < 10) return tx('sync.justnow');
  if (s < 60) return s + 's';
  const m = (s / 60) | 0;
  if (m < 60) return m + 'm';
  const h = (m / 60) | 0;
  if (h < 24) return h + 'h';
  return ((h / 24) | 0) + 'd';
}
function syncBattWatchOn() { return lsGet('anthkeys-sync-battwatch', '1') !== '0'; }
function syncCheckBattery() {
  if (!syncRoom || !syncBattWatchOn()) return;
  const now = Date.now();
  Object.keys(syncPeers).forEach(id => {
    const p = syncPeers[id];
    if (!p || now - p.t > 45000) return;
    if (id === synDeviceId()) return;
    if (p.b == null || p.c) return;
    if (p.b < 20 && !syncWarned[id]) {
      syncWarned[id] = true;
      const who = syncPeerName(id) || tx('sync.unknown');
      showToastMsg(tx('sync.batt-warn').replace('{0}', who).replace('{1}', String(p.b)));
      if (document.visibilityState === 'hidden') notifyRoomBatt(who, p.b);
    } else if (p.b >= 25 && syncWarned[id]) {
      syncWarned[id] = false;
      showToastMsg(tx('sync.batt-ok').replace('{0}', syncPeerName(id) || tx('sync.unknown')).replace('{1}', String(p.b)));
    }
  });
}
function syncPromptRename(id) {
  const self = id === synDeviceId();
  const current = self ? synDeviceName() : syncPeerName(id);
  const val = prompt(tx('sync.rename-prompt'), current);
  if (val == null) return;
  const v = String(val).trim();
  if (!v || v === current) return;
  if (self) {
    lsSet('anthkeys-sync-name', v);
    showToastMsg(tx('sync.renamed'));
    syncPublishPresence();
  } else {
    let aliases = {};
    try { aliases = JSON.parse(lsGet('anthkeys-sync-aliases', '{}')); } catch (e) {}
    aliases[id] = v;
    lsSet('anthkeys-sync-aliases', JSON.stringify(aliases));
    showToastMsg(tx('sync.renamed'));
    syncUpdatePeers();
  }
}
function syncHandleNote(m, isPrivate) {
  if (!m || !m.text || m.d === synDeviceId()) return;
  const from = m.n || tx('sync.unknown');
  if (isPrivate && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(m.text).catch(() => {});
  }
  showToastMsg(tx('sync.note-recv').replace('{0}', from).replace('{1}', m.text));
  if (document.visibilityState === 'hidden') notifyRoomNote(from, m.text);
  syncChatPush({ d: m.d, n: m.n, t: m.t, text: m.text });
}
function syncHandlePing(m) {
  const from = (m && m.n) || tx('sync.unknown');
  if (navigator.vibrate) { try { navigator.vibrate([350, 150, 350, 150, 700]); } catch (e) {} }
  playRingSound();
  notifyRoomRing(syncPeerName(m && m.d) || from);
  if (m && m.text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m.text).catch(() => {});
    showToastMsg(tx('sync.ping-recv-with').replace('{0}', from).replace('{1}', m.text));
  } else {
    showToastMsg(tx('sync.ping-recv') + ' - ' + from);
  }
}

function scheduleSyncPublish() {
  clearTimeout(syncPublishTimer);
  syncPublishTimer = setTimeout(syncPublishNow, 350);
}

function syncMergeApply(m) {
  if (!m) return false;
  let localS = {}, localC = [], localCA = [];
  try { localS = JSON.parse(lsGet('anthkeys-settings') || '{}'); } catch (e) {}
  try { localC = JSON.parse(lsGet('anthkeys-custom') || '[]'); } catch (e) {}
  try { localCA = JSON.parse(lsGet('anthkeys-custom-apps') || '[]'); } catch (e) {}
  let changed = false;
  if (m.settings && typeof m.settings === 'object') {
    const merged = Object.assign({}, localS, m.settings);
    const sJson = JSON.stringify(merged);
    if (sJson !== JSON.stringify(localS)) { lsSet('anthkeys-settings', sJson); changed = true; }
  }
  if (Array.isArray(m.custom)) {
    const known = new Set(localC.map(c => String(c.action || '').toLowerCase()));
    const added = m.custom.filter(c => !known.has(String(c.action || '').toLowerCase()));
    if (added.length) { lsSet('anthkeys-custom', JSON.stringify(localC.concat(added))); changed = true; }
  }
  if (Array.isArray(m.customApps)) {
    const mergedCA = mergeCustomApps(localCA, m.customApps);
    const caJson = JSON.stringify(mergedCA);
    if (caJson !== JSON.stringify(localCA)) { lsSet('anthkeys-custom-apps', caJson); changed = true; }
  }
  if (!changed) return false;
  lsSet('anthkeys-sync-ts', String(parseInt(m.t, 10) || Date.now()));
  loadCustomAnthkeys();
  loadCustomApps();
  loadSettings();
  renderCustomAnthkeys();
  renderCustomApps();
  renderCustomAppsRows();
  if (typeof renderAnthkeys === 'function') renderAnthkeys();
  return true;
}

function syncConfirmManual(m) {
  if (!m) return false;
  const sCount = (m.settings && typeof m.settings === 'object') ? Object.keys(m.settings).length : 0;
  const cCount = Array.isArray(m.custom) ? m.custom.length : 0;
  const when = m.t ? new Date(parseInt(m.t, 10)).toLocaleString() : '?';
  const from = (m.n || m.d || tx('sync.unknown'));
  const summary = tx('sync.manual-preview')
    .replace('{0}', from).replace('{1}', when)
    .replace('{2}', String(sCount)).replace('{3}', String(cCount));
  return confirm(summary);
}

function syncApplyRemote(m) {
  if (!m || m.d === synDeviceId()) return;
  const mts = parseInt(m.t, 10) || 0;
  const local = parseInt(lsGet('anthkeys-sync-ts', '0'), 10) || 0;
  if (mts <= local) return;
  if (syncMergeApply(m)) showToastMsg(tx('sync.updated'));
}

async function syncPublishProfile() {
  if (!syncClient || !syncConnected || !syncRoom) { showToastMsg(tx('sync.notconnected')); return; }
  const raw = JSON.stringify(syncSnap());
  let payload = raw;
  if (syncPass) { const enc = await syncEncryptStr(raw); payload = enc || raw; }
  syncClient.publish(syncTopic('profile'), payload, { qos: 1 });
  showToastMsg(tx('sync.profile-sent'));
}

function syncApplyProfile(m) {
  if (!m || m.d === synDeviceId()) return;
  let changed = false;
  if (m.settings && typeof m.settings === 'object') {
    lsSet('anthkeys-settings', JSON.stringify(m.settings));
    changed = true;
  }
  if (Array.isArray(m.custom) && m.custom.length) {
    let localC = [];
    try { localC = JSON.parse(lsGet('anthkeys-custom') || '[]'); } catch (e) {}
    const incoming = new Map(localC.map(c => [String(c.action || '').toLowerCase(), c]));
    m.custom.forEach(c => incoming.set(String(c.action || '').toLowerCase(), c));
    lsSet('anthkeys-custom', JSON.stringify(Array.from(incoming.values())));
    changed = true;
  }
  if (Array.isArray(m.customApps)) {
    let localCA = [];
    try { localCA = JSON.parse(lsGet('anthkeys-custom-apps') || '[]'); } catch (e) {}
    lsSet('anthkeys-custom-apps', JSON.stringify(mergeCustomApps(localCA, m.customApps)));
    changed = true;
  }
  if (!changed) return;
  lsSet('anthkeys-sync-ts', String(parseInt(m.t, 10) || Date.now()));
  loadCustomAnthkeys();
  loadCustomApps();
  loadSettings();
  renderCustomAnthkeys();
  renderCustomApps();
  renderCustomAppsRows();
  if (typeof renderAnthkeys === 'function') renderAnthkeys();
  showToastMsg(tx('sync.profile-recv').replace('{0}', (m.n || m.d || tx('sync.unknown'))));
}

function syncConnect(code) {
  syncRoom = syncNormCode(code);
  if (!syncRoom) return;
  syncRecentAdd(syncRoom);
  if (!window.mqtt || !mqtt.connect) {
    syncSetStatus('#dc2626', tx('sync.error'));
    return;
  }
  if (syncClient) { try { syncClient.end(true); } catch (e) {} syncClient = null; }
  syncConnected = false;
  syncRetainedT = 0;
  syncPeers = {};
  syncSeenPeers = null;
  syncNotifiedAt = {};
  syncPendingLeave = {};
  syncSetStatus('#f59e0b', tx('sync.connecting'));
  let client = null;
  try {
    client = mqtt.connect(SYNC_BROKERS[0], {
      clientId: 'anthkeys-' + synDeviceId(),
      clean: true,
      connectTimeout: 8000,
      reconnectPeriod: 4000,
      keepalive: 30,
      will: { topic: 'anthkeys/room/' + syncRoom + '/presence/' + synDeviceId(), payload: '', qos: 1, retain: true }
    });
  } catch (e) {
    syncSetStatus('#dc2626', tx('sync.error'));
    return;
  }
  const failTimer = setTimeout(() => {
    if (!syncConnected && syncRoom) syncSetStatus('#dc2626', tx('sync.error'));
  }, 15000);
  client.on('connect', () => {
    ensureDeviceName().then(() => {
      if (!syncClient || syncRoom !== syncNormCode(syncRoom) || !syncRoom) return;
      syncConnected = true;
      syncWarned = {};
      syncLockedFlagged = false;
      clearTimeout(failTimer);
      client.subscribe(syncTopic('updates'), { qos: 1 });
      client.subscribe(syncTopic('state'), { qos: 1 });
      client.subscribe(syncTopic('profile'), { qos: 1 });
      client.subscribe(syncTopic('presence') + '/#', { qos: 1 });
      client.subscribe(syncTopic('note') + '/#', { qos: 1 });
      client.subscribe(syncTopic('ping') + '/#', { qos: 1 });
      syncPublishPresence();
      syncPublishAnnounce();
      clearInterval(syncPresenceTimer);
      syncPresenceTimer = setInterval(() => {
        if (syncConnected && syncRoom) { syncPublishPresence(); syncPrunePeers(); syncUpdatePeers(); }
      }, 15000);
      syncSetStatus('#34a853', tx('sync.online'));
      syncRenderPanel();
      setTimeout(() => {
        if (!syncConnected || !syncRoom) return;
        const seeded = {};
        const seedId = synDeviceId();
        const seedNow = Date.now();
        Object.keys(syncPeers).forEach(id => {
          if (id === seedId) return;
          seeded[id] = { t: seedNow, n: syncPeerName(id) };
        });
        syncSeenPeers = seeded;
        syncNotifiedAt = {};
        syncPendingLeave = {};
      }, 2500);
      setTimeout(() => {
        if (syncConnected && syncRoom && syncRetainedT === 0) syncPublishNow();
      }, 1800);
    });
  });
  client.on('message', async (topic, payload) => {
    const t = String(topic == null ? '' : topic);
    const body = String(payload || '');
    if (t.indexOf('/presence/') !== -1) {
      const pId = t.split('/').pop();
      if (pId !== synDeviceId()) {
        if (!body) { delete syncPeers[pId]; }
        else {
          const p = await syncDecryptObj(syncJson(body));
          if (p && p.d) syncPeers[pId] = { n: p.n || p.d, t: Date.now(), b: p.b != null ? p.b : null, c: !!p.c };
        }
        syncUpdatePeers();
        syncCheckBattery();
      }
      return;
    }
    if (t.endsWith('/state')) {
      const m = await syncDecryptObj(syncJson(body));
      if (m) syncRetainedT = Math.max(syncRetainedT, parseInt(m.t, 10) || 0);
      if (m) syncApplyRemote(m);
      return;
    }
    if (t.endsWith('/updates')) {
      const m = await syncDecryptObj(syncJson(body));
      if (m) syncApplyRemote(m);
      return;
    }
    if (t.endsWith('/profile') && t.indexOf('/profile') !== -1) {
      const m = await syncDecryptObj(syncJson(body));
      if (m) syncApplyProfile(m);
      return;
    }
    if (t.indexOf('/note/') === t.lastIndexOf('/note/') && t.indexOf('/note') !== -1) {
      const widx = t.indexOf('/note');
      const tail = t.slice(widx + 5);
      const target = tail.replace(/^\//, '');
      if (target && target !== synDeviceId()) return;
      const m = await syncDecryptObj(syncJson(body));
      if (m) syncHandleNote(m, !!target);
      return;
    }
    if (t.indexOf('/ping/') !== -1) {
      const target = t.split('/').pop();
      if (target !== synDeviceId()) return;
      const m = await syncDecryptObj(syncJson(body));
      syncHandlePing(m);
    }
  });
  client.on('close', () => {
    syncConnected = false;
    syncRenderPanel();
    if (syncRoom) syncSetStatus('#f59e0b', tx('sync.connecting'));
  });
  client.on('error', () => {});
  syncClient = client;
}

function syncLeave() {
  lsRemove('anthkeys-sync-room');
  syncRoom = '';
  syncPeers = {};
  syncSeenPeers = null;
  syncNotifiedAt = {};
  syncPendingLeave = {};
  syncConnected = false;
  syncRetainedT = 0;
  syncWarned = {};
  syncLockedFlagged = false;
  clearInterval(syncPresenceTimer);
  syncPresenceTimer = null;
  if (syncClient) { try { syncClient.end(true); } catch (e) {} syncClient = null; }
  syncSetStatus('#9e9e9e', tx('sync.idle'));
  syncRenderPanel();
  showToastMsg(tx('sync.leaving'));
}

function syncRenderPanel() {
  const connected = !!(syncClient && syncConnected);
  const codeEl = document.getElementById('syncRoomCode');
  const panel = document.getElementById('syncRoomPanel');
  const joinWrap = document.getElementById('syncJoinWrap');
  const hostBtn = document.getElementById('btnSyncHost');
  const joinBtn = document.getElementById('btnSyncJoin');
  const leaveBtn = document.getElementById('btnSyncLeave');
  const scanBtn = document.getElementById('btnSyncScan');
  const qrHidden = document.getElementById('syncRoomQr');
  if (codeEl) codeEl.textContent = syncRoom || '';
  if (panel) panel.hidden = !syncRoom;
  if (joinWrap) joinWrap.hidden = !!syncRoom;
  if (hostBtn) hostBtn.hidden = connected || !!syncRoom;
  if (joinBtn) joinBtn.hidden = !!syncRoom;
  if (leaveBtn) leaveBtn.hidden = !connected;
  if (scanBtn) scanBtn.hidden = !window.BarcodeDetector;
  const shareBtn = document.getElementById('btnSyncShare');
  if (shareBtn) shareBtn.hidden = !navigator.share;
  if (qrHidden) qrHidden.hidden = true;
  if (syncRoom && connected && syncPass) syncSetStatus('#34a853', tx('sync.online') + ' (' + tx('sync.protected') + ')');
  syncUpdatePeers();
  syncRenderColor();
  syncRenderRecent();
  syncChatRender();
}

function syncRoomColorGet() {
  const map = syncColorLs();
  return (syncRoom && map[syncRoom]) || '';
}
function syncColorLs() {
  try { return JSON.parse(lsGet('anthkeys-sync-color', '{}')) || {}; } catch (e) { return {}; }
}
function syncRoomColorSet(c) {
  if (!syncRoom) return;
  const map = syncColorLs();
  const v = String(c || '').trim();
  if (v) map[syncRoom] = v; else delete map[syncRoom];
  lsSet('anthkeys-sync-color', JSON.stringify(map));
  syncRenderColor();
  showToastMsg(tx('sync.color-set'));
}
function syncColorRing(c) {
  const v = String(c || '').trim();
  if (!v) return '';
  const plain = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([^()]*\)|[a-z]+)$/i.test(v);
  return '0 0 0 2px var(--surface), 0 0 0 4px ' + (plain ? v : 'var(--text)');
}
function syncRenderColor() {
  const tag = document.getElementById('syncRoomTag');
  if (!tag) return;
  if (!document.getElementById('syncRoomPanel') || document.getElementById('syncRoomPanel').hidden) { tag.hidden = true; }
  const c = syncRoomColorGet();
  tag.hidden = !c;
  if (c) tag.style.background = c;
  const ring = syncColorRing(c);
  const swatches = Array.from(document.querySelectorAll('.sync-color-tag'));
  let roving = false;
  swatches.forEach(el => {
    if (el.dataset.syncColor) el.style.background = el.dataset.syncColor;
    const active = !!(c && el.dataset.syncColor === c);
    el.style.boxShadow = active ? ring : '';
    el.setAttribute('role', 'radio');
    el.setAttribute('aria-checked', active ? 'true' : 'false');
    if (active) { el.tabIndex = 0; roving = true; } else el.tabIndex = -1;
  });
  if (!roving && swatches.length) swatches[0].tabIndex = 0;
}

function syncRecentsLs() {
  try { return JSON.parse(lsGet('anthkeys-recent-rooms', '[]')) || []; } catch (e) { return []; }
}
function syncRecentAdd(code) {
  if (!code) return;
  let r = syncRecentsLs().filter(c => c !== code);
  r.unshift(code);
  lsSet('anthkeys-recent-rooms', JSON.stringify(r.slice(0, 6)));
  syncRenderRecent();
}
function syncRenderRecent() {
  const wrap = document.getElementById('syncRecent');
  if (!wrap) return;
  const panel = document.getElementById('syncRoomPanel');
  const inRoom = panel && !panel.hidden;
  const r = syncRecentsLs();
  if (!r.length || inRoom) { wrap.hidden = true; return; }
  const colors = syncColorLs();
  const chips = r.map(c => {
    const col = colors[c] || '';
    return '<button data-recent-room="' + c + '" title="' + escHtml(tx('sync.recent-title')) + '" style="flex:0 0 auto;display:inline-flex;align-items:center;gap:.35rem;padding:.3rem .6rem;font-size:.72rem;border:1px solid var(--outline-variant);border-radius:14px;background:var(--surface-variant);color:var(--text);cursor:pointer">'
      + (col ? '<span style="width:.45rem;height:.45rem;border-radius:50%;background:' + col + ';flex:none"></span>' : '')
      + c + '</button>';
  }).join('');
  wrap.innerHTML = '<span style="font-size:.7rem;color:var(--text-variant)">' + escHtml(tx('sync.recent-title')) + '</span> ' + chips
    + '<button data-clear-recent title="' + escHtml(tx('sync.recent-clear')) + '" style="flex:0 0 auto;padding:.3rem .6rem;font-size:.7rem;border:1px solid var(--outline-variant);border-radius:14px;background:none;color:var(--error,#dc2626);cursor:pointer">' + escHtml(tx('sync.recent-clear')) + '</button>';
  wrap.hidden = false;
}
onId('syncRecent', 'click', e => {
  const chip = e.target.closest('[data-recent-room]');
  if (chip) {
    const inp = document.getElementById('syncJoinInput');
    if (inp) inp.value = chip.dataset.recentRoom;
    document.getElementById('btnSyncJoin')?.click();
  } else if (e.target.closest('[data-clear-recent]')) {
    lsRemove('anthkeys-recent-rooms');
    syncRenderRecent();
  }
});

function syncReadPassphrase() {
  const passInp = document.getElementById('syncPassInput');
  const lockCb = document.getElementById('syncLockCheck');
  const typed = passInp ? passInp.value.trim() : '';
  if (passInp) passInp.value = '';
  if (lockCb && !lockCb.checked) {
    syncPass = '';
    lsRemove('anthkeys-sync-pass');
    return;
  }
  if (typed) { syncPass = typed; lsSet('anthkeys-sync-pass', typed); }
}
onId('btnSyncHost', 'click', () => {
  syncReadPassphrase();
  syncRoom = syncGenCode();
  lsSet('anthkeys-sync-room', syncRoom);
  syncConnect(syncRoom);
  syncRenderPanel();
});
onId('btnSyncJoin', 'click', () => {
  syncReadPassphrase();
  const inp = document.getElementById('syncJoinInput');
  const code = syncNormCode(inp ? inp.value : '');
  if (!syncCodeValid(code)) { showToastMsg(tx('sync.badcode')); return; }
  syncRoom = code;
  lsSet('anthkeys-sync-room', syncRoom);
  syncConnect(syncRoom);
  syncRenderPanel();
});
onId('btnSyncPushProfile', 'click', () => {
  syncPublishProfile();
});
onId('btnSyncQr', 'click', () => {
  const qrEl = document.getElementById('syncRoomQr');
  if (!qrEl) return;
  if (!qrEl.hidden) { qrEl.hidden = true; return; }
  qrEl.innerHTML = '';
  if (typeof qrcode === 'function' && syncRoom) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(syncRoom);
      qr.make();
      qrEl.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch (e) {}
  }
  qrEl.hidden = false;
});
onId('btnSyncSendNote', 'click', () => {
  const inp = document.getElementById('syncNoteInput');
  const txt = inp ? inp.value.trim() : '';
  if (!txt) return;
  if (inp) inp.value = '';
  const to = document.getElementById('syncNoteTo');
  const target = (to && to.value) ? to.value : '';
  syncPublishNote(txt, target).then(() => showToastMsg(tx('sync.note-sent'))).catch(() => {});
});
const _syncNoteInput = document.getElementById('syncNoteInput');
if (_syncNoteInput) {
  _syncNoteInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btnSyncSendNote')?.click(); }
  });
}
const _scanInput = document.getElementById('syncScanInput');
if (_scanInput) {
  _scanInput.addEventListener('change', async () => {
    const f = _scanInput.files && _scanInput.files[0];
    _scanInput.value = '';
    if (!f) return;
    try {
      const img = new Image();
      const url = URL.createObjectURL(f);
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const bd = new BarcodeDetector({ formats: ['qr_code'] });
      const codes = await bd.detect(img);
      URL.revokeObjectURL(url);
      const raw = codes && codes.length && codes[0].rawValue ? String(codes[0].rawValue).trim() : '';
      if (!raw) { showToastMsg(tx('sync.scan-bad')); return; }
      const code = syncNormCode(raw);
      const manual = syncManualDecode(raw);
      if (syncCodeValid(code) && !manual) {
        const inp = document.getElementById('syncJoinInput');
        if (inp) inp.value = code;
        document.getElementById('btnSyncJoin')?.click();
      } else if (manual) {
        if (syncConfirmManual(manual) && syncMergeApply(manual)) {
          showToastMsg(tx('sync.manual-applied'));
          scheduleSyncPublish();
        }
      } else showToastMsg(tx('sync.scan-bad'));
    } catch (e) { showToastMsg(tx('sync.scan-fail')); }
  });
  const scanBtn = document.getElementById('btnSyncScan');
  if (scanBtn) scanBtn.addEventListener('click', () => { _scanInput.click(); });
}
const _syncJoinInput = document.getElementById('syncJoinInput');
if (_syncJoinInput) {
  _syncJoinInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btnSyncJoin')?.click(); }
  });
}
onId('btnSyncLeave', 'click', syncLeave);
onId('btnSyncColorClear', 'click', () => syncRoomColorSet(''));
document.querySelectorAll('.sync-color-tag').forEach(el => {
  el.addEventListener('click', () => { if (el.dataset.syncColor) syncRoomColorSet(el.dataset.syncColor); });
});
const _syncSwatches = Array.from(document.querySelectorAll('.sync-color-tag'));
_syncSwatches.forEach((el, i) => {
  el.setAttribute('role', 'radio');
  el.addEventListener('keydown', e => {
    const last = _syncSwatches.length - 1;
    let next = -1;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      if (el.dataset.syncColor) syncRoomColorSet(el.dataset.syncColor);
      return;
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = i === last ? 0 : i + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = i === 0 ? last : i - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next < 0) return;
    e.preventDefault();
    const t = _syncSwatches[next];
    if (t.dataset.syncColor) syncRoomColorSet(t.dataset.syncColor);
    t.focus();
  });
});
const _syncBattWatch = document.getElementById('syncBattWatch');
if (_syncBattWatch) {
  _syncBattWatch.checked = syncBattWatchOn();
  _syncBattWatch.addEventListener('change', () => {
    lsSet('anthkeys-sync-battwatch', _syncBattWatch.checked ? '1' : '0');
    syncCheckBattery();
  });
}
onId('btnSyncCopyCode', 'click', () => {
  const el = document.getElementById('syncRoomCode');
  if (el && el.textContent) {
    navigator.clipboard.writeText(el.textContent).then(() => showToastMsg(tx('msg.copied'))).catch(() => {});
  }
});
onId('btnSyncShare', 'click', () => {
  if (!navigator.share || !syncRoom) return;
  const url = location.origin + location.pathname + '?sync=' + encodeURIComponent(syncRoom);
  navigator.share({ title: 'Anthkeys room', text: 'Join my Anthkeys room: ' + syncRoom, url: url })
    .then(() => {})
    .catch(() => {});
});
const _syncDevBox = document.getElementById('syncDevices');
if (_syncDevBox) {
  _syncDevBox.addEventListener('click', ev => {
    const ringBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ping]') : null;
    if (ringBtn) { syncPublishPing(ringBtn.dataset.ping); return; }
    const nameEl = ev.target && ev.target.closest ? ev.target.closest('[data-name]') : null;
    if (nameEl) syncPromptRename(nameEl.dataset.name);
  });
}

// ---- Offline sync codes (base64url + QR) ----
function syncB64Url(s) {
  const b = btoa(unescape(encodeURIComponent(s)));
  return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function syncB64UrlDecode(s) {
  let x = s.replace(/-/g, '+').replace(/_/g, '/');
  while (x.length % 4) x += '=';
  return decodeURIComponent(escape(atob(x)));
}
function syncManualEncode() {
  const snap = syncSnap();
  const str = JSON.stringify({ v: snap.v, t: snap.t, settings: snap.settings, custom: snap.custom, customApps: snap.customApps });
  return 'AK1.' + syncB64Url(str);
}
function syncManualDecode(raw) {
  const s = String(raw || '').replace(/\s+/g, '');
  if (!s.startsWith('AK1.')) return null;
  try { return JSON.parse(syncB64UrlDecode(s.slice(4))); } catch (e) { return null; }
}

onId('btnManualMake', 'click', () => {
  const code = syncManualEncode();
  const codeEl = document.getElementById('syncManualCode');
  const panel = document.getElementById('syncManualPanel');
  if (codeEl) codeEl.textContent = code;
  if (panel) panel.hidden = false;
  const qrEl = document.getElementById('syncManualQr');
  if (qrEl) {
    qrEl.innerHTML = '';
    if (typeof qrcode === 'function') {
      try {
        const qr = qrcode(0, 'M');
        qr.addData(code);
        qr.make();
        qrEl.innerHTML = qr.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
      } catch (e) {}
    }
  }
});
onId('btnManualCopy', 'click', () => {
  const el = document.getElementById('syncManualCode');
  if (el && el.textContent) {
    navigator.clipboard.writeText(el.textContent).then(() => showToastMsg(tx('sync.manual-copied'))).catch(() => {});
  }
});
onId('btnManualApply', 'click', () => {
  const inp = document.getElementById('syncManualInput');
  const m = syncManualDecode(inp ? inp.value : '');
  if (!m) { showToastMsg(tx('sync.manual-bad')); return; }
  if (!syncConfirmManual(m)) return;
  if (syncMergeApply(m)) {
    showToastMsg(tx('sync.manual-applied'));
    if (inp) inp.value = '';
    scheduleSyncPublish();
  }
});
const _shareBtn = document.getElementById('btnManualShare');
if (_shareBtn) {
  _shareBtn.hidden = !navigator.share;
  _shareBtn.addEventListener('click', () => {
    const el = document.getElementById('syncManualCode');
    if (el && el.textContent && navigator.share) {
      navigator.share({ title: 'Anthkeys sync code', text: el.textContent }).catch(() => {});
    }
  });
}

const _savedRoom = lsGet('anthkeys-sync-room', '');
if (_savedRoom && syncCodeValid(_savedRoom)) {
  syncRoom = _savedRoom;
  syncConnect(_savedRoom);
}
(function applyDeepLink() {
  try {
    const dst = (new URLSearchParams(location.search)).get('sync');
    if (!dst) return;
    const linked = syncNormCode(String(dst).trim());
    if (syncCodeValid(linked) && linked !== syncRoom) {
      const inp = document.getElementById('syncJoinInput');
      if (inp) inp.value = linked;
      const joinBtn = document.getElementById('btnSyncJoin');
      if (joinBtn) joinBtn.click();
      else { syncRoom = linked; syncConnect(linked); }
    }
  } catch (e) {}
})();
syncRenderPanel();
(function perfBannerInit() {
  const banner = document.getElementById('perfBanner');
  if (!banner) return;
  const enableBtn = document.getElementById('btnPerfEnable');
  const dismissBtn = document.getElementById('btnPerfDismiss');
  if (enableBtn) enableBtn.addEventListener('click', () => {
    const toggle = document.getElementById('togglePerf');
    if (toggle) {
      toggle.classList.add('on');
      toggle.setAttribute('aria-checked', 'true');
    }
    document.body.classList.add('perf-mode');
    saveSettings();
    banner.hidden = true;
  });
  if (dismissBtn) dismissBtn.addEventListener('click', () => {
    lsSet('anthkeys-perf-dismissed', '1');
    banner.hidden = true;
  });
  if (lsGet('anthkeys-perf-dismissed', '') === '1') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.body.classList.contains('perf-mode')) return;
  try {
    if (JSON.parse(lsGet('anthkeys-settings') || '{}').perfMode) return;
  } catch (e) {}
  const measure = () => {
    let count = 0, slow = 0, prev = 0, total = 0, t0 = 0;
    const frame = now => {
      if (!prev) { prev = now; t0 = now; requestAnimationFrame(frame); return; }
      const dt = now - prev;
      prev = now;
      count++;
      total += dt;
      if (dt > 50) slow++;
      if (document.hidden) return;
      if (count < 100 && (now - t0) < 2200) { requestAnimationFrame(frame); return; }
      if (total / count >= 28 || (slow / count >= 0.2 && slow >= 6)) banner.hidden = false;
    };
    requestAnimationFrame(frame);
  };
  const start = () => setTimeout(measure, 600);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();

// ============================================================
//  Keyboard shortcuts
//  Single source of truth for key handling. Shortcuts never fire
//  while the user is typing, and never while an overlay is open.
// ============================================================
const AK_TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];
const AK_PLATFORM_KEYS = { '1': 'windows', '2': 'macos', '3': 'linux', '4': 'chromeos', '5': 'apps' };

function akIsTyping(t) {
  if (!t) return false;
  if (t.isContentEditable) return true;
  if (AK_TYPING_TAGS.indexOf(t.tagName) !== -1) return true;
  return !!(t.closest && t.closest('[contenteditable="true"]'));
}
function akSettingsOpen() {
  const o = document.getElementById('settingsOverlay');
  return !!(o && o.classList.contains('open'));
}
function akActivePanel() {
  return document.querySelector('.panel.active');
}
function akCellOf(tr) {
  return tr ? tr.querySelector('td:last-child') : null;
}
function akVisibleRows() {
  const p = akActivePanel();
  if (!p) return [];
  return Array.from(p.querySelectorAll('tbody tr:not(.category)'))
    .filter(tr => tr.style.display !== 'none' && !tr.dataset.filtered);
}
function akFocusRow(tr) {
  const c = akCellOf(tr);
  if (!c) return false;
  const sh = document.getElementById('searchHistory');
  if (sh) sh.classList.remove('show');
  c.focus();
  return true;
}
function akFocusSearch() {
  const s = document.getElementById('searchInput');
  if (!s) return;
  s.focus();
  s.select();
}

// ---- Expand / collapse every category in the active panel ----
function akToggleAllCategories() {
  const p = akActivePanel();
  if (!p) return;
  const cats = Array.from(p.querySelectorAll('tr.category')).filter(c => c.style.display !== 'none');
  if (!cats.length) return;
  const collapse = !cats.every(c => c.classList.contains('collapsed'));
  cats.forEach(c => {
    c.classList.toggle('collapsed', collapse);
    c.setAttribute('aria-expanded', collapse ? 'false' : 'true');
  });
  applyView();
  showToastMsg(tx(collapse ? 'help.expand-all-done' : 'help.collapse-all-done'));
}

// ---- Open What's New inside the Settings > Help / About tab ----
function akShowWhatsNew() {
  showSettings();
  const aboutTab = document.querySelector('.settings-tab[data-settings-tab="about"]');
  if (aboutTab && !aboutTab.classList.contains('active')) aboutTab.click();
  const wn = document.querySelector('#setting-about .whatsnew');
  if (wn) {
    const g = document.getElementById('setting-about');
    if (g) { g.classList.remove('open'); void g.offsetHeight; g.classList.add('open'); }
    setTimeout(() => wn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  }
}

// ---- Make the shortcut cells reachable and copyable by keyboard ----
document.querySelectorAll('.panel table tr:not(.category) td:last-child').forEach(td => {
  td.tabIndex = -1;
});

// ---- Category rows behave like disclosure buttons ----
document.querySelectorAll('.panel table tr.category').forEach(cat => {
  cat.tabIndex = 0;
  cat.setAttribute('role', 'button');
  cat.setAttribute('aria-expanded', cat.classList.contains('collapsed') ? 'false' : 'true');
  cat.addEventListener('click', () => {
    cat.setAttribute('aria-expanded', cat.classList.contains('collapsed') ? 'false' : 'true');
  });
  cat.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      e.stopPropagation();
      cat.click();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    e.stopPropagation();
    const cats = Array.from(akActivePanel()?.querySelectorAll('tr.category') || [])
      .filter(c => c.style.display !== 'none');
    const i = cats.indexOf(cat);
    const n = e.key === 'ArrowDown' ? i + 1 : i - 1;
    if (n >= 0 && n < cats.length) cats[n].focus();
  });
});

// ---- Settings tabs use standard tab semantics ----
const AK_SETTINGS_TABS = Array.from(document.querySelectorAll('.settings-tab'));
AK_SETTINGS_TABS.forEach((tab, i) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
  tab.addEventListener('click', () => {
    AK_SETTINGS_TABS.forEach(o => o.setAttribute('aria-selected', o === tab ? 'true' : 'false'));
  });
  tab.addEventListener('keydown', e => {
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + 1) % AK_SETTINGS_TABS.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + AK_SETTINGS_TABS.length) % AK_SETTINGS_TABS.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = AK_SETTINGS_TABS.length - 1;
    if (n < 0) return;
    e.preventDefault();
    AK_SETTINGS_TABS[n].focus();
    AK_SETTINGS_TABS[n].click();
  });
});

// ---- The one global key handler ----
document.addEventListener('keydown', e => {
  const el = e.target;
  const isSearch = !!(el && el.id === 'searchInput');

  // Inside the search box: Enter / ArrowDown walk the results, Escape leaves.
  if (isSearch) {
    if (e.key === 'Escape') {
      e.preventDefault();
      const sh = document.getElementById('searchHistory');
      if (sh) sh.classList.remove('show');
      if (el.value) { el.value = ''; applyView(); }
      el.blur();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      const rows = akVisibleRows();
      if (rows.length) { e.preventDefault(); akFocusRow(rows[0]); }
    }
    return;
  }

  // A focused shortcut cell: arrows walk results, Enter copies, Escape searches.
  const cell = el && el.closest ? el.closest('td[tabindex]') : null;
  if (cell) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      cell.click();
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); akFocusSearch(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const rows = akVisibleRows();
      const i = rows.indexOf(cell.closest('tr'));
      if (i < 0) return;
      const n = e.key === 'ArrowDown' ? i + 1 : i - 1;
      if (n >= 0 && n < rows.length) akFocusRow(rows[n]);
      else if (n < 0) akFocusSearch();
      return;
    }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const rows = akVisibleRows();
      if (rows.length) akFocusRow(e.key === 'Home' ? rows[0] : rows[rows.length - 1]);
    }
    return;
  }

  if (akIsTyping(el)) return;

  // Settings toggle stays available with or without an overlay open.
  if (e.key === ',' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    akSettingsOpen() ? hideSettings() : showSettings();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '?') {
    e.preventDefault();
    akSettingsOpen() ? hideSettings() : showHelp();
    return;
  }
  // While an overlay is up, single letters would fight the dialog; leave them alone.
  if (akSettingsOpen()) return;

  if (e.key === '/') { e.preventDefault(); akFocusSearch(); return; }
  if (AK_PLATFORM_KEYS[e.key]) {
    const tab = document.querySelector('.tab[data-tab="' + AK_PLATFORM_KEYS[e.key] + '"]');
    if (tab) { e.preventDefault(); tab.click(); }
    return;
  }
  if (e.key === 't') { e.preventDefault(); document.getElementById('btnThemeToggle')?.click(); return; }
  if (e.key === 'c') { e.preventDefault(); document.getElementById('btnCompare')?.click(); return; }
  if (e.key === 'e') { e.preventDefault(); akToggleAllCategories(); return; }
  if (e.key === 'k') { e.preventDefault(); document.getElementById('dictToggle')?.click(); return; }
  if (e.key === 'r') { e.preventDefault(); akShowWhatsNew(); return; }
  if (e.key === 's') { e.preventDefault(); showSettings(); return; }
});

// ---- Restore the platform the reader was last using ----
// Runs last on purpose: selectPlatformTab reads state (comparePlatform and
// friends) that is only initialised further down this file.
restorePlatformTab();

// ---- Did you mean (a suggestion when a search finds nothing) ----
function _akLevenshtein(a, b) {
  a = String(a); b = String(b);
  var m = a.length, n = b.length, i, j;
  if (!m) return n;
  if (!n) return m;
  var prev = new Array(n + 1), cur = new Array(n + 1), tmp;
  for (j = 0; j <= n; j++) prev[j] = j;
  for (i = 1; i <= m; i++) {
    cur[0] = i;
    for (j = 1; j <= n; j++) {
      var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    tmp = prev; prev = cur; cur = tmp;
  }
  return prev[n];
}
function _akSim(a, b) {
  if (!a && !b) return 1;
  var m = Math.max(a.length, b.length);
  return m ? 1 - _akLevenshtein(a, b) / m : 0;
}
function _akSuggestLabel(td) {
  if (td && td.hasAttribute('data-i18n')) {
    var key = td.getAttribute('data-i18n');
    var s = t(key);
    if (s && s !== key) return String(s);
  }
  return td ? String(td.textContent || '') : '';
}
function updateSearchSuggestion(q) {
  var el = document.getElementById('searchSuggest');
  if (!el) return;
  if (!q) { el.hidden = true; el.textContent = ''; return; }
  var panel = document.querySelector('.panel.active');
  if (!panel) { el.hidden = true; return; }
  var needle = String(q).toLowerCase().replace(/\s+/g, ' ').trim();
  var best = null;
  var rows = panel.querySelectorAll('tbody tr:not(.category)');
  for (var r = 0; r < rows.length; r++) {
    var tds = rows[r].querySelectorAll('td');
    if (tds.length < 2) continue;
    var label = _akSuggestLabel(tds[0]).replace(/\s+/g, ' ').trim();
    var combo = String(tds[1].textContent || '').replace(/\s+/g, ' ').trim();
    var s = 0;
    if (label) s = _akSim(needle, label.toLowerCase());
    if (combo) s = Math.max(s, _akSim(needle, combo.toLowerCase()) * 0.98);
    if ((!best || s > best.s) && label) best = { s: s, term: label.replace(/^[^\p{L}\p{N}]+/u, '') || label };
  }
  if (!best || best.s < 0.55 || !best.term) { el.hidden = true; el.textContent = ''; return; }
  var tmpl = t('search.didyoumean') || 'Did you mean {0}?';
  var parts = String(tmpl).split('{0}');
  el.textContent = '';
  if (parts[0]) el.appendChild(document.createTextNode(parts[0]));
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'suggest-term';
  btn.textContent = best.term;
  btn.addEventListener('click', function () {
    var inp = document.getElementById('searchInput');
    if (inp) { inp.value = best.term; updateSearchClear(); applyView(); inp.focus(); }
  });
  el.appendChild(btn);
  if (parts[1]) el.appendChild(document.createTextNode(parts[1]));
  el.hidden = false;
}

// ---- Debug panel (open with ?debug=1) ----
function akDebugVersion() {
  var s = document.querySelector('script[src*="anthkeys.js"]');
  var m = s && s.src.match(/[?&]v=([^&]+)/);
  return m ? m[1] : '?';
}
function akDebugRow(label, value) {
  var row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;padding:3px 0;border-bottom:1px solid var(--outline-variant)';
  var k = document.createElement('span');
  k.style.cssText = 'flex:0 0 96px;opacity:.7';
  k.textContent = label;
  var v = document.createElement('span');
  v.style.cssText = 'flex:1;word-break:break-word';
  v.textContent = value;
  row.appendChild(k); row.appendChild(v);
  return row;
}
function akDebugReport() {
  var lines = ['Anthkeys debug'];
  lines.push('url: ' + location.pathname);
  lines.push('version: ' + akDebugVersion());
  lines.push('online: ' + navigator.onLine);
  lines.push('language: ' + (document.documentElement.lang || navigator.language || ''));
  lines.push('storage keys: ' + localStorage.length);
  for (var i = 0; i < localStorage.length; i++) {
    var k = localStorage.key(i);
    lines.push('  ' + k + ' = ' + String(localStorage.getItem(k) || '').length + ' chars');
  }
  lines.push('errors: ' + JSON.stringify(window.__akErrors || []));
  if (window.caches && caches.keys) {
    caches.keys().then(function (ks) { lines.push('caches: ' + (ks.length ? ks.join(', ') : 'none')); });
  }
  return lines.join('\n');
}
function initDebugPanel() {
  if (window.__akDebug) return;
  window.__akDebug = true;
  var box = document.createElement('div');
  box.id = 'akDebug';
  box.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9999;width:340px;max-width:calc(100vw - 28px);max-height:70vh;overflow:auto;background:var(--surface);color:var(--text);border:1px solid var(--outline-variant);border-radius:12px;box-shadow:var(--shadow-lg);font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;padding:10px 12px;direction:ltr;text-align:left';
  var head = document.createElement('div');
  head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-weight:700;margin-bottom:6px';
  head.appendChild(document.createTextNode('Anthkeys debug'));
  var close = document.createElement('button');
  close.type = 'button';
  close.textContent = '\u00d7';
  close.style.cssText = 'border:0;background:none;color:inherit;font-size:16px;cursor:pointer;line-height:1';
  close.setAttribute('aria-label', 'Close debug panel');
  close.addEventListener('click', function () { box.remove(); window.__akDebug = false; });
  head.appendChild(close);
  box.appendChild(head);

  box.appendChild(akDebugRow('version', akDebugVersion()));
  var cacheRow = akDebugRow('caches', 'loading\u2026');
  box.appendChild(cacheRow);
  if (window.caches && caches.keys) {
    caches.keys().then(function (ks) {
      cacheRow.lastChild.textContent = ks.length ? ks.join(', ') : '(none)';
    }).catch(function () { cacheRow.lastChild.textContent = 'n/a'; });
  } else {
    cacheRow.lastChild.textContent = 'n/a';
  }
  box.appendChild(akDebugRow('storage', localStorage.length + ' key(s)'));
  var st = document.createElement('div');
  st.style.cssText = 'font-size:11px;opacity:.85;white-space:pre-wrap;padding:2px 0 6px 104px';
  var stx = [];
  for (var i = 0; i < localStorage.length; i++) {
    var k = localStorage.key(i);
    stx.push(k + ' \u2192 ' + String(localStorage.getItem(k) || '').length + ' chars');
  }
  st.textContent = stx.length ? stx.join('\n') : '(empty)';
  box.appendChild(st);
  box.appendChild(akDebugRow('sw', (navigator.serviceWorker && navigator.serviceWorker.controller) ? 'active' : 'none'));
  var instRow = akDebugRow('install', 'checking\u2026');
  box.appendChild(instRow);
  (function () {
    var parts = [];
    var modes = ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay', 'browser'];
    var mode = 'none';
    for (var mi = 0; mi < modes.length; mi++) {
      if (window.matchMedia('(display-mode: ' + modes[mi] + ')').matches) { mode = modes[mi]; break; }
    }
    parts.push('display:' + mode);
    if (window.navigator.standalone === true) parts.push('ios-standalone');
    var flag = null;
    try { flag = localStorage.getItem('anthkeys-installed'); } catch (e2) {}
    parts.push('remembered:' + (flag || 'none'));
    instRow.lastChild.textContent = parts.join(' ');
    if (navigator.getInstalledRelatedApps) {
      navigator.getInstalledRelatedApps().then(function (apps) {
        instRow.lastChild.textContent += ' related:' + apps.length;
      }).catch(function () { instRow.lastChild.textContent += ' related:err'; });
    } else {
      instRow.lastChild.textContent += ' related:n/a';
    }
  })();
  box.appendChild(akDebugRow('online', navigator.onLine ? 'yes' : 'no'));
  box.appendChild(akDebugRow('lang', document.documentElement.lang || navigator.language || ''));
  var errRow = akDebugRow('errors', '0');
  box.appendChild(errRow);
  errRow.lastChild.textContent = JSON.stringify(window.__akErrors || []);

  var btns = document.createElement('div');
  btns.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap';
  function mkBtn(text, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'border:1px solid var(--outline-variant);background:var(--surface-variant);color:var(--text);border-radius:8px;padding:5px 9px;font:inherit;cursor:pointer';
    b.addEventListener('click', fn);
    return b;
  }
  btns.appendChild(mkBtn('Copy report', function () {
    var btn = btns.firstChild;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(akDebugReport())).catch(function () {});
    }
    btn.textContent = 'Copied!';
    setTimeout(function () { btn.textContent = 'Copy report'; }, 1200);
  }));
  btns.appendChild(mkBtn('Clear storage', function () {
    try { localStorage.clear(); } catch (e) {}
    location.reload();
  }));
  box.appendChild(btns);
  document.body.appendChild(box);
}
if (new URLSearchParams(location.search).get('debug') === '1') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDebugPanel);
  else initDebugPanel();
}

renderCustomAppsRows();
if (window.__akSplashDone) window.__akSplashDone();
