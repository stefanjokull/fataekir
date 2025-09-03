interface BookSocialImageData {
  title: string;
  author: string;
  rating: number;
  coverImageUrl?: string;
  totalRatings?: number;
  meetingDate?: string;
  meetingSummary?: string;
  attendees?: Array<{
    firstName: string;
    lastName: string;
    rating?: number;
    profileImageUrl?: string;
    attended: boolean;
    attendanceType?: string;
    notes?: string;
  }>;
}

export function generateSocialImageHTML(data: any): string {
  const generateStars = (rating: number) => {
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      const color = i <= rating ? '#fbbf24' : '#d1d5db';
      starsHtml += `<span style="color: ${color}; font-size: 16px;">★</span>`;
    }
    return starsHtml;
  };

  const title = data.title;
  const author = data.author;
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };
  
  const generateAttendeesList = () => {
    if (!data.attendees || data.attendees.length === 0) return '';
    
    const attendedMembers = data.attendees.filter(a => a.attended);
    const absentMembers = data.attendees.filter(a => !a.attended);
    
    const generateAttendeeCard = (member: any, isAttended: boolean) => {
      const initials = `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
      const fullName = `${member.firstName} ${member.lastName}`;
      
      return `
        <div class="attendee-card ${isAttended ? '' : 'absent'}">
          <div class="attendee-info">
            <div class="attendee-avatar">
              ${member.profileImageUrl ? 
                `<img src="${member.profileImageUrl}" alt="${fullName}" />` :
                initials
              }
            </div>
            <div class="attendee-details">
              <div class="attendee-name">${fullName}</div>
              ${isAttended ? 
                `<div class="attendee-type">${member.attendanceType === 'physical' ? '🏠 Physical' : '💻 Remote'}</div>` :
                '<div class="absent-text">Did not attend this meeting</div>'
              }
            </div>
            <div class="attendee-rating">
              ${member.rating && isAttended ? 
                `<div class="rating-stars">${generateStars(member.rating)}</div>
                 <div class="rating-number">${member.rating.toFixed(1)}/5</div>` :
                '<div class="no-rating">No rating</div>'
              }
            </div>
          </div>
          ${member.notes && isAttended ? 
            `<div class="member-review">
               <div class="review-text">"${member.notes}"</div>
             </div>` : 
            ''
          }
        </div>
      `;
    };
    
    const attendeesToShow = [...attendedMembers, ...absentMembers];
    
    const attendeeCards = attendeesToShow.map(member => 
      generateAttendeeCard(member, member.attended)
    ).join('');
    
    return `
      <div class="attendees-section">
        <div class="attendees-header">
          <span class="attendees-icon">👥</span>
          <span class="attendees-title">Member Reviews & Ratings</span>
        </div>
        <div class="attendees-list">
          ${attendeeCards}
        </div>
      </div>
    `;
  };

  const generateMeetingSummary = () => {
    console.log('Meeting summary data:', data.meetingSummary ? 'Has summary' : 'No summary');
    if (!data.meetingSummary || data.meetingSummary.trim() === '') return '';
    
    return `
      <div class="meeting-summary-section">
        <div class="meeting-summary-header">
          <span class="summary-icon">📝</span>
          <span class="summary-title">Meeting Summary</span>
        </div>
        <div class="meeting-summary-content">
          <p class="summary-text">${data.meetingSummary}</p>
        </div>
      </div>
    `;
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        /* App's exact CSS variables */
        :root {
          --background: hsl(0, 0%, 100%);
          --foreground: hsl(20, 14.3%, 4.1%);
          --muted: hsl(60, 4.8%, 95.9%);
          --muted-foreground: hsl(25, 5.3%, 44.7%);
          --card: hsl(0, 0%, 100%);
          --card-foreground: hsl(20, 14.3%, 4.1%);
          --border: hsl(20, 5.9%, 90%);
          --primary: hsl(207, 90%, 54%);
          --primary-foreground: hsl(211, 100%, 99%);
          --secondary: hsl(60, 4.8%, 95.9%);
          --secondary-foreground: hsl(24, 9.8%, 10%);
          --radius: 0.5rem;
        }
        
        * { box-sizing: border-box; }
        
        body {
          margin: 0;
          padding: 20px;
          width: 600px;
          min-height: 800px;
          background: var(--background);
          color: var(--foreground);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        }
        
        .main-container {
          width: 100%;
          min-height: 760px;
          background: hsl(249, 10%, 97%);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        /* Book Information Card - Exact Modal Layout */
        .book-card {
          background: var(--card);
          border: 2px solid hsl(219, 78%, 95%);
          border-radius: var(--radius);
          padding: 20px;
        }
        
        .book-content {
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }
        
        .book-cover {
          width: 80px;
          height: 110px;
          border-radius: 4px;
          object-fit: cover;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          flex-shrink: 0;
        }
        
        .book-info {
          flex: 1;
        }
        
        .book-title {
          font-size: 24px;
          font-weight: 700;
          color: #111827;
          margin-bottom: 8px;
          line-height: 1.2;
        }
        
        .book-author {
          font-size: 18px;
          color: #6b7280;
          margin-bottom: 16px;
        }
        
        .meeting-details {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 16px;
          font-size: 14px;
          color: #6b7280;
        }
        
        .meeting-detail {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        
        /* Average Rating Section - Exact Modal Style */
        .rating-section {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: #fefce8;
          border-radius: var(--radius);
          margin-top: 16px;
        }
        
        .rating-stars {
          display: flex;
          gap: 2px;
          justify-content: center;
        }
        
        .rating-value {
          font-size: 20px;
          font-weight: 700;
          color: #111827;
        }
        
        .rating-label {
          font-size: 14px;
          color: #6b7280;
        }
        
        /* Attendees Section - Exact Modal Style */
        .attendees-section {
          background: var(--card);
          border: 2px solid #e5e7eb;
          border-radius: var(--radius);
          overflow: hidden;
        }
        
        .attendees-header {
          background: #f9fafb;
          padding: 16px 20px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .attendees-icon {
          font-size: 18px;
        }
        
        .attendees-title {
          font-size: 18px;
          font-weight: 700;
          color: #111827;
        }
        
        .attendees-list {
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .attendee-card {
          background: var(--card);
          border: 1px solid #e5e7eb;
          border-radius: var(--radius);
          padding: 12px;
          margin-bottom: 8px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .attendee-card.absent {
          background: #f9fafb;
          opacity: 0.7;
        }
        
        .attendee-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        
        .attendee-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--primary-foreground);
          font-weight: 700;
          font-size: 14px;
          flex-shrink: 0;
          overflow: hidden;
        }
        
        .attendee-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .absent .attendee-avatar {
          background: #6b7280;
          filter: grayscale(1);
        }
        
        .attendee-details {
          flex: 1;
          min-width: 0;
        }
        
        .attendee-name {
          font-size: 14px;
          font-weight: 600;
          color: #111827;
          line-height: 1.3;
        }
        
        .attendee-type {
          font-size: 11px;
          color: #059669;
          font-weight: 500;
          margin-top: 2px;
        }
        
        .absent-text {
          font-size: 10px;
          color: #6b7280;
        }
        
        .attendee-notes {
          font-size: 10px;
          color: #374151;
          font-style: italic;
          background: #eff6ff;
          padding: 4px 6px;
          border-radius: 4px;
          border-left: 3px solid #3b82f6;
          margin-top: 4px;
          max-width: 280px;
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          white-space: normal;
        }
        
        .attendee-rating {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          min-width: 80px;
          flex-shrink: 0;
        }
        
        .rating-number {
          font-size: 13px;
          font-weight: 700;
          color: #111827;
          text-align: center;
        }
        
        .no-rating {
          font-size: 12px;
          font-weight: 500;
          color: #6b7280;
          text-align: center;
        }
        
        /* Meeting Summary Section */
        .meeting-summary-section {
          background: var(--card);
          border: 2px solid #e5e7eb;
          border-radius: var(--radius);
          overflow: hidden;
        }
        
        .meeting-summary-header {
          background: #f0f9ff;
          padding: 16px 20px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .summary-icon {
          font-size: 18px;
        }
        
        .summary-title {
          font-size: 18px;
          font-weight: 700;
          color: #111827;
        }
        
        .meeting-summary-content {
          padding: 16px 20px;
        }
        
        .summary-text {
          font-size: 14px;
          line-height: 1.6;
          color: #374151;
          margin: 0;
          text-align: justify;
        }
        
        /* Enhanced Member Review Styling */
        .member-review {
          background: #f8fafc;
          border-left: 3px solid #3b82f6;
          padding: 8px 12px;
          margin-top: 8px;
          border-radius: 4px;
          border: 1px solid #e2e8f0;
          font-size: 11px;
          line-height: 1.4;
          color: #475569;
          font-style: italic;
          max-height: 60px;
          overflow: hidden;
        }
        
        .review-quote {
          position: absolute;
          top: -5px;
          left: 8px;
          font-size: 24px;
          color: #3b82f6;
          font-weight: bold;
          line-height: 1;
        }
        
        .review-text {
          font-size: 12px;
          line-height: 1.5;
          color: #475569;
          font-style: italic;
          padding-left: 20px;
          padding-top: 4px;
          display: -webkit-box;
          -webkit-line-clamp: 5;
          -webkit-box-orient: vertical;
          overflow: hidden;
          white-space: pre-wrap;
        }
      </style>
    </head>
    <body>
      <div class="main-container">
        <!-- Book Information Card -->
        <div class="book-card">
          <div class="book-content">
            <img src="${data.coverImageUrl || '/placeholder-book.jpg'}" alt="Book cover" class="book-cover" />
            <div class="book-info">
              <h2 class="book-title">${title}</h2>
              <p class="book-author">by ${author}</p>
              
              <div class="meeting-details">
                <div class="meeting-detail">
                  <span>📅</span>
                  <span>${data.meetingDate ? formatDate(data.meetingDate) : ''}</span>
                </div>
                <div class="meeting-detail">
                  <span>🕐</span>
                  <span>${data.meetingDate ? formatTime(data.meetingDate) : ''}</span>
                </div>
                <div class="meeting-detail">
                  <span>👥</span>
                  <span>${data.attendees ? data.attendees.filter(a => a.attended).length : 0} attendees</span>
                </div>
              </div>
              
              <div class="rating-section">
                <div class="rating-stars">${generateStars(data.rating || 0)}</div>
                <div class="rating-value">${(data.rating || 0).toFixed(1)}</div>
                <div class="rating-label">average rating</div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Meeting Summary Section -->
        ${generateMeetingSummary()}
        
        <!-- Attendees Section -->
        ${generateAttendeesList()}
      </div>
    </body>
    </html>
  `;
}

export async function generateBookSocialImageHtml(data: BookSocialImageData): Promise<string> {
  return generateSocialImageHTML(data);
}