/**
 * Automated Rota Distribution System
 * Parses weekly CSV schedules from Google Drive, cross-references a master directory,
 * and emails individualized HTML shift tables to staff members.
 */

// --- CONFIGURATION ---
// Replace these placeholders with your actual Google Workspace IDs before deployment
const SOURCE_FOLDER_ID = "[INSERT_SOURCE_FOLDER_ID_HERE]"; 
const DONE_FOLDER_ID = "[INSERT_DONE_FOLDER_ID_HERE]";
const MASTER_SHEET_ID = "[INSERT_MASTER_SHEET_ID_HERE]"; 
// ---------------------

function processNewWeeklyRotas() {
  const sourceFolder = DriveApp.getFolderById(SOURCE_FOLDER_ID);
  const doneFolder = DriveApp.getFolderById(DONE_FOLDER_ID);
  const files = sourceFolder.getFiles();

  // Load the Master Email List into memory for efficient lookups
  const emailDirectory = getEmailDirectory();

  while (files.hasNext()) {
    const file = files.next();
    
    // Only process CSV files
    if (file.getMimeType() === MimeType.CSV) {
      const csvData = file.getBlob().getDataAsString();
      const data = Utilities.parseCsv(csvData);
      
      // Dispatch emails and log the total count sent
      let emailsSentCount = sendEmailsFromData(data, file.getName(), emailDirectory);
      console.log(`Processed ${file.getName()}: Sent ${emailsSentCount} emails.`);
      
      // Archive the processed file to prevent duplicate runs
      file.moveTo(doneFolder);
    }
  }
}

// Function to read the Master Sheet and map names to email addresses
function getEmailDirectory() {
  const sheet = SpreadsheetApp.openById(MASTER_SHEET_ID).getSheets()[0];
  const data = sheet.getDataRange().getValues();
  const directory = {};
  
  // Start at row 2 (index 1) to skip the headers
  for (let i = 1; i < data.length; i++) {
    const name = data[i][0].toString().trim().toUpperCase();
    const email = data[i][1].toString().trim();
    if (name && email) {
      directory[name] = email;
    }
  }
  return directory;
}

// Function to parse shift data, generate HTML tables, and dispatch emails
function sendEmailsFromData(data, fileName, emailDirectory) {
  if (data.length < 2) return 0; 

  const datesRow = data[0];
  const daysRow = data[1];
  let emailsSent = 0;

  for (let i = 2; i < data.length; i++) {
    const row = data[i];
    const staffNameOriginal = row[0];

    // Skip empty rows or header labels
    if (!staffNameOriginal || staffNameOriginal.toString().trim() === "" || staffNameOriginal === "STAFF") continue;
    
    // Convert name to uppercase to match the directory safely
    const staffName = staffNameOriginal.toString().trim().toUpperCase();
    
    // Look up the correct email address from the Master List
    const targetEmail = emailDirectory[staffName];

    // If the staff member is NOT in the master list, skip them
    if (!targetEmail) {
      console.log(`Skipped ${staffName}: No email found in Master List.`);
      continue; 
    }

    let hasShifts = false;

    // Build the personalized HTML email payload
    let htmlMessage = `
      <div style="font-family: Arial, sans-serif; color: #333;">
        <p>Hello <strong>${staffNameOriginal}</strong>,</p>
        <p>Here is your upcoming shift schedule. Please review your assigned days below:</p>
        
        <table style="border-collapse: collapse; width: 100%; max-width: 300px; margin-top: 15px; text-align: left;">
          <thead>
            <tr style="background-color: #f2f2f2;">
              <th style="border: 1px solid #ddd; padding: 8px;">Date</th>
              <th style="border: 1px solid #ddd; padding: 8px;">Shift</th>
            </tr>
          </thead>
          <tbody>
    `;

    // Iterate through the week to find assigned shifts
    for (let j = 1; j < row.length; j++) {
      const date = datesRow[j];
      const day = daysRow[j] ? daysRow[j] : "";
      const shift = row[j];

      // Only add rows to the table if a specific shift is assigned
      if (shift && shift.toString().trim() !== "" && shift.toString().trim() !== "-") {
        htmlMessage += `
            <tr>
              <td style="border: 1px solid #ddd; padding: 8px;">${day} ${date}</td>
              <td style="border: 1px solid #ddd; padding: 8px;"><strong>${shift}</strong></td>
            </tr>
        `;
        hasShifts = true;
      }
    }

    htmlMessage += `
          </tbody>
        </table>
        <p style="margin-top: 20px;">Best regards,<br>Management</p>
      </div>
    `;

    // Only dispatch the email if at least one shift was assigned
    if (hasShifts) {
      MailApp.sendEmail({
        to: targetEmail,
        subject: `Your Rota Schedule: ${staffNameOriginal}`,
        htmlBody: htmlMessage 
      });
      emailsSent++;
    }
  }
  return emailsSent;
}
