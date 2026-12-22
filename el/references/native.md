# Native interfaces

For desktop and mobile interfaces the application draws itself: GPUI, egui, Iced, Flutter, Compose, SwiftUI and similar. [Design](design.md) governs the task; this covers what the browser used to do for you. Read the installed toolkit's source for signatures, because these libraries change between minor versions.

## Keep the model free of windows

- State, transitions, layout arithmetic, text editing and key handling live in plain types that compile and test without a window. The view reads the model and sends commands.
- The host owns the accepted value. A control proposes a change and shows what the host accepted, so a refusal needs no undo.
- One command has one handler. Its shortcut, button and menu row all reach it, and one rule says when it is enabled.
- A window or view that closes drops its subscriptions and ignores late results. Work the user was promised belongs to an owner that outlives the view.
- A deep link is input: check its destination and the person's access before acting.
- A release opens the oldest file format it still supports. Test that upgrade with a real file.

## Give each control one node

One element carries identity, role, name, value, focus and disabled state for both pointer and assistive technology. Disabled means no listener, not only gray. A toolbar, list or tab strip is one tab stop with arrows inside. Popups take focus, give it back, close on Escape in order, and share one layer order.

## Draw only what changed

- A view at rest requests no frames. Animation reads elapsed time, never a count of frames, and input never waits for it.
- Long lists build only visible rows, with stable keys, and keep the row under the reader in place when content above changes.
- Cache by every input that affects the picture, scale and theme included. Prove the cache with a test that changes each input.
- Load, decode and measure off the interface thread. Come back with a finished value and the identity it was asked for.

## Text and input

Positions can count bytes, UTF-16 units or what a person calls a character. Convert at one boundary and move by grapheme. Support composition for accents and other scripts, selection, undo, clipboard and the platform's shortcuts. Test with `é` in both forms, an emoji family and right-to-left text.

## Look

Colors, sizes, radii and durations come from tokens. A check rejects literals outside their owner. Follow the platform's text scale, contrast, reduced motion, target size, safe areas, on-screen keyboard, title bar and scroll habits. Snap hairlines to device pixels.

## Prove it

- Test the model alone, then the control through its public interface: act, count the renders and look at the painted result.
- Capture off screen with scripted input at several sizes and scales, in light and dark, and compare with a reviewed image.
- Run on each platform the release names. A capture from one does not vouch for another.
- Time frames on the slowest supported machine in a release build, with the largest document.
