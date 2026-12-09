# Quiz Board – a Jeopardy-style quiz game

A quiz game for a big shared screen (projector or TV), run by a host with the mouse.
It's plain HTML, CSS and JavaScript: no internet, no server, nothing to install.

## How to start
Double-click **`index.html`**. It opens in your browser (Chrome is recommended).
The first time, an example game called **"Sample game – لعبة تجريبية"** is already there.

## Hosting a game
1. Press **▶ Play** on a game, then **⛶ Full screen**.
2. Click a tile to open its question. The timer starts on its own.
3. Use **Show answer**, **Pause** and **Restart timer**. Press **Close ✕** (or the Esc key) to go back to the board.
4. Score with the **+ / −** buttons under each team. They add or subtract the points of the last question opened.
   Click a score to type a new number. Negative numbers are allowed.
5. A used tile turns grey. Click it again to make it available.
6. **🏁 End game** shows the final scores and highlights the winner.
7. **↺ Reset game** sets all scores to 0 and makes every tile available again.

If the page is refreshed by accident, it comes straight back to the board with all scores kept.

## Themes
Pick a theme from the **Theme** menu on the Home screen or in the board's top bar:
- **✦ Modern:** dark, with soft glowing colors and rounded tiles
- **☾ Ramadan:** a midnight-blue sky, gold, emerald arches, lanterns and a crescent moon
- **☀ Daylight:** bright, with a different color for each category. Best for bright rooms, where projectors make dark themes look washed out.

## Pictures
In the editor, use **🖼 Add picture** next to a category title or a question, or drag a picture file onto it.
- Questions can be just a picture, with no text (for example, "Whose flag is this?").
  During play, click the picture to show it full screen.
- Under **Settings → Category pictures**, choose whether category pictures go **under** or **beside** the title.
- Pictures are made smaller automatically when you add them, and saved in the browser's built-in database (IndexedDB).

## Where are my games saved?
In this browser's **localStorage**, on this computer only.
If you open the file in a different browser or on another computer, the games won't be there.

## How the code is organized
| File | What it does |
|---|---|
| `index.html` | The page itself, with its three screens (Home, Editor, Board) |
| `css/style.css` | All colors, sizes and layout. The three themes are at the top. |
| `js/i18n.js` | English and Arabic interface text, and the language switch |
| `js/storage.js` | Saving and loading games, scores and used tiles |
| `js/images.js` | Saving pictures (IndexedDB) and shrinking them when added |
| `js/sample-game.js` | The example game |
| `js/sounds.js` | Sound effects made in code (Web Audio API) |
| `js/home.js` | Home screen |
| `js/editor.js` | Game editor |
| `js/board.js` | Game board, question screen, timer, scoreboard |
| `js/app.js` | Starts the app, switches screens, shared popup helpers |

To add a new interface label, add it to **both** the `en` and `ar` lists in `js/i18n.js`.
