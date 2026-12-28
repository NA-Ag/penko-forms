# Penko Forms

A form and quiz maker that works offline in your browser. Penko Forms is a free, open-source alternative to Google Forms and Microsoft Forms. You share a form as a file, people send their answers back as a file, and nothing passes through a server.

Open it at [forms.penkosoftware.org](https://forms.penkosoftware.org/).

## Features

- **Private by design**: no accounts, no tracking and no uploads. Your forms and answers stay on your computer.
- **Saved as you work**: your form is still there after a refresh, with a list of files and a Trash.
- **Works offline**: after your first visit, the website opens without internet. The whole app is also one HTML file you can keep and open from disk.
- **Sixteen question types**: short text, paragraph, single choice, multiple choice, dropdown, scale, grid, checkbox grid, number, date, time, email, rating, file, calculation and section.
- **Pictures** in any question, and an **Other** option for answers in people's own words.
- **25 templates**: teaching, quizzes, community, work and planning.
- **Conditions**: show a question only when earlier answers match, with up to eight rules joined by *all* or *any*. The Flow view shows how questions connect.
- **Pages**: split a long form into steps. Answers are checked before moving on.
- **Quizzes**: answer keys, points, allowed error for numbers, exact sets for multiple choice, review notes, a passing score and shuffled questions or options.
- **Calculations**: add totals from number fields with short `CALC` lines.
- **Two languages in one form**: write a form in English and Spanish, and each person picks theirs.
- **Encrypted replies**: optional. Only your project file can open them.
- **Private workspace**: keep your form and its replies encrypted with a password.
- **Results**: search and filter, averages, individual and summary reports, printing and CSV export with one column per question.
- **Question bank**: save questions and reuse them in other forms.
- **Appearance**: five colour themes, three headers, three typefaces, three layouts and dark mode.

## How to use it

### Make a form

1. Choose **Templates**, or **New** for an empty form.
2. Choose **Add question**. It goes below the selected one. Select a question to edit it in **Properties**, and drag the cards to change their order.
3. Choose **Preview** to try the form yourself.
4. Choose **Save**, then **Download project**. The `.pforms` file is your master copy, so keep it safe.

### Use questions you already have

Copy a list of questions from a document, select a card and press Ctrl + V. Each line becomes a question, and a line followed by a list becomes a choice:

```text
Which day suits you?
- Friday
- Saturday
Anything else?
```

### Collect answers

1. Choose **Share**, then **Download form**. Send that HTML file by email, chat or USB drive.
2. Each person opens it in a browser, answers and chooses **Download response**. They send you the `.preply` file.
3. Open your project, choose **Import** and select all the reply files at once. Duplicates are skipped. You can also drop the files onto the window.

Changing the questions creates a new version of the form, and replies to an older version no longer match. Once a project has replies, make a copy to edit the questions.

**File** questions put the attached file inside the reply, up to 7 MB for each reply. Large photos are made smaller. Open **Responses** to download them, and only open files from people you trust. A project holds up to 60 MB in total.

Each reply records the date and time it was made.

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

### Private workspace

1. Open **Library** and choose **Private workspace**, then **Start private workspace**.
2. Choose a password of at least 12 characters. Nobody can recover a lost one.
3. While you edit, an encrypted copy is saved in this browser every minute. The screen locks after five idle minutes, or when you choose **Private · Lock**.
4. Choose **Encrypted backup** to download a copy. Clearing the site's data removes the ones in the browser.

Starting it removes the form from **My files**. Copies you saved by hand stay as they are.

### Saved as you work

Your form is saved in this browser as you edit, and the bar at the bottom shows **Saved in this browser**. It opens again after you refresh or close the page. Dark mode, the language and other display choices are remembered too.

- **My files**, inside **Library**, lists your work. The ✕ button moves a file to **Trash**, where you can restore it or delete it for good.
- If you edit the same file in two tabs, the later edit becomes a separate copy, so neither one is lost.
- **Undo** and **Redo** still work after a refresh. The latest steps are stored with the file and deleted with it.
- This copy is not encrypted and includes answer keys and imported replies. For sensitive work, use a private workspace.
- A form with encrypted replies is not kept this way, because its project holds the key. Download the project or start a private workspace.
- On a shared computer, move your files to **Trash** and delete them there when you finish.
- Clearing the site's data removes these files, and some browsers do it after a long time without a visit. Download a copy of anything important.

### Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl/⌘ + Enter | Add a question |
| ↑ ↓ | Previous or next question |
| Alt + ↑ ↓ | Move the question |
| Ctrl/⌘ + D | Duplicate the question |
| Delete | Delete the question |
| Ctrl/⌘ + C, X, V | Copy, cut and paste questions. A pasted picture goes in the selected question |
| Ctrl/⌘ + Z, Ctrl/⌘ + Y | Undo, redo |
| Ctrl/⌘ + S, Ctrl/⌘ + O | Save, open |
| Ctrl/⌘ + P | Print the form |
| Ctrl/⌘ + / | This list |

## Files

| File | What it is | Safe to share? |
|---|---|---|
| `.pforms` | Your project, with answer keys, replies and any private key | No |
| `.html` | The form people fill in | Yes |
| `.preply` | One person's answers | Only with the form's author |
| `.pbank` | Saved questions with their answer keys | With people who may see the answers |
| `.pprivate` | Encrypted backup of a private workspace | Keep it for yourself |
| `.csv` | Results for a spreadsheet | No |

**Save in browser** keeps an extra copy in this browser that later edits do not change.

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

React 19 and TypeScript, built with Vite. Encryption uses the browser's own Web Crypto (RSA-OAEP, PBKDF2 and AES-GCM).

## Status

Penko Forms is in beta. Keep a copy of important files.

## Support

Found a bug or have an idea? Please open an issue on GitHub.

## License

Penko Forms is free software under the GNU General Public License v3.0. You can use, study, change and share it, as long as you share your changes under the same license. See [LICENSE.md](LICENSE.md).
