# Penko Forms

A form and quiz maker that works offline in your browser. Penko Forms is a free, open-source alternative to Google Forms and Microsoft Forms. You share a form as a file, people send their answers back as a file, and nothing passes through a server.

Open it at [forms.penkosoftware.org](https://forms.penkosoftware.org/).

## Features

- **Private by design**: no accounts, no tracking and no uploads. Your forms and answers stay on your computer.
- **Works offline**: the whole app is one HTML file you can keep and open from disk.
- **Ten question types**: short text, paragraph, single choice, multiple choice, number, date, email, rating, calculation and section.
- **25 templates**: teaching, quizzes, community, work and planning.
- **Conditions**: show a question only when earlier answers match, with up to eight rules joined by *all* or *any*. The Flow view shows how questions connect.
- **Pages**: split a long form into steps. Answers are checked before moving on.
- **Quizzes**: answer keys, points, allowed error for numbers, exact sets for multiple choice, review notes, a passing score and shuffled questions or options.
- **Calculations**: add totals from number fields with short `CALC` lines.
- **Two languages in one form**: write a form in English and Spanish, and each person picks theirs.
- **Encrypted replies**: optional. Only your project file can open them.
- **Results**: search and filter, averages, individual and summary reports, printing and CSV export.
- **Question bank**: save questions and reuse them in other forms.
- **Appearance**: five colour themes, three headers, three typefaces, three layouts and dark mode.

## How to use it

### Make a form

1. Choose **Templates**, or **New** for an empty form.
2. Select a question to edit it in **Properties**. Drag the cards to change their order.
3. Choose **Preview** to try the form yourself.
4. Choose **Save**, then **Download project**. The `.pforms` file is your master copy, so keep it safe.

### Collect answers

1. Choose **Share**, then **Download form**. Send that HTML file by email, chat or USB drive.
2. Each person opens it in a browser, answers and chooses **Download response**. They send you the `.preply` file.
3. Open your project, choose **Import** and select all the reply files at once. Duplicates are skipped.

Changing the questions creates a new version of the form, and replies to an older version no longer match. Once a project has replies, make a copy to edit the questions.

### Mark a quiz

Set a **Correct answer** and **Points** for each question, then choose **Assessment** to set the passing score. Answer keys and review notes are never included in the form you send.

### Add a calculation

Choose **CALC** and write one line per result, using the names of your number fields:

```text
CALC "Amount" = "Quantity" * "Unit cost"
```

You can add, subtract, multiply and divide.

### Protect the replies

In **Share**, choose **Enable encrypted replies** before sending the form, then **Download author project**. That project holds the only key. If you lose it, the replies cannot be opened.

## Files

| File | What it is | Safe to share? |
|---|---|---|
| `.pforms` | Your project, with answer keys, replies and any private key | No |
| `.html` | The form people fill in | Yes |
| `.preply` | One person's answers | Only with the form's author |
| `.pbank` | Saved questions with their answer keys | With people who may see the answers |
| `.csv` | Results for a spreadsheet | No |

**Save in browser** keeps a copy in this browser only. Clearing the site's data removes it, so download a project as well.

## Works with other Penko apps

- **Penko Calc** opens the exported CSV.
- **Penko Writer** imports a printable worksheet or a report.
- **Penko Thought** opens worksheets and reports as notes.

## Run it on your computer

**You need:** Node.js 22

```bash
npm install
npm run dev        # http://localhost:3110/
```

## Build

```bash
npm run build      # output in dist/
```

`dist/Penko-Forms.html` is the complete app in one file. Open it directly in Firefox or Chromium.

## Tests

```bash
npm run typecheck
npm test
```

## Technology

React 19 and TypeScript, built with Vite. Encryption uses the browser's own Web Crypto (RSA-OAEP and AES-GCM).

## Status

Penko Forms is in beta. Keep a copy of important files.

## Support

Found a bug or have an idea? Please open an issue on GitHub.

## License

Penko Forms is free software under the GNU General Public License v3.0. You can use, study, change and share it, as long as you share your changes under the same license. See [LICENSE.md](LICENSE.md).
