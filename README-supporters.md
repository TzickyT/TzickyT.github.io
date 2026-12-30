# Supporters website

Three rankings appear between Promote and Blog.
- Top Subscriber counts subscriptions and gifted subscriptions together.
- Top Donator combines Bits, KICKs and Streamlabs donations. Each Bit or KICK is assigned an estimated EUR 0.01 for the ranking.
- Biggest Fan counts chat messages only. Watch time is never used.

The public page hides platform labels. Records with the same case-insensitive name are combined. For verified linked accounts, use the same supporterId. For different people with the same name, use distinct supporterId values.

supporters-data.json contains records with name, platform, unit, amount and ISO date. Supported units are subscriptions, gifted_subs, bits, kicks, chat_messages and three-letter currency codes for Streamlabs. A chat message is amount 1. Deduplicate events before publishing and avoid counting gifted subscriptions twice.

For Streamlabs donations in currencies other than EUR, provide eurAmount on each record or configure eurPerCurrency in supporters-rates.json. Rates express EUR per one unit of the source currency. Donations without a conversion are excluded from the monetary ranking until converted. Rates and KICK values are estimates for display and do not represent actual payouts.

Known bots in supporters-bots.json and records marked isBot: true are excluded. Add your own bots to the list. Unknown bots can still appear. Exclude bots at collection time too.

Live connections are not configured. A secure backend must authorize the platforms, collect events and publish public data. Never put tokens, payment details, chat text or watch time in website files. Historical data may be unavailable.

Open supporters.html?preview=1 on the hosted site for fictional sample data.
