import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Share2, Copy } from "lucide-react";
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
          description: "Your iOS-optimized social media image has been downloaded!",
        });
      } else {
        // Failed - open HTML preview in new tab
        const htmlPreviewUrl = `/api/books/${bookId}/social-image?format=html`;
        window.open(htmlPreviewUrl, '_blank');
        
        toast({
          title: "Open for Screenshot",
          description: "Perfect for iOS! Open preview in new tab and take a screenshot.",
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
        const response = await fetch(imageUrl);
        
        if (response.ok && response.headers.get('content-type')?.includes('image/png')) {
          // Try to share the actual image file
          const blob = await response.blob();
          const file = new File([blob], `${bookTitle}_review.png`, { type: 'image/png' });
          
          await navigator.share({
            title: `Book Review: ${bookTitle}`,
            text: shareText,
            files: [file],
          });
          
          toast({
            title: "Shared Successfully",
            description: "Image shared successfully!",
          });
        } else {
          // Image generation failed, share text with HTML preview link
          const htmlPreviewUrl = `${window.location.origin}/api/books/${bookId}/social-image?format=html`;
          await navigator.share({
            title: `Book Review: ${bookTitle}`,
            text: `${shareText}\n\nView our review: ${htmlPreviewUrl}`,
            url: shareUrl,
          });
          
          toast({
            title: "Shared Successfully",
            description: "Shared text with preview link!",
          });
        }
      } catch (error) {
        // Final fallback - open HTML preview for manual sharing
        const htmlPreviewUrl = `/api/books/${bookId}/social-image?format=html`;
        window.open(htmlPreviewUrl, '_blank');
        
        toast({
          title: "Preview Opened",
          description: "Opened preview - you can screenshot and share manually.",
        });
      }
    } else {
      // No native sharing support - open HTML preview
      const htmlPreviewUrl = `/api/books/${bookId}/social-image?format=html`;
      window.open(htmlPreviewUrl, '_blank');
      
      toast({
        title: "Preview Opened",
        description: "Opened preview in new tab for manual sharing.",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
          {/* Simple Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2">📱 Perfect for Mobile Screenshots!</h4>
            <p className="text-blue-800 text-sm mb-3">
              Your book review image is optimized for iOS mobile format. Click "Open Preview" below to see the full image in a new tab, then take a screenshot to save and share!
            </p>
            <div className="flex gap-2 text-xs text-blue-700">
              <span>✓ Mobile-friendly format</span>
              <span>✓ Ready for Instagram Stories</span>
              <span>✓ Optimized for sharing</span>
            </div>
          </div>

          {/* Image Preview */}
          <div className="border rounded-lg overflow-hidden bg-gray-50">
            <div className="p-2 text-center text-sm text-gray-600 border-b">
              Preview (optimized for mobile sharing)
            </div>
            <div className="flex justify-center p-4 bg-white">
              <div className="w-[300px] h-[400px] border border-gray-300 rounded-lg bg-white flex items-center justify-center">
                <div className="text-center p-4">
                  <div className="text-lg font-semibold mb-2">📱 Social Image Ready!</div>
                  <div className="text-sm text-gray-600 mb-4">
                    Your beautiful book review image is ready for sharing.
                    Click "Open Full Preview" below to see it in a new tab.
                  </div>
                  <div className="text-xs text-gray-500">
                    600×800 mobile-optimized format
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Action Button */}
          <div className="space-y-3">
            <Button 
              onClick={() => {
                const htmlPreviewUrl = `/api/books/${bookId}/social-image?format=html`;
                window.open(htmlPreviewUrl, '_blank');
                toast({
                  title: "Preview Opened! 📱",
                  description: "Perfect! Now take a screenshot of the opened page to save your image.",
                });
              }} 
              className="w-full h-12 text-lg"
            >
              <Share2 className="h-5 w-5 mr-2" />
              Open Full Preview for Screenshot
            </Button>
            
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={handleDownload} disabled={isLoading} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" />
                Try Download
              </Button>

              <Button onClick={handleCopyImageUrl} variant="outline" size="sm">
                <Copy className="h-4 w-4 mr-1" />
                Copy Link
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}