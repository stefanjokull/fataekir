import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  integer,
  decimal,
  boolean,
  serial,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table with custom authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username").unique().notNull(),
  email: varchar("email").unique(),
  password: varchar("password").notNull(), // Hashed password
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { enum: ["admin", "reader"] }).default("reader").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: varchar("title").notNull(),
  author: varchar("author").notNull(),
  isbn: varchar("isbn"),
  googleBooksId: varchar("google_books_id"),
  coverImageUrl: varchar("cover_image_url"),
  description: text("description"),
  pages: integer("pages"),
  categories: text("categories").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const meetings = pgTable("meetings", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").references(() => books.id),
  meetingDate: timestamp("meeting_date").notNull(),
  location: varchar("location"),
  summary: text("summary"),
  status: varchar("status", { enum: ["upcoming", "completed"] }).default("upcoming").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  meetingId: integer("meeting_id").references(() => meetings.id),
  userId: integer("user_id").references(() => users.id),
  attended: boolean("attended").default(false),
  attendanceType: varchar("attendance_type", { enum: ["physical", "remote"] }).default("physical"),
  rating: decimal("rating", { precision: 3, scale: 1 }), // 1.0-5.0 stars with 1 decimal place
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Add unique constraint for meetingId and userId combination
  attendanceUnique: index("attendance_meeting_user_idx").on(table.meetingId, table.userId),
}));

export const bookSuggestions = pgTable("book_suggestions", {
  id: serial("id").primaryKey(),
  title: varchar("title").notNull(),
  author: varchar("author").notNull(),
  isbn: varchar("isbn"),
  googleBooksId: varchar("google_books_id"),
  coverImageUrl: varchar("cover_image_url"),
  description: text("description"),
  pages: integer("pages"),
  categories: text("categories").array(),
  suggestedBy: integer("suggested_by").references(() => users.id).notNull(),
  status: varchar("status", { enum: ["active", "selected", "rejected"] }).default("active").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bookVotes = pgTable("book_votes", {
  id: serial("id").primaryKey(),
  suggestionId: integer("suggestion_id").references(() => bookSuggestions.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  vote: varchar("vote", { enum: ["up", "down"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Ensure one vote per user per suggestion
  voteUnique: index("book_votes_suggestion_user_idx").on(table.suggestionId, table.userId),
}));

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  attendance: many(attendance),
}));

export const booksRelations = relations(books, ({ many }) => ({
  meetings: many(meetings),
}));

export const meetingsRelations = relations(meetings, ({ one, many }) => ({
  book: one(books, {
    fields: [meetings.bookId],
    references: [books.id],
  }),
  attendance: many(attendance),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  meeting: one(meetings, {
    fields: [attendance.meetingId],
    references: [meetings.id],
  }),
  user: one(users, {
    fields: [attendance.userId],
    references: [users.id],
  }),
}));

export const bookSuggestionsRelations = relations(bookSuggestions, ({ one, many }) => ({
  suggestedByUser: one(users, {
    fields: [bookSuggestions.suggestedBy],
    references: [users.id],
  }),
  votes: many(bookVotes),
}));

export const bookVotesRelations = relations(bookVotes, ({ one }) => ({
  suggestion: one(bookSuggestions, {
    fields: [bookVotes.suggestionId],
    references: [bookSuggestions.id],
  }),
  user: one(users, {
    fields: [bookVotes.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertBookSchema = createInsertSchema(books).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMeetingSchema = createInsertSchema(meetings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  meetingDate: z.string().transform((str) => new Date(str)),
});

export const insertAttendanceSchema = createInsertSchema(attendance).omit({
  id: true,
  createdAt: true,
}).extend({
  rating: z.number().min(1).max(5).nullable(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertBookSuggestionSchema = createInsertSchema(bookSuggestions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBookVoteSchema = createInsertSchema(bookVotes).omit({
  id: true,
  createdAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type Book = typeof books.$inferSelect;
export type InsertBook = z.infer<typeof insertBookSchema>;
export type Meeting = typeof meetings.$inferSelect;
export type InsertMeeting = z.infer<typeof insertMeetingSchema>;
export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type BookSuggestion = typeof bookSuggestions.$inferSelect;
export type InsertBookSuggestion = z.infer<typeof insertBookSuggestionSchema>;
export type BookVote = typeof bookVotes.$inferSelect;
export type InsertBookVote = z.infer<typeof insertBookVoteSchema>;
