# Knowledge Islands

A free study planner for exams. Each subject is a floating 3D island that grows as you work through topics, tasks and flashcards.

![Four subject islands and the progress panel](docs/desktop.png)

## Features

- **Topics, tasks, flashcards, or all three.** Choose what each island is made of. Paste a whole syllabus and arrange topics in your own order.
- **Exam date.** Set one date, or a different one per subject. The material is spread over the days that are left, and missed days are spread out again.
- **Spaced repetition.** Cards come back after 1, 3, 7, 16 and 35 days.
- **Growing islands.** A finished topic adds 3 tiles, a task 1, a learned card 1, and a mastered card 1 more.
- **Anki.** Import a plain text or CSV file, and export back to Anki.
- **Cards with AI.** The app gives you a ready prompt for any AI chat, and you paste the answer back.
- **Progress.** Day streak, daily goal and a weekly chart.

## How to run it

1. Click the green **Code** button, then **Download ZIP**.
2. Unzip the file.
3. Open `index.html` in your browser.

There is nothing to install, and it works offline.

## Privacy

Your material and progress stay in your browser. The app sends nothing anywhere. Clearing your browser data deletes your progress, so use the **Make a backup** button.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | page skeleton |
| `style.css` | styles |
| `plan.js` | spreads material over the days before an exam |
| `app.js` | islands, topics, tasks, cards, Anki, backups |
| `test/` | tests for the plan, run with `node --test` |
| `vendor/` | Three.js and the Nunito font |

The starter topics and cards are near the top of `app.js`, in the `START` constant.

## Contributing

Found a bug or have an idea? Open an issue. Corrections to cards and new starter sets are especially welcome.

## Licence

Code: [MIT](LICENSE). You can use, change and share it.
Three.js: [MIT](vendor/three-LICENSE.txt). Nunito: [SIL Open Font License](vendor/fonts/Nunito-LICENSE.txt).

Built with the help of Claude.
