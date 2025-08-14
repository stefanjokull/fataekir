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
      const color = filled ? '#fbbf24' : halfFilled ? '#fbbf24' : '#6b7280';
      starsHtml += `<span style="color: ${color}; font-size: 40px;">★</span>`;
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
    
    const attendeesToShow = [...attendedMembers, ...absentMembers].slice(0, 9);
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
        body {
          margin: 0;
          padding: 0;
          width: 640px;
          height: 1136px;
          background: hsl(0, 0%, 100%);
          color: hsl(20, 14.3%, 4.1%);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }
        
        .pattern {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: hsl(60, 4.8%, 95.9%);
          border: 1px solid hsl(20, 5.9%, 90%);
        }
        
        .container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 24px;
          padding: 40px 32px;
          position: relative;
          z-index: 1;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
          text-align: center;
          background: hsl(0, 0%, 100%);
          border-radius: 16px;
          margin: 20px;
          box-shadow: 0 10px 25px -3px rgba(0, 0, 0, 0.1);
          border: 1px solid hsl(20, 5.9%, 90%);
        }
        
        .book-cover {
          width: 180px;
          height: 270px;
          border-radius: 8px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          background: hsl(60, 4.8%, 95.9%);
          border: 1px solid hsl(20, 5.9%, 90%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 60px;
          color: hsl(25, 5.3%, 44.7%);
          flex-shrink: 0;
          margin-bottom: 16px;
        }
        
        .book-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 7px;
        }
        
        .content {
          color: hsl(20, 14.3%, 4.1%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          max-width: 500px;
        }
        
        .header {
          text-align: center;
          margin-bottom: 20px;
          padding-bottom: 16px;
          border-bottom: 1px solid hsl(20, 5.9%, 90%);
        }
        
        .app-title {
          font-size: 28px;
          font-weight: 700;
          color: hsl(20, 14.3%, 4.1%);
          margin-bottom: 4px;
          letter-spacing: -0.025em;
        }
        
        .app-subtitle {
          font-size: 14px;
          color: hsl(25, 5.3%, 44.7%);
          font-weight: 500;
        }
        
        .title {
          font-size: 36px;
          font-weight: 700;
          line-height: 1.2;
          margin: 0;
          text-align: center;
          max-width: 100%;
          word-wrap: break-word;
          color: hsl(20, 14.3%, 4.1%);
        }
        
        .author {
          font-size: 20px;
          color: hsl(25, 5.3%, 44.7%);
          margin: 0;
          text-align: center;
          font-weight: 500;
        }
        
        .meeting-date {
          background: hsl(207, 90%, 54%, 0.1);
          border-radius: 8px;
          padding: 12px;
          border: 1px solid hsl(207, 90%, 54%, 0.2);
          font-size: 16px;
          color: hsl(20, 14.3%, 4.1%);
          font-weight: 600;
          margin: 0;
          text-align: center;
        }
        
        .rating-section {
          background: hsl(60, 4.8%, 95.9%);
          border-radius: 8px;
          padding: 16px;
          border: 1px solid hsl(20, 5.9%, 90%);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin: 0;
        }
        
        .rating-label {
          font-size: 12px;
          color: hsl(24, 9.8%, 10%);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 8px;
        }
        
        .stars {
          display: flex;
          gap: 2px;
        }
        
        .rating-text {
          font-size: 24px;
          font-weight: 700;
          color: hsl(20, 14.3%, 4.1%);
        }
        
        .rating-count {
          font-size: 14px;
          color: hsl(25, 5.3%, 44.7%);
        }
        
        .attendees {
          margin: 0;
          width: 100%;
        }
        
        .attendees-title {
          font-size: 16px;
          color: hsl(20, 14.3%, 4.1%);
          font-weight: 700;
          margin-bottom: 12px;
          text-align: center;
        }
        
        .attendees-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 6px;
          max-width: 100%;
        }
        
        .attendee-item {
          display: flex;
          align-items: center;
          gap: 8px;
          background: hsl(0, 0%, 100%);
          padding: 8px;
          border-radius: 8px;
          border: 1px solid hsl(20, 5.9%, 90%);
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }
        
        .attendee-item.absent {
          background: hsl(0, 0%, 97%);
          border: 1px dashed hsl(25, 5.3%, 44.7%);
          opacity: 0.7;
        }
        
        .attendee-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          overflow: hidden;
          flex-shrink: 0;
        }
        
        .profile-pic {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .profile-initials {
          width: 100%;
          height: 100%;
          background: hsl(207, 90%, 54%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: hsl(211, 100%, 99%);
          font-weight: 700;
          font-size: 12px;
        }
        
        .absent-avatar .profile-initials {
          background: hsl(25, 5.3%, 44.7%);
        }
        
        .absent-avatar .profile-pic {
          filter: grayscale(1) opacity(0.6);
        }
        
        .attendee-info {
          min-width: 0;
          flex: 1;
        }
        
        .attendee-name {
          font-size: 11px;
          font-weight: 600;
          color: hsl(20, 14.3%, 4.1%);
          margin-bottom: 2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .attendee-rating {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 8px;
        }
        
        .attendee-rating .rating-number {
          font-size: 10px;
          font-weight: 600;
          color: hsl(25, 5.3%, 44.7%);
        }
        
        .absent-label {
          font-size: 9px;
          color: hsl(25, 5.3%, 44.7%);
          font-weight: 500;
          font-style: italic;
        }
        
        .attendee-more {
          display: flex;
          align-items: center;
          justify-content: center;
          background: hsl(60, 4.8%, 95.9%);
          color: hsl(25, 5.3%, 44.7%);
          font-weight: 600;
          border-radius: 8px;
          font-size: 11px;
          grid-column: span 3;
          padding: 12px;
          border: 1px solid hsl(20, 5.9%, 90%);
        }
        
        .footer {
          margin-top: auto;
          padding-top: 16px;
          text-align: center;
          border-top: 1px solid hsl(20, 5.9%, 90%);
        }
        
        .footer-logo {
          width: 24px;
          height: 24px;
          margin: 0 auto 6px;
          background: hsl(207, 90%, 54%);
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 12px;
          font-weight: 700;
        }
        
        .footer-text {
          font-size: 11px;
          color: hsl(25, 5.3%, 44.7%);
          font-weight: 500;
        }
        

      </style>
    </head>
    <body>
      <div class="pattern"></div>
      <div class="container">
        <div class="header">
          <div class="app-title">Bókaklúbburinn</div>
          <div class="app-subtitle">Book Club Review</div>
        </div>
        
        <div class="book-cover">
          ${data.coverImageUrl ? 
            `<img src="${data.coverImageUrl}" alt="Book Cover" />` : 
            '📚'
          }
        </div>
        
        <div class="content">
          <div class="title">${title}</div>
          <div class="author">by ${author}</div>
          
          ${data.meetingDate ? `<div class="meeting-date">Meeting: ${formatDate(data.meetingDate)}</div>` : ''}
          
          <div class="rating-section">
            <div class="rating-label">Club Rating</div>
            <div style="display: flex; align-items: center; gap: 12px;">
              <div class="stars">${generateStars(data.rating)}</div>
              <span class="rating-text">${data.rating.toFixed(1)}</span>
              ${data.totalRatings ? `<span class="rating-count">(${data.totalRatings} rating${data.totalRatings !== 1 ? 's' : ''})</span>` : ''}
            </div>
          </div>
          
          ${generateAttendeesList()}
        </div>
        
        <div class="footer">
          <div class="footer-logo">🏠</div>
          <div class="footer-text">Join our reading community</div>
        </div>
      </div>
    </body>
    </html>
  `;
}

