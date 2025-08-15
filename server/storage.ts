import {
  users,
  books,
  meetings,
  attendance,
  bookSuggestions,
  bookVotes,
  type User,
  type InsertUser,
  type UpsertUser,
  type Book,
  type InsertBook,
  type Meeting,
  type InsertMeeting,
  type Attendance,
  type InsertAttendance,
  type BookSuggestion,
  type InsertBookSuggestion,
  type BookVote,
  type InsertBookVote,
} from "@shared/schema";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { db } from "./db";
import { eq, desc, asc, and, sql, or, ilike } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // Session store for authentication
  sessionStore: session.Store;
  
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  resetUserPassword(id: number, newPassword: string): Promise<boolean>;
  
  // Book operations
  getAllBooks(): Promise<Book[]>;
  getBookById(id: number): Promise<Book | undefined>;
  createBook(book: InsertBook): Promise<Book>;
  updateBook(id: number, book: Partial<InsertBook>): Promise<Book | undefined>;
  deleteBook(id: number): Promise<boolean>;
  getBooksWithoutGoogleData(): Promise<Book[]>;
  updateBookWithGoogleData(id: number, data: Partial<Book>): Promise<Book | undefined>;
  searchBooks(query: string, author?: string): Promise<Book[]>;
  
  // Meeting operations
  getAllMeetings(): Promise<Meeting[]>;
  getMeetingById(id: number): Promise<Meeting | undefined>;
  createMeeting(meeting: InsertMeeting): Promise<Meeting>;
  updateMeeting(id: number, meeting: Partial<InsertMeeting>): Promise<Meeting | undefined>;
  getUpcomingMeeting(): Promise<Meeting | undefined>;
  getCompletedMeetings(): Promise<any[]>;
  getMeetingAttendanceDetails(meetingId: number): Promise<any[]>;
  
  // Attendance operations
  getAttendanceByMeeting(meetingId: number): Promise<Attendance[]>;
  createAttendance(attendance: InsertAttendance): Promise<Attendance>;
  updateAttendance(id: number, attendance: Partial<InsertAttendance>): Promise<Attendance | undefined>;
  bulkUpsertAttendance(attendanceList: InsertAttendance[]): Promise<void>;
  
  // Statistics operations
  getDashboardStats(): Promise<any>;
  getAdvancedStats(): Promise<any>;
  getUserStats(userId: number): Promise<any>;
  
  // Book suggestions operations
  getAllBookSuggestions(): Promise<any[]>;
  createBookSuggestion(suggestion: InsertBookSuggestion): Promise<BookSuggestion>;
  updateBookSuggestionStatus(id: number, status: string): Promise<BookSuggestion | undefined>;
  deleteBookSuggestion(id: number): Promise<boolean>;
  
  // Book votes operations
  voteOnSuggestion(vote: InsertBookVote): Promise<BookVote>;
  removeVote(suggestionId: number, userId: number): Promise<boolean>;
  getUserVoteForSuggestion(suggestionId: number, userId: number): Promise<BookVote | undefined>;
}

export class DatabaseStorage implements IStorage {
  public sessionStore: session.Store;

