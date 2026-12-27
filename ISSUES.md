# Starter issues
## Add a live topic character counter
Easy • good first issue

Show remaining characters alongside Topic. Start at 90, update on paste and typing, reach zero at the limit and reset after submission.
## Improve the empty list
Easy • good first issue

When all topics are deleted, show an Add your first topic button that focuses Topic. Keep filtered empty messages distinct. Verify keyboard operation.
## Search topics and subjects
Medium • frontend

Match trimmed text case-insensitively in either field. Combine with the active filter. Clearing search restores filtered results. Keep overall progress unchanged.
## Edit a topic in place
Medium • frontend

Allow editing both fields. Reject blank values. Cancel preserves original values. Save retains completion status and survives reload. Test from Completed.
## Add revision deadlines
Hard • dates

Support optional local calendar dates, show overdue badges only on unfinished past dates and allow sorting by due date with undated entries last. Preserve older lists. Test yesterday, today and tomorrow.
## Back up and restore a study list
Hard • data

Export a versioned JSON file. Validate all records and field types before import. Preview the count and require confirmation before replacement. Cancelled or malformed imports must leave the list unchanged. Test a round trip and invalid input.
