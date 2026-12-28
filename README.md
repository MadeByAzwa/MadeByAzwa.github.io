# AZWA — Official Website

The official website for **AZWA**: *Small company, big ideas.*
Home of **Azwa Studios** (game development) and **Azwa3D** (3D printing).

It's a plain HTML, CSS and JavaScript site. There's no build step and no frameworks, so it runs on GitHub Pages as it is. Orders, feedback and the colour list are stored in **Firebase**, which has a free plan (see *Orders, feedback and the admin panel*).

---

## Files

```
azwa-site/
├── index.html            ← main page (Home, About, Ventures, Projects)
├── studio.html           ← Azwa Studios page (Sorrow Tomorrow, Terrune)
├── azwa3d.html           ← Azwa3D page (colours, order form)
├── secondchance.html     ← Second Chance page (a planned idea)
├── privacy.html          ← short privacy note (linked in every footer)
├── admin.html            ← admin panel (orders, colours, feedback)
├── firestore.rules       ← database security rules (paste into Firebase)
├── 404.html              ← "page not found" page
├── css/style.css         ← all styling (colours and fonts at the top)
├── css/admin.css         ← admin panel styling
├── js/main.js            ← menu, project filters, scroll effects
├── js/config.js          ← YOUR SETTINGS: Firebase keys and admin email
├── js/store.js           ← saves and loads orders, colours, feedback
├── js/order.js           ← Azwa3D colours + order form
├── js/feedback.js        ← Studio feedback form
├── js/admin.js           ← admin panel
├── assets/
│   ├── azwa-logo.svg     ← the AZWA logo
│   ├── favicon.svg       ← browser tab icon
│   ├── apple-touch-icon.png
│   └── og-image.png      ← preview image when the link is shared
├── robots.txt            ← tells search engines they may index the site
├── sitemap.xml           ← list of pages for search engines
└── README.md
```

---

## Editing the site

You can edit everything in any text editor (VS Code is free and works well), or directly on GitHub with the pencil icon.

### Change text
Open `index.html` (or `studio.html` / `azwa3d.html`). Each section is marked with a comment such as `<!-- ============ ABOUT ============ -->`. Change the words between the tags.

The About text (mission, vision, approach) is a starting draft. Rewrite it in your own words.

### The Studio and Azwa3D pages
- **studio.html** has one section per game (`SORROW TOMORROW`, `TERRUNE`). To add a game, copy a whole `<section class="game">` block, give it a new `id`, and add a link to it in the `game-jump` list near the top. Replace `[To be announced]` with platforms and release dates when you have them.
- **azwa3d.html** has *What we do*, *From idea to object*, *Available colours*, *Products* and the order form. Replace the `[Product name]` cards with real products and photos. The colours come from the admin panel, not the HTML.
- The navigation menu appears at the top of **every** page. If you add or rename a page, update the `<nav id="site-nav">` block in all of them.

### Add a project
In the `PROJECTS` section there's a comment explaining how. In short:
1. Copy a whole `<article class="project"> … </article>` block.
2. Set `data-venture="studios"` or `data-venture="azwa3d"`. The filter buttons use this.
3. Change the title, tag and description.
4. To use a real image, put it in `assets/projects/` and replace the `<div class="project-art …">` line with:
   ```html
   <img class="project-img" src="assets/projects/my-image.jpg" alt="Describe the image" loading="lazy">
   ```
   Images about 1200×900 px (4:3) look best. Compress them first (for example with squoosh.app) so the site stays fast.

### Add Sorrow Tomorrow artwork
The Sorrow Tomorrow card appears twice: in **Featured** near the top and in **Projects**. Replace the `<div class="… art-sorrow">` in each with an `<img>` as shown above.

### Change colours or fonts
At the top of `css/style.css`:
```css
--bg: #111113;      /* background */
--accent: #ff5757;  /* AZWA red */
```
The fonts are Archivo (headings) and Inter (text), loaded free from Google Fonts in the `<head>` of `index.html`.

### Remove the Claude preview tag
`index.html` contains a `<meta name="claude:search" …>` line that was used for the preview. You can delete it; it doesn't affect your site.

---

## Orders, feedback and the admin panel

The Azwa3D order form, the Studio feedback form and the colour list all save to a database, and **admin.html** is where you read and manage them.

### Demo mode (how it starts)
While `firebase` is `null` in `js/config.js`, the site is in **demo mode**:
- Everything is saved only in the browser you're using, so customers' orders would **not** reach you.
- The admin panel opens **without a login**.
- A red "Demo mode" note shows on the forms and in the admin panel.

Use it to try things out, then connect Firebase **before you tell anyone about the site.**

