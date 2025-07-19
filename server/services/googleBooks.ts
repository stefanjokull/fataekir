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
    const searchStrategies = [];
    
    // Strategy 1: Exact phrase with author (if provided)
    if (authorQuery) {
      const exactWithAuthor = `"${query}" inauthor:"${authorQuery}"`;
      searchStrategies.push({ query: exactWithAuthor, description: "exact title with author" });
    }
    
    // Strategy 2: Exact phrase without author
    const exactTitle = query.includes(' ') ? `"${query}"` : query;
    searchStrategies.push({ query: exactTitle, description: "exact title" });
    
    // Strategy 3: Title words + author (if provided)
    if (authorQuery) {
      const titleWordsWithAuthor = `${query} inauthor:"${authorQuery}"`;
      searchStrategies.push({ query: titleWordsWithAuthor, description: "title words with author" });
    }
    
    // Strategy 4: Just the title words
    searchStrategies.push({ query: query, description: "title words only" });
    
    // Strategy 5: Individual words with OR
    const words = query.split(' ').filter(word => word.length > 2);
    if (words.length > 1) {
      searchStrategies.push({ query: words.join(' OR '), description: "individual words with OR" });
    }
    
    // Strategy 6: Author only (if provided)
    if (authorQuery) {
      searchStrategies.push({ query: `inauthor:"${authorQuery}"`, description: "author only" });
    }
    
    // Strategy 7: Combined title and author without quotes
    if (authorQuery) {
      searchStrategies.push({ query: `${query} ${authorQuery}`, description: "title and author combined" });
    }
    
    // Try each strategy until we get good results
    for (const strategy of searchStrategies) {
      try {
        const url = `${this.baseUrl}?q=${encodeURIComponent(strategy.query)}&maxResults=${maxResults}&key=${this.apiKey}`;
        
        console.log(`Trying search strategy: ${strategy.description}`);
        console.log("Query:", strategy.query);
        console.log("URL:", url.replace(this.apiKey, 'HIDDEN_API_KEY'));
        
        const response = await fetch(url);
        if (!response.ok) {
          console.log(`Strategy "${strategy.description}" failed with status: ${response.status}`);
          continue;
        }
        
        const data = await response.json();
        console.log("Google Books API response:", { 
          strategy: strategy.description,
          totalItems: data.totalItems, 
          returnedItems: data.items?.length || 0 
        });
        
        // Return results if we have a decent number of items
        if (data.items && data.items.length >= 1) {
          console.log(`Using results from strategy: ${strategy.description}`);
          return data;
        }
      } catch (error) {
        console.error(`Error with strategy "${strategy.description}":`, error);
        continue;
      }
    }
    
    // If all strategies failed, return empty result
    console.log("All search strategies failed");
    return { items: [], totalItems: 0 };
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
