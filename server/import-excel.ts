import * as XLSX from 'xlsx';
import { storage } from './storage';
import { googleBooksService } from './services/googleBooks';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function importExcelData() {
  try {
    // Read the Excel file
    const filePath = '/home/runner/workspace/attached_assets/Copy of Bókaklúbburinn - listi yfir verk_1752748961707.xlsx';
    const fileBuffer = fs.readFileSync(filePath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    console.log("Parsed Excel data:", jsonData);
    console.log("Number of rows:", jsonData.length);

    if (jsonData.length > 0) {
      console.log("First row structure:", Object.keys(jsonData[0] as any));
    }

    let processedCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    // Get all users for rating assignment
    const users = await storage.getUsers();
    console.log("Available users:", users.map(u => ({ id: u.id, name: `${u.firstName} ${u.lastName}` })));

    // Process each row
    for (const [index, row] of jsonData.entries()) {
      try {
        const rowData = row as any;
        console.log(`\nProcessing row ${index + 1}:`, rowData);

        // Parse date - handle various formats
        let meetingDate: Date;
        const dateFields = ['date', 'Date', 'meeting_date', 'dagsetning', 'Dagsetning'];
        let dateValue = null;
        
        for (const field of dateFields) {
          if (rowData[field]) {
            dateValue = rowData[field];
            break;
          }
        }

        if (dateValue) {
          if (typeof dateValue === 'number') {
            // Excel serial date
            meetingDate = new Date((dateValue - 25569) * 86400 * 1000);
          } else if (typeof dateValue === 'string') {
            meetingDate = new Date(dateValue);
          } else {
            meetingDate = new Date(dateValue);
          }
        } else {
          throw new Error("Date field not found");
        }

        // Extract book info - check various possible column names
        const titleFields = ['title', 'Title', 'book_title', 'book', 'titill', 'Titill', 'nafn', 'Nafn'];
        const authorFields = ['author', 'Author', 'book_author', 'höfundur', 'Höfundur'];
        const isbnFields = ['isbn', 'ISBN'];
        const pageFields = ['pages', 'Pages', 'page_count', 'síður', 'Síður'];
        const locationFields = ['location', 'Location', 'venue', 'staður', 'Staður'];
        const summaryFields = ['summary', 'Summary', 'notes', 'athugasemdir', 'Athugasemdir'];

        const title = titleFields.reduce((acc, field) => acc || rowData[field], null);
        const author = authorFields.reduce((acc, field) => acc || rowData[field], null) || '';
        const isbn = isbnFields.reduce((acc, field) => acc || rowData[field], null) || '';
        const pages = pageFields.reduce((acc, field) => acc || rowData[field], null);
        const location = locationFields.reduce((acc, field) => acc || rowData[field], null) || 'Unknown';
        const summary = summaryFields.reduce((acc, field) => acc || rowData[field], null) || '';

        if (!title) {
          throw new Error("Book title is required");
        }

        console.log(`Found book: "${title}" by ${author}`);

        // Try to find book in Google Books API
        let bookData: any = null;
        try {
          const searchResults = await googleBooksService.searchBooks(title, author);
          if (searchResults.length > 0) {
            bookData = searchResults[0];
            console.log("Found in Google Books:", bookData.title);
          }
        } catch (error) {
          console.log(`Could not find book "${title}" in Google Books API`);
        }

        // Create book record
        const book = await storage.createBook({
          title,
          author,
          isbn: bookData?.isbn || isbn,
          pages: bookData?.pageCount || pages,
          imageUrl: bookData?.imageUrl || null,
          categories: bookData?.categories || []
        });

        console.log("Created book:", book.id);

        // Create meeting record
        const meeting = await storage.createMeeting({
          bookId: book.id,
          meetingDate,
          location,
          status: 'completed',
          summary
        });

        console.log("Created meeting:", meeting.id);

        // Process attendance and ratings
        const attendanceData = [];
        
        // Look for user ratings in the row
        for (const user of users) {
          const possibleRatingFields = [
            `${user.firstName?.toLowerCase()}_rating`,
            `${user.firstName?.toLowerCase()}`,
            user.firstName,
            user.firstName?.toLowerCase(),
            `${user.firstName} ${user.lastName}`,
            `${user.firstName?.toLowerCase()}_${user.lastName?.toLowerCase()}`,
            // Check for Icelandic names
            user.firstName?.toLowerCase().replace('ö', 'o').replace('ü', 'u').replace('á', 'a').replace('í', 'i').replace('ó', 'o').replace('ú', 'u').replace('ý', 'y').replace('þ', 'th').replace('ð', 'd').replace('æ', 'ae'),
          ];
          
          let rating = null;
          for (const field of possibleRatingFields) {
            if (field && rowData[field] && !isNaN(parseFloat(rowData[field]))) {
              rating = parseFloat(rowData[field]);
              break;
            }
          }
          
          if (rating) {
            attendanceData.push({
              meetingId: meeting.id,
              userId: user.id,
              attended: true,
              attendanceType: 'physical' as const,
              rating: rating,
              notes: ''
            });
            console.log(`Added rating for ${user.firstName}: ${rating}`);
          }
        }

        // If no specific user ratings found, look for general rating
        if (attendanceData.length === 0) {
          const generalRatingFields = ['rating', 'Rating', 'average_rating', 'einkunn', 'Einkunn'];
          let generalRating = null;
          
          for (const field of generalRatingFields) {
            if (rowData[field] && !isNaN(parseFloat(rowData[field]))) {
              generalRating = parseFloat(rowData[field]);
              break;
            }
          }
          
          if (generalRating) {
            // Create attendance for the admin user
            const adminUsers = users.filter(u => u.role === 'admin');
            if (adminUsers.length > 0) {
              attendanceData.push({
                meetingId: meeting.id,
                userId: adminUsers[0].id,
                attended: true,
                attendanceType: 'physical' as const,
                rating: generalRating,
                notes: 'Imported from Excel'
              });
              console.log(`Added general rating: ${generalRating}`);
            }
          }
        }

        // Save attendance data
        if (attendanceData.length > 0) {
          await storage.bulkUpsertAttendance(attendanceData);
          console.log(`Saved ${attendanceData.length} attendance records`);
        }

        processedCount++;
        console.log(`✓ Successfully processed: ${title} (${meetingDate.toDateString()})`);
      } catch (error) {
        errorCount++;
        const errorMsg = `Row ${index + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        errors.push(errorMsg);
        console.error(`✗ ${errorMsg}`);
      }
    }

    console.log("\n=== IMPORT SUMMARY ===");
    console.log(`Successfully processed: ${processedCount} meetings`);
    console.log(`Errors: ${errorCount}`);
    if (errors.length > 0) {
      console.log("Errors encountered:");
      errors.forEach(error => console.log(`- ${error}`));
    }

    return {
      message: "Excel import completed",
      processedCount,
      errorCount,
      errors: errors.length > 0 ? errors : undefined
    };
  } catch (error) {
    console.error("Error importing Excel file:", error);
    throw error;
  }
}

// Run the import
importExcelData()
  .then(result => {
    console.log("Import result:", result);
    process.exit(0);
  })
  .catch(error => {
    console.error("Import failed:", error);
    process.exit(1);
  });