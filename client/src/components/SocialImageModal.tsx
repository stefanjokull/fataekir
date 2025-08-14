import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Share2, Copy, Facebook, Twitter, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SocialImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookId: number;
  bookTitle: string;
}

export function SocialImageModal({ isOpen, onClose, bookId, bookTitle }: SocialImageModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  
  const imageUrl = `/api/books/${bookId}/social-image`;
  const shareText = `Check out our book club review of "${bookTitle}" on Bókaklúbburinn!`;
  const shareUrl = window.location.origin;

  const handleDownload = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(imageUrl);
      
      if (response.ok && response.headers.get('content-type')?.includes('image/png')) {
        // Success - download the image
        const blob = await response.blob();
        
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `${bookTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_social_image.png`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        toast({
          title: "Download Started",
          description: "Your social media image has been downloaded!",
        });
      } else {
        // Failed - open HTML preview in new tab
        const htmlPreviewUrl = `/api/books/${bookId}/social-image?format=html`;
        window.open(htmlPreviewUrl, '_blank');
        
        toast({
          title: "Preview Opened",
          description: "Image generation failed. Opened HTML preview in new tab - you can print or screenshot this.",
          variant: "default",
        });
      }
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "There was an error accessing the social image.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyImageUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${imageUrl}`);
      toast({
        title: "Link Copied",
        description: "Image URL has been copied to clipboard!",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Could not copy to clipboard.",
        variant: "destructive",
      });
    }
  };

  const handleShareFacebook = () => {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;
    window.open(fbUrl, '_blank', 'width=600,height=400');
  };

  const handleShareTwitter = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(twitterUrl, '_blank', 'width=600,height=400');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        // First, fetch the image as a blob
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], `${bookTitle}_review.png`, { type: 'image/png' });
        
        await navigator.share({
          title: `Book Review: ${bookTitle}`,
          text: shareText,
          files: [file],
          url: shareUrl,
        });
        
        toast({
          title: "Shared Successfully",
          description: "Content has been shared!",
        });
      } catch (error) {
        // Fallback to URL sharing if file sharing fails
        try {
          await navigator.share({
            title: `Book Review: ${bookTitle}`,
            text: shareText,
            url: shareUrl,
          });
        } catch (fallbackError) {
          handleCopyImageUrl();
        }
      }
    } else {
      handleCopyImageUrl();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Book Review
          </DialogTitle>
          <DialogDescription>
            Share this beautiful book review image on social media to showcase your book club's thoughts on "{bookTitle}".
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Image Preview */}
          <div className="flex justify-center">
            <div className="relative">
              <img
                src={imageUrl}
                alt={`Social media image for ${bookTitle}`}
                className="max-w-full h-auto rounded-lg shadow-lg border"
                style={{ maxHeight: '300px' }}
                onError={(e) => {
                  // If image fails to load, show HTML preview
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const iframe = document.createElement('iframe');
                  iframe.src = imageUrl;
                  iframe.style.width = '600px';
                  iframe.style.height = '315px';
                  iframe.style.border = '1px solid #ccc';
                  iframe.style.borderRadius = '8px';
                  target.parentNode?.appendChild(iframe);
                }}
              />
              {isLoading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
                  <div className="text-white">Loading...</div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button onClick={handleDownload} disabled={isLoading} className="w-full">
              <Download className="h-4 w-4 mr-2" />
              Download Image
            </Button>

            <Button onClick={handleNativeShare} variant="outline" className="w-full">
              <Share2 className="h-4 w-4 mr-2" />
              {navigator.share ? 'Share' : 'Copy Link'}
            </Button>

            <Button onClick={handleShareFacebook} variant="outline" className="w-full">
              <Facebook className="h-4 w-4 mr-2" />
              Share on Facebook
            </Button>

            <Button onClick={handleShareTwitter} variant="outline" className="w-full">
              <Twitter className="h-4 w-4 mr-2" />
              Share on Twitter
            </Button>
          </div>

          {/* Additional Actions */}
          <div className="border-t pt-4">
            <Button onClick={handleCopyImageUrl} variant="ghost" size="sm" className="w-full">
              <Copy className="h-4 w-4 mr-2" />
              Copy Image URL
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}