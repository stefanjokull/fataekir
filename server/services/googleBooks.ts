export interface GoogleBookInfo {
  id: string;
  title: string;
  authors: string[];
  description: string;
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

  async searchBooks(query: string, maxResults: number = 10): Promise<GoogleBooksResponse> {
    const url = `${this.baseUrl}?q=${encodeURIComponent(query)}&maxResults=${maxResults}&key=${this.apiKey}`;
    
    try {
      console.log("Searching Google Books with query:", query);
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

  extractBookInfo(volumeInfo: GoogleBookInfo): {
    title: string;
    author: string;
    isbn: string | null;
    coverImageUrl: string | null;
    description: string | null;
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
      coverImageUrl: secureImageUrl,
      description: volumeInfo.description || null,
    };
  }
}

export const googleBooksService = new GoogleBooksService();
