# Book Club Management System

## Overview

This is a full-stack web application designed for managing book clubs. It enables users to organize books, schedule meetings, track attendance, and collect ratings for book club activities. The project aims to provide a comprehensive digital solution for book club administration.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

**August 15, 2025**: Added real-time online status system with WebSocket connections. Green "online" indicators now appear next to user avatars throughout the app (navigation, admin panel, dashboard members, book attendees, and suggestions page) showing who is currently logged in. System uses best practices with automatic reconnection and efficient broadcasting.

**August 15, 2025**: Added comprehensive password reset system for admin user management. Admins can now generate secure random passwords for users via shield button in admin panel, with proper password hashing and success notifications showing the new password. Also added custom favicon with book/house design matching Bókaklúbburinn branding.

**August 15, 2025**: Fixed critical book cover image display issue in SimpleAddBookModal. The API returned `imageUrl` but frontend expected `coverImageUrl`, preventing Google Books cover images from showing when adding new books.

**August 15, 2025**: Fixed attendance logic in social images - database now properly reads `attended` boolean field instead of just checking record existence. Removed comments from social images for cleaner appearance.

## System Architecture

### UI/UX Decisions
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui and Radix UI primitives
- **Routing**: Wouter for client-side navigation
- **Design System**: Consistent styling with CSS variables and responsive mobile-first approach
- **Branding**: Custom SVG house logo and "Bókaklúbburinn" branding for consistent visual identity

### Technical Implementations
- **Frontend State Management**: TanStack Query (React Query) for server state management
- **Backend Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM for type-safe PostgreSQL interactions
- **Authentication**: Replit Auth integrated with OpenID Connect for user authentication and role-based access (Admin/Reader roles)
- **Session Management**: Express sessions with PostgreSQL store
- **API Design**: RESTful endpoints with robust error handling and Zod schema validation for input
- **Build Tool**: Vite for fast development and optimized production builds
- **Data Flow**: Manages authentication, book lifecycle (search, creation, scheduling), meeting workflows (display, attendance, ratings), and data synchronization via React Query caching and invalidation.

### Feature Specifications
- **Authentication System**: Replit Auth integration, PostgreSQL-backed sessions, automatic user creation/update, role-based access control.
- **Database Schema**: Manages Users, Books, Meetings, Attendance, and Sessions.
- **Book Management**: Search via Google Books API, book creation, linking books to meetings, comprehensive editing, and deletion with cascade handling. Includes auto-population of book data (cover images, descriptions, page counts, categories, ISBNs) from Google Books.
- **Meeting Management**: Scheduling, attendance tracking with decimal ratings (1.0-5.0) and physical/remote types, and notes. Includes comprehensive meeting editing.
- **Admin Panel**: Full CRUD operations for user management, admin-only access for sensitive functions, password reset functionality with secure random password generation.
- **Dashboard & Statistics**: Displays total books read, average ratings, most active reader, highest rated book, average pages, and comprehensive historical data (imported from Excel). Includes an advanced statistics page for detailed member and book analytics.
- **Book Suggestions System**: Dedicated page with Reddit-style voting (upvote/downvote), category filtering, sorting, and search capabilities.
- **User Profiles**: Dedicated pages for club members displaying individual statistics and activity.
- **Data Import**: System for parsing Excel templates to import historical meeting data, including books, attendance, and member ratings.
- **Social Media Sharing**: Professional social media image generation for book reviews with cover art, ratings, meeting details, attendees list, and Bókaklúbburinn branding. Uses Puppeteer for HTML-to-image conversion with fallback to HTML preview.

## External Dependencies

- **PostgreSQL**: Primary database (e.g., Neon Database for serverless hosting)
- **Google Books API**: For book search and metadata retrieval
- **Replit Auth**: For authentication and user management
- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe database operations
- **@tanstack/react-query**: Server state management
- **passport**: Authentication middleware
- **connect-pg-simple**: PostgreSQL session store
- **@radix-ui/***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library
- **class-variance-authority**: Component variant management