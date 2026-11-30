# Formation Digitale

## ⚡ Démarrage rapide (déjà configuré)

Le projet est **prêt à déployer** : la clé Gemini et le code d'accès sont déjà dans `.env.local` et dans `deploy-vercel.bat` / `deploy-vercel.sh`. Ces fichiers sont **secrets** et exclus de Git.

**Code d'accès à donner à Madame Salomé : voir `ACCESS_CODE` dans `.env.local`.**

### Déployer en 3 commandes (Windows)
```bat
npm i -g vercel
vercel login
deploy-vercel.bat
```
(Mac/Linux : `bash deploy-vercel.sh`.) À la fin, Vercel affiche l'adresse du site (ex. `https://formation-digitale.vercel.app`).

### Essayer en local
```bash
npm install
vercel dev        # lance le site + l'assistant IA Gemini sur http://localhost:3000
```

### Mode simple ou mode complet
- **Mode simple (actif par défaut)** : code d'accès, 60 cours, Pixel qui se promène, **tout en Gemini** : réponses de Pixel (`gemini-2.5-flash`) et **voix de Pixel** (synthèse vocale Gemini `gemini-2.5-flash-preview-tts`, voix « Puck »), quiz, PDF, bouton « Rejoindre la réunion » (lien Zoom réglé par variables).
  Variables facultatives pour la voix : `GEMINI_TTS_MODEL`, `GEMINI_TTS_VOICE` (ex. Kore, Puck, Charon, Aoede).
  Pour mettre votre lien Zoom : ajoutez `VITE_MEETING_URL` (et `VITE_MEETING_ID`, `VITE_MEETING_PWD`) dans Vercel → Settings → Environment Variables, puis redéployez.
- **Mode complet** : ajoutez Supabase (section 2 ci-dessous) pour activer les comptes, le chat, le cours en direct synchronisé, les questions transmises, le suivi et les comptes-rendus.

### Via GitHub plutôt que la ligne de commande
Poussez le projet sur GitHub (les fichiers secrets ne partent pas), importez-le dans Vercel, puis dans **Settings → Environment Variables** ajoutez : `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `ACCESS_CODE`, `VITE_STUDENT_NAME`. Les valeurs sont dans `.env.local`.

> Sécurité : si la clé Gemini a été partagée quelque part, régénérez-la sur https://aistudio.google.com/apikey et remplacez-la dans `.env.local`, `deploy-vercel.bat` et `deploy-vercel.sh` (ou dans Vercel).

---


Plateforme de cours en ligne pour une classe à deux (l'enseignant et Madame Salomé) :

- 60 séances en diapositives interactives (13 diapos chacune), quiz, exercices et rendus
- **Pixel**, le tuteur animé qui lit chaque diapo à voix haute (voix du navigateur)
- Réunions **Zoom** ou réunion instantanée en un clic (Jitsi), lien envoyé automatiquement à l'élève
- Salle de classe : chat, présence en ligne, main levée, cours en direct synchronisé
- Assistant IA (Google Gemini), questions transmises à l'enseignant
- Espace enseignant (code PIN, 1234 par défaut) : suivi, réponses, comptes-rendus PDF

Technologies : Vite (JavaScript sans framework), Supabase (facultatif : comptes + base temps réel), fonction Vercel pour l'IA Gemini.

---

## 1. Installer et lancer en local

Prérequis : Node.js 18 ou plus récent.

```bash
npm install
cp .env.example .env.local   # puis remplissez les valeurs (étape 2)
npm run dev
```

Ouvrez l'adresse affichée (http://localhost:5173).

> L'assistant IA passe par `/api/ask`, une fonction Vercel. En local avec `npm run dev`, elle ne tourne pas. Pour la tester en local : `npm i -g vercel` puis `vercel dev`.

## 2. Créer le projet Supabase (gratuit)

1. Allez sur https://supabase.com → **New project** (région la plus proche, par ex. Europe). Notez le mot de passe de la base.
2. **SQL Editor → New query** : collez le contenu de `supabase.sql`, **remplacez les deux e-mails** (le vôtre et celui de Madame Salomé), puis **Run**.
3. **Authentication → Users → Add user → Create new user** : créez vos deux comptes (e-mail + mot de passe) en cochant **Auto Confirm User**.
4. **Authentication → Sign In / Providers** : laissez **Email** activé. Vous pouvez désactiver « Allow new users to sign up » : seuls vos deux comptes existeront.
5. **Project Settings → API** : copiez **Project URL** dans `VITE_SUPABASE_URL` et la clé **anon public** dans `VITE_SUPABASE_ANON_KEY`.
6. Dans `.env.local`, mettez votre e-mail dans `VITE_TEACHER_EMAIL`.

La clé « anon » peut être publique : la sécurité vient des règles de `supabase.sql`, qui n'autorisent que vos deux comptes.

## 3. Clé de l'assistant IA (Gemini)

1. Créez une clé gratuite sur https://aistudio.google.com/apikey.
2. Mettez-la dans `GEMINI_API_KEY`, et vos deux e-mails dans `ALLOWED_EMAILS`.
3. Le modèle par défaut est `gemini-3.5-flash-lite` (rapide et économique). Vous pouvez en choisir un autre avec `GEMINI_MODEL` (liste : https://ai.google.dev/gemini-api/docs/models).

La clé reste côté serveur : elle n'est jamais envoyée au navigateur.

## 4. Déployer sur Vercel

**Option A, avec GitHub (conseillée)**

1. Créez un dépôt GitHub et poussez le projet :
   ```bash
   git init && git add . && git commit -m "Formation Digitale"
   git branch -M main
   git remote add origin https://github.com/VOTRE-COMPTE/formation-digitale.git
   git push -u origin main
   ```
2. Sur https://vercel.com → **Add New… → Project** → importez le dépôt.
   Vercel détecte Vite automatiquement (build `npm run build`, dossier `dist`).
3. Avant de déployer, ouvrez **Environment Variables** et ajoutez **toutes** les variables de `.env.example`.
4. **Deploy**. Chaque `git push` redéploiera le site.

**Option B, en ligne de commande**

```bash
npm i -g vercel
vercel          # première fois : répondez aux questions
vercel --prod
```

Ajoutez ensuite les variables dans le tableau de bord Vercel (Settings → Environment Variables), puis redéployez.

5. Dans Supabase → **Authentication → URL Configuration**, mettez votre adresse Vercel (ex. `https://formation-digitale.vercel.app`) dans **Site URL**. Elle sert au lien « Mot de passe oublié ».

