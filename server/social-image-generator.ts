interface BookSocialImageData {
  title: string;
  author: string;
  rating: number;
  coverImageUrl?: string;
  totalRatings?: number;
  meetingDate?: string;
  attendees?: Array<{
    firstName: string;
    lastName: string;
    rating?: number;
    profileImageUrl?: string;
    attended: boolean;
  }>;
}

export async function generateBookSocialImageHtml(data: BookSocialImageData): Promise<string> {
  // Generate stars
  const generateStars = (rating: number) => {
    let starsHtml = '';
    for (let i = 0; i < 5; i++) {
      const filled = i < Math.floor(rating);
      const halfFilled = i < rating && i >= Math.floor(rating);
      const color = filled ? '#fbbf24' : halfFilled ? '#fbbf24' : '#9ca3af';
      starsHtml += `<span style="color: ${color}; font-size: 12px;">★</span>`;
    }
    return starsHtml;
  };

  const title = data.title.length > 35 ? data.title.substring(0, 35) + '...' : data.title;
  const author = data.author.length > 25 ? data.author.substring(0, 25) + '...' : data.author;
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };
  
  const generateAttendeesList = () => {
    if (!data.attendees || data.attendees.length === 0) return '';
    
    const attendedMembers = data.attendees.filter(a => a.attended);
    const absentMembers = data.attendees.filter(a => !a.attended);
    
    const generateMemberHtml = (member: any, isAttended: boolean) => {
      const initials = `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
      const shortName = member.firstName.length > 8 ? member.firstName.substring(0, 8) + '...' : member.firstName;
      
      return `
        <div class="attendee-item ${isAttended ? '' : 'absent'}">
          <div class="attendee-avatar">
            ${member.profileImageUrl ? 
              `<img src="${member.profileImageUrl}" alt="${member.firstName}" />` :
              initials
            }
          </div>
          <div class="attendee-name">${shortName}</div>
          ${member.rating && isAttended ? `<div class="attendee-rating">⭐ ${member.rating.toFixed(1)}</div>` : ''}
          ${!isAttended ? '<div class="absent-label">Absent</div>' : ''}
        </div>
      `;
    };
    
    const attendeesToShow = [...attendedMembers, ...absentMembers].slice(0, 12);
    const remaining = data.attendees.length - attendeesToShow.length;
    
    const membersHtml = attendeesToShow.map(member => 
      generateMemberHtml(member, member.attended)
    ).join('');
    
    return `
      <div class="attendees">
        <div class="attendees-title">📚 Club Members (${attendedMembers.length}/${data.attendees.length} attended)</div>
        <div class="attendees-grid">
          ${membersHtml}
          ${remaining > 0 ? `<div class="attendee-more">+${remaining} more members</div>` : ''}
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
          height: 800px;
          background: var(--background);
          color: var(--foreground);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        }
        
        .main-container {
          width: 100%;
          height: 100%;
          background: hsl(249, 10%, 97%);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 24px;
          display: flex;
          flex-direction: column;
        }
        
        .header {
          text-align: center;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border);
        }
        
        .app-title {
          font-size: 24px;
          font-weight: 700;
          color: var(--primary);
          margin-bottom: 4px;
          letter-spacing: -0.025em;
        }
        
        .app-subtitle {
          font-size: 14px;
          color: var(--muted-foreground);
          font-weight: 500;
        }
        
        .book-info {
          background: var(--card);
          padding: 20px;
          margin: 0 0 24px 0;
          border-radius: var(--radius);
          border: 1px solid var(--border);
          box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
        }
        
        .title {
          font-size: 20px;
          font-weight: 700;
          color: var(--card-foreground);
          margin-bottom: 8px;
          line-height: 1.2;
        }
        
        .author {
          font-size: 16px;
          color: var(--muted-foreground);
          margin-bottom: 16px;
          font-weight: 500;
        }
        
        .rating-info {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: var(--secondary);
          border-radius: var(--radius);
          margin-bottom: 12px;
          border: 1px solid var(--border);
        }
        
        .rating-text {
          font-size: 18px;
          font-weight: 700;
          color: var(--secondary-foreground);
        }
        
        .meeting-date {
          font-size: 14px;
          color: var(--muted-foreground);
          font-weight: 500;
        }
        
        .attendees {
          background: var(--card);
          padding: 20px;
          border-radius: var(--radius);
          border: 1px solid var(--border);
          box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
        }
        
        .attendees-title {
          font-size: 18px;
          font-weight: 700;
          color: var(--card-foreground);
          margin-bottom: 16px;
        }
        
        .attendees-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
        }
        
        .attendee-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 12px 8px;
          background: var(--secondary);
          border-radius: var(--radius);
          text-align: center;
          border: 1px solid var(--border);
        }
        
        .attendee-item.absent {
          background: var(--muted);
          border: 1px dashed var(--muted-foreground);
          opacity: 0.7;
        }
        
        .attendee-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--primary-foreground);
          font-weight: 700;
          font-size: 12px;
          overflow: hidden;
        }
        
        .attendee-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .absent .attendee-avatar {
          background: var(--muted-foreground);
          filter: grayscale(1);
        }
        
        .attendee-name {
          font-size: 12px;
          font-weight: 600;
          color: var(--card-foreground);
          text-align: center;
          line-height: 1.2;
          max-width: 100%;
          word-wrap: break-word;
        }
        
        .attendee-rating {
          font-size: 10px;
          color: var(--muted-foreground);
          font-weight: 600;
        }
        
        .absent-label {
          font-size: 10px;
          color: var(--muted-foreground);
          font-weight: 500;
          font-style: italic;
        }
        
        .attendee-more {
          grid-column: span 4;
          padding: 16px;
          background: var(--muted);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          text-align: center;
          font-size: 12px;
          font-weight: 600;
          color: var(--muted-foreground);
        }
        

      </style>
    </head>
    <body>
      <div class="main-container">
        <div class="header">
          <div class="app-title">Bókaklúbburinn</div>
          <div class="app-subtitle">Book Club Review</div>
        </div>
        
        <div class="book-info">
          <div class="title">${title}</div>
          <div class="author">by ${author}</div>
          
          <div class="rating-info">
            <span class="rating-text">⭐ ${data.rating.toFixed(1)}</span>
            ${data.totalRatings ? `<span>(${data.totalRatings} ratings)</span>` : ''}
          </div>
          
          ${data.meetingDate ? `<div><strong>Meeting:</strong> ${formatDate(data.meetingDate)}</div>` : ''}
        </div>
        
        ${generateAttendeesList()}
      </div>
    </body>
    </html>
  `;
}

