interface BookSocialImageData {
  title: string;
  author: string;
  rating: number;
  coverImageUrl?: string;
  totalRatings?: number;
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

  const title = data.title.length > 40 ? data.title.substring(0, 40) + '...' : data.title;
  const author = data.author.length > 30 ? data.author.substring(0, 30) + '...' : data.author;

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
          font-size: 48px;
          font-weight: bold;
          margin-bottom: 20px;
          line-height: 1.2;
        }
        
        .author {
          font-size: 32px;
          color: #e5e7eb;
          margin-bottom: 40px;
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
          <div class="rating-section">
            <div class="stars">${generateStars(data.rating)}</div>
            <div class="rating-text">${data.rating.toFixed(1)}/5.0</div>
          </div>
          ${data.totalRatings ? `<div class="rating-count">(${data.totalRatings} ratings)</div>` : ''}
        </div>
      </div>
      <div class="branding">Bókaklúbburinn</div>
    </body>
    </html>
  `;
}

