export interface GoogleBookInfo {
  id: string;
  title: string;
  authors: string[];
  description: string;
  pageCount?: number;
  categories?: string[];
  imageLinks?: {
    thumbnail: string;
    smallThumbnail: string;
  };
  industryIdentifiers?: Array<{
    type: string;
    identifier: string;
  }>;
}

export interface GoogleBooksResponse {
  items: Array<{
    id: string;
    volumeInfo: GoogleBookInfo;
  }>;
}

export class GoogleBooksService {
  private apiKey: string;
  private baseUrl = "https://www.googleapis.com/books/v1/volumes";

  constructor() {
    this.apiKey = process.env.GOOGLE_BOOKS_API_KEY || process.env.GOOGLE_API_KEY || "";
  }

  async searchBooks(query: string, authorQuery?: string, maxResults: number = 20): Promise<GoogleBooksResponse> {
    // Try a more specific search first
    let enhancedQuery = query.includes(' ') ? `"${query}"` : query;
    
    // Add author query if provided
    if (authorQuery) {
      enhancedQuery += ` inauthor:"${authorQuery}"`;
    }
    
    const url = `${this.baseUrl}?q=${encodeURIComponent(enhancedQuery)}&maxResults=${maxResults}&key=${this.apiKey}`;
    
    try {
      console.log("Searching Google Books with enhanced query:", enhancedQuery);
      console.log("Google Books API URL:", url.replace(this.apiKey, 'HIDDEN_API_KEY'));
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Google Books API error: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Google Books API response:", { 
        totalItems: data.totalItems, 
        returnedItems: data.items?.length || 0 
      });
      
      // If exact phrase search didn't work well, try multiple fallback strategies
      if (!data.items || data.items.length < 3) {
        console.log("Trying fallback search strategies");
        
        // Strategy 1: Search without quotes
        const fallbackUrl1 = `${this.baseUrl}?q=${encodeURIComponent(query)}&maxResults=${maxResults}&key=${this.apiKey}`;
        const fallbackResponse1 = await fetch(fallbackUrl1);
        if (fallbackResponse1.ok) {
          const fallbackData1 = await fallbackResponse1.json();
          if (fallbackData1.items && fallbackData1.items.length > (data.items?.length || 0)) {
            console.log("Using fallback results (no quotes)");
            return fallbackData1;
          }
        }
        
        // Strategy 2: Search with only author if provided
        if (authorQuery) {
          const fallbackUrl2 = `${this.baseUrl}?q=${encodeURIComponent(`inauthor:"${authorQuery}"`)}&maxResults=${maxResults}&key=${this.apiKey}`;
          const fallbackResponse2 = await fetch(fallbackUrl2);
          if (fallbackResponse2.ok) {
            const fallbackData2 = await fallbackResponse2.json();
            if (fallbackData2.items && fallbackData2.items.length > (data.items?.length || 0)) {
              console.log("Using fallback results (author only)");
              return fallbackData2;
            }
          }
        }
        
        // Strategy 3: Search with individual words from the title
        const words = query.split(' ').filter(word => word.length > 2);
        if (words.length > 1) {
          const fallbackUrl3 = `${this.baseUrl}?q=${encodeURIComponent(words.join(' OR '))}&maxResults=${maxResults}&key=${this.apiKey}`;
          const fallbackResponse3 = await fetch(fallbackUrl3);
          if (fallbackResponse3.ok) {
            const fallbackData3 = await fallbackResponse3.json();
            if (fallbackData3.items && fallbackData3.items.length > (data.items?.length || 0)) {
              console.log("Using fallback results (word search)");
              return fallbackData3;
            }
          }
        }
      }
      
      return data;
    } catch (error) {
      console.error("Error fetching from Google Books API:", error);
      throw error;
    }
  }

  async getBookById(googleBooksId: string): Promise<GoogleBookInfo | null> {
    const url = `${this.baseUrl}/${googleBooksId}?key=${this.apiKey}`;
    
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Google Books API error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.volumeInfo;
    } catch (error) {
      console.error("Error fetching book from Google Books API:", error);
      return null;
    }
  }

  // Calculate match score between our book and Google Books result
  calculateMatchScore(ourBook: { title: string; author: string }, googleBook: GoogleBookInfo): number {
    let score = 0;
    
    const ourTitle = ourBook.title.toLowerCase().trim();
    const googleTitle = googleBook.title.toLowerCase().trim();
    const ourAuthor = ourBook.author.toLowerCase().trim();
    const googleAuthor = (googleBook.authors?.[0] || '').toLowerCase().trim();
    
    // Title matching (60% of score)
    if (ourTitle === googleTitle) {
      score += 60; // Exact match
    } else if (googleTitle.includes(ourTitle) || ourTitle.includes(googleTitle)) {
      const similarity = Math.min(ourTitle.length, googleTitle.length) / Math.max(ourTitle.length, googleTitle.length);
      score += 60 * similarity; // Partial match based on similarity
    }
    
    // Author matching (40% of score)
    if (ourAuthor === googleAuthor) {
      score += 40; // Exact match
    } else if (googleAuthor.includes(ourAuthor) || ourAuthor.includes(googleAuthor)) {
      const similarity = Math.min(ourAuthor.length, googleAuthor.length) / Math.max(ourAuthor.length, googleAuthor.length);
      score += 40 * similarity; // Partial match based on similarity
    }
    
    // Bonus points for having multiple authors match
    if (googleBook.authors && googleBook.authors.length > 1) {
      for (const author of googleBook.authors) {
        if (author.toLowerCase().includes(ourAuthor) || ourAuthor.includes(author.toLowerCase())) {
          score += 10;
          break;
        }
      }
    }
    
    return Math.min(score, 100); // Cap at 100
  }

  extractBookInfo(volumeInfo: GoogleBookInfo): {
    title: string;
    author: string;
    isbn: string | null;
    imageUrl: string | null;
    description: string | null;
    pageCount: number | null;
    categories: string[] | null;
  } {
    // Force HTTPS for Google Books image URLs to avoid mixed content warnings
    const originalImageUrl = volumeInfo.imageLinks?.thumbnail || volumeInfo.imageLinks?.smallThumbnail || null;
    const secureImageUrl = originalImageUrl ? originalImageUrl.replace('http://', 'https://') : null;

    return {
      title: volumeInfo.title || "Unknown Title",
      author: volumeInfo.authors?.join(", ") || "Unknown Author",
      isbn: volumeInfo.industryIdentifiers?.find(id => id.type === "ISBN_13")?.identifier || 
            volumeInfo.industryIdentifiers?.find(id => id.type === "ISBN_10")?.identifier || 
            null,
      imageUrl: secureImageUrl,
      description: volumeInfo.description || null,
      pageCount: volumeInfo.pageCount || null,
      categories: volumeInfo.categories || null,
    };
  }
}

export const googleBooksService = new GoogleBooksService();
