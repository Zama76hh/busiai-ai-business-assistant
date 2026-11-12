# busiAI Signup, Orders, and Customer Trust Improvements

## Goal
Apply the uploaded clarification, prioritizing the four stated first fixes while aligning related pricing, security, and discovery behavior.

## Work
1. **Consistent first-month offer:** Make the new-customer offer 30 days free on the selected Hustler (R100) or Growth (R199) plan. Pass the selected plan through signup, let the existing verified account-creation trigger grant only those eligible tiers, align pricing/signup/dashboard wording and countdown, and ensure expiry falls back to Free. Add focused tests for the 30-day duration and eligible plan choices.
2. **Accurate business address:** Collect town/city and street address separately at signup and onboarding, save both to the existing business fields, allow owners to edit them, and display the address consistently on public shop pages. Build a Google Maps directions link from the address, clearly labelled “Get directions”; retain legacy location fallback for existing shops and use town/city for nearby-shop discovery.
3. **Customer-confirmed orders:** Stop creating orders from AI-generated text alone. Treat chat-generated order details as a proposal; show the customer the server-checked items, availability, prices, total, and payment choice, then create an order only after explicit confirmation. Revalidate on submission, reject partial/unavailable item sets, and use an idempotency key to prevent duplicate orders and make retries safe. Keep the menu/cart order flow on the same confirmation path and show clear success or retry feedback.
4. **Faster first visit:** Remove the timed full-screen cover that delays browsing; keep busiAI branding and attribution in non-blocking page content. Preserve server-rendered browsing and verify the customer shop page at narrow phone width and with a throttled/failed request.
5. **Truthful pricing and trust:** Align plan descriptions with limits and enforcement, clarify reply periods and trial expiry/conversion, and remove “one sale covers it” or profit wording unless explicitly marked as an illustration. Review touched customer-data/order access paths and make privacy, payment, and support information clear using confirmed facts only; do not invent a refund policy.
6. **Discovery and accessibility:** Check shop search by name/area, empty/loading/error states, labeled controls, keyboard access, contrast, and key links from the home page. Fix only issues in these requested journeys.

## Validation
- Run the focused trial-rule tests and project checks after changes.
- Verify signup plan propagation and expiry behavior from code/database signals; exercise the public shop order journey with valid, unavailable, empty-menu, closed-shop, and retry cases.
- Inspect public shop and pricing pages at phone and desktop sizes, including keyboard interaction and first-visit loading. Report any email-confirmation or real-device checks that cannot be completed in the preview.

## Technical notes
- Use the existing business address fields and signup lifecycle trigger; do not trust client metadata for roles or payment activation.
- Use the existing customer chat server functions and customer cart flow, with server-side price/availability verification. Add only the minimal additive order fields needed for idempotent retries.
- Preserve current public-page data minimization and owner-only access to private business and chat data.
