# Small Business Booster

Got it - first PAID plan now *R100/month*. Updated final pricing, copy this into Lovable as new prompt:



---



*LOVABLE - UPDATE PRICING TO R100 ENTRY - PASTE THIS:*



Update busiAI pricing everywhere to this FINAL responsible pricing:



*NEW PRICING TABLE (update in landing + DB + dashboard):*



*FREE - R0 (Forever, but limited)*

- 50 replies total lifetime

- 10 menu items max

- 1 WhatsApp number

- Watermark "Powered by busiAI Free" on all replies

- No orders page (blurred)

- Grey button



*HUSTLER - R100/month (ENTRY PAID - NEW PRICE)*

- 400 replies/month

- 50 menu items

- 1 WhatsApp number

- No watermark

- Basic orders page

- Stats: today only

- This is for spaza/kota shop making R500/day

- Button: Start R100 plan (green outline)

- Paystack product: busiAI Hustler R100



*GROWTH - R199/month (MOST POPULAR - DEFAULT)*

- 1,200 replies/month (increased from 1000 because R100 now exists)

- Unlimited menu items

- 2 WhatsApp numbers

- Full orders + stats + AI ON/OFF toggle

- Green solid button, "Most Popular" badge, pulsing border

- Paystack product: busiAI Growth R199

- Make this card 20% bigger than others



*EMPIRE - R399/month*

- 4,000 replies/month

- 5 numbers + 3 staff logins

- Export orders to Excel

- Priority WhatsApp support

- Paystack product: busiAI Empire R399



*LOGIC UPDATES:*



1. In dashboard, if plan == 'free' and replies_used >= 50:

Show upgrade modal with 2 options:

- "Small shop? R100/month gets you 400 replies" [Button R100]

- "Busy shop? R199 = 1200 replies - Best value" [Big green button R199] <- pre-select this



2. Update `checkFreeLimit()`:

If free limit hit, calculate lost money: "You had 6 customers message after 8pm - est. lost R210. R100 plan would have captured them."



3. Update profit display:

For R100 plan: "If AI gets you 1 extra Kota per day (R35), you make R1050/month - you pay R100, profit R950"



4. Change all old R79 references to R100 in code.



5. In Supabase `businesses` table: set replies_limit:

free = 50

hustler = 400

growth = 1200

empire = unlimited 



Rebuild pricing cards with new numbers and make R199 still look like best deal even though R100 is cheaper.



And R100 is super responsible - even the smallest spaza in Hibiscus Coast can afford it. 1 chip sale = covered.



Want me to generate the 3 Paystack payment links for R100 / R199 / R399 now?

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://busiai-ai-business-assistant.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6c31f27e-2bee-4937-8798-5151fd103f8b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
