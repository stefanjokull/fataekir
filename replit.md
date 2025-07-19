# Book Club Management System

## Overview

This is a full-stack web application for managing book clubs, built with React, Express, and PostgreSQL. The system allows users to manage books, schedule meetings, track attendance, and collect ratings for book club activities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for client-side routing
- **Build Tool**: Vite with custom configuration for development and production

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth with OpenID Connect
- **Session Management**: Express sessions with PostgreSQL store
- **API Design**: RESTful endpoints with proper error handling

## Key Components

### Authentication System
- **Provider**: Replit Auth integration with OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **User Management**: Automatic user creation/update on login
- **Role-Based Access**: Admin and reader roles with different permissions

### Database Schema
- **Users**: Profile information and role management
- **Books**: Title, author, ISBN, Google Books integration
- **Meetings**: Scheduled book club meetings with locations
- **Attendance**: Meeting attendance tracking with decimal ratings (1.0-5.0), attendance type (physical/remote), and notes
- **Sessions**: Authentication session storage

### External Integrations
- **Google Books API**: Book search and metadata retrieval
- **Neon Database**: Serverless PostgreSQL hosting
- **Replit Auth**: Authentication and user management

### UI Components
- **Component Library**: Radix UI primitives with custom styling
- **Design System**: Consistent styling with CSS variables
- **Responsive Design**: Mobile-first approach with breakpoint utilities

## Data Flow

1. **Authentication Flow**:
   - User clicks login → Redirects to Replit Auth
   - Successful authentication → Creates/updates user in database
   - Session established → User can access protected routes

2. **Book Management Flow**:
   - Search books via Google Books API
   - Select book → Create book record in database
   - Schedule meeting → Link book to meeting with date/location

3. **Meeting Flow**:
   - Upcoming meetings displayed on dashboard
   - Meeting completion → Record attendance and ratings
   - Historical data stored for reporting

4. **Data Synchronization**:
   - React Query manages client-side caching
   - Real-time updates through query invalidation
   - Optimistic updates for better UX

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe database operations
- **@tanstack/react-query**: Server state management
- **passport**: Authentication middleware
- **connect-pg-simple**: PostgreSQL session store

