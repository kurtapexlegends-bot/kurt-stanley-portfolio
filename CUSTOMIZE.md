# How to Customize Your Portfolio

You can edit everything on this portfolio in **two simple ways**: visually in your browser via `/kurtaccess` during local development, or by editing `src/data/portfolio.json` directly.

---

## 1. Edit Visually in Your Browser (`/kurtaccess`, Local Dev Only)

For security, `/kurtaccess` is enabled **only** while running locally with `npm run dev`—none of the editor code or your key hash is shipped in production builds.

1. Start the local dev server:
   ```bash
   npm run dev
   ```
2. Open `http://localhost:5173/kurtaccess` in your browser.
3. Enter your access key to unlock the full-page editor.
4. Edit any section—**Profile & Hero**, **Projects**, **Services & Process**, **Experience & Skills**, or **Contact & Links**—and click **Save Changes**.
   - Clicking **Save Changes** writes straight to `src/data/portfolio.json` on your disk.
   - Use **Export JSON** anytime to download a backup of `portfolio.json`.

To change your access key later, generate a new SHA-256 hash and update `VITE_ADMIN_KEY_HASH` in `.env.local`:
```bash
node -e "console.log(require('crypto').createHash('sha256').update('your-new-key').digest('hex'))"
```

---

## 2. Add Real Project Screenshots

1. Save your screenshot PNG/WebP files into `public/projects/` (for example, `public/projects/my-app.png`).
2. In `/kurtaccess` -> **02. Projects** (or in `src/data/portfolio.json`), set **Screenshot Path or Image URL** (`imageUrl`) to `/projects/my-app.png`.
3. If `imageUrl` is empty, the card falls back to a clean monochrome wireframe preview.
4. If a project is private or under NDA, leave `liveUrl` or `repoUrl` blank—those link buttons will automatically hide.

---

## 3. Replace the Sample Resume PDF

Right now, `public/resume.pdf` is a sample placeholder resume so the download buttons work out of the box.

To use your own resume:
1. Export your real resume as a PDF.
2. Save it into `public/resume.pdf` (replacing the sample file).
3. Update `resumeFileName` in `/kurtaccess` (for example, `Kurt-Stanley-Resume.pdf`).

---

## 4. Turn On Direct Contact Form Emails (Optional & Free)

Out of the box, the contact form validates every message and lets visitors send it via their email app or copy the formatted inquiry in one click—no backend needed.

If you want messages delivered straight to your inbox:
1. Create a free form on [Formspree](https://formspree.io/) (or [Web3Forms](https://web3forms.com/)).
2. Copy the form endpoint URL they give you (for example, `https://formspree.io/f/abcd1234`).
3. Paste it into **Form Endpoint** inside `/kurtaccess` -> **05. Contact & Links** and click **Save Changes**.

---

## 5. Publish Online for Free

1. Push this folder to a GitHub repository.
2. Connect that repository to [Vercel](https://vercel.com/) or [Netlify](https://www.netlify.com/).
3. Keep the default Vite settings (Build Command: `npm run build`, Output Directory: `dist`).
4. Both `vercel.json` (with security headers) and `public/_redirects` are already included.