  constructor() {
    const PostgresSessionStore = connectPg(session);
    this.sessionStore = new PostgresSessionStore({ 
      conString: process.env.DATABASE_URL,
      createTableIfMissing: true 
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      console.log("DatabaseStorage: Upserting user data:", userData);
      
      // Validate user data structure
      if (!userData.id) {
        throw new Error("User ID is required for upsert operation");
      }
      
      const [user] = await db
        .insert(users)
        .values(userData)
        .onConflictDoUpdate({
          target: users.id,
          set: {
            ...userData,
            updatedAt: new Date(),
          },
        })
        .returning();
        
      console.log("DatabaseStorage: Successfully upserted user:", user);
      return user;
    } catch (error) {
      console.error("DatabaseStorage: Error in upsertUser:", error);
      console.error("DatabaseStorage: User data that caused error:", userData);
      throw error;
    }
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.firstName, users.lastName);
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User | undefined> {
    // Filter out all timestamp and auto-generated fields
    const { createdAt, updatedAt, id: userId, ...cleanUserData } = userData as any;
    
    const [user] = await db
      .update(users)
      .set(cleanUserData)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: number): Promise<boolean> {
    const result = await db
      .delete(users)
      .where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async resetUserPassword(id: number, newPassword: string): Promise<boolean> {
    try {
      // Import the password hashing function from auth
      const { hashPassword } = await import('./auth');
      const hashedPassword = await hashPassword(newPassword);
      
      const result = await db
        .update(users)
        .set({ password: hashedPassword })
        .where(eq(users.id, id));
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error("Error resetting password:", error);
      return false;
    }
  }

  // Book operations
  async getAllBooks(): Promise<Book[]> {
    return await db.select().from(books).orderBy(desc(books.createdAt));
  }

  async getBookById(id: number): Promise<Book | undefined> {
    const [book] = await db.select().from(books).where(eq(books.id, id));
    return book;
  }

  async createBook(book: InsertBook): Promise<Book> {
    const [newBook] = await db.insert(books).values(book).returning();
    return newBook;
  }

  async updateBook(id: number, book: Partial<InsertBook>): Promise<Book | undefined> {
    const [updatedBook] = await db
      .update(books)
      .set({ ...book, updatedAt: new Date() })
      .where(eq(books.id, id))
      .returning();
    return updatedBook;
  }

  async deleteBook(id: number): Promise<boolean> {
    try {
      console.log(`Attempting to delete book with ID: ${id}`);
      
      // First, find all meetings associated with this book
      const bookMeetings = await db
        .select()
        .from(meetings)
        .where(eq(meetings.bookId, id));
      
      console.log(`Found ${bookMeetings.length} meetings to delete`);
      
      // For each meeting, delete all attendance records
      for (const meeting of bookMeetings) {
        const attendanceCount = await db
          .delete(attendance)
          .where(eq(attendance.meetingId, meeting.id));
        console.log(`Deleted ${attendanceCount.rowCount ?? 0} attendance records for meeting ${meeting.id}`);
      }
      
      // Delete all meetings associated with this book
      const meetingCount = await db
        .delete(meetings)
        .where(eq(meetings.bookId, id));
      console.log(`Deleted ${meetingCount.rowCount ?? 0} meetings`);
      
      // Finally, delete the book itself
      const result = await db.delete(books).where(eq(books.id, id));
      console.log(`Deleted book result: ${result.rowCount ?? 0} rows affected`);
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error in deleteBook:', error);
      throw error;
    }
  }

  async getBooksWithoutGoogleData(): Promise<Book[]> {
    return await db
      .select()
      .from(books)
      .where(sql`${books.googleBooksId} IS NULL OR ${books.coverImageUrl} IS NULL`)
      .orderBy(asc(books.title));
  }

  async updateBookWithGoogleData(id: number, data: Partial<Book>): Promise<Book | undefined> {
    const [updatedBook] = await db
      .update(books)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(books.id, id))
      .returning();
    return updatedBook;
  }

  async searchBooks(query: string, author?: string): Promise<Book[]> {
    const queryLower = query.toLowerCase();
    const authorLower = author?.toLowerCase();
    
    let whereConditions = [
      or(
        ilike(books.title, `%${queryLower}%`),
        ilike(books.author, `%${queryLower}%`)
      )
    ];
    
    if (authorLower) {
      whereConditions.push(ilike(books.author, `%${authorLower}%`));
    }
    
    const matchingBooks = await db
      .select()
      .from(books)
      .where(and(...whereConditions))
      .limit(10);
    
    return matchingBooks;
  }

  // Meeting operations
  async getAllMeetings(): Promise<Meeting[]> {
    return await db.select().from(meetings).orderBy(desc(meetings.meetingDate));
  }

  async getMeetingById(id: number): Promise<Meeting | undefined> {
    const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
    return meeting;
  }

  async createMeeting(meeting: InsertMeeting): Promise<Meeting> {
    console.log("DatabaseStorage.createMeeting called with:", meeting);
    const [newMeeting] = await db.insert(meetings).values(meeting).returning();
    console.log("DatabaseStorage.createMeeting result:", newMeeting);
    return newMeeting;
  }

  async updateMeeting(id: number, meeting: Partial<InsertMeeting>): Promise<Meeting | undefined> {
    // Convert meetingDate to Date object if it's a string
    const processedMeeting = {
      ...meeting,
      updatedAt: new Date(),
      ...(meeting.meetingDate && typeof meeting.meetingDate === 'string' ? {
        meetingDate: new Date(meeting.meetingDate)
      } : {})
    };
    
    const [updatedMeeting] = await db
      .update(meetings)
      .set(processedMeeting)
      .where(eq(meetings.id, id))
      .returning();
    return updatedMeeting;
  }

  async getUpcomingMeeting(): Promise<Meeting | undefined> {
    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.status, "upcoming"))
      .orderBy(asc(meetings.meetingDate))
      .limit(1);
    return meeting;
  }

  async getCompletedMeetings(): Promise<any[]> {
    const result = await db
      .select({
        meeting: meetings,
        book: books,
        avgRating: sql<number>`COALESCE(AVG(CASE WHEN ${attendance.attended} = true THEN ${attendance.rating} END), 0)`,
        attendeeCount: sql<number>`COUNT(CASE WHEN ${attendance.attended} = true THEN 1 END)`,
        attendees: sql<any[]>`ARRAY_AGG(
          CASE WHEN ${attendance.attended} = true 
          THEN jsonb_build_object(
            'id', ${users.id},
            'firstName', ${users.firstName},
            'lastName', ${users.lastName},
            'profileImageUrl', ${users.profileImageUrl},
            'rating', ${attendance.rating},
            'attendanceType', ${attendance.attendanceType}
          )
          END
        ) FILTER (WHERE ${attendance.attended} = true)`,
        attendance: sql<any[]>`ARRAY_AGG(
          CASE WHEN ${users.id} IS NOT NULL 
          THEN jsonb_build_object(
            'userId', ${users.id},
            'firstName', ${users.firstName},
            'lastName', ${users.lastName},
            'profileImageUrl', ${users.profileImageUrl},
            'attended', ${attendance.attended},
            'rating', ${attendance.rating},
            'attendanceType', ${attendance.attendanceType},
            'notes', ${attendance.notes}
          )
          END
        ) FILTER (WHERE ${users.id} IS NOT NULL)`,
      })
      .from(meetings)
      .innerJoin(books, eq(meetings.bookId, books.id))
      .leftJoin(attendance, eq(meetings.id, attendance.meetingId))
      .leftJoin(users, eq(attendance.userId, users.id))
      .where(eq(meetings.status, "completed"))
      .groupBy(meetings.id, books.id)
      .orderBy(desc(meetings.meetingDate));

    return result;
  }

  // Get all users with their attendance status for a specific meeting
  async getMeetingAttendanceDetails(meetingId: number): Promise<any[]> {
    const result = await db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        attended: sql<boolean>`COALESCE(${attendance.attended}, false)`,
        rating: attendance.rating,
        attendanceType: attendance.attendanceType,
        notes: attendance.notes,
      })
      .from(users)
      .leftJoin(attendance, sql`${attendance.userId} = ${users.id} AND ${attendance.meetingId} = ${meetingId}`)
      .orderBy(sql`COALESCE(${attendance.attended}, false) DESC, ${users.firstName}`);

    return result;
  }

  // Dashboard statistics
  async getDashboardStats(): Promise<any> {
    try {
      // Get completed meetings with book info
      const completedMeetings = await db
        .select({
          meetingId: meetings.id,
          bookTitle: books.title,
          meetingDate: meetings.meetingDate,
          avgRating: sql<number>`COALESCE(AVG(CASE WHEN ${attendance.attended} = true THEN ${attendance.rating} END), 0)`,
          attendeeCount: sql<number>`COUNT(CASE WHEN ${attendance.attended} = true THEN 1 END)`,
        })
        .from(meetings)
        .innerJoin(books, eq(meetings.bookId, books.id))
        .leftJoin(attendance, eq(meetings.id, attendance.meetingId))
        .where(eq(meetings.status, "completed"))
        .groupBy(meetings.id, books.id, books.title, meetings.meetingDate)
        .orderBy(desc(meetings.meetingDate));

      // Get most active reader
      const mostActiveReader = await db
        .select({
          userId: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          meetingCount: sql<number>`COUNT(CASE WHEN ${attendance.attended} = true THEN 1 END)`,
        })
        .from(users)
        .leftJoin(attendance, eq(users.id, attendance.userId))
        .leftJoin(meetings, and(eq(attendance.meetingId, meetings.id), eq(meetings.status, "completed")))
        .where(eq(attendance.attended, true))
        .groupBy(users.id, users.firstName, users.lastName)
        .orderBy(sql`COUNT(CASE WHEN ${attendance.attended} = true THEN 1 END) DESC`)
        .limit(1);

      // Get average pages across all completed books
      const completedBooks = await db
        .select({
          pages: books.pages,
        })
        .from(books)
        .innerJoin(meetings, eq(books.id, meetings.bookId))
        .where(eq(meetings.status, "completed"));

      const avgPages = completedBooks.length > 0 
        ? completedBooks.reduce((sum, book) => sum + (book.pages || 0), 0) / completedBooks.length
        : 0;

      // Calculate statistics
      const totalBooks = completedMeetings.length;
      const totalMeetings = completedMeetings.length;
      const overallAvgRating = completedMeetings.length > 0 
        ? completedMeetings.reduce((sum, meeting) => sum + parseFloat(meeting.avgRating || "0"), 0) / completedMeetings.length
        : 0;
      
      const highestRatedBook = completedMeetings.reduce((max, meeting) => {
        const meetingRating = parseFloat(meeting.avgRating || "0");
        const maxRating = parseFloat(max.avgRating || "0");
        return meetingRating > maxRating ? meeting : max;
      }, completedMeetings[0] || { bookTitle: "N/A", avgRating: "0" });

      const mostRecentDate = completedMeetings.length > 0 
        ? completedMeetings[0].meetingDate 
        : null;

      return {
        totalBooks,
        totalMeetings,
        overallAvgRating: parseFloat(overallAvgRating.toFixed(1)),
        highestRatedBook: {
          title: highestRatedBook.bookTitle,
          rating: parseFloat(parseFloat(highestRatedBook.avgRating || "0").toFixed(1))
        },
        mostActiveReader: mostActiveReader[0] || null,
        mostRecentDate,
        totalAttendees: completedMeetings.reduce((sum, meeting) => sum + (meeting.attendeeCount || 0), 0),
        avgPages: Math.round(avgPages)
      };
    } catch (error) {
      console.error('Error in getDashboardStats:', error);
      throw error;
    }
  }

  // Attendance operations
  async getAttendanceByMeeting(meetingId: number): Promise<Attendance[]> {
    return await db
      .select()
      .from(attendance)
      .where(eq(attendance.meetingId, meetingId));
  }

  async createAttendance(attendanceData: InsertAttendance): Promise<Attendance> {
    const dataToInsert = {
      ...attendanceData,
      rating: attendanceData.rating ? attendanceData.rating.toString() : null,
    };
    const [newAttendance] = await db.insert(attendance).values(dataToInsert).returning();
    return newAttendance;
  }

  async updateAttendance(id: number, attendanceData: Partial<InsertAttendance>): Promise<Attendance | undefined> {
    const dataToUpdate = {
      ...attendanceData,
      rating: attendanceData.rating ? attendanceData.rating.toString() : null,
    };
    const [updatedAttendance] = await db
      .update(attendance)
      .set(dataToUpdate)
      .where(eq(attendance.id, id))
      .returning();
    return updatedAttendance;
  }

  async bulkUpsertAttendance(attendanceList: InsertAttendance[]): Promise<void> {
    for (const attendanceData of attendanceList) {
      const dataToInsert = {
        ...attendanceData,
        rating: attendanceData.rating ? attendanceData.rating.toString() : null,
      };
      
      // Check if attendance already exists
      const existingAttendance = await db
        .select()
        .from(attendance)
        .where(
          and(
            eq(attendance.meetingId, attendanceData.meetingId!),
            eq(attendance.userId, attendanceData.userId!)
          )
        )
        .limit(1);

      if (existingAttendance.length > 0) {
        // Update existing attendance
        await db
          .update(attendance)
          .set({
            attended: attendanceData.attended,
            attendanceType: attendanceData.attendanceType,
            rating: attendanceData.rating ? attendanceData.rating.toString() : null,
            notes: attendanceData.notes,
          })
          .where(eq(attendance.id, existingAttendance[0].id));
      } else {
        // Insert new attendance
        await db.insert(attendance).values(dataToInsert);
      }
    }
  }

  async getAdvancedStats(): Promise<any> {
    try {
      // Get all data needed for advanced stats
      const [
        allUsers,
        allMeetings,
        allBooks,
        allAttendance
      ] = await Promise.all([
        db.select().from(users),
        db.select().from(meetings),
        db.select().from(books),
        db.select().from(attendance)
      ]);

      // Calculate member rating stats
      const memberRatingStats = allUsers.map(user => {
        const userAttendance = allAttendance.filter(a => a.userId === user.id && a.rating !== null);
        const avgRating = userAttendance.length > 0 
          ? userAttendance.reduce((sum, a) => sum + parseFloat(a.rating || '0'), 0) / userAttendance.length
          : 0;
        
        return {
          userId: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          avgRating: parseFloat(avgRating.toFixed(1)),
          totalRatings: userAttendance.length
        };
      }).filter(stat => stat.totalRatings > 0);

      // Calculate rating deviations
      const ratingDeviations = memberRatingStats.map(member => {
        const userAttendance = allAttendance.filter(a => a.userId === member.userId && a.rating !== null);
        const ratings = userAttendance.map(a => parseFloat(a.rating || '0'));
        const avgRating = member.avgRating;
        
        const variance = ratings.reduce((sum, rating) => sum + Math.pow(rating - avgRating, 2), 0) / ratings.length;
        const deviation = Math.sqrt(variance);
        
        return {
          userId: member.userId,
          firstName: member.firstName,
          deviation: parseFloat(deviation.toFixed(1))
        };
      });

      // Most active members
      const mostActiveMembers = allUsers.map(user => {
        const userAttendance = allAttendance.filter(a => a.userId === user.id);
        return {
          userId: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          meetingCount: userAttendance.length
        };
      }).filter(member => member.meetingCount > 0)
        .sort((a, b) => b.meetingCount - a.meetingCount);

      // Book statistics
      const bookStats = allBooks.map(book => {
        const bookMeetings = allMeetings.filter(m => m.bookId === book.id);
        const bookAttendance = allAttendance.filter(a => 
          bookMeetings.some(m => m.id === a.meetingId) && a.rating !== null
        );
        
        const avgRating = bookAttendance.length > 0 
          ? bookAttendance.reduce((sum, a) => sum + parseFloat(a.rating || '0'), 0) / bookAttendance.length
          : 0;
        
        const ratings = bookAttendance.map(a => parseFloat(a.rating || '0'));
        const variance = ratings.length > 1 
          ? ratings.reduce((sum, rating) => sum + Math.pow(rating - avgRating, 2), 0) / ratings.length
          : 0;
        const stdDev = Math.sqrt(variance);
        
        return {
          id: book.id,
          title: book.title,
          author: book.author,
          avgRating: parseFloat(avgRating.toFixed(1)),
          ratingCount: bookAttendance.length,
          ratingStdDev: parseFloat(stdDev.toFixed(2)),
          pageCount: book.pages || 0
        };
      }).filter(stat => stat.ratingCount > 0);

      // Highest and lowest rated books
      const highestRatedBook = bookStats.length > 0 
        ? bookStats.reduce((highest, book) => 
            book.avgRating > highest.avgRating ? book : highest
          )
        : null;

      const lowestRatedBook = bookStats.length > 0 
        ? bookStats.reduce((lowest, book) => 
            book.avgRating < lowest.avgRating ? book : lowest
          )
        : null;

      // Most divisive book (highest standard deviation)
      const mostDivisiveBook = bookStats.length > 0 
        ? bookStats.reduce((mostDivisive, book) => 
            book.ratingStdDev > mostDivisive.ratingStdDev ? book : mostDivisive
          )
        : null;

      // Page statistics
      const booksWithPages = bookStats.filter(book => book.pageCount > 0);
      const pageStats = booksWithPages.length > 0 ? {
        shortest: Math.min(...booksWithPages.map(book => book.pageCount)),
        longest: Math.max(...booksWithPages.map(book => book.pageCount)),
        average: booksWithPages.reduce((sum, book) => sum + book.pageCount, 0) / booksWithPages.length
      } : null;

      // Rating trends over time
      const ratingTrends = allMeetings
        .filter(meeting => meeting.meetingDate)
        .map(meeting => {
          const meetingAttendance = allAttendance.filter(a => 
            a.meetingId === meeting.id && a.rating !== null
          );
          const avgRating = meetingAttendance.length > 0 
            ? meetingAttendance.reduce((sum, a) => sum + parseFloat(a.rating || '0'), 0) / meetingAttendance.length
            : 0;
          
          const date = new Date(meeting.meetingDate);
          const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
          
          return {
            date: meeting.meetingDate,
            monthYear,
            avgRating: parseFloat(avgRating.toFixed(1)),
            attendanceCount: meetingAttendance.length
          };
        })
        .filter(trend => trend.avgRating > 0)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Attendance vs enjoyment correlation
      const attendanceVsEnjoyment = (() => {
        const meetingData = allMeetings.map(meeting => {
          const meetingAttendance = allAttendance.filter(a => a.meetingId === meeting.id);
          const ratingsOnly = meetingAttendance.filter(a => a.rating !== null);
          const avgRating = ratingsOnly.length > 0 
            ? ratingsOnly.reduce((sum, a) => sum + parseFloat(a.rating || '0'), 0) / ratingsOnly.length
            : 0;
          
          return {
            attendanceCount: meetingAttendance.length,
            avgRating,
            hasRatings: ratingsOnly.length > 0
          };
        }).filter(data => data.hasRatings);

        if (meetingData.length === 0) return null;

        const highRatedMeetings = meetingData.filter(data => data.avgRating >= 4);
        const lowRatedMeetings = meetingData.filter(data => data.avgRating < 3);

        const highRatedAvgAttendance = highRatedMeetings.length > 0 
          ? highRatedMeetings.reduce((sum, data) => sum + data.attendanceCount, 0) / highRatedMeetings.length
          : 0;

        const lowRatedAvgAttendance = lowRatedMeetings.length > 0 
          ? lowRatedMeetings.reduce((sum, data) => sum + data.attendanceCount, 0) / lowRatedMeetings.length
          : 0;

        // Simple correlation calculation
        const correlation = meetingData.length > 2 
          ? (highRatedAvgAttendance - lowRatedAvgAttendance) / 10 // Normalized
          : 0;

        return {
          correlation: parseFloat(correlation.toFixed(2)),
          highRatedAvgAttendance,
          lowRatedAvgAttendance
        };
      })();

      // Genre/Category statistics
      const genreStats = (() => {
        const categoryRatings = new Map<string, number[]>();
        const categoryBooks = new Map<string, Set<string>>();
        
        bookStats.forEach(book => {
          const bookData = allBooks.find(b => b.id === book.id);
          if (bookData?.categories && bookData.categories.length > 0) {
            bookData.categories.forEach(category => {
              if (!categoryRatings.has(category)) {
                categoryRatings.set(category, []);
                categoryBooks.set(category, new Set());
              }
              if (book.avgRating > 0) {
                categoryRatings.get(category)!.push(book.avgRating);
                categoryBooks.get(category)!.add(book.title);
              }
            });
          }
        });

        const genreAnalysis = Array.from(categoryRatings.entries())
          .map(([category, ratings]) => ({
            category,
            avgRating: ratings.length > 0 
              ? parseFloat((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1))
              : 0,
            bookCount: categoryBooks.get(category)?.size || 0,
            ratingCount: ratings.length
          }))
          .filter(genre => genre.bookCount > 0)
          .sort((a, b) => b.avgRating - a.avgRating);

        return genreAnalysis;
      })();

      // Most popular genres (by book count)
      const mostPopularGenres = genreStats
        .sort((a, b) => b.bookCount - a.bookCount)
        .slice(0, 5);

      // Highest rated genres
      const highestRatedGenres = genreStats
        .filter(g => g.ratingCount >= 2) // Only genres with at least 2 ratings
        .sort((a, b) => b.avgRating - a.avgRating)
        .slice(0, 5);

      return {
        memberRatingStats,
        ratingDeviations,
        mostActiveMembers,
        highestRatedBook,
        lowestRatedBook,
        mostDivisiveBook,
        pageStats,
        ratingTrends,
        attendanceVsEnjoyment,
        genreStats,
        mostPopularGenres,
        highestRatedGenres
      };

    } catch (error) {
      console.error('Error getting advanced stats:', error);
      return {
        memberRatingStats: [],
        ratingDeviations: [],
        mostActiveMembers: [],
        highestRatedBook: null,
        lowestRatedBook: null,
        mostDivisiveBook: null,
        pageStats: null,
        ratingTrends: [],
        attendanceVsEnjoyment: null,
        genreStats: [],
        mostPopularGenres: [],
        highestRatedGenres: []
      };
    }
  }

  // Book suggestions operations
  async getAllBookSuggestions(): Promise<any[]> {
    const suggestions = await db
      .select({
        id: bookSuggestions.id,
        title: bookSuggestions.title,
        author: bookSuggestions.author,
        isbn: bookSuggestions.isbn,
        googleBooksId: bookSuggestions.googleBooksId,
        coverImageUrl: bookSuggestions.coverImageUrl,
        description: bookSuggestions.description,
        pages: bookSuggestions.pages,
        categories: bookSuggestions.categories,
        status: bookSuggestions.status,
        createdAt: bookSuggestions.createdAt,
        suggestedBy: bookSuggestions.suggestedBy,
        suggestedByName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`.as('suggestedByName'),
        suggestedByProfileImage: users.profileImageUrl,
        upVotes: sql<number>`COUNT(CASE WHEN ${bookVotes.vote} = 'up' THEN 1 END)`.as('upVotes'),
        downVotes: sql<number>`COUNT(CASE WHEN ${bookVotes.vote} = 'down' THEN 1 END)`.as('downVotes'),
        totalVotes: sql<number>`COUNT(${bookVotes.id})`.as('totalVotes'),
      })
      .from(bookSuggestions)
      .leftJoin(users, eq(bookSuggestions.suggestedBy, users.id))
      .leftJoin(bookVotes, eq(bookSuggestions.id, bookVotes.suggestionId))
      .where(eq(bookSuggestions.status, 'active'))
      .groupBy(bookSuggestions.id, users.firstName, users.lastName, users.profileImageUrl)
      .orderBy(desc(sql`COUNT(CASE WHEN ${bookVotes.vote} = 'up' THEN 1 END) - COUNT(CASE WHEN ${bookVotes.vote} = 'down' THEN 1 END)`));

    // Get voter information for each suggestion
    const suggestionsWithVoters = await Promise.all(
      suggestions.map(async (suggestion) => {
        const voters = await db
          .select({
            userId: bookVotes.userId,
            userName: sql<string>`${users.firstName} || ' ' || ${users.lastName}`.as('userName'),
            profileImage: users.profileImageUrl,
            voteType: bookVotes.vote,
          })
          .from(bookVotes)
          .leftJoin(users, eq(bookVotes.userId, users.id))
          .where(eq(bookVotes.suggestionId, suggestion.id));

        return {
          ...suggestion,
          voters
        };
      })
    );

    return suggestionsWithVoters;
  }

  async createBookSuggestion(suggestion: InsertBookSuggestion): Promise<BookSuggestion> {
    const [newSuggestion] = await db
      .insert(bookSuggestions)
      .values(suggestion)
      .returning();
    return newSuggestion;
  }

  async updateBookSuggestionStatus(id: number, status: string): Promise<BookSuggestion | undefined> {
    const [updated] = await db
      .update(bookSuggestions)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(bookSuggestions.id, id))
      .returning();
    return updated;
  }

  async deleteBookSuggestion(id: number): Promise<boolean> {
    // First delete all votes for this suggestion
    await db.delete(bookVotes).where(eq(bookVotes.suggestionId, id));
    
    // Then delete the suggestion
    const result = await db.delete(bookSuggestions).where(eq(bookSuggestions.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Book votes operations
  async voteOnSuggestion(vote: InsertBookVote): Promise<BookVote> {
    // First remove any existing vote from this user for this suggestion
    await db
      .delete(bookVotes)
      .where(and(
        eq(bookVotes.suggestionId, vote.suggestionId),
        eq(bookVotes.userId, vote.userId)
      ));

    // Then insert the new vote
    const [newVote] = await db
      .insert(bookVotes)
      .values(vote)
      .returning();
    return newVote;
  }

  async removeVote(suggestionId: number, userId: number): Promise<boolean> {
    const result = await db
      .delete(bookVotes)
      .where(and(
        eq(bookVotes.suggestionId, suggestionId),
        eq(bookVotes.userId, userId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  async getUserVoteForSuggestion(suggestionId: number, userId: number): Promise<BookVote | undefined> {
    const [vote] = await db
      .select()
      .from(bookVotes)
      .where(and(
        eq(bookVotes.suggestionId, suggestionId),
        eq(bookVotes.userId, userId)
      ));
    return vote;
  }

  async getUserStats(userId: number): Promise<any> {
    try {
      // Get user basic info
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) {
        throw new Error("User not found");
      }

      // Get all meetings and attendance data
      const allMeetings = await db.select().from(meetings);
      const userAttendance = await db.select().from(attendance).where(eq(attendance.userId, userId));
      const allUsers = await db.select().from(users);
      const allBooks = await db.select().from(books);

      // Basic stats
      const totalMeetings = allMeetings.filter(m => m.status === 'completed').length;
      const totalMeetingsAttended = userAttendance.filter(a => a.attended).length;
      const attendanceRate = totalMeetings > 0 ? (totalMeetingsAttended / totalMeetings) * 100 : 0;

      // Rating stats
      const userRatings = userAttendance.filter(a => a.rating !== null).map(a => parseFloat(a.rating || '0'));
      const averageRating = userRatings.length > 0 
        ? userRatings.reduce((sum, r) => sum + r, 0) / userRatings.length 
        : 0;
      const ratingRange = userRatings.length > 0 
        ? { min: Math.min(...userRatings), max: Math.max(...userRatings) }
        : { min: 0, max: 0 };

      // Rating consistency (standard deviation)
      const ratingVariance = userRatings.length > 1 
        ? userRatings.reduce((sum, rating) => sum + Math.pow(rating - averageRating, 2), 0) / userRatings.length
        : 0;
      const ratingConsistency = Math.sqrt(ratingVariance);

      // Pages read
      const booksRead = userAttendance
        .filter(a => a.attended)
        .map(a => {
          const meeting = allMeetings.find(m => m.id === a.meetingId);
          return meeting ? allBooks.find(b => b.id === meeting.bookId) : null;
        })
        .filter(Boolean);
      
      const totalPagesRead = booksRead.reduce((sum, book) => sum + (book?.pages || 0), 0);

      // Attendance type breakdown
      const physicalAttendance = userAttendance.filter(a => a.attended && a.attendanceType === 'physical').length;
      const remoteAttendance = userAttendance.filter(a => a.attended && a.attendanceType === 'remote').length;

      // Favorite genres
      const userGenres = new Map<string, number[]>();
      userAttendance.forEach(a => {
        const meeting = allMeetings.find(m => m.id === a.meetingId);
        if (meeting && a.rating) {
          const book = allBooks.find(b => b.id === meeting.bookId);
          if (book?.categories) {
            book.categories.forEach(category => {
              if (!userGenres.has(category)) {
                userGenres.set(category, []);
              }
              userGenres.get(category)!.push(parseFloat(a.rating || '0'));
            });
          }
        }
      });

      const favoriteGenres = Array.from(userGenres.entries())
        .map(([genre, ratings]) => ({
          genre,
          avgRating: ratings.reduce((sum, r) => sum + r, 0) / ratings.length,
          count: ratings.length
        }))
        .filter(g => g.count >= 2) // Only genres with at least 2 books
        .sort((a, b) => b.avgRating - a.avgRating)
        .slice(0, 3)
        .map(g => g.genre);

      // Recent books
      const recentBooks = userAttendance
        .filter(a => a.attended && a.rating)
        .map(a => {
          const meeting = allMeetings.find(m => m.id === a.meetingId);
          const book = meeting ? allBooks.find(b => b.id === meeting.bookId) : null;
          return meeting && book ? {
            title: book.title,
            author: book.author,
            rating: parseFloat(a.rating || '0'),
            meetingDate: meeting.meetingDate
          } : null;
        })
        .filter(Boolean)
        .sort((a, b) => new Date(b!.meetingDate).getTime() - new Date(a!.meetingDate).getTime())
        .slice(0, 5);

      // Member ranking by attendance rate
      const memberAttendanceRates = await Promise.all(
        allUsers.map(async (member) => {
          const memberAttendance = await db.select().from(attendance).where(eq(attendance.userId, member.id));
          const memberAttendanceCount = memberAttendance.filter(a => a.attended).length;
          return {
            userId: member.id,
            attendanceRate: totalMeetings > 0 ? (memberAttendanceCount / totalMeetings) * 100 : 0
          };
        })
      );

      memberAttendanceRates.sort((a, b) => b.attendanceRate - a.attendanceRate);
      const memberRanking = memberAttendanceRates.findIndex(m => m.userId === userId) + 1;

      // Streaks calculation
      const sortedMeetings = allMeetings
        .filter(m => m.status === 'completed')
        .sort((a, b) => new Date(a.meetingDate).getTime() - new Date(b.meetingDate).getTime());
      
      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      
      for (let i = sortedMeetings.length - 1; i >= 0; i--) {
        const meeting = sortedMeetings[i];
        const attended = userAttendance.some(a => a.meetingId === meeting.id && a.attended);
        
        if (attended) {
          tempStreak++;
          if (i === sortedMeetings.length - 1) {
            currentStreak = tempStreak;
          }
        } else {
          if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
          }
          tempStreak = 0;
          if (i === sortedMeetings.length - 1) {
            currentStreak = 0;
          }
        }
      }
      
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }

      return {
        user,
        totalBooksRead: booksRead.length,
        totalMeetingsAttended,
        totalMeetings,
        attendanceRate: parseFloat(attendanceRate.toFixed(1)),
        averageRating: parseFloat(averageRating.toFixed(1)),
        ratingRange,
        totalPagesRead,
        physicalAttendance,
        remoteAttendance,
        ratingConsistency: parseFloat(ratingConsistency.toFixed(1)),
        favoriteGenres,
        recentBooks,
        memberRanking,
        totalMembers: allUsers.length,
        longestStreak,
        currentStreak
      };

    } catch (error) {
      console.error('Error getting user stats:', error);
      throw error;
    }
  }
}

export const storage = new DatabaseStorage();
