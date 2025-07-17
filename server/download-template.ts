import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Copy the template file to a publicly accessible location
const templatePath = '/home/runner/workspace/book_club_import_template.xlsx';
const publicPath = path.join(__dirname, '../client/public/book_club_import_template.xlsx');

try {
  // Ensure the public directory exists
  const publicDir = path.dirname(publicPath);
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  
  // Copy the template file
  fs.copyFileSync(templatePath, publicPath);
  console.log('Template copied to public directory');
  console.log('Template available at: /book_club_import_template.xlsx');
} catch (error) {
  console.error('Error copying template:', error);
}