# Knowledge Islands

A free flashcard app with spaced repetition. Each subject is a floating 3D island that grows as you learn.

![Four subject islands and the progress panel](docs/desktop.png)

## Features

- **Spaced repetition.** Cards come back after 1, 3, 7, 16 and 35 days.
- **Growing islands.** A learned card adds a tile, and a mastered card adds another.
- **Task counter.** For subjects like maths: 1 finished task is 1 tile.
- **Anki.** Import a plain text or CSV file, and export back to Anki.
- **Cards with AI.** The app gives you a ready prompt for any AI chat, and you paste the answer back.
- **Progress.** Day streak, daily goal and a weekly chart.

## How to run it

1. Click the green **Code** button, then **Download ZIP**.
2. Unzip the file.
3. Open `index.html` in your browser.

There is nothing to install, and it works offline.

## Privacy

Cards and progress stay in your browser. The app sends nothing anywhere. Clearing your browser data deletes your progress, so use the **Make a backup** button.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | page skeleton |
| `style.css` | styles |
| `app.js` | cards, reviews, 3D islands, Anki, backups |
| `vendor/` | Three.js and the Nunito font |

The starter cards are near the top of `app.js`, in the `START` constant.

## Contributing

Found a bug or have an idea? Open an issue. Corrections to cards and new starter sets are especially welcome.

## Licence

Code: [MIT](LICENSE). You can use, change and share it.
Three.js: [MIT](vendor/three-LICENSE.txt). Nunito: [SIL Open Font License](vendor/fonts/Nunito-LICENSE.txt).

Built with the help of Claude.
