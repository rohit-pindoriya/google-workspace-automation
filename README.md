# Automated Rota Distribution System

## Overview
This project is a custom Google Apps Script workflow designed to automate the distribution of weekly staff schedules. It eliminates manual email drafting by automatically parsing schedule data and emailing individualized, formatted shift tables directly to staff members.

## How It Works
1. **Trigger:** A CSV file containing the weekly rota is dropped into a specific Google Drive "Source" folder.
2. **Execution:** The script reads the CSV data and cross-references staff names with a central Google Sheet (Master Email Directory).
3. **Distribution:** It generates a clean HTML email containing only that specific employee's shifts for the week.
4. **Cleanup:** Once all emails are successfully dispatched, the script automatically moves the original CSV file to a "Done" folder to prevent duplicate runs.

## Technologies Used
* **Google Apps Script (JavaScript)**
* **Google Drive Service:** For folder management and file parsing.
* **Google Sheets Service:** For dynamic email directory lookups.
* **MailApp Service:** For dispatching HTML-formatted emails.

## Configuration
To use this script in your own environment, update the `CONFIGURATION` block at the top of the script with your specific Google Workspace IDs:
* `SOURCE_FOLDER_ID` = The folder where new CSV rotas are uploaded.
* `DONE_FOLDER_ID` = The folder where processed rotas are archived.
* `MASTER_SHEET_ID` = The Google Sheet containing staff names (Column A) and email addresses (Column B).
