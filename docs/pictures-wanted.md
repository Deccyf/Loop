# Pictures wanted

A list of the teaching cards that would gain most from a photograph or a screenshot, written on 8 December 2026.
Loop has 14 photographs, all in PC hardware and Networking (see `ext-zzphotos.js`). The cards below describe something you
have to recognise by sight, and have no picture yet.

## Done on 9 December 2026

Eleven of these came from Wikimedia Commons, found and checked from the workspace: `ph-socket`, `ph-dimm`, `ph-gpu`, `ph-psu`,
`ph-tray`, `ph-itx`, `ph-12v`, `ph-minipc`, `ph-cmos` and `ph-mesh`, and a boxed CPU cooler (`ph-boxcool`) on the card about cooling.
Each is credited by name in `LOOP_PHOTO_CREDITS`. Still wanted: `ph-fpanel`, `ph-debug`, `ph-airflow`, `ph-bays`, `ph-upsback` and
`ph-ont`, where Commons had nothing that showed the part clearly, and the two screenshots. A photo of your own would suit each of them.

The screens that are better drawn are drawn too: `win-taskman` (Task Manager's Performance tab, on `pc4l2#1` and `pc11l3#1`),
`uefi-screen` (`pc3l3#3`), `router-devices` (`sc7l1#5`), `router-forward` (`nw5l2#4`) and `router-reserve` (`nw9l1#5`), in `figs.js`.

## What to send

For each picture:

1. **The picture itself.** JPEG or PNG, as large as you have it. A phone photo is fine. It is cropped, shrunk and turned into
   WebP here (`photos/make.py`), so don't crop it tightly yourself.
2. **Where it came from:**
   - **Your own photo:** say so. Nothing else is needed.
   - **Someone else's photo:** the address of the page it came from, not just the image file. The author and the licence
     have to be read and credited from that page. The workspace can't open those sites, so please check that the page
     shows the licence.
3. **Its ID** from the tables below, so it goes on the right card.

### Keep these out of the frame

- Faces and anything that identifies a person.
- Serial numbers, MAC addresses, Wi-Fi names and passwords (router and modem stickers carry all three), account names
  and email addresses on screen. If one can't be avoided, say where it is and it will be blurred, as the router's sticker was.
- Big brand logos where you can avoid them. A maker's name printed small on a part is fine.

### Where free photos can be found

- **Your own photos.** These are the simplest: you own them, so there is no licence to check.
- **WordPress Photo Directory** (wordpress.org/photos). Every picture is CC0, so no credit is needed. Nine of Loop's photos come from here.
- **Wikimedia Commons.** Check the licence on each file's page. CC0 and public domain need nothing. CC BY and CC BY-SA need a
  credit, which `LOOP_PHOTO_CREDITS` already shows. Avoid anything marked “non-commercial” or “no derivatives”.

## Photographs: PC hardware

In rough order of how much they'd help. The first five are the ones beginners struggle with most.

| ID | Card | What the picture should show |
| --- | --- | --- |
| `ph-fpanel` | Level 1 › Cables › “The fiddly ones” (`pc3l2#4`) | The block of front-panel pins at the bottom edge of a motherboard, with the case's thin cables (power switch, reset, lights) on or beside them. Close enough to read the tiny labels. |
| `ph-debug` | Level 1 › When it won’t start › “The board tells you” (`pc4l1#4`) | The four small debug lights on a board, labelled CPU, DRAM, VGA and BOOT. Best of all, one of them lit. |
| `ph-socket` | Level 1 › Putting it together › “The CPU goes in first” (`pc3l1#3`) | A CPU socket with its frame open, or a CPU sitting in it, with the small triangle on the corner visible. |
| `ph-dimm` | Level 1 › Putting it together › “Memory, drive and cooler” (`pc3l1#5`) | A desktop memory slot with its clips open and a stick beside or half in it, the off-centre notch visible. (The existing `ph-sodimm` is a laptop module.) |
| `ph-paste` | Level 1 › Cases and cooling › “Cooling the CPU” (`pc2l3#5`) | Thermal paste on a CPU or on the base of a cooler. Or a boxed cooler next to a tall tower cooler. |
| `ph-gpu` | Level 1 › Graphics cards › “Will it fit?” (`pc2l1#3`) | A graphics card from the side, showing how long it is. A tape measure or a hand beside it helps. |
| `ph-psu` | Level 1 › Power › “How big a supply?” (`pc2l2#1`) | A power supply, with its wattage label readable. Its loose cables (for a modular one) are a bonus. |
| `ph-tray` | Level 1 › Cables › “Tidy cables aren’t just for show” (`pc3l2#6`) | The back of a case with its side off: cables run behind the motherboard tray and tied down. |
| `ph-airflow` | Level 3 › Where the heat goes › “Watts in, heat out” (`pc9l1#1`) | A case with its side off, fans at the front pulling in and one at the back pushing out. |
| `ph-itx` | Level 3 › Small builds › “Three numbers on the case” (`pc9l3#1`) | A small (Mini-ITX) case, ideally next to an ordinary tower, or a small board next to a full-size one. |
| `ph-bays` | Level 3 › A home server › “Room for disks” (`pc10l2#5`) | A 3.5-inch hard disk in a drive bay, with its SATA data cable and power plug. |
| `ph-cmos` | Level 4 › Before the system starts › “If it doesn’t start” (`pc13l1#4`) | The coin battery on a motherboard, or the Clear CMOS button on the back panel. |
| `ph-12v` | Level 4 › Bigger models › “A 24 GB card” (`pc15l2#1`) | The 16-pin 12V-2x6 plug on a graphics card, pushed fully home. |
| `ph-upsback` | Level 4 › When the power cuts › “Shutting down by itself” (`pc14l2#3`) | The back of a small UPS, showing its sockets and its USB port. |
| `ph-minipc` | Level 2 › Desktops, laptops and mini PCs › “Mini PCs” (`pc8l1#5`) | A mini PC beside something everyday, such as a mug or a keyboard, for scale. |

## Photographs: Networking

| ID | Card | What the picture should show |
| --- | --- | --- |
| `ph-ont` | Level 1 › Following the route › “When it stops at your own router” (`nw4l1#5`) | The box where the provider's line comes in (a fibre box or a modem), with its lights. Blur or avoid the sticker. |
| `ph-mesh` | Level 1 › Building a home network › “Covering the whole home” (`nw3l4#5`) | A mesh access point on a shelf, or a ceiling access point. |

## Screenshots that are free to use

These come from open-source software, so a screenshot needs nobody's permission. Leave the browser's own logo out of the frame.

| ID | Card | What the screenshot should show |
| --- | --- | --- |
| `ph-profiler` | React, Level 4 › Drawing less often › “Measure first” (`r13l1#9`) | The Profiler tab of React Developer Tools after a recording, with the bars that show which components took longest. Any small React app will do. |
| `ph-cert` | Networking, Level 2 › HTTPS up close › “Two promises” (`nw6l3#1`) | The certificate viewer opened from the padlock in Chromium or Firefox: who the certificate is for, who signed it, and its dates. |

## Screens that are better drawn

Loop already draws its maps of Excel, SQL Server Management Studio and a GitHub pull request (`xl-window`, `ssms-window`,
`gh-pr` in `figs.js`) instead of using screenshots. The same suits these, and they need nothing from you:

| Would show | Cards | Why not a screenshot |
| --- | --- | --- |
| Task Manager's Performance tab | `pc4l2#1`, `pc11l3#1` | Microsoft allows screenshots in tutorials only whole and uncropped, which is unreadable at phone width. |
| A motherboard's firmware (UEFI) screen | `pc3l3#3` | Each board maker's screen is its own, and looks different. A drawn one can show just the three things the card asks you to check. |
| A home router's settings: connected devices, a port forward, a DHCP reservation | `sc7l1#5`, `nw5l2#4`, `nw9l1#5` | Every router's page belongs to its maker and looks different. A drawn page can show the idea once. |

What Microsoft allows is on its [copyright permissions page](https://www.microsoft.com/en-us/legal/intellectualproperty/permissions/default.aspx):
screenshots in tutorials may be resized but not altered or cut down, and may not show third-party content or an identifiable person.
GitHub and Cloudflare publish no general permission for screenshots of their sites, and Cloudflare's
[trademark guidelines](https://www.cloudflare.com/trademark/) ask for written permission to show its logos.

## How a picture goes in

1. Put the original where `photos/make.py` can read it, and add a line for it there: its ID, the crop, the width, and any area to blur.
   Pictures from Wikimedia Commons go through `photos/make_commons.py` instead, from 1280-pixel copies.
2. Run `python3 -I photos/make.py ph-<id>` and copy the WebP it makes into `photos/`.
3. In `ext-zzphotos.js`: its size, what a screen reader says, and its caption go in `LOOP_PHOTO_WORDS`. Where it came from goes
   in `LOOP_PHOTO_CREDITS`, and the card it sits on goes in `MAP`.
4. `python3 gen_photos.py`, then `node build.js`, then `layout.py` and `sweep.py axe` on the lessons that changed.

`MAP` in `ext-zzphotos.js` only places pictures in PC hardware and Networking at present. The two screenshots above (React
and Networking) need it opened up to the React course as well.
