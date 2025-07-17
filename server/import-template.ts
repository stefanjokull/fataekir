import * as XLSX from 'xlsx';
import { storage } from './storage';
import { googleBooksService } from './services/googleBooks';
import fs from 'fs';

async function importFromTemplate(filename: string) {
  try {
    console.log(`Reading Excel file: ${filename}`);
    
    // Read the Excel file
    const fileBuffer = fs.readFileSync(filename);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    console.log("Parsed Excel data:");
    console.log("Number of rows:", jsonData.length);

    if (jsonData.length === 0) {
      console.log("No data found in Excel file");
      return { processedCount: 0, errorCount: 0 };
    }

    // Show column headers
    console.log("Available columns:", Object.keys(jsonData[0] as any));

    let processedCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    // Get all users for rating assignment
    const users = await storage.getAllUsers();
    console.log("Available users for ratings:", users.map(u => `${u.firstName} ${u.lastName}`));

    // Process each row
    for (const [index, row] of jsonData.entries()) {
      try {
        const rowData = row as any;
        
        // Skip empty rows
        if (!rowData.date || !rowData.title) {
          console.log(`Skipping row ${index + 1}: Missing date or title`);
          continue;
        }

        console.log(`\nProcessing row ${index + 1}: ${rowData.title}`);

        // Parse date
        let meetingDate: Date;
        if (typeof rowData.date === 'number') {
          // Excel serial date
          meetingDate = new Date((rowData.date - 25569) * 86400 * 1000);
        } else {
          meetingDate = new Date(rowData.date);
        }

        if (isNaN(meetingDate.getTime())) {
          throw new Error(`Invalid date: ${rowData.date}`);
        }

        // Extract book info
        const title = rowData.title;
        const author = rowData.author || '';
        const isbn = rowData.isbn || '';
        const pages = rowData.pages || null;
        const location = rowData.location || 'Unknown';
        const summary = rowData.summary || '';

        console.log(`Book details: "${title}" by ${author}`);

        // Try to find book in Google Books API
        let bookData: any = null;
        try {
          const searchResults = await googleBooksService.searchBooks(title, author);
          if (searchResults.length > 0) {
            bookData = searchResults[0];
            console.log("Enhanced with Google Books data");
          }
        } catch (error) {
          console.log("Could not enhance with Google Books data");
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

        console.log(`Created book with ID: ${book.id}`);

        // Create meeting record
        const meeting = await storage.createMeeting({
          bookId: book.id,
          meetingDate,
          location,
          status: 'completed',
          summary
        });

        console.log(`Created meeting with ID: ${meeting.id}`);

        // Process attendance and ratings
        const attendanceData = [];
        
        // Look for individual user ratings
        for (const user of users) {
          const ratingColumn = `${user.firstName}_rating`;
          const rating = rowData[ratingColumn];
          
          if (rating && !isNaN(parseFloat(rating))) {
            attendanceData.push({
              meetingId: meeting.id,
              userId: user.id,
              attended: true,
              attendanceType: 'physical' as const,
              rating: parseFloat(rating),
              notes: ''
            });
            console.log(`Added rating for ${user.firstName}: ${rating}`);
          }
        }

        // If no individual ratings, try general rating
        if (attendanceData.length === 0 && rowData.average_rating) {
          const generalRating = parseFloat(rowData.average_rating);
          if (!isNaN(generalRating)) {
            const adminUsers = users.filter(u => u.role === 'admin');
            if (adminUsers.length > 0) {
              attendanceData.push({
                meetingId: meeting.id,
                userId: adminUsers[0].id,
                attended: true,
                attendanceType: 'physical' as const,
                rating: generalRating,
                notes: 'Imported from template'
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
        console.log(`✓ Successfully processed: ${title}`);
        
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

// Check if filename was provided as argument
const filename = process.argv[2];
if (!filename) {
  console.error("Usage: npx tsx server/import-template.ts <filename>");
  console.error("Example: npx tsx server/import-template.ts book_club_import_template.xlsx");
  process.exit(1);
}

// Run the import
importFromTemplate(filename)
  .then(result => {
    console.log("Import completed successfully:", result);
    process.exit(0);
  })
  .catch(error => {
    console.error("Import failed:", error);
    process.exit(1);
  });