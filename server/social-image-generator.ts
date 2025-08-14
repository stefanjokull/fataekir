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
      const ratingStars = member.rating ? generateStars(member.rating) : '';
      
      return `
        <div class="attendee-item ${isAttended ? '' : 'absent'}">
          <div class="attendee-avatar ${isAttended ? '' : 'absent-avatar'}">
            ${member.profileImageUrl ? 
              `<img src="${member.profileImageUrl}" alt="${member.firstName} ${member.lastName}" class="profile-pic" />` :
              `<div class="profile-initials">${initials}</div>`
            }
          </div>
          <div class="attendee-info">
            <div class="attendee-name">${member.firstName} ${member.lastName}</div>
            ${member.rating && isAttended ? `<div class="attendee-rating">${ratingStars} <span class="rating-number">${member.rating.toFixed(1)}</span></div>` : ''}
            ${!isAttended ? '<div class="absent-label">Absent</div>' : ''}
          </div>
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
          ${remaining > 0 ? `<div class="attendee-more">+${remaining} more</div>` : ''}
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
        * { box-sizing: border-box; }
        
        body {
          margin: 0;
          padding: 20px;
          width: 600px;
          height: 800px;
          background: white;
          color: #1a1a1a;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        }
        
        .main-container {
          width: 100%;
          height: 100%;
          background: #f8f9fa;
          border: 3px solid #3b82f6;
          border-radius: 16px;
          padding: 24px;
          display: flex;
          flex-direction: column;
        }
        
        .header {
          text-align: center;
          margin-bottom: 20px;
        }
        
        .app-title {
          font-size: 24px;
          font-weight: bold;
          color: #3b82f6;
          margin-bottom: 4px;
        }
        
        .app-subtitle {
          font-size: 14px;
          color: #6b7280;
        }
        
        .book-info {
          background: white;
          padding: 20px;
          margin: 20px 0;
          border-radius: 12px;
          border: 2px solid #e5e7eb;
        }
        
        .title {
          font-size: 22px;
          font-weight: bold;
          color: #1a1a1a;
          margin-bottom: 8px;
        }
        
        .author {
          font-size: 16px;
          color: #6b7280;
          margin-bottom: 12px;
        }
        
        .rating-info {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: #fef3c7;
          border-radius: 8px;
          margin-bottom: 12px;
        }
        
        .rating-text {
          font-size: 18px;
          font-weight: bold;
          color: #1a1a1a;
        }
        
        .attendees {
          background: white;
          padding: 20px;
          border-radius: 12px;
          border: 2px solid #e5e7eb;
        }
        
        .attendees-title {
          font-size: 18px;
          font-weight: bold;
          color: #1a1a1a;
          margin-bottom: 16px;
        }
        
        .attendees-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        
        .attendee-item {
          padding: 12px;
          background: #f3f4f6;
          border-radius: 8px;
          text-align: center;
          border: 2px solid #e5e7eb;
        }
        
        .attendee-item.absent {
          background: #fef2f2;
          border: 2px dashed #fca5a5;
          opacity: 0.7;
        }
        
        .attendee-name {
          font-size: 14px;
          font-weight: 600;
          color: #1a1a1a;
          margin-bottom: 4px;
        }
        
        .attendee-rating {
          font-size: 12px;
          color: #f59e0b;
          font-weight: 600;
        }
        
        .absent-label {
          font-size: 12px;
          color: #ef4444;
          font-weight: 500;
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