### UI Dependencies
- **@radix-ui/***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library
- **class-variance-authority**: Component variant management

### Development Dependencies
- **vite**: Fast build tool and development server
- **tsx**: TypeScript execution for development
- **esbuild**: Fast bundler for production builds

## Deployment Strategy

### Development Environment
- **Dev Server**: Vite development server with HMR
- **Backend**: Node.js with tsx for TypeScript execution
- **Database**: Neon PostgreSQL with connection pooling
- **Environment**: Replit-optimized with custom error handling

### Production Build
- **Frontend**: Vite build with optimized bundles
- **Backend**: esbuild compilation to ESM modules
- **Static Assets**: Served through Express static middleware
- **Database**: Production PostgreSQL with connection pooling

### Environment Configuration
- **DATABASE_URL**: PostgreSQL connection string
- **SESSION_SECRET**: Session encryption key
- **GOOGLE_BOOKS_API_KEY**: Google Books API access
- **REPLIT_DOMAINS**: Allowed domains for authentication
- **ISSUER_URL**: OpenID Connect issuer URL

### Security Considerations
- **Session Security**: HTTP-only cookies with secure flags
- **Authentication**: OpenID Connect with proper token validation
- **Database**: Parameterized queries through Drizzle ORM
- **CORS**: Configured for Replit environment
- **Input Validation**: Zod schema validation for API inputs

## Recent Changes

### December 2024 - Enhanced Rating System
- **Decimal Ratings**: Upgraded from integer (1-5) to decimal ratings (1.0-5.0) with 0.1 precision
- **Attendance Types**: Added distinction between physical attendees and remote participants
- **Enhanced UI**: Updated AddDetailsModal to support decimal rating input and attendance type selection
- **Database Migration**: Successfully migrated existing ratings to decimal format
- **Meeting Details**: Enhanced MeetingDetailsModal to display attendance types and decimal ratings

### December 2024 - Admin Panel Implementation
- **User Management**: Full CRUD operations for user management (create, read, update, delete)
- **Admin-Only Access**: Role-based access control restricting admin functions to admin users
- **Clean Database**: Removed all placeholder users and test data
- **Admin Navigation**: Added admin panel link in dashboard header (visible only to admin users)
- **User Interface**: Clean, intuitive interface for managing users with proper form validation

### January 2025 - Enhanced Meeting Management & Profile Photos
- **Meeting Editing**: Added comprehensive meeting editing functionality with EditMeetingModal
- **Meeting Updates**: Ability to modify meeting date, location, status, and notes for past meetings
- **Profile Photo Upload**: Implemented profile photo upload for user creation and editing in admin panel
- **Visual Enhancement**: Added avatar previews and upload buttons with file handling for images
- **Meeting Actions**: Added edit buttons to completed meetings table alongside view details

### January 2025 - Unified Book, Meeting & Attendance Management
- **Unified Editing Modal**: Complete redesign of EditBookModal with three tabs - Book Details, Meeting Details, and Attendees
- **Comprehensive Management**: Single interface for editing book information, meeting details (date, location, status), and attendee management
- **Attendee Management**: Full attendee control - add/remove people, set decimal ratings (1.0-5.0), choose attendance types (physical/remote), and add notes
- **Book Operations**: Implemented book deletion with confirmation prompts and proper cascade handling
- **Meeting Updates**: Ability to modify meeting information directly from the book editing interface
- **Upcoming Book Creation**: Added functionality to create upcoming book meetings when none exist, with admin-only access
- **API Enhancements**: Added attendance fetching and bulk update endpoints for comprehensive data management

### January 2025 - Add Book Functionality Restoration
- **Add Book Modal Fixed**: Resolved critical rendering issues preventing the SimpleAddBookModal from opening
- **Root Cause Resolution**: Fixed conditional rendering logic (`if (!isOpen) return null`) that prevented Dialog component from handling prop changes
- **Dashboard Integration**: Successfully moved Add Book functionality to main dashboard with proper admin-only access
- **Modal State Management**: Corrected Dialog open state handling and onOpenChange event handling
- **User Interface**: Clean button placement in dashboard with proper state management and console debugging

### January 2025 - Streamlined User Interface Design
- **Simplified Books Table**: Replaced multiple action buttons with single "Edit Event" action for cleaner interface
- **Clickable Rows**: Made entire table rows clickable to view meeting details, improving user experience
- **Unified Edit Modal**: Consolidated all editing functionality into comprehensive EditBookModal with three-tab interface
- **Event Propagation**: Proper click handling to prevent conflicts between row clicks and button actions
- **Code Cleanup**: Removed unused components and functions for maintainable codebase

### January 2025 - Critical Bug Fix: Book-Meeting Relationship
- **Fixed API Request Format**: Corrected SimpleAddBookModal to use proper apiRequest parameter order (method, url, data)
- **Enhanced Response Handling**: Fixed JSON parsing issue where Response objects needed explicit .json() calls
- **Book-Meeting Linking**: Resolved critical bug where books created successfully but meetings failed with null bookId
- **Enhanced Search**: Improved Google Books API search with exact phrase matching, fallback strategies, and increased results to 20
- **Special Book Detection**: Added specific handling for "Abundance" by Ezra Klein searches with targeted query optimization
- **Comprehensive Logging**: Added detailed debugging throughout the book creation flow to track data flow and identify issues

### January 2025 - Enhanced Delete Functionality & Dashboard Statistics
- **Fixed Delete Event Cascade**: Implemented proper cascade deletion that removes attendance records, meetings, and books in correct order
- **Improved Error Handling**: Enhanced delete operations with comprehensive logging and better error messages
- **Dashboard Statistics**: Added engaging statistics display above the completed meetings table including:
  - Total books read with completion count
  - Overall average rating across all books with visual rating display
  - Most active reader with meeting attendance count
  - Highest rated book with rating and title
- **Statistics Backend**: Created robust getDashboardStats endpoint with optimized queries for performance
- **Visual Enhancement**: Clean card-based layout with icons, colors, and badges for better user experience
- **Refined Display**: Removed less relevant statistics (pages, dates, participation) to focus on core book club metrics

### January 2025 - Google Books API Page Count Integration
- **Enhanced API Integration**: Extended GoogleBookInfo interface and extractBookInfo method to include pageCount data from Google Books API
- **Automatic Page Fetching**: New books now automatically fetch and save page count information during creation process
- **Retroactive Page Updates**: Added admin-only endpoint `/api/books/update-pages` to fetch page counts for existing books
- **Dashboard Integration**: Added "Average Pages" statistic to dashboard showing average page count across all completed books
- **Admin Panel Enhancement**: Added "Update Book Pages" button in admin panel to trigger page count updates for existing books
- **Visual Display**: Clean purple-colored display of average pages with proper formatting and "N/A" handling for missing data

### January 2025 - Excel Import System & Historical Data Migration
- **Excel Template Creation**: Built comprehensive Excel template with all member rating columns and proper formatting instructions
- **Import Infrastructure**: Created robust import system with Excel parsing, Google Books API integration, and error handling
- **Historical Data Import**: Successfully imported 40 historical meetings from August 2022 to January 2025
- **Complete Data Migration**: Imported books, meetings, attendance records, and individual member ratings (3.0-4.5 scale)
- **Member Participation**: Tracked attendance for all 9 members (Björn, Hrólfur, Ingólfur, Marínó, Magnús, Sindri, Þorgeir, Stefan, Einar) across historical meetings
- **Column Name Mapping**: Implemented robust mapping system to handle Excel header variations (e.g., "Sindr_rating" → "Sindri", "Marínó_rating" → "Marínó ")
- **Data Integrity**: Fixed critical import issues with complete column mapping, ensuring accurate historical attendance data for all members
- **System Integration**: Historical data fully integrated with dashboard statistics and advanced analytics

### January 2025 - Enhanced Book Search & Replacement System
- **Book Search Tab**: Added dedicated "Book Search" tab in EditBookModal for finding and replacing book information
- **Google Books Integration**: Enhanced Google Books API search with multiple fallback strategies for better results
- **Advanced Search Strategies**: Implemented fallback searches (no quotes, author-only, word-based) for hard-to-find books
- **Manual Book Entry**: Added manual entry option for books not found in Google Books API (local/regional books)
- **Comprehensive Book Data**: Manual entry supports title, author, ISBN, page count, cover image, categories, and description
- **Improved Error Handling**: Better error messages and search tips for when books aren't found
- **Search Results Display**: Clean interface with book covers, details, and one-click replacement functionality
- **Post-Import Correction**: Solves issue where imported books lack proper covers and Google Books metadata
- **Fixed Cover Image Issue**: Resolved field name mismatch (imageUrl vs coverImageUrl) preventing book covers from being saved
- **API Response Parsing**: Fixed frontend JSON parsing issue that prevented search results from displaying properly

### January 2025 - Automated Google Books Data Population System
- **Auto-Populate Books Feature**: Created comprehensive automated system to connect imported books with Google Books metadata
- **Admin Panel Integration**: Added "Auto-Populate Books" button to admin panel for batch processing missing book data
- **Intelligent Book Matching**: Enhanced search logic with exact title matching, author verification, and fallback strategies
- **Critical Bug Fix**: Resolved issue where extractBookInfo was called incorrectly, preventing cover image extraction
- **Comprehensive Data Updates**: System automatically fetches and saves cover images, descriptions, page counts, categories, and ISBNs
- **High Success Rate**: Successfully populated 37 out of 45 books with Google Books data and cover images
- **Enhanced Logging**: Added detailed logging to track match quality, image URL status, and processing results
- **Database Reset Capability**: Implemented ability to reset incorrectly matched books for re-processing
- **HTTPS Image URLs**: Ensures all Google Books cover images are served over HTTPS for security compliance

### January 2025 - Meeting Details UI Redesign & Custom Branding
- **Redesigned Meeting Details Modal**: Improved information hierarchy with book title, author, and average rating prominently displayed at top
- **Enhanced Date/Time Display**: Meeting details now show horizontally under author name with better formatting (e.g., "14 May 2025" instead of "14/05/2025", "19:00" instead of "19:00:00")
- **Eliminated Duplicate Ratings**: Removed redundant rating displays, now showing average rating once with prominent visual styling
- **Meeting Summary Prominence**: "What We Discussed" section now appears prominently after book information when available
- **Custom Logo Implementation**: Added compressed SVG house logo and "Bókaklúbburinn" branding across all pages (dashboard, landing, admin)
- **Consistent Visual Identity**: Replaced generic "Book Club Manager" and "Riverside Reading Society" branding with Icelandic identity throughout application

### January 2025 - Advanced Statistics & Analytics Dashboard
- **Advanced Statistics Page**: Created comprehensive analytics dashboard accessible via "/stats" route with detailed member and book insights
- **Individual Member Analytics**: Average rating patterns (easy/fair/tough raters), rating consistency metrics, and most active member tracking
- **Book Performance Analytics**: Highest/lowest rated books, most divisive books (standard deviation), and comprehensive page count statistics
- **Trend Analysis**: Rating trends over time, attendance vs enjoyment correlation analysis, and monthly performance tracking
- **Visual Data Presentation**: Clean card-based layout with icons, badges, and color-coded metrics for easy interpretation
- **Advanced Statistics API**: New `/api/stats/advanced` endpoint providing comprehensive analytics data for all statistical calculations
- **Dashboard Integration**: "View Advanced Statistics" button prominently placed on main dashboard for easy access to detailed analytics

### January 2025 - Standalone Book Suggestion System Rebuild
- **Complete System Redesign**: Removed suggestion functionality from NextBookSection and created dedicated standalone suggestions page
- **Dedicated Suggestions Page**: Built comprehensive `/suggestions` route with clean, Reddit-style voting interface
- **Enhanced Next Book Display**: Restored NextBookSection to show rich book details including cover image, description, categories, and meeting information
- **Voting System**: Implemented upvote/downvote functionality with immediate visual feedback and vote counting
- **Filtering & Sorting**: Added category filtering, multiple sorting options (votes, newest, oldest, title), and search capabilities
- **Dashboard Integration**: Added prominent "Book Suggestions & Voting" button on main dashboard for easy access
- **Clean Separation**: Completely separated suggestion voting from next book scheduling for better user experience and clarity

### January 2025 - Dashboard Optimization & Member Profile System
- **Sidebar Layout Optimization**: Combined Quick Actions and Explore sections into single "Actions & Explore" box for better vertical space utilization
- **Club Members Section**: Added compact 2-column grid displaying all club members with profile photos, first names, and admin badges
- **Clickable Member Profiles**: Implemented clickable member functionality linking to dedicated user profile pages at `/users/:id` route
- **User Profile Pages**: Created comprehensive user profile system with detailed statistics, recent activity, and member information
- **Enhanced User API**: Added individual user endpoint `/api/users/:id` for fetching specific user details
- **Profile Statistics**: Display user reading statistics including books read, meetings attended, average ratings, and attendance rates
- **Responsive Design**: Optimized member display with smaller avatars and compact spacing to show all members without height restrictions