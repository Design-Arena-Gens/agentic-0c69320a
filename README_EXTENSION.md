MailMind AI Chrome Extension (MV3)

Load unpacked from `public/extension` in Chrome. The extension injects a floating button into Gmail and Outlook pages that, when clicked, extracts the visible email content and calls the hosted API at `https://agentic-0c69320a.vercel.app/api/extract`. Suggestions are displayed in a panel with an option to download `.ics`.

For local development, modify `BASE_URL` in `public/extension/content.js`.
