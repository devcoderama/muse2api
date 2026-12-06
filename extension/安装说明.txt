Muse2API Cookie Import Extension — Installation Guide
========================================================

This extension does only one thing: sync the muse.ai login cookies
from your browser to your muse2api service. No Python, no terminal needed.


1. Extract
---------
Extract muse2api-extension.zip into a folder you won't delete, for example:

    Windows : D:\muse2api-extension
    macOS   : ~/Documents/muse2api-extension

After extracting, you should see three files: manifest.json, popup.html, popup.js.


2. Load it in Chrome / Edge
----------------------------
Chrome:
  1. Type  chrome://extensions  in the address bar and press Enter
  2. Turn on the "Developer mode" toggle at the top right
  3. Click "Load unpacked" at the top left
  4. Select the folder you extracted in step 1 (not a single file inside it)
  5. A puzzle-piece icon appears in the toolbar; pin it to the toolbar (optional but handy)

Edge:
  1. Type  edge://extensions  in the address bar and press Enter
  2. Turn on "Developer mode" at the bottom left
  3. Click "Load unpacked"
  4. Same as above

Other Chromium-based browsers (Brave / Vivaldi / 360 Speed, etc.) follow similar steps.


3. Usage
--------
1. Open https://muse.ai/ in this browser and log in,
   until you can see the chat interface.
2. On the muse2api admin page, at the top of the "Account Pool" tab, copy the BASE URL and API Key.
3. Click the extension icon in the browser toolbar and enter both (only once — they are remembered).
4. In the same window where you logged in to Muse, click "Read and import". Before using Incognito/InPrivate, enable "Allow in Incognito" in the extension details.
5. Check that the "Cookie source" in the result is the expected window, then test the account on the admin page. A successful import only means it was saved; it does not mean the session has been verified.


4. FAQ
------
Q: I logged in in an Incognito window, but it imported the regular-window account, or testing reports /api/session HTTP 401
A: Versions 1.0.2 and earlier did not select the cookie store by the current window, so they could read an old session from a regular window.
   Download 1.0.3 from your Muse2API admin page, replace the extension folder, and reload it; retry in the same window where you logged in to Muse.
   1.0.3 stops the import when it cannot find the matching store instead of falling back to another window. A logged-out session still needs to be logged in again on the official site.

Q: It says "No muse.ai cookies found"
A: That means this browser is not logged in to muse.ai yet. Open https://muse.ai/ and log in first.

Q: It says "missing core item hatch_sess, etc."
A: Same as above — login is not complete. Confirm you can see the chat interface, then click again.

Q: It says "API Key is wrong (service returned 401)"
A: Copy the API Key again from the admin page. Note that keys start with m2a_.

Q: Cross-origin / network error
A: Check that the service address is https and that the service itself is reachable
   (try opening the service address/admin directly in the browser).

Q: Will my cookies be sent somewhere else?
A: No. The extension uses the cookies, storage, and activeTab permissions, and the code is right there in popup.js —
   you can read it yourself: it sends a single POST to the service address you entered, and no other requests.


5. Uninstall
-------------
chrome://extensions → find "Muse2API Cookie Import" → Remove.
