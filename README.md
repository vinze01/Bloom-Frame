# Bloomframe

Bloomframe is a browser photobooth and stationery studio. Create a film strip or design a little gift, print or download the result, and preview the envelope your recipient will open. No account is needed for creating or downloading.

## Run locally

Use Node.js 22.12 or newer and pnpm. The app uses Nuxt 4, Vue 3, TypeScript, Tailwind CSS, and Canvas 2D. Publishing uses a private persistent directory or PostgreSQL and private S3-compatible object storage. Ad-Free uses Stripe Checkout. QR images are generated in the browser.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the origin printed by Nuxt. Camera access requires HTTPS or a browser-trusted localhost origin. The editor, upload, export, sample art, drafts, and recipient previews work without service credentials. Copy `.env.example` to `.env` to configure the optional services. The production start command reads `.env` if present. Host-supplied environment variables take precedence.

Run the checks and start the production build with the following commands.

```sh
pnpm typecheck
pnpm build
pnpm start
```

## Editing

Both studios use the same canvas and export renderer. Click or tap a photo to adjust how it sits in its frame. Drag to change the crop, pinch on touch screens to zoom, or use the adjustment panel for zoom, fit, rotation, and reset. Photobooth captures only empty frames. If three frames in a four-frame strip are filled, choose **Fill 1 empty frame** to take just the fourth photo. Use the camera button on any photo to retake that frame. Keepsake Studio camera capture shows a review screen with **Retake** and **Use photo**.

Choose a sticker category or upload a PNG, JPEG, or WebP under 8 MB. Drag a sticker on the artwork, use the corner handles to resize or rotate it, and use the sticker panel for keyboard-accessible adjustments, duplication, or layer order. A sticker dragged onto a photo follows that frame. Caption typography controls support up to four lines, selectable font families and weights, alignment, spacing, positioning, and a highlight. Both the preview and export use the same template geometry.

All ten bundled sample photos are licensed Pexels photography. Templates combine them with SVG artwork, canvas drawings, and emoji. See the [asset credits](PHOTO_CREDITS.md).

## Publishing and storage

The `Send This Gift` action opens the publishing dialog, with the recipient preview, copyable link, QR code, and native sharing where available. The application issues a link only after the backend saves the image and message. Recipients can open and replay the animated envelope without an account. Camera and gift transitions respect the operating system’s reduced-motion preference.

### Local development

On a loopback address, `pnpm dev` starts with file-backed publishing in the private, ignored `.bloomframe-data/` directory. You can test the recipient flow in a second browser on the same computer. Those links use your local origin. Partial cloud configuration disables the automatic development fallback so a configuration mistake is visible.

### A single hosted Node server with a persistent volume

1. Point a public HTTPS origin at your Bloomframe server, with the app mounted at the domain root.
2. Set `NUXT_SITE_ORIGIN` to that HTTPS origin and `NUXT_KEEPSAKE_DIR` to a writable private directory on a durable volume. Keep it outside both the source `public/` and build `.output/public/` directories. Mount the same volume after a restart or redeploy.
3. Run `pnpm build` and `pnpm start`. Data is written atomically and persists across restarts. Storage is local to this server instance unless each replica shares the same durable volume. Use PostgreSQL and S3 for independently scaled instances.
4. Schedule `node --env-file-if-exists=.env scripts/prune-keepsakes.mjs` daily with the configured directory, or pass the absolute directory as the last argument. Expired gifts stop resolving at 30 days. The maintenance job removes expired files and abandoned temporary files.
5. Use the same ingress request size limits, rate limits, and private logging requirements listed below.

### PostgreSQL and S3