## 5. Utilisation

- Madame Salomé se connecte avec son compte. La première fois, l'accueil animé et la visite guidée se lancent.
- Vous vous connectez avec votre compte. **⚙ Paramètres → code 1234** ouvre l'Espace enseignant. Changez ce code ensuite.
- **Démarrer le direct** : la fenêtre d'appel s'ouvre chez vous. Chez elle, la page passe sur la séance et lui propose « Rejoindre l'appel ».
- Le bouton 🖥 partage votre écran. Chez elle, la fenêtre s'agrandit automatiquement à côté du chat.
- ⧉ met la vidéo dans un coin, par-dessus tous les onglets et logiciels.
- ⏺ enregistre l'appel en vidéo (fichier .webm téléchargé). L'autre personne voit « REC ».

## 6. Si l'appel ne se connecte pas

Certains réseaux mobiles bloquent les appels directs entre navigateurs. Dans ce cas, ajoutez un serveur **TURN** :

1. Créez un compte gratuit chez un fournisseur TURN (par exemple Metered « Open Relay » ou Twilio).
2. Remplissez `VITE_TURN_URL` (plusieurs adresses possibles, séparées par des virgules), `VITE_TURN_USERNAME` et `VITE_TURN_CREDENTIAL`.
3. Redéployez.

La mise en relation passe par le service gratuit PeerJS (0.peerjs.com). L'image et le son vont directement d'un appareil à l'autre.

## Structure du projet

```
index.html          Page + écran de connexion
src/main.js         Point d'entrée (ordre de chargement)
src/platform.js     Supabase : connexion, base de données, présence ; IA ; téléchargements
src/app.js          Application : cours, Pixel, salle de classe, espace enseignant
src/data/c*.js      Contenu des 60 séances
src/data/x*.js      Contenu enrichi (histoires, exemples, pièges, 3e question)
src/style.css       Styles
api/ask.js          Fonction Vercel : assistant IA (Gemini)
api/tts.js          Fonction Vercel : voix de Pixel (Gemini TTS)
api/_auth.js        Contrôle d'accès commun (code ou compte)
supabase.sql        Table, sécurité et temps réel Supabase
```

Pour modifier un cours, éditez `src/data/c1.js` à `c3.js` (semaines 1-4, 5-8, 9-12) et `x1.js` à `x3.js`.
