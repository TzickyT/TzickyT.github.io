# Supporters website update

Copy index.html, supporters.html, supporters.css, supporters.js, the hero image files, site-logo.webp and supporters-data.json into the website root. Keep the existing fonts folder. Commit and push with GitHub Desktop.

Optional supporters-preview.json provides fictional supporters for previewing at supporters.html?preview=1. It is never loaded on the normal page.

The normal page reads supporters-data.json. It starts empty. Each record has name, platform, unit, amount and date (ISO timestamp). Twitch units are bits and gifted_subs. Kick units are kicks and gifted_subs. Streamlabs units are currency codes such as EUR or USD. Optional supporterId can identify a verified account within the platform. Each record represents one support event. The Most active view counts support events. For Active chatters, supply one chat_messages record per message with amount 1 on Twitch or Kick. No message text is needed. A backend must collect authorized chat events and deduplicate them. Streamlabs currencies are ranked separately.

The website display is included. Live platform connections have not been configured or deployed. A secure backend must receive events, deduplicate them and publish the public data file or feed. Never put API tokens or payment details in these files. Avoid counting the same event twice if Streamlabs also receives platform events. Historical events cannot necessarily be recovered. Bits and KICKs are platform units, and subscriptions are counts. These are not verified cash earnings.
