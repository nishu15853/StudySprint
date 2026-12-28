# StudySprint
Track revision by topic and subject. The progress ring counts completed topics across all filters. Three removable examples appear on first use.

## Run
Extract the ZIP and open index.html in a modern browser. No installation, API keys or accounts required. For consistent browser storage during development, open a terminal in this folder and run:

    python -m http.server 8000 --bind 127.0.0.1

On Windows use py instead of python if necessary. Visit http://127.0.0.1:8000 and stop with Ctrl+C. Use the same address each time. File URLs and localhost have separate storage and some browsers restrict storage on file URLs. Clearing site data removes your list.

## Code tour
index.html provides the form and filters. style.css controls layout. app.js holds an array of title, course and done values. save writes the array to localStorage and calls render to rebuild the list and progress indicator.

## Smoke test
In a fresh browser profile check 1/3 completed. Add a topic and expect 25%. Check it and expect 50%. Reload and check Completed shows two entries. Delete the new entry and verify 33%. Whitespace-only topics should be rejected.

## Maintainers
Review the proposed MIT license before publishing. Copy each section of ISSUES.md into a separate GitHub issue and adapt labels to event rules. Confirm eligibility with the organizers. No event affiliation is implied.
