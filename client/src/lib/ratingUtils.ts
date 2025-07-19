import React from "react";
import { Star } from "lucide-react";

// Get heat color based on rating (1-5 scale)
export const getRatingHeatColor = (rating: number) => {
  if (rating >= 4.5) return "text-green-500 fill-green-500"; // Excellent - Green
  if (rating >= 4.0) return "text-green-400 fill-green-400"; // Very Good - Light Green  
  if (rating >= 3.5) return "text-yellow-500 fill-yellow-500"; // Good - Yellow
  if (rating >= 3.0) return "text-orange-500 fill-orange-500"; // Fair - Orange
  if (rating >= 2.5) return "text-orange-600 fill-orange-600"; // Poor - Dark Orange
  if (rating >= 2.0) return "text-red-500 fill-red-500"; // Bad - Red
  return "text-red-600 fill-red-600"; // Very Bad - Dark Red
};

// Render heat-colored stars for a rating
export const renderHeatColoredStars = (rating: number, size: string = "w-4 h-4") => {
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasDecimal = rating % 1 !== 0;
  const heatColor = getRatingHeatColor(rating);
  
  // Full stars with heat color
  for (let i = 0; i < fullStars; i++) {
    stars.push(
      React.createElement(Star, { key: i, className: `${size} ${heatColor}` })
    );
  }
  
  // Partial star with heat color
  if (hasDecimal) {
    stars.push(
      React.createElement(Star, { key: "decimal", className: `${size} ${heatColor} opacity-50` })
    );
  }
  
  // Empty stars
  const emptyStars = 5 - Math.ceil(rating);
  for (let i = 0; i < emptyStars; i++) {
    stars.push(
      React.createElement(Star, { key: `empty-${i}`, className: `${size} text-gray-300 fill-gray-300` })
    );
  }
  
  return stars;
};

// Get text color for rating displays (for non-star elements)
export const getRatingTextColor = (rating: number) => {
  if (rating >= 4.5) return "text-green-600";
  if (rating >= 4.0) return "text-green-500";
  if (rating >= 3.5) return "text-yellow-600";
  if (rating >= 3.0) return "text-orange-600";
  if (rating >= 2.5) return "text-orange-700";
  if (rating >= 2.0) return "text-red-500";
  return "text-red-600";
};