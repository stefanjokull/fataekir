import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, requireAdmin } from "./auth";
import { generateBookSocialImageHtml } from "./social-image-generator";
import puppeteer from 'puppeteer';
import { googleBooksService } from "./services/googleBooks";
import { insertBookSchema, insertMeetingSchema, insertAttendanceSchema, upsertUserSchema, books as booksTable, meetings as meetingsTable, attendance as attendanceTable, users } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, inArray } from "drizzle-orm";
import { z } from "zod";
import multer from "multer";
import * as XLSX from "xlsx";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // The custom auth routes are now handled in setupAuth()
  // No need for /api/auth/user since /api/user is handled in auth.ts

  // Debug endpoint to help diagnose login issues
  app.get('/api/debug/user/:email', async (req, res) => {
    try {
      const email = req.params.email;
      console.log("Debug: Looking for user with email:", email);
      
      const users = await storage.getAllUsers();
      const user = users.find(u => u.email === email);
      
      if (user) {
        res.json({
          found: true,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            createdAt: user.createdAt
          }
        });
      } else {
        res.json({
          found: false,
          message: "User not found in database",
          totalUsers: users.length
        });
      }
    } catch (error) {
      console.error("Error in debug endpoint:", error);
      res.status(500).json({ message: "Debug query failed" });
    }
  });

  // User management routes (admin only) - use the requireAdmin from auth.ts

  app.post('/api/users', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const userData = upsertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put('/api/users/:id', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userData = upsertUserSchema.parse(req.body);
      const user = await storage.updateUser(id, userData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Password reset endpoint for admins
  app.post('/api/users/:id/reset-password', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters long" });
      }
      
      const success = await storage.resetUserPassword(id, newPassword);
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({ message: "Password reset successfully", newPassword });
    } catch (error) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  app.delete('/api/users/:id', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteUser(id);
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // User routes
  app.get('/api/users', isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Get individual user
  app.get('/api/users/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User detailed statistics
  app.get('/api/users/:userId/stats', isAuthenticated, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const userStats = await storage.getUserStats(userId);
      res.json(userStats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  // Book routes
  app.get('/api/books', isAuthenticated, async (req, res) => {
    try {
      const books = await storage.getAllBooks();
      res.json(books);
    } catch (error) {
      console.error("Error fetching books:", error);
      res.status(500).json({ message: "Failed to fetch books" });
    }
  });

  app.get('/api/books/search', isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      const author = req.query.author as string;
      
      if (!query) {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }

      console.log("Book search request for query:", query, "author:", author);
      
      // First, search existing database for matches
      const existingBooks = await storage.searchBooks(query, author);
      console.log("Found", existingBooks.length, "existing books in database");

      // Then search Google Books API with enhanced search
      const searchResults = await googleBooksService.searchBooks(query, author);
      
      if (!searchResults.items || searchResults.items.length === 0) {
        console.log("No books found in Google Books API for query:", query);
        // Return existing books if Google Books has no results
        if (existingBooks.length > 0) {
          const mappedExisting = existingBooks.map(book => ({
            googleBooksId: book.googleBooksId || null,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            imageUrl: book.coverImageUrl,
            description: book.description,
            pageCount: book.pages,
            categories: book.categories,
            isExisting: true,
            existingBookId: book.id
          }));
          return res.json(mappedExisting);
        }
        return res.json([]);
      }

      const googleBooks = searchResults.items.map(item => ({
        googleBooksId: item.id,
        isExisting: false,
        ...googleBooksService.extractBookInfo(item.volumeInfo)
      }));

      // Combine results, prioritizing existing books
      const combinedResults = [...existingBooks.map(book => ({
        googleBooksId: book.googleBooksId || null,
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        imageUrl: book.coverImageUrl,
        description: book.description,
        pageCount: book.pages,
        categories: book.categories,
        isExisting: true,
        existingBookId: book.id
      })), ...googleBooks];

      console.log("Returning", combinedResults.length, "books total (", existingBooks.length, "existing +", googleBooks.length, "from Google Books )");
      res.json(combinedResults);
    } catch (error) {
      console.error("Error searching books:", error);
      res.status(500).json({ message: "Failed to search books" });
    }
  });

  app.post('/api/books', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const bookData = insertBookSchema.parse(req.body);
      const book = await storage.createBook(bookData);
      res.status(201).json(book);
    } catch (error) {
      console.error("Error creating book:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid book data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create book" });
    }
  });

  app.put('/api/books/:id', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const bookData = insertBookSchema.parse(req.body);
      const book = await storage.updateBook(parseInt(id), bookData);
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }
      res.json(book);
    } catch (error) {
      console.error("Error updating book:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid book data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update book" });
    }
  });

  app.delete('/api/books/:id', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteBook(parseInt(id));
      if (!success) {
        return res.status(404).json({ message: "Book not found" });
      }
      res.json({ message: "Book deleted successfully" });
    } catch (error) {
      console.error("Error deleting book:", error);
      res.status(500).json({ message: "Failed to delete book" });
    }
  });

  // Meeting routes
  app.get('/api/meetings', isAuthenticated, async (req, res) => {
    try {
      const meetings = await storage.getAllMeetings();
      res.json(meetings);
    } catch (error) {
      console.error("Error fetching meetings:", error);
      res.status(500).json({ message: "Failed to fetch meetings" });
    }
  });

  app.get('/api/meetings/upcoming', isAuthenticated, async (req, res) => {
    try {
      const meeting = await storage.getUpcomingMeeting();
      if (!meeting) {
        return res.json(null);
      }

      const book = await storage.getBookById(meeting.bookId!);
      res.json({ meeting, book });
    } catch (error) {
      console.error("Error fetching upcoming meeting:", error);
      res.status(500).json({ message: "Failed to fetch upcoming meeting" });
    }
  });

  app.get('/api/meetings/completed', isAuthenticated, async (req, res) => {
    try {
      const completedMeetings = await storage.getCompletedMeetings();
      res.json(completedMeetings);
    } catch (error) {
      console.error("Error fetching completed meetings:", error);
      res.status(500).json({ message: "Failed to fetch completed meetings" });
    }
  });

  app.get('/api/stats/dashboard', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get('/api/stats/advanced', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getAdvancedStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching advanced stats:", error);
      res.status(500).json({ message: "Failed to fetch advanced stats" });
    }
  });

  // Search and replace book endpoint
  app.post('/api/books/:id/search-replace', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const bookId = parseInt(req.params.id);
      const { searchQuery, authorQuery } = req.body;
      
      if (!searchQuery) {
        return res.status(400).json({ message: "Search query is required" });
      }

      console.log(`Book search-replace request for book ${bookId}, query: "${searchQuery}", author: "${authorQuery}"`);
      
      // First, search existing database for matches (excluding current book)
      const existingBooks = await storage.searchBooks(searchQuery, authorQuery);
      const filteredExistingBooks = existingBooks.filter(book => book.id !== bookId);
      console.log("Found", filteredExistingBooks.length, "existing books in database (excluding current)");

      // Then search Google Books API with enhanced search
      const searchResults = await googleBooksService.searchBooks(searchQuery, authorQuery);
      
      if (!searchResults.items || searchResults.items.length === 0) {
        console.log("No books found in Google Books API for query:", searchQuery);
        // Return existing books if Google Books has no results
        if (filteredExistingBooks.length > 0) {
          const mappedExisting = filteredExistingBooks.map(book => ({
            id: book.googleBooksId || `existing-${book.id}`,
            title: book.title,
            author: book.author,
            isbn: book.isbn,
            imageUrl: book.coverImageUrl,
            description: book.description,
            pageCount: book.pages,
            categories: book.categories,
            isExisting: true,
            existingBookId: book.id
          }));
          return res.json(mappedExisting);
        }
        return res.status(404).json({ message: "No books found" });
      }

      // Convert Google Books API results to our format
      const googleResults = searchResults.items.map(item => ({
        id: item.id,
        title: item.volumeInfo.title || "Unknown Title",
        author: item.volumeInfo.authors?.join(", ") || "Unknown Author",
        isbn: item.volumeInfo.industryIdentifiers?.find(id => id.type === "ISBN_13")?.identifier || 
              item.volumeInfo.industryIdentifiers?.find(id => id.type === "ISBN_10")?.identifier || 
              null,
        imageUrl: item.volumeInfo.imageLinks?.thumbnail ? 
                  item.volumeInfo.imageLinks.thumbnail.replace('http://', 'https://') : null,
        description: item.volumeInfo.description || null,
        pageCount: item.volumeInfo.pageCount || null,
        categories: item.volumeInfo.categories || null,
        isExisting: false
      }));

      // Combine results, prioritizing existing books
      const combinedResults = [
        ...filteredExistingBooks.map(book => ({
          id: book.googleBooksId || `existing-${book.id}`,
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          imageUrl: book.coverImageUrl,
          description: book.description,
          pageCount: book.pages,
          categories: book.categories,
          isExisting: true,
          existingBookId: book.id
        })),
        ...googleResults
      ];

      console.log("Returning", combinedResults.length, "books total (", filteredExistingBooks.length, "existing +", googleResults.length, "from Google Books)");
      res.json(combinedResults);
    } catch (error) {
      console.error("Error searching books:", error);
      res.status(500).json({ message: "Failed to search books" });
    }
  });

  // Replace book with selected Google Books result
  app.post('/api/books/:id/replace', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const bookId = parseInt(req.params.id);
      const { googleBooksData } = req.body;
      
      if (!googleBooksData) {
        return res.status(400).json({ message: "Google Books data is required" });
      }

      console.log("Updating book with Google Books data:", googleBooksData);
      console.log("Cover image URL:", googleBooksData.imageUrl);
      
      // Update the book with new data from Google Books
      const updatedBook = await storage.updateBook(bookId, {
        title: googleBooksData.title,
        author: googleBooksData.author,
        isbn: googleBooksData.isbn,
        pages: googleBooksData.pageCount,
        coverImageUrl: googleBooksData.imageUrl,
        categories: googleBooksData.categories,
        description: googleBooksData.description
      });

      if (!updatedBook) {
        return res.status(404).json({ message: "Book not found" });
      }

      res.json(updatedBook);
    } catch (error) {
      console.error("Error replacing book:", error);
      res.status(500).json({ message: "Failed to replace book" });
    }
  });

  // Update book pages for existing books
  app.post('/api/books/update-pages', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const books = await storage.getAllBooks();
      let updatedCount = 0;
      let errorCount = 0;
      
      console.log(`Starting to update page counts for ${books.length} books`);
      
      for (const book of books) {
        try {
          // Skip if book already has page count or no Google Books ID
          if (book.pages || !book.googleBooksId) {
            console.log(`Skipping book "${book.title}" - ${book.pages ? 'already has pages' : 'no Google Books ID'}`);
            continue;
          }
          
          console.log(`Fetching page count for "${book.title}" (ID: ${book.googleBooksId})`);
          const bookInfo = await googleBooksService.getBookById(book.googleBooksId);
          
          if (bookInfo && bookInfo.pageCount) {
            await storage.updateBook(book.id, { pages: bookInfo.pageCount });
            console.log(`Updated "${book.title}" with ${bookInfo.pageCount} pages`);
            updatedCount++;
          } else {
            console.log(`No page count found for "${book.title}"`);
          }
          
          // Add a small delay to be respectful to the API
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error updating pages for "${book.title}":`, error);
          errorCount++;
        }
      }
      
      console.log(`Page count update complete: ${updatedCount} books updated, ${errorCount} errors`);
      res.json({ 
        message: `Updated ${updatedCount} books with page counts`, 
        updatedCount,
        errorCount 
      });
    } catch (error) {
      console.error("Error updating book pages:", error);
      res.status(500).json({ message: "Failed to update book pages" });
    }
  });

  // Update book categories for existing books
  app.post('/api/books/update-categories', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      const books = await storage.getAllBooks();
      let updatedCount = 0;
      let errorCount = 0;
      
      console.log(`Starting to update categories for ${books.length} books`);
      
      for (const book of books) {
        try {
          // Skip if book already has categories or no Google Books ID
          if ((book.categories && book.categories.length > 0) || !book.googleBooksId) {
            console.log(`Skipping book "${book.title}" - ${book.categories ? 'already has categories' : 'no Google Books ID'}`);
            continue;
          }
          
          console.log(`Fetching categories for "${book.title}" (ID: ${book.googleBooksId})`);
          const bookInfo = await googleBooksService.getBookById(book.googleBooksId);
          
          if (bookInfo && bookInfo.categories && bookInfo.categories.length > 0) {
            await storage.updateBook(book.id, { categories: bookInfo.categories });
            console.log(`Updated "${book.title}" with categories: ${bookInfo.categories.join(', ')}`);
            updatedCount++;
          } else {
            console.log(`No categories found for "${book.title}"`);
          }
          
          // Add a small delay to be respectful to the API
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error updating categories for "${book.title}":`, error);
          errorCount++;
        }
      }

      console.log(`Categories update completed. Updated: ${updatedCount}, Errors: ${errorCount}`);
      res.json({ 
        message: `Updated ${updatedCount} books with categories`, 
        updatedCount,
        errorCount 
      });
    } catch (error) {
      console.error("Error updating book categories:", error);
      res.status(500).json({ message: "Failed to update book categories" });
    }
  });

  app.post('/api/meetings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      console.log("Creating meeting with data:", req.body);
      const meetingData = insertMeetingSchema.parse(req.body);
      console.log("Parsed meeting data:", meetingData);
      
      const meeting = await storage.createMeeting(meetingData);
      console.log("Created meeting:", meeting);
      
      res.status(201).json(meeting);
    } catch (error) {
      console.error("Error creating meeting:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid meeting data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create meeting" });
    }
  });

  app.put('/api/meetings/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const meetingId = parseInt(req.params.id);
      const meetingData = req.body;
      
      const meeting = await storage.updateMeeting(meetingId, meetingData);
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }

      res.json(meeting);
    } catch (error) {
      console.error("Error updating meeting:", error);
      res.status(500).json({ message: "Failed to update meeting" });
    }
  });

  // Attendance routes
  app.get('/api/meetings/:id/attendance', isAuthenticated, async (req, res) => {
    try {
      const meetingId = parseInt(req.params.id);
      const attendance = await storage.getAttendanceByMeeting(meetingId);
      res.json(attendance);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      res.status(500).json({ message: "Failed to fetch attendance" });
    }
  });

  app.post('/api/meetings/:id/attendance', isAuthenticated, async (req: any, res) => {
    try {
      const meetingId = parseInt(req.params.id);
      const attendanceList = req.body.attendance;

      if (!Array.isArray(attendanceList)) {
        return res.status(400).json({ message: "Attendance must be an array" });
      }

      const validatedAttendance = attendanceList.map(item => 
        insertAttendanceSchema.parse({ 
          ...item, 
          meetingId,
          userId: parseInt(item.userId) // Convert string to number
        })
      );

      await storage.bulkUpsertAttendance(validatedAttendance);
      res.json({ message: "Attendance saved successfully" });
    } catch (error) {
      console.error("Error saving attendance:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid attendance data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to save attendance" });
    }
  });

  // Complete meeting with details
  app.post('/api/meetings/:id/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const meetingId = parseInt(req.params.id);
      const { summary, attendance } = req.body;

      // Update meeting status to completed
      const meeting = await storage.updateMeeting(meetingId, {
        status: 'completed',
        summary,
      });

      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }

      // Save attendance data
      if (attendance && Array.isArray(attendance)) {
        const validatedAttendance = attendance.map(item => 
          insertAttendanceSchema.parse({ 
            ...item, 
            meetingId,
            userId: parseInt(item.userId) // Convert string to number
          })
        );
        await storage.bulkUpsertAttendance(validatedAttendance);
      }

      res.json({ message: "Meeting completed successfully" });
    } catch (error) {
      console.error("Error completing meeting:", error);
      res.status(500).json({ message: "Failed to complete meeting" });
    }
  });

  // New attendance route for book editing
  app.get('/api/attendance/:meetingId', isAuthenticated, async (req, res) => {
    try {
      const meetingId = parseInt(req.params.meetingId);
      const attendance = await storage.getAttendanceByMeeting(meetingId);
      res.json(attendance);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      res.status(500).json({ message: "Failed to fetch attendance" });
    }
  });

  // Get meeting attendance details (all users with attendance status)
  app.get('/api/meetings/:meetingId/attendance-details', isAuthenticated, async (req, res) => {
    try {
      const meetingId = parseInt(req.params.meetingId);
      const attendanceDetails = await storage.getMeetingAttendanceDetails(meetingId);
      res.json(attendanceDetails);
    } catch (error) {
      console.error("Error fetching meeting attendance details:", error);
      res.status(500).json({ message: "Failed to fetch meeting attendance details" });
    }
  });

  app.post('/api/attendance/bulk', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { meetingId, attendanceList } = req.body;
      
      if (!meetingId || !attendanceList) {
        return res.status(400).json({ message: "Meeting ID and attendance list are required" });
      }

      console.log('Bulk attendance update request:', { meetingId, attendanceList });
      
      await storage.bulkUpsertAttendance(
        attendanceList.map((attendance: any) => ({
          meetingId,
          userId: attendance.userId,
          attended: attendance.attended,
          attendanceType: attendance.attendanceType || 'physical',
          rating: attendance.rating,
          notes: attendance.notes
        }))
      );
      
      console.log('Bulk attendance update completed successfully');

      res.json({ message: "Attendance updated successfully" });
    } catch (error) {
      console.error("Error updating attendance:", error);
      res.status(500).json({ message: "Failed to update attendance" });
    }
  });

  // Excel import endpoint
  const upload = multer({ storage: multer.memoryStorage() });
  
  app.post('/api/import/excel', isAuthenticated, requireAdmin, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      console.log("Parsed Excel data:", jsonData);

      let processedCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      // Process each row
      for (const [index, row] of jsonData.entries()) {
        try {
          const rowData = row as any;
          console.log(`Processing row ${index + 1}:`, rowData);

          // Parse date - handle various formats
          let meetingDate: Date;
          if (rowData.date || rowData.Date || rowData.meeting_date) {
            const dateValue = rowData.date || rowData.Date || rowData.meeting_date;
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

          // Extract book info
          const title = rowData.title || rowData.Title || rowData.book_title || rowData.book;
          const author = rowData.author || rowData.Author || rowData.book_author || '';
          const isbn = rowData.isbn || rowData.ISBN || '';
          const pages = rowData.pages || rowData.Pages || rowData.page_count || null;
          const location = rowData.location || rowData.Location || rowData.venue || 'Unknown';
          const summary = rowData.summary || rowData.Summary || rowData.notes || '';

          if (!title) {
            throw new Error("Book title is required");
          }

          // Try to find book in Google Books API
          let bookData: any = null;
          try {
            const searchResults = await googleBooksService.searchBooks(title, author);
            if (searchResults.length > 0) {
              bookData = searchResults[0];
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
            coverImageUrl: bookData?.imageUrl || null,
            categories: bookData?.categories || []
          });

          // Create meeting record
          const meeting = await storage.createMeeting({
            bookId: book.id,
            meetingDate,
            location,
            status: 'completed',
            summary
          });

          // Process attendance and ratings
          const attendanceData = [];
          
          // Look for user ratings in the row
          const users = await storage.getAllUsers();
          for (const user of users) {
            const ratingField = `${user.firstName?.toLowerCase()}_rating` || 
                              `${user.firstName?.toLowerCase()}` ||
                              user.firstName?.toLowerCase();
            
            const rating = rowData[ratingField] || rowData[user.firstName] || rowData[user.firstName?.toLowerCase()];
            
            if (rating && !isNaN(parseFloat(rating))) {
              attendanceData.push({
                meetingId: meeting.id,
                userId: user.id,
                attended: true,
                attendanceType: 'physical' as const,
                rating: parseFloat(rating),
                notes: ''
              });
            }
          }

          // If no specific user ratings found, look for general rating
          if (attendanceData.length === 0) {
            const generalRating = rowData.rating || rowData.Rating || rowData.average_rating;
            if (generalRating && !isNaN(parseFloat(generalRating))) {
              // Create attendance for the admin user
              const adminUsers = users.filter(u => u.role === 'admin');
              if (adminUsers.length > 0) {
                attendanceData.push({
                  meetingId: meeting.id,
                  userId: adminUsers[0].id,
                  attended: true,
                  attendanceType: 'physical' as const,
                  rating: parseFloat(generalRating),
                  notes: 'Imported from Excel'
                });
              }
            }
          }

          // Save attendance data
          if (attendanceData.length > 0) {
            await storage.bulkUpsertAttendance(attendanceData);
          }

          processedCount++;
          console.log(`Successfully processed: ${title} (${meetingDate.toDateString()})`);
        } catch (error) {
          errorCount++;
          const errorMsg = `Row ${index + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          errors.push(errorMsg);
          console.error(errorMsg);
        }
      }

      res.json({
        message: "Excel import completed",
        processedCount,
        errorCount,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error("Error importing Excel file:", error);
      res.status(500).json({ message: "Failed to import Excel file" });
    }
  });

  // Download template endpoint
  app.get('/api/download/template', (req, res) => {
    try {
      const filePath = '/home/runner/workspace/book_club_import_template.xlsx';
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="book_club_import_template.xlsx"');
      res.sendFile(filePath);
    } catch (error) {
      console.error('Error serving template:', error);
      res.status(500).json({ message: 'Failed to serve template' });
    }
  });

  // Auto-populate missing Google Books data (admin only)
  app.post('/api/books/auto-populate-google-data', isAuthenticated, requireAdmin, async (req: any, res) => {
    try {
      console.log("Starting auto-population of Google Books data...");
      
      // Get books missing Google Books data (but preserve manually set covers)
      const booksNeedingData = await storage.getBooksWithoutGoogleData();
      // Filter out books that already have covers (manually set)
      const booksWithoutCovers = booksNeedingData.filter(book => !book.coverImageUrl || book.coverImageUrl.trim() === '');
      console.log(`Found ${booksNeedingData.length} books total, ${booksWithoutCovers.length} without covers`);
      
      let updatedCount = 0;
      let errorCount = 0;
      const errors: string[] = [];
      
      for (const book of booksWithoutCovers) {
        try {
          console.log(`Processing: ${book.title} by ${book.author}`);
          
          // Search Google Books API
          const searchResults = await googleBooksService.searchBooks(book.title, book.author, 5);
          
          if (searchResults.items && searchResults.items.length > 0) {
            // Find the best match using scoring algorithm
            let bestMatch = null;
            let bestScore = 0;
            
            for (const item of searchResults.items) {
              const score = googleBooksService.calculateMatchScore(book, item.volumeInfo);
              console.log(`  Candidate: "${item.volumeInfo.title}" by ${item.volumeInfo.authors?.join(', ') || 'Unknown'} - Score: ${score.toFixed(1)}`);
              
              if (score > bestScore) {
                bestScore = score;
                bestMatch = item;
              }
            }
            
            // Only proceed if we have a good enough match (at least 70% confidence)
            if (bestScore < 70) {
              console.log(`⚠️  Best match score (${bestScore.toFixed(1)}) below threshold (70) for "${book.title}" - skipping to prevent incorrect match`);
              errors.push(`Low confidence match for "${book.title}" (score: ${bestScore.toFixed(1)})`);
              continue;
            }
            
            // Extract the book info
            if (!bestMatch) {
              console.log(`No suitable match found for ${book.title}`);
              continue;
            }
            
            const bookInfo = googleBooksService.extractBookInfo(bestMatch.volumeInfo);
            console.log(`✅ GOOD MATCH (${bestScore.toFixed(1)}) for "${book.title}": "${bestMatch.volumeInfo.title}" by ${bestMatch.volumeInfo.authors?.join(', ')}`);
            console.log(`  📸 Cover: ${bookInfo.imageUrl ? 'Found' : 'None'} | 📖 Pages: ${bookInfo.pageCount || 'Unknown'} | 🏷️ Categories: ${bookInfo.categories?.length || 0}`);
            
            // Update the book with Google Books data
            await storage.updateBookWithGoogleData(book.id, {
              googleBooksId: bestMatch.id,
              coverImageUrl: bookInfo.imageUrl || book.coverImageUrl,
              description: bookInfo.description || book.description,
              pages: bookInfo.pageCount || book.pages,
              categories: bookInfo.categories || book.categories,
              isbn: bookInfo.isbn || book.isbn
            });
            
            updatedCount++;
            console.log(`✓ Updated: ${book.title} - found Google Books data`);
          } else {
            console.log(`✗ No results found for: ${book.title} by ${book.author}`);
            errors.push(`No Google Books results for: ${book.title} by ${book.author}`);
          }
        } catch (error) {
          errorCount++;
          const errorMsg = `Error processing ${book.title}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          errors.push(errorMsg);
          console.error(errorMsg);
        }
        
        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      res.json({
        message: "Auto-population completed",
        totalBooksProcessed: booksNeedingData.length,
        updatedCount,
        errorCount,
        errors: errors.length > 0 ? errors.slice(0, 10) : [] // Limit errors to avoid large responses
      });
    } catch (error) {
      console.error("Error in auto-populate:", error);
      res.status(500).json({ message: "Failed to auto-populate Google Books data" });
    }
  });

  // Book suggestions routes
  app.get('/api/book-suggestions', async (req, res) => {
    try {
      const suggestions = await storage.getAllBookSuggestions();
      res.json(suggestions);
    } catch (error) {
      console.error("Error fetching book suggestions:", error);
      res.status(500).json({ message: "Failed to fetch book suggestions" });
    }
  });

  app.post('/api/book-suggestions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const suggestionData = { ...req.body, suggestedBy: userId };
      
      const suggestion = await storage.createBookSuggestion(suggestionData);
      res.json(suggestion);
    } catch (error) {
      console.error("Error creating book suggestion:", error);
      res.status(500).json({ message: "Failed to create book suggestion" });
    }
  });

  app.post('/api/book-suggestions/:id/vote', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const suggestionId = parseInt(req.params.id);
      const { vote } = req.body; // 'up' or 'down'
      
      if (!['up', 'down'].includes(vote)) {
        return res.status(400).json({ message: "Vote must be 'up' or 'down'" });
      }
      
      const voteData = { suggestionId, userId, vote };
      const newVote = await storage.voteOnSuggestion(voteData);
      res.json(newVote);
    } catch (error) {
      console.error("Error voting on suggestion:", error);
      res.status(500).json({ message: "Failed to vote on suggestion" });
    }
  });

  app.delete('/api/book-suggestions/:id/vote', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const suggestionId = parseInt(req.params.id);
      
      const success = await storage.removeVote(suggestionId, userId);
      if (success) {
        res.json({ message: "Vote removed successfully" });
      } else {
        res.status(404).json({ message: "Vote not found" });
      }
    } catch (error) {
      console.error("Error removing vote:", error);
      res.status(500).json({ message: "Failed to remove vote" });
    }
  });

  app.post('/api/book-suggestions/:id/select', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can select books" });
      }
      
      const suggestionId = parseInt(req.params.id);
      const { meetingDate, location } = req.body;
      
      // Get the suggestion details
      const suggestions = await storage.getAllBookSuggestions();
      const suggestion = suggestions.find(s => s.id === suggestionId);
      
      if (!suggestion) {
        return res.status(404).json({ message: "Suggestion not found" });
      }
      
      // Create the book first
      const bookData = {
        title: suggestion.title,
        author: suggestion.author,
        isbn: suggestion.isbn,
        googleBooksId: suggestion.googleBooksId,
        coverImageUrl: suggestion.coverImageUrl,
        description: suggestion.description,
        pages: suggestion.pages,
        categories: suggestion.categories,
      };
      
      const book = await storage.createBook(bookData);
      
      // Create the meeting
      const meetingData = {
        bookId: book.id,
        meetingDate: new Date(meetingDate),
        location,
        status: 'upcoming' as const,
      };
      
      const meeting = await storage.createMeeting(meetingData);
      
      // Mark suggestion as selected
      await storage.updateBookSuggestionStatus(suggestionId, 'selected');
      
      res.json({ book, meeting });
    } catch (error) {
      console.error("Error selecting book suggestion:", error);
      res.status(500).json({ message: "Failed to select book suggestion" });
    }
  });

  app.delete('/api/book-suggestions/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      const suggestionId = parseInt(req.params.id);
      
      // Check if user is admin or the person who suggested the book
      const suggestions = await storage.getAllBookSuggestions();
      const suggestion = suggestions.find(s => s.id === suggestionId);
      
      if (!suggestion) {
        return res.status(404).json({ message: "Suggestion not found" });
      }
      
      if (user?.role !== 'admin' && suggestion.suggestedBy !== req.user.id.toString()) {
        return res.status(403).json({ message: "You can only delete your own suggestions" });
      }
      
      const success = await storage.deleteBookSuggestion(suggestionId);
      if (success) {
        res.json({ message: "Suggestion deleted successfully" });
      } else {
        res.status(404).json({ message: "Suggestion not found" });
      }
    } catch (error) {
      console.error("Error deleting book suggestion:", error);
      res.status(500).json({ message: "Failed to delete book suggestion" });
    }
  });

  // Social media image generation
  app.get("/api/books/:bookId/social-image", async (req, res) => {
    try {
      const bookId = parseInt(req.params.bookId);
      const [book] = await db
        .select()
        .from(booksTable)
        .where(eq(booksTable.id, bookId));
      
      if (!book) {
        return res.status(404).json({ message: "Book not found" });
      }

      // Get book statistics using direct database queries
      const completedMeetings = await db
        .select()
        .from(meetingsTable)
        .where(and(
          eq(meetingsTable.bookId, bookId),
          eq(meetingsTable.status, 'completed')
        ));
      
      let avgRating = 0;
      let totalRatings = 0;
      
      if (completedMeetings.length > 0) {
        const meetingIds = completedMeetings.map(m => m.id);
        
        const allRatings = await db
          .select({
            rating: attendanceTable.rating
          })
          .from(attendanceTable)
          .where(inArray(attendanceTable.meetingId, meetingIds))
          .then(records => records
            .map(r => r.rating)
            .filter(r => r !== null && r !== undefined)
          );
        
        if (allRatings.length > 0) {
          avgRating = allRatings.reduce((sum, rating) => sum + Number(rating), 0) / allRatings.length;
          totalRatings = allRatings.length;
        }
      }

      // Get meeting and attendees data
      const bookMeetings = await db
        .select({
          id: meetingsTable.id,
          meetingDate: meetingsTable.meetingDate,
          summary: meetingsTable.summary,
        })
        .from(meetingsTable)
        .where(eq(meetingsTable.bookId, book.id))
        .orderBy(desc(meetingsTable.meetingDate))
        .limit(1);

      const meeting = bookMeetings[0];
      let attendeesData: Array<{firstName: string, lastName: string, rating?: number, profileImageUrl?: string, attended: boolean, attendanceType?: string, notes?: string}> = [];
      
      if (meeting) {
        // Get all users who could attend (all active users)
        const allUsers = await db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            profileImageUrl: users.profileImageUrl,
          })
          .from(users);
        
        // Get actual attendance records for this meeting
        const attendanceRecords = await db
          .select({
            userId: attendanceTable.userId,
            attended: attendanceTable.attended,
            rating: attendanceTable.rating,
            attendanceType: attendanceTable.attendanceType,
            notes: attendanceTable.notes,
          })
          .from(attendanceTable)
          .where(eq(attendanceTable.meetingId, meeting.id));
        
        const attendanceMap = new Map();
        attendanceRecords.forEach(record => {
          attendanceMap.set(record.userId, {
            attended: record.attended,
            rating: record.rating,
            attendanceType: record.attendanceType,
            notes: record.notes
          });
        });
        
        attendeesData = allUsers.map(user => {
          const attendance = attendanceMap.get(user.id);
          return {
            firstName: user.firstName || 'Unknown',
            lastName: user.lastName || 'User',
            profileImageUrl: user.profileImageUrl || undefined,
            rating: attendance?.rating ? Number(attendance.rating) : undefined,
            attended: attendance?.attended || false,
            attendanceType: attendance?.attendanceType || 'physical',
            notes: attendance?.notes || undefined
          };
        });
      }

      console.log('Generating social image for book:', book.title);
      console.log('Meeting data:', meeting ? 'Found' : 'Not found');
      console.log('Meeting summary:', meeting?.summary ? `Has summary: ${meeting.summary.substring(0, 50)}...` : 'No summary');
      console.log('Attendees data length:', attendeesData.length);
      console.log('First few attendees:', attendeesData.slice(0, 3));
      
      const htmlContent = await generateBookSocialImageHtml({
        title: book.title,
        author: book.author,
        rating: avgRating,
        coverImageUrl: book.coverImageUrl || undefined,
        totalRatings: totalRatings || undefined,
        meetingDate: meeting?.meetingDate?.toISOString(),
        meetingSummary: meeting?.summary || undefined,
        attendees: attendeesData
      });

      // Check if format parameter requests HTML (for preview)
      const format = req.query.format as string;
      
      if (format === 'html') {
        console.log('Returning HTML preview, length:', htmlContent.length);
        // Return HTML preview
        res.set({
          'Content-Type': 'text/html'
        });
        res.send(htmlContent);
        return;
      }

      try {
        // Generate image using Puppeteer
        const browser = await puppeteer.launch({
          headless: true,
          args: [
            '--no-sandbox', 
            '--disable-setuid-sandbox', 
            '--disable-gpu', 
            '--disable-dev-shm-usage',
            '--disable-extensions',
            '--disable-plugins'
          ]
        });
        
        const page = await browser.newPage();
        await page.setViewport({ width: 600, height: 800 });
        await page.setContent(htmlContent);
        
        const imageBuffer = await page.screenshot({
          type: 'png',
          fullPage: true
        });
        
        await browser.close();
        
        res.set({
          'Content-Type': 'image/png',
          'Content-Length': imageBuffer.length,
          'Content-Disposition': `attachment; filename="${book.title.replace(/[^a-zA-Z0-9]/g, '_')}_social.png"`,
          'Cache-Control': 'public, max-age=3600'
        });
        
        res.send(imageBuffer);
      } catch (error) {
        console.error('Error generating social image:', error);
        // Return JSON error response for programmatic handling
        res.status(500).json({ 
          error: 'Image generation failed',
          message: 'Unable to generate social media image in this environment',
          htmlPreviewUrl: `/api/books/${bookId}/social-image?format=html`,
          htmlContent: htmlContent
        });
      }
    } catch (error) {
      console.error("Error generating social image:", error);
      res.status(500).json({ message: "Failed to generate social image" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time online status
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  // Track online users: Map<userId, Set<WebSocket>>
  const onlineUsers = new Map<number, Set<WebSocket>>();
  
  // Broadcast online user list to all connected clients
  function broadcastOnlineUsers() {
    const onlineUserIds = Array.from(onlineUsers.keys());
    const message = JSON.stringify({
      type: 'onlineUsers',
      userIds: onlineUserIds
    });
    
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
  
  wss.on('connection', (ws, req) => {
    let userId: number | null = null;
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'authenticate' && message.userId) {
          userId = message.userId;
          
          // Add user to online users
          if (!onlineUsers.has(userId)) {
            onlineUsers.set(userId, new Set());
          }
          onlineUsers.get(userId)!.add(ws);
          
          console.log(`User ${userId} connected via WebSocket`);
          broadcastOnlineUsers();
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });
    
    ws.on('close', () => {
      if (userId) {
        const userSockets = onlineUsers.get(userId);
        if (userSockets) {
          userSockets.delete(ws);
          if (userSockets.size === 0) {
            onlineUsers.delete(userId);
          }
        }
        
        console.log(`User ${userId} disconnected from WebSocket`);
        broadcastOnlineUsers();
      }
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  // API endpoint to get current online users
  app.get('/api/users/online', isAuthenticated, async (req, res) => {
    try {
      const onlineUserIds = Array.from(onlineUsers.keys());
      res.json({ userIds: onlineUserIds });
    } catch (error) {
      console.error("Error fetching online users:", error);
      res.status(500).json({ message: "Failed to fetch online users" });
    }
  });

  return httpServer;
}
