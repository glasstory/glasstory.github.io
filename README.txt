GLASSTORY WEBSITE: HOW TO PUT IT ONLINE (free, about 20 minutes in total)

1. EDIT config.js (open it in Notepad)
   - whatsapp: your WhatsApp number with 91 in front, e.g. 919876543210
   - upiId / upiName: the UPI ID the advance should go to
   - contentFormUrl: link to your Google "Person form"
   - brand / tagline / email / instagram
   - All prices, card sizes, the toughened upgrade and the mix fee are in this file too.

2. SET UP YOUR ORDERS PAGE (once, about 10 minutes)
   - Open order-log-apps-script.gs and follow the steps at the top.
   - Do this signed in as glasstory.blr@gmail.com. Change the PIN inside that file before you deploy it.
   - Paste the web-app link it gives you into config.js -> sheetWebhook.
   After this:
   - Every order and printed-glass quote request is saved in your Google Sheet.
   - You get an email for each new order, sent straight from the website.
   - Your private orders page is at  https://YOUR-SITE/#admin
     Type your PIN once on your phone. You can see every order, open its quote PDF,
     WhatsApp the customer and change the status (New, Advance paid, Content in,
     Proofs sent, Approved, Printing, Delivered, Cancelled).
   - The page is not linked anywhere on the site. Only someone with the PIN sees orders.

3. PUT IT ONLINE ON CLOUDFLARE PAGES (free)
   - Go to dash.cloudflare.com and log in (the same account as your groomsman site).
   - Workers & Pages > Create > Pages > Upload assets.
   - Project name: glasstory (the site becomes glasstory.pages.dev).
   - Drag in this whole folder (the one with index.html in it). Deploy.
   - To change anything later: edit config.js, then "Create new deployment" and drag the folder in again.
   - Own domain later (e.g. glasstory.in): Pages project > Custom domains.

HOW AN ORDER FLOWS
   Customer picks a design > customises (size, QR, finish, mix of up to 3 designs,
   "what to do differently") > cart > checkout > the site shows:
   - "Download quote (PDF)": their designs, choices and full price
   - "Send order on WhatsApp": the order arrives in your WhatsApp with a check code
   - a UPI QR for the 50% advance, straight to your UPI ID
   - the link to the content form
   Printed Glass page: quote requests arrive on WhatsApp and on your orders page.

CHECKING AN ORDER IS GENUINE
   The customer can edit the WhatsApp text before sending. The orders page and your
   email show the real total and check code straight from the website. If the WhatsApp
   message shows a different total or check code, it was edited.

The site is plain HTML. It needs no server and no Claude to run. The orders page uses
your own free Google account.