1. Set `NUXT_SITE_ORIGIN` to the canonical HTTPS origin. Use `http://localhost:3000` for local integration testing.
2. Apply `database/schema.sql` to PostgreSQL. Set `NUXT_DATABASE_URL` with the credentials and TLS settings required by your provider.
3. Configure a **private**, preferably unversioned S3 bucket. Set `NUXT_S3_REGION`, `NUXT_S3_BUCKET`, `NUXT_S3_KEY`, and `NUXT_S3_SECRET`. Set `NUXT_S3_ENDPOINT` for a compatible provider requiring path-style access. Limit the key to GetObject, PutObject, and DeleteObject on the `keepsakes/` prefix.
4. Set a 31-day expiration on that prefix as a backstop for interrupted uploads and expired gifts. If versioning is enabled, configure removal of noncurrent versions as well, or use an unversioned bucket for immediate erasure.
5. Run scheduled database cleanup once a day, after the bucket lifecycle has had time to run: `DELETE FROM keepsakes WHERE expires_at < now() - interval '2 days';`
6. Enforce a 5.6 MB JSON body ceiling on the publish endpoint at your ingress, rate-limit publish, media, checkout, and restore requests, and set provider storage quotas. Keep request bodies and authorization headers out of access logs.

The free published format has a 4 MiB JPEG cap, one finished image per gift, and at most 30 days of link access. The app issues a random public slug and a separate private deletion token. Private media is served through an expiry/revocation check and a no-store response. The original photographs stay in the browser, where importing re-encodes each image and removes its metadata. Both backends store only the flattened composition and gift metadata. Browser previews never create a published object. Drafts use IndexedDB.

## Stripe payments

Ad-Free promotions are hidden by default. Set `NUXT_PUBLIC_SHOW_AD_FREE_PROMOTION=true` to show them. The pricing page and purchase recovery remain available directly.

Configure `NUXT_STRIPE_KEY`, a one-time Checkout Price in `NUXT_STRIPE_PRICE`, and a long stable random `NUXT_SESSION_SECRET`. Keep the same price and secret for existing purchases. Stripe shows the actual currency and amount before payment. Use Stripe test mode on a dedicated test deployment first. Use only live Stripe credentials for a public production service.

Returning from Checkout verifies the paid order and binds it to the browser that started the purchase. If the payment went through but the checkout return was interrupted, use **Check a recent purchase on this browser** within seven days. Save the issued recovery code to restore access on another device. The server rechecks claimed orders against Stripe, including payment, price, refund, and dispute status. Support can assist customers who lose their recovery code once you define an operator process for verifying receipts and issuing a replacement. This release does not send its own purchase emails.

## Advertising

Ads are off by default. The `journal` unit is reserved for editorial content in Inspiration. Configure `NUXT_ADS_CLIENT` and `NUXT_ADS_JOURNAL_SLOT` and enable `NUXT_ADS_ENABLED` after the site and placement are approved. Disable Auto ads. Integrate your Google-certified consent management platform where required. On consent changes, set `window.bloomframeAdConsent` from the CMP’s verified state and dispatch `new Event('bloomframe:ad-consent')`. The code never requests the AdSense script without that signal and a successful server-side eligibility check. Set `NUXT_PUBLIC_AD_PLACEHOLDERS=true` for the labelled development-only placement preview.

- [Google Publisher Policies](https://support.google.com/adsense/answer/10502938)
- [Google consent management requirements](https://support.google.com/adsense/answer/13554116)
- [Stripe Checkout fulfillment and session verification](https://docs.stripe.com/checkout/fulfillment)

## Deployment and current limits

Deploy the Nuxt Node server behind TLS and set `NUXT_PUBLIC_SUPPORT_EMAIL` to the operator’s support address. Review the privacy and terms pages against your real operating entity, data processors, and retention rules before a public launch. Preserve no-store and robots headers for recipient pages and APIs. Serve the app at the origin root. Keep S3 and Stripe credentials server-side.

Voice messages are outside this release. Drafts and deletion links saved in the browser are device-specific. Retain a downloaded image and any private codes you need to use from a different device. Physical camera switching depends on what the browser and device expose.
