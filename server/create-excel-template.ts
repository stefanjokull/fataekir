import * as XLSX from 'xlsx';
import { storage } from './storage';

async function createExcelTemplate() {
  try {
    // Get existing users to create column headers
    const users = await storage.getAllUsers();
    console.log("Found users:", users.map(u => `${u.firstName} ${u.lastName}`));

    // Create template data structure
    const templateData = [
      {
        date: '2024-01-15',
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '9780743273565',
        pages: 180,
        location: 'Coffee Shop',
        summary: 'Discussion about the American Dream and symbolism',
        // Add rating columns for each user
        ...users.reduce((acc, user) => {
          acc[`${user.firstName}_rating`] = 4.5;
          return acc;
        }, {} as Record<string, number>),
        // Alternative: single rating column
        average_rating: 4.2
      },
      {
        date: '2024-02-20',
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '9780061120084',
        pages: 281,
        location: 'Library',
        summary: 'Deep discussion about justice and moral courage',
        // Add rating columns for each user
        ...users.reduce((acc, user) => {
          acc[`${user.firstName}_rating`] = '';
          return acc;
        }, {} as Record<string, number | string>),
        // Alternative: single rating column
        average_rating: ''
      }
    ];

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(templateData);

    // Add the worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Book Club Meetings');

    // Write to file
    const filename = 'book_club_import_template.xlsx';
    XLSX.writeFile(workbook, filename);

    console.log(`✓ Created Excel template: ${filename}`);
    console.log('\nTemplate includes:');
    console.log('- date: Meeting date (YYYY-MM-DD format)');
    console.log('- title: Book title');
    console.log('- author: Book author');
    console.log('- isbn: ISBN (optional)');
    console.log('- pages: Number of pages (optional)');
    console.log('- location: Meeting location');
    console.log('- summary: Meeting summary/notes');
    console.log('- Individual rating columns for each user (e.g., Stefan_rating, Björn_rating)');
    console.log('- OR use average_rating for general rating');
    console.log('\nRating format: Use decimal numbers (1.0 to 5.0)');
    console.log('Date format: YYYY-MM-DD (e.g., 2024-01-15)');
    
    return { filename, userCount: users.length };
  } catch (error) {
    console.error("Error creating Excel template:", error);
    throw error;
  }
}

// Run the template creation
createExcelTemplate()
  .then(result => {
    console.log("Template created successfully:", result);
    process.exit(0);
  })
  .catch(error => {
    console.error("Template creation failed:", error);
    process.exit(1);
  });