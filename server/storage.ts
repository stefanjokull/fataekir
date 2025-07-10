import {
  users,
  books,
  meetings,
  attendance,
  type User,
  type UpsertUser,
  type Book,
  type InsertBook,
  type Meeting,
  type InsertMeeting,
  type Attendance,
  type InsertAttendance,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  createUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, user: Partial<UpsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  
  // Book operations
  getAllBooks(): Promise<Book[]>;
  getBookById(id: number): Promise<Book | undefined>;
  createBook(book: InsertBook): Promise<Book>;
  updateBook(id: number, book: Partial<InsertBook>): Promise<Book | undefined>;
  deleteBook(id: number): Promise<boolean>;
  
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
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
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
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.firstName, users.lastName);
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<UpsertUser>): Promise<User | undefined> {
    // Filter out all timestamp and auto-generated fields
    const { createdAt, updatedAt, id: userId, ...cleanUserData } = userData as any;
    
    const [user] = await db
      .update(users)
      .set(cleanUserData)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db
      .delete(users)
      .where(eq(users.id, id));
    return (result.rowCount ?? 0) > 0;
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
        ? completedMeetings.reduce((sum, meeting) => sum + parseFloat(meeting.avgRating || 0), 0) / completedMeetings.length
        : 0;
      
      const highestRatedBook = completedMeetings.reduce((max, meeting) => {
        const meetingRating = parseFloat(meeting.avgRating || 0);
        const maxRating = parseFloat(max.avgRating || 0);
        return meetingRating > maxRating ? meeting : max;
      }, completedMeetings[0] || { bookTitle: "N/A", avgRating: 0 });

      const mostRecentDate = completedMeetings.length > 0 
        ? completedMeetings[0].meetingDate 
        : null;

      return {
        totalBooks,
        totalMeetings,
        overallAvgRating: parseFloat(overallAvgRating.toFixed(1)),
        highestRatedBook: {
          title: highestRatedBook.bookTitle,
          rating: parseFloat(parseFloat(highestRatedBook.avgRating || 0).toFixed(1))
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
}

export const storage = new DatabaseStorage();
