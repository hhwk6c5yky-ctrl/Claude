import * as db from '../db.js';
import { getPrefs, getSettings, savePrefs, saveSettings } from '../store.js';
import { DEFAULT_SETTINGS } from '../srs.js';
import { buildBackup, backupFileName, restoreBackup, saveFile } from '../backup.js';
import { applyTheme, confirmDialog, h, modal, pickFile, plural, toast } from '../ui.js';
import { navigate } from '../router.js';
import { screen, syncLabel } from './common.js';
import { connectGithub, disconnectGithub, getGithubConfig, getGithubConnectLink, getSyncMode, getSyncStatus, syncNow } from '../sync.js';
import { qrImage } from '../qr.js';
import { GREEK_KEYS } from '../symbols.js';
import { clampInt } from './deck.js';

export async function settingsView() {
  const [settings, prefs, estimate] = await Promise.all([getSettings(), getPrefs(), db.storageEstimate()]);
  let persisted = false;
  try {
    persisted = (await navigator.storage?.persisted?.()) || false;
  } catch {
    /* non pris en charge */
  }

  // ---------- Thème ----------
  const themes = [
    { id: 'auto', label: 'Automatique' },
    { id: 'light', label: 'Clair' },
    { id: 'dark', label: 'Sombre' },
  ];
  const themeGroup = h('div.segmented', { role: 'radiogroup', 'aria-label': 'Thème' });
  const paintTheme = (current) => {
    for (const b of themeGroup.children) b.setAttribute('aria-checked', String(b.dataset.id === current));
  };
  for (const t of themes) {
    themeGroup.append(
      h('button', { type: 'button', role: 'radio', dataset: { id: t.id }, onclick: async () => { applyTheme(t.id); paintTheme(t.id); await savePrefs({ theme: t.id }); } }, t.label),
    );
  }
  paintTheme(prefs.theme);

  // ---------- Style ----------
  const skinGroup = h('div.segmented', { role: 'radiogroup', 'aria-label': 'Style' });
  const paintSkin = (current) => {
    for (const btn of skinGroup.children) btn.setAttribute('aria-checked', String(btn.dataset.id === current));
  };
  for (const [id, label] of [['grimoire', 'Grimoire (fantasy)'], ['bristol', 'Bristol (sobre)']]) {
    skinGroup.append(h('button', { type: 'button', role: 'radio', dataset: { id }, onclick: async () => { paintSkin(id); await savePrefs({ skin: id }); } }, label));
  }
  paintSkin(prefs.skin === 'bristol' ? 'bristol' : 'grimoire');

  // ---------- Algorithme ----------
  const stepsInput = (id, value) => h('input.input', { id, type: 'text', inputmode: 'numeric', value: value.join(' '), autocomplete: 'off' });
  const numInput = (id, value, min, max, step = 1) => h('input.input', { id, type: 'number', min, max, step, inputmode: 'decimal', value: String(value) });
  const fields = {
    learningSteps: stepsInput('set-learning', settings.learningSteps),
    relearningSteps: stepsInput('set-relearning', settings.relearningSteps),
    graduatingInterval: numInput('set-graduating', settings.graduatingInterval, 1, 365),
    easyInterval: numInput('set-easy', settings.easyInterval, 1, 365),
    maximumInterval: numInput('set-max', settings.maximumInterval, 1, 36500),
    startingEase: numInput('set-ease', settings.startingEase, 1.3, 5, 0.05),
  };
  // Algorithme et rétention visée
  let algorithm = settings.algorithm === 'sm2' ? 'sm2' : 'fsrs';
  const algoGroup = h('div.segmented', { role: 'radiogroup', 'aria-label': 'Algorithme' });
  const sm2Only = h('div.form');
  const fsrsOnly = h('div.form');
  const paintAlgo = () => {
    for (const b of algoGroup.children) b.setAttribute('aria-checked', String(b.dataset.id === algorithm));
    sm2Only.hidden = algorithm !== 'sm2';
    fsrsOnly.hidden = algorithm !== 'fsrs';
  };
  for (const [id, label] of [['fsrs', 'FSRS (recommandé)'], ['sm2', 'SM-2 (classique)']]) {
    algoGroup.append(h('button', { type: 'button', role: 'radio', dataset: { id }, onclick: () => { algorithm = id; paintAlgo(); } }, label));
  }
  const retention = h(
    'select.input',
    { id: 'set-retention' },
    [0.8, 0.85, 0.9, 0.93, 0.95].map((r) => h('option', { value: String(r), selected: Math.abs(r - settings.desiredRetention) < 1e-9 }, `${Math.round(r * 100)} %${r === 0.9 ? ' (conseillé)' : ''}`)),
  );

  const parseSteps = (v) =>
    v
      .split(/[\s,;]+/)
      .map((x) => parseFloat(x.replace(',', '.')))
      .filter((x) => Number.isFinite(x) && x > 0)
      .slice(0, 10);

  const saveAlgo = async () => {
    const learningSteps = parseSteps(fields.learningSteps.value);
    const relearningSteps = parseSteps(fields.relearningSteps.value);
    if (!learningSteps.length) {
      toast('Indique au moins une étape d’apprentissage (en minutes).');
      return;
    }
    const graduatingInterval = clampInt(fields.graduatingInterval.value, 1, 365, DEFAULT_SETTINGS.graduatingInterval);
    const easyInterval = Math.max(graduatingInterval, clampInt(fields.easyInterval.value, 1, 365, DEFAULT_SETTINGS.easyInterval));
    const startingEase = Math.min(5, Math.max(1.3, parseFloat(String(fields.startingEase.value).replace(',', '.')) || DEFAULT_SETTINGS.startingEase));
    await saveSettings({
      algorithm,
      desiredRetention: Math.min(0.97, Math.max(0.7, parseFloat(retention.value) || 0.9)),
      learningSteps,
      relearningSteps,
      graduatingInterval,
      easyInterval,
      maximumInterval: clampInt(fields.maximumInterval.value, 1, 36500, DEFAULT_SETTINGS.maximumInterval),
      startingEase,
    });
    toast('Réglages enregistrés.');
    navigate('settings', { replace: true });
  };

  const resetAlgo = async () => {
    await db.setMeta('settings', {});
    toast('Réglages par défaut rétablis.');
    navigate('settings', { replace: true });
  };

  const labeled = (label, input, help) => h('label.field', h('span.label', label), input, help ? h('span.help', help) : null);

  // ---------- Sauvegarde ----------
  const backupAll = async () => {
    try {
      const data = await buildBackup();
      if (!data.decks.length) {
        toast('Rien à sauvegarder pour l’instant.');
        return;
      }
      const res = await saveFile(backupFileName('tout'), JSON.stringify(data));
      await db.setMeta('lastBackup', Date.now());
      if (res !== 'cancelled') toast(`Sauvegarde créée : ${plural(data.decks.length, 'paquet')}, ${plural(data.cards.length, 'carte')}, ${plural(data.images.length, 'image')}.`);
    } catch (err) {
      toast(err?.message || 'La sauvegarde a échoué.');
    }
  };

  const restore = async () => {
    const file = await pickFile({ accept: '.json,application/json' });
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      toast('Ce fichier n’est pas une sauvegarde valide.');
      return;
    }
    const ok = await confirmDialog({
      title: 'Restaurer cette sauvegarde ?',
      message: `Elle contient ${plural(data?.decks?.length || 0, 'paquet')} et ${plural(data?.cards?.length || 0, 'carte')}. Les paquets déjà présents sur cet appareil avec le même identifiant seront remplacés ; les autres sont conservés.`,
      confirmLabel: 'Restaurer',
    });
    if (!ok) return;
    try {
      const res = await restoreBackup(data);
      toast(`Restauré : ${plural(res.decks, 'paquet')}, ${plural(res.cards, 'carte')}.`);
      navigate('', { replace: true });
    } catch (err) {
      toast(err?.message || 'La restauration a échoué.');
    }
  };

  const lastBackup = await db.getMeta('lastBackup', null);
  const usage = estimate?.usage != null ? `${formatBytes(estimate.usage)} utilisés sur cet appareil` : null;

  const st = getSyncStatus();
  const mode = getSyncMode();
  const syncOn = Boolean(mode);
  const syncPanel = await buildSyncPanel(st, mode);

  fsrsOnly.append(
    h('p.small', 'FSRS est l’algorithme moderne d’Anki. Il estime pour chaque carte la probabilité que tu t’en souviennes, en tenant compte de sa difficulté et de toutes tes réponses, et la fait revenir juste avant que tu risques de l’oublier. Pour le même résultat, il demande en général moins de révisions que SM-2.'),
    labeled('Rétention visée', retention, 'Probabilité de te souvenir d’une carte quand elle revient. Plus haut = tu retiens mieux, mais avec plus de révisions par jour. 90 % est un bon équilibre ; 95 % juste avant un examen.'),
  );
  sm2Only.append(
    h('p.small', 'SM-2 est l’algorithme historique d’Anki : après les étapes, la carte revient au bout d’un jour, puis l’intervalle est multiplié par la « facilité » de la carte (2,5 au départ) à chaque bonne réponse.'),
    h('div.field-row', labeled('Premier intervalle (jours)', fields.graduatingInterval), labeled('Intervalle « Facile » (jours)', fields.easyInterval)),
    h('div.field-row', labeled('Facilité de départ', fields.startingEase, '2,5 par défaut')),
  );
  paintAlgo();

  const body = h(
    'div.settings',
    syncPanel,
    h(
      'section.panel',
      h('h2', 'Sauvegarde'),
      h('p', syncOn ? 'Garde aussi de temps en temps une sauvegarde dans un fichier : c’est ta copie de secours, utilisable dans n’importe quelle version de Mnémo.' : 'Tes cartes sont enregistrées uniquement dans ce navigateur, sur cet appareil. Fais une sauvegarde de temps en temps pour ne rien perdre, ou pour passer tes paquets sur un autre appareil.'),
      h('div.button-row.left', h('button.btn.primary', { type: 'button', onclick: backupAll }, 'Tout sauvegarder'), h('button.btn', { type: 'button', onclick: restore }, 'Restaurer une sauvegarde')),
      h('p.small.muted', lastBackup ? `Dernière sauvegarde : ${new Date(lastBackup).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aucune sauvegarde faite depuis cet appareil.', usage ? ` ${usage}.` : '', persisted ? ' Stockage protégé contre l’effacement automatique.' : ''),
      !persisted && !syncOn ? h('p.small.muted', 'Sur iPhone, ajoute Mnémo à l’écran d’accueil (bouton Partager → « Sur l’écran d’accueil ») : Safari efface sinon les données des sites inutilisés pendant plusieurs semaines.') : null,
    ),
    h(
      'section.panel',
      h('h2', 'Affichage et saisie'),
      h('div.field', h('span.label', 'Style'), skinGroup),
      h('div.field', h('span.label', 'Clair ou sombre'), themeGroup),
      h(
        'label.check',
        h('input', { id: 'pref-game', type: 'checkbox', checked: prefs.game !== false, onchange: (e) => savePrefs({ game: e.target.checked }) }),
        h('span', 'Afficher la progression du héros (niveaux, succès, boss)'),
      ),
      h(
        'label.check',
        h('input', { id: 'pref-math-shortcuts', type: 'checkbox', checked: prefs.mathShortcuts, onchange: (e) => savePrefs({ mathShortcuts: e.target.checked }) }),
        h('span', 'Raccourcis de formules : sum, frac, sqrt, vect, int, lim, prod, abs, inf, ind, exp, bar + Espace'),
      ),
    ),
    h(
      'section.panel',
      h('h2', 'Répétition espacée'),
      h('div.field', h('span.label', 'Algorithme'), algoGroup),
      fsrsOnly,
      sm2Only,
      h(
        'div.form',
        h('div.field-row', labeled('Étapes d’apprentissage (min)', fields.learningSteps, 'Ex. : 1 10'), labeled('Étapes après un oubli (min)', fields.relearningSteps, 'Ex. : 10')),
        h('div.field-row', labeled('Intervalle maximum (jours)', fields.maximumInterval)),
      ),
      h('p.small.muted', 'Le nombre de nouvelles cartes par jour se règle dans chaque paquet (menu ⋯).'),
      h('div.button-row.left', h('button.btn.primary', { type: 'button', onclick: saveAlgo }, 'Enregistrer'), h('button.btn.ghost', { type: 'button', onclick: resetAlgo }, 'Valeurs par défaut')),
    ),
    h(
      'section.panel',
      h('h2', 'Raccourcis clavier'),
      h(
        'dl.shortcuts',
        h('div', h('dt', h('kbd', 'Espace')), h('dd', 'Afficher la réponse')),
        h('div', h('dt', h('kbd', '1'), ' à ', h('kbd', '4')), h('dd', 'À revoir, Difficile, Correct, Facile')),
        h('div', h('dt', h('kbd', 'Z')), h('dd', 'Annuler la dernière réponse')),
        h('div', h('dt', h('kbd', 'E')), h('dd', 'Modifier la carte en cours')),
        h('div', h('dt', h('kbd', 'Ctrl'), ' + ', h('kbd', 'Entrée')), h('dd', 'Enregistrer une carte dans l’éditeur')),
        h('div', h('dt', h('kbd', 'sum'), ' + ', h('kbd', 'Espace')), h('dd', 'Formule (aussi frac, sqrt, vect, int, lim, prod), curseur dans la première case')),
        h('div', h('dt', h('kbd', 'u ind'), ' + ', h('kbd', 'Espace')), h('dd', 'u avec un indice (exp ou exxp pour un exposant : « x exp » → x puissance)')),
        h('div', h('dt', h('kbd', 'z bar'), ' + ', h('kbd', 'Espace')), h('dd', 'z avec une barre au-dessus (conjugué, adhérence…) ; « bar » seul : barre vide')),
        h('div', h('dt', h('kbd', 'abs'), ' / ', h('kbd', 'inf')), h('dd', 'Valeur absolue |…| (curseur dedans) / symbole ∞')),
        h('div', h('dt', h('kbd', 'Tab')), h('dd', 'Dans une formule : case suivante, puis sortie de la formule (Maj+Tab : case précédente)')),
        h('div', h('dt', h('kbd', 'Ctrl'), ' + ', h('kbd', 'G'), ', puis une lettre'), h('dd', 'Lettre grecque dans n’importe quel champ (Maj pour la majuscule, Échap pour annuler)')),
      ),
      greekTable(),
    ),
  );

  return { el: screen({ title: 'Réglages', back: '', body, className: 'settings-screen' }) };
}

async function buildSyncPanel(st, mode) {
  const statusLine = () => {
    const label = syncLabel(st);
    return h('p.sync-line', h('span', { class: `sync-pill tone-${label?.tone || 'busy'}` }), h('strong.sync-text', label?.text || ''));
  };

  if (mode === 'claude') {
    return h(
      'section.panel',
      h('h2', 'Synchronisation'),
      statusLine(),
      h('p', 'Tes paquets, tes cartes, tes images et ta progression sont enregistrés dans ton compte Claude. Ouvre ce même lien sur ton téléphone et ton ordinateur, connecté avec le même compte : tout apparaît des deux côtés, en quelques secondes.'),
      h('p.small.muted', 'Une copie reste aussi sur chaque appareil, et les changements faits hors connexion partent dès le retour du réseau. Si une même carte est modifiée sur deux appareils, la modification la plus récente l’emporte.'),
    );
  }
  if (st.state === 'unavailable') {
    return h('section.panel', h('h2', 'Synchronisation'), h('p', 'La synchronisation demande d’être connecté à ton compte Claude. Connecte-toi puis recharge la page.'));
  }

  if (mode === 'github') {
    const cfg = await getGithubConfig();
    return h(
      'section.panel',
      h('h2', 'Synchronisation GitHub'),
      statusLine(),
      h('p', 'Tes cartes sont synchronisées avec le dépôt ', h('strong', cfg?.repo || ''), '. Les changements partent quelques secondes après chaque modification, et ceux des autres appareils arrivent en moins d’une minute.'),
      h('p.small.muted', 'Si une même carte est modifiée sur deux appareils, la modification la plus récente l’emporte. Hors connexion, tu peux réviser normalement : tout part au retour du réseau.'),
      h(
        'div.button-row.left',
        h('button.btn.primary', { type: 'button', onclick: () => showConnectDialog() }, 'Connecter un autre appareil'),
        h('button.btn', { type: 'button', onclick: () => { syncNow(); toast('Synchronisation lancée.'); } }, 'Synchroniser maintenant'),
        h('button.btn.ghost.danger', {
          type: 'button',
          onclick: async () => {
            const ok = await confirmDialog({
              title: 'Déconnecter cet appareil ?',
              message: 'Les cartes restent sur cet appareil et dans ton dépôt GitHub, mais elles ne se synchroniseront plus ici. La clé d’accès est effacée de cet appareil.',
              confirmLabel: 'Déconnecter',
              danger: true,
            });
            if (!ok) return;
            await disconnectGithub();
            toast('Synchronisation désactivée sur cet appareil.');
            navigate('settings', { replace: true });
          },
        }, 'Déconnecter cet appareil'),
      ),
    );
  }

  // Pas encore de synchronisation : formulaire de configuration GitHub.
  // Pas de type="password" : l'iPhone y propose un « mot de passe fort » à la place de la clé.
  const noAuto = { autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: false };
  const repoInput = h('input.input', { id: 'gh-repo', type: 'text', placeholder: 'pseudo/mnemo-donnees', ...noAuto });
  const tokenInput = h('input.input.mono', { id: 'gh-token', type: 'text', placeholder: 'github_pat_… ou lien de connexion', ...noAuto });
  const error = h('p.warn', { hidden: true, role: 'alert' });
  const connectBtn = h('button.btn.primary', {
    type: 'button',
    onclick: async () => {
      error.hidden = true;
      connectBtn.disabled = true;
      connectBtn.textContent = 'Vérification…';
      const res = await connectGithub(repoInput.value, tokenInput.value);
      connectBtn.disabled = false;
      connectBtn.textContent = 'Connecter';
      if (!res.ok) {
        error.textContent = res.message;
        error.hidden = false;
        return;
      }
      toast(res.isPrivate ? 'Synchronisation activée.' : 'Synchronisation activée. Attention : ce dépôt est public, rends-le privé dans ses réglages GitHub.', { duration: 6000 });
      navigate('settings', { replace: true });
    },
  }, 'Connecter');
  const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);

  return h(
    'section.panel',
    h('h2', 'Synchroniser avec GitHub'),
    h('p', 'Pour retrouver tes cartes sur ton téléphone et ton ordinateur, Mnémo peut les ranger dans un dépôt privé de ton compte GitHub. À configurer une seule fois (environ 5 minutes), puis à connecter sur chaque appareil.'),
    h('p.tip', h('strong', 'Déjà connecté sur un autre appareil ?'), ' Sur cet appareil-là, va dans Réglages → « Connecter un autre appareil », puis scanne le QR code avec celui-ci, ou colle le lien de connexion dans le champ « Clé d’accès » ci-dessous.'),
    h(
      'details.guide',
      h('summary', 'Étape 1 : créer le dépôt privé'),
      h(
        'ol.steps',
        h('li', 'Va sur ', link('https://github.com/new', 'github.com/new'), '.'),
        h('li', 'Nom du dépôt : ', h('code', 'mnemo-donnees'), '.'),
        h('li', 'Choisis ', h('strong', 'Private'), ' (important : sinon tes cartes seraient visibles par tous).'),
        h('li', 'Coche ', h('strong', 'Add a README file'), ', puis clique sur ', h('strong', 'Create repository'), '.'),
      ),
    ),
    h(
      'details.guide',
      h('summary', 'Étape 2 : créer la clé d’accès'),
      h(
        'ol.steps',
        h('li', 'Va sur ', link('https://github.com/settings/personal-access-tokens/new', 'github.com/settings/personal-access-tokens/new'), ' (Settings → Developer settings → Personal access tokens → Fine-grained tokens).'),
        h('li', 'Token name : ', h('code', 'Mnémo'), '. Expiration : la durée la plus longue proposée.'),
        h('li', 'Repository access : ', h('strong', 'Only select repositories'), ', puis choisis ', h('code', 'mnemo-donnees'), '.'),
        h('li', 'Permissions → Repository permissions → ', h('strong', 'Contents'), ' : ', h('strong', 'Read and write'), '.'),
        h('li', 'Clique sur ', h('strong', 'Generate token'), ' et copie la clé (elle commence par ', h('code', 'github_pat_'), '). GitHub ne la montre qu’une fois : garde-la dans un endroit sûr, tu en auras besoin sur ton autre appareil.'),
      ),
      h('p.small.muted', 'Cette clé ne donne accès qu’au dépôt mnemo-donnees. Ne la partage avec personne.'),
    ),
    h(
      'div.form',
      h('span.label', 'Étape 3 : connecter cet appareil'),
      h('label.field', h('span.help', 'Dépôt'), repoInput),
      h('label.field', h('span.help', 'Clé d’accès (ou lien de connexion)'), tokenInput),
      error,
      h('div.button-row.left', connectBtn),
      h('p.small.muted', 'Refais cette étape 3 sur ton autre appareil, avec le même dépôt et la même clé. Les cartes déjà présentes des deux côtés sont réunies.'),
    ),
  );
}

function greekTable() {
  return h(
    'div.greek-table',
    { role: 'table', 'aria-label': 'Lettres grecques au clavier' },
    Object.entries(GREEK_KEYS).map(([k, g]) =>
      h('div.greek-cell', { role: 'row' }, h('kbd', { role: 'cell' }, k), h('span', { role: 'cell' }, g === 'ς' ? 'ς' : `${g} ${g.toUpperCase()}`)),
    ),
  );
}

async function showConnectDialog() {
  const link = await getGithubConnectLink();
  if (!link) return;
  const qrBox = h('div.qr-box', h('p.muted.small', 'Préparation du QR code…'));
  qrImage(link, 'QR code de connexion')
    .then((img) => qrBox.replaceChildren(img))
    .catch(() => qrBox.replaceChildren(h('p.muted.small', 'QR code indisponible : utilise le lien ci-dessous.')));
  const linkField = h('textarea.input.mono.small-link', { id: 'connect-link', rows: 3, readonly: true }, link);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Lien copié. Envoie-le sur ton téléphone (e-mail, message à toi-même…).');
    } catch {
      linkField.select();
      toast('Sélectionne le lien puis copie-le.');
    }
  };
  modal({
    title: 'Connecter un autre appareil',
    wide: true,
    body: [
      h('p', 'Sur ton téléphone, ouvre l’appareil photo, vise ce code et touche le lien qui apparaît.'),
      qrBox,
      h('p.small.muted', 'Si Mnémo est installé sur l’écran d’accueil du téléphone, ouvre plutôt l’appli, va dans Réglages et colle ce lien dans le champ « Clé d’accès » : l’appli installée et Safari ne partagent pas leurs données.'),
      linkField,
      h('p.small.warn', 'Ce code et ce lien contiennent ta clé d’accès : ne les montre et ne les envoie qu’à toi-même.'),
    ],
    actions: [
      { label: 'Copier le lien', onClick: async () => { await copy(); return false; } },
      { label: 'Fermer', kind: 'primary' },
    ],
  });
}

function formatBytes(n) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} Ko`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2).replace('.', ',')} Go`;
}
