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
    
    const attendeesToShow = data.attendees.slice(0, 4); // Show max 4 attendees
    const remaining = data.attendees.length - attendeesToShow.length;
    
    const attendeesHtml = attendeesToShow.map(attendee => {
      const initials = `${attendee.firstName.charAt(0)}${attendee.lastName.charAt(0)}`.toUpperCase();
      const ratingStars = attendee.rating ? generateStars(attendee.rating) : '';
      
      return `
        <div class="attendee-item">
          <div class="attendee-avatar">
            ${attendee.profileImageUrl ? 
              `<img src="${attendee.profileImageUrl}" alt="${attendee.firstName} ${attendee.lastName}" class="profile-pic" />` :
              `<div class="profile-initials">${initials}</div>`
            }
          </div>
          <div class="attendee-info">
            <div class="attendee-name">${attendee.firstName} ${attendee.lastName}</div>
            ${attendee.rating ? `<div class="attendee-rating">${ratingStars} <span class="rating-number">${attendee.rating.toFixed(1)}</span></div>` : ''}
          </div>
        </div>
      `;
    }).join('');
    
    return `
      <div class="attendees">
        <div class="attendees-title">📚 Club Members</div>
        <div class="attendees-grid">
          ${attendeesHtml}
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
          width: 1200px;
          height: 630px;
          background: linear-gradient(135deg, #1e3a8a 0%, #3730a3 100%);
          font-family: 'Arial', sans-serif;
          display: flex;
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
          background-image: 
            radial-gradient(circle at 25% 25%, rgba(255,255,255,0.1) 2px, transparent 2px),
            radial-gradient(circle at 75% 75%, rgba(255,255,255,0.1) 2px, transparent 2px);
          background-size: 60px 60px;
        }
        
        .container {
          display: flex;
          align-items: center;
          gap: 60px;
          padding: 80px;
          position: relative;
          z-index: 1;
        }
        
        .book-cover {
          width: 180px;
          height: 240px;
          border-radius: 8px;
          box-shadow: 10px 10px 30px rgba(0,0,0,0.5);
          background: #374151;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 60px;
          flex-shrink: 0;
        }
        
        .book-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 8px;
        }
        
        .content {
          flex: 1;
          color: white;
        }
        
        .title {
          font-size: 42px;
          font-weight: bold;
          margin-bottom: 15px;
          line-height: 1.2;
        }
        
        .author {
          font-size: 28px;
          color: #e5e7eb;
          margin-bottom: 25px;
        }
        
        .meeting-date {
          font-size: 24px;
          color: #fbbf24;
          margin-bottom: 30px;
          font-weight: bold;
        }
        
        .rating-section {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 40px;
        }
        
        .stars {
          display: flex;
          gap: 5px;
        }
        
        .rating-text {
          font-size: 36px;
          font-weight: bold;
        }
        
        .rating-count {
          font-size: 24px;
          color: #d1d5db;
        }
        
        .attendees {
          margin-top: 25px;
        }
        
        .attendees-title {
          font-size: 22px;
          color: #fbbf24;
          font-weight: bold;
          margin-bottom: 15px;
        }
        
        .attendees-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          align-items: flex-start;
        }
        
        .attendee-item {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          flex: 1;
          max-width: 48%;
        }
        
        .attendee-avatar {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          overflow: hidden;
          flex-shrink: 0;
          background: #4f46e5;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .profile-pic {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .profile-initials {
          color: white;
          font-weight: bold;
          font-size: 18px;
        }
        
        .attendee-info {
          flex: 1;
          min-width: 0;
        }
        
        .attendee-name {
          font-size: 18px;
          color: #e5e7eb;
          font-weight: 600;
          margin-bottom: 4px;
          line-height: 1.2;
        }
        
        .attendee-rating {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .attendee-rating .stars {
          font-size: 14px;
        }
        
        .rating-number {
          font-size: 14px;
          color: #fbbf24;
          font-weight: bold;
        }
        
        .attendee-more {
          font-size: 16px;
          color: #9ca3af;
          font-style: italic;
          padding: 15px 0;
        }
        
        .branding {
          position: absolute;
          bottom: 50px;
          right: 80px;
          font-size: 28px;
          font-weight: bold;
          color: white;
        }
      </style>
    </head>
    <body>
      <div class="pattern"></div>
      <div class="container">
        <div class="book-cover">
          ${data.coverImageUrl ? 
            `<img src="${data.coverImageUrl}" alt="Book Cover" />` : 
            '<span style="color: #9ca3af;">📖</span>'
          }
        </div>
        <div class="content">
          <div class="title">${title}</div>
          <div class="author">by ${author}</div>
          ${data.meetingDate ? `<div class="meeting-date">📅 ${formatDate(data.meetingDate)}</div>` : ''}
          <div class="rating-section">
            <div class="stars">${generateStars(data.rating)}</div>
            <div class="rating-text">${data.rating.toFixed(1)}/5.0</div>
          </div>
          ${data.totalRatings ? `<div class="rating-count">(${data.totalRatings} ratings)</div>` : ''}
          ${generateAttendeesList()}
        </div>
      </div>
      <div class="branding">Bókaklúbburinn</div>
    </body>
    </html>
  `;
}