### Going live with Firebase (free Spark plan)
1. Go to **console.firebase.google.com**, sign in with a Google account and click **Create a project** (Google Analytics isn't needed).
2. **Add a web app:** on the project page click the **</>** (Web) icon, give it a name and click **Register app**. Firebase shows a `firebaseConfig = { ... }` block. Copy the values into `js/config.js`:
   ```js
   firebase: {
     apiKey: "AIza...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     appId: "1:123:web:abc"
   },
   adminUsername: "abdulaziz",
   usernameDomain: "admin.azwa",
   adminEmails: ["abdulaziz@admin.azwa"]
   ```
   (These are already filled in. Leave them as they are unless you change the username.)
   These keys identify your project; they aren't passwords, so it's normal for them to be in the website. The security rules (step 5) are what protect your data.
3. **Create the database:** *Build → Firestore Database → Create database*. Pick a location close to you and start in **production mode**.
4. **Create your admin login:** *Build → Authentication → Get started → Email/Password → Enable*. Then open the **Users** tab → **Add user**:
   - **Email:** `abdulaziz@admin.azwa` (Firebase needs an email-style ID; this one is only a login name, and no email is ever sent to it)
   - **Password:** your admin password. Use a new, strong one that isn't written anywhere in the website's files.

   On the admin page you then sign in with just **abdulaziz** and that password.
   To change the password later, delete the user under *Authentication → Users* and add it again with the new password. (Firebase's "reset password" emails can't reach this made-up address.)
5. **Protect the data:** *Firestore Database → Rules*. Replace everything with the contents of `firestore.rules` and click **Publish**. (It already allows `abdulaziz@admin.azwa` as the admin.)
6. **Allow your website:** *Authentication → Settings → Authorized domains → Add domain* and add `YOUR-USERNAME.github.io` (and your own domain if you have one).
7. Upload the changed `js/config.js` to GitHub. Open `admin.html` on your live site, sign in as **abdulaziz**, go to **Colours** and add the colours you offer (the colour list starts empty).

After this:
- Anyone can **place an order** or **send feedback**, but nobody can read them except you.
- Only you can change the colour list. Everyone can see it.
- Each order gets a number like `AZ3D-4F7K2Q`, shown to the customer and in the admin panel.

### Using the admin panel
- **Orders:** see each order with the customer's details, model link, quantity, colour, size, date and notes. Change the status (New → In progress → Printing → Ready → Completed, or Cancelled), search, or switch between open and all orders. Email a customer by clicking their address.
- **Colours:** add colours, rename them, change the shade, and untick **In stock** to show a colour as out of stock (it stays on the page but can't be ordered).
- **Feedback:** read messages from the Studio page, filter by game or unread, mark as read, or delete.
- Deleting anything asks you to tap a second time.

### WhatsApp alerts for new orders and feedback
1. On your phone, open the WhatsApp page on **callmebot.com** and add the CallMeBot number it shows to your contacts.
2. Send that contact this message on WhatsApp: `I allow callmebot to send me messages`
3. The bot replies with your **API key**. Paste it into `js/config.js`:
   ```js
   whatsappKey: "123456",
   ```
4. Upload `js/config.js` to GitHub.

Each new order or feedback then arrives as a WhatsApp message. CallMeBot's free service is for personal use. Your number and key are visible to anyone who views the site's code; if you start getting spam alerts, delete the key from `config.js` and ask the bot for a new one.

### Email alerts for new orders and feedback
1. Go to **web3forms.com**, type the email address you want alerts sent to, and click **Create Access Key**.
2. Web3Forms emails you an **Access Key** (a long code). Paste it into `js/config.js`:
   ```js
   notifyKey: "your-access-key-here",
   ```
3. Upload `js/config.js` to GitHub.

From then on, each new order or feedback also arrives by email (free up to 250 a month). Reply to an order email and your reply goes straight to the customer. Turn on Mail notifications on your phone to get them as alerts. Orders are still saved in the admin panel even if an email fails.

### Keeping the admin login safe
The password is checked by Firebase, never by the website's own code, and it isn't stored in any of your files. On top of that:
- **Sign-in only lasts until the browser or tab is closed**, and you're **signed out after 20 minutes** without activity.
- **Firebase slows down guessing:** after several wrong passwords it temporarily blocks sign-in attempts.
- **Only your login can read orders and feedback**, because `firestore.rules` checks it on Google's servers. Even someone who copies the site's code can't get the data.

What you should do:
- Use a **long, unique password** (for example four random words, or 14+ characters) and don't reuse it anywhere.
- Never put the password in `config.js`, in GitHub, or in a chat.
- In Firebase, turn on *Authentication → Settings → User actions → Email enumeration protection*, and leave **Create (sign-up)** unticked there so nobody else can make an account.
- If you think someone knows your password, change it straight away (see step 4).

### Good to know
- New orders don't send you an email automatically. Check the admin panel; new orders are counted on the **Orders** tab. (Firebase can add email alerts later with Cloud Functions, which needs the paid Blaze plan.)
- Customers send a **link** to their model rather than uploading a file, because file storage isn't free on Firebase anymore.
- The forms have no spam filter. If spam becomes a problem, Firebase App Check (free) can be added.

## AzwAI

- **azwai.html** is the public chat. It runs entirely in the visitor's browser and needs no account or key.
- **Change an answer:** edit `js/azwai-knowledge.js`. Each answer has English (`en`) and Arabic (`ar`).
- **Teach it a new question:** add the answer in `js/azwai-knowledge.js`, add ways to ask it in `tools/azwai/train.mjs`, then run `node tools/azwai/train.mjs`. That writes `js/azwai-model.js`.
- **Admin → AzwAI** has the workspace (makes and changes games, 3D prints and Unreal code), the playtester (`js/azwai-tester.js`) and your studio notes.
  - `js/azwai-maker.js`: files, plans, the Gemini models, projects, backups, and the write → test → fix loop. What AzwAI is told about games, prints and Unreal is in `GAME`, `PRINT` and `UNREAL`.
  - `js/azwai-runner.js`: the locked frame that runs games and builds prints. Code written by the AI can't reach the admin page, your sign-in or the internet.
  - `js/azwai-studio.js`: the screen. `js/lib/manifold.*` is the solid modelling library (Apache 2.0).
  - `js/azwai-lore.js`: the public chat's lore and tips for each game, one line per fact, in English and Arabic. Add a line and he knows it: no training needed. The file is public, so keep endings and secret lore out of it.
  - `js/azwai-know.js`: finds the parts of HALABA's and Fyrd's real code that match a question, and keeps what you marked "Good" or "Not my taste".
  - Projects are saved in the browser you use. Games: download the result and upload it yourself. Prints: **Post to Azwa3D** puts one in the library after you press it (needs the current `firestore.rules`). Take it down under **His models on Azwa3D**.
- **Playtest any browser game:** Playtester → **Add a game** (its .html, or a .zip; one zip can hold several games, each in its own folder with an `index.html`). It's kept in that browser and served by `azwai-lab/sw.js`; nothing is uploaded. `js/azwai-lab.js` plays games it knows nothing about. For better play, write an entry in `GAMES` in `js/azwai-tester.js`.
- **Model of the day:** `.github/workflows/azwai-daily.yml` runs `tools/azwai/daily.mjs` every day at 12:23 in Riyadh. AzwAI picks an idea, designs it, and posts it only if it builds as one solid piece, needs no supports, and passes his own strict look at the pictures. Some days nothing is good enough, and then nothing is posted.
  - **It needs one secret:** make a key at https://aistudio.google.com/apikey, then on GitHub: Settings → Secrets and variables → Actions → New repository secret, name `GEMINI_KEY`. Never put the key in a file here: this repository is public.
  - **Run it now or stop it:** Actions → AzwAI daily model → Run workflow, or ⋯ → Disable workflow.
  - Prices use estimated grams and hours. Put the real ones from Bambu Studio in `data/azwai-models.json`.
- **To connect the helper to Gemini:** follow the steps in Admin → AzwAI, then set `aiSiteKey` in `js/config.js`.
- Everything in this repository is public. Keep private plans in the studio notes, not in these files.

## Publishing on GitHub Pages (free)

1. Create a free account at **github.com** if you don't have one.
2. Click **New repository**.
   - For the address `https://YOUR-USERNAME.github.io/`, name the repository exactly `YOUR-USERNAME.github.io`.
   - Any other name works too; the address will be `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.
3. Click **uploading an existing file** and drag in **everything inside** the `azwa-site` folder (not the folder itself). `index.html` must be at the top level. Click **Commit changes**.
4. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, select **main** and **/ (root)**, then click **Save**.
5. Wait a minute or two. Your site's address appears at the top of the Pages settings.

### After it's live
- In `index.html`, replace `https://YOUR-USERNAME.github.io/` in the `<link rel="canonical">` line with your real address.
- For link previews to work everywhere, change `content="assets/og-image.png"` to the full address, e.g. `https://YOUR-USERNAME.github.io/assets/og-image.png`.
- Update the address in `robots.txt` and `sitemap.xml` too.

### Using your own domain (optional)
If you buy a domain such as `azwa.com`, add it under **Settings → Pages → Custom domain** and follow GitHub's instructions for your domain provider's DNS settings.

### Seeing an old version after an update?
Browsers keep copies of files for a few minutes. Every page links its CSS and JavaScript with a version number, like `js/config.js?v=20261223`. When you change a `.css` or `.js` file, change that number in the `.html` files too (any new number works) and visitors get the new file straight away. To check quickly, open the site in a private window.

### Updating the site later
Edit the files on GitHub (pencil icon) or upload new versions. The live site updates within a minute or two.

---

## Checking it on your computer
Double-click `index.html` to open it in your browser. Everything works offline (in demo mode) except the Google Fonts, which fall back to system fonts.

## Accessibility and performance notes
- Works with a keyboard (Tab through it, with a "Skip to content" link first).
- Animations switch off for people who turn on "Reduce motion" on their device.
- No tracking, no cookies and no heavy libraries. The JavaScript file is about 3 KB.
