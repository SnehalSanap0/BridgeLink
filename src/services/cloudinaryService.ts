/**
 * Cloudinary service for image uploads
 * Uses unsigned upload preset for client-side uploads
 */

export interface CloudinaryUploadResponse {
  public_id: string;
  secure_url: string;
  url: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

class CloudinaryService {
  private cloudName: string;
  private socialUploadPreset: string;
  
  constructor() {
    // Use existing Cloudinary cloud name from your .env
    this.cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    // Use separate upload preset for social images, fallback to existing preset
    this.socialUploadPreset = import.meta.env.VITE_CLOUDINARY_SOCIAL_PRESET || 
                              import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 
                              'bridgelink_social';
    
    if (!this.cloudName) {
      console.error('VITE_CLOUDINARY_CLOUD_NAME is not set in environment variables');
    }
  }

  async uploadImage(file: File, folder: string = 'social-posts'): Promise<CloudinaryUploadResponse> {
    try {
      // Validate file
      if (!file.type.startsWith('image/')) {
        throw new Error('Only image files are allowed');
      }
      
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        throw new Error('File size must be less than 5MB');
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', this.socialUploadPreset);
      
      // Only add folder if it's not empty
      if (folder) {
        formData.append('folder', folder);
      }

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Cloudinary upload error:', errorText);
        throw new Error(`Upload failed: ${response.statusText} - ${errorText}`);
      }

      const result: CloudinaryUploadResponse = await response.json();
      return result;
    } catch (error) {
      console.error('Error uploading to Cloudinary:', error);
      throw error;
    }
  }

  async deleteImage(_publicId: string): Promise<void> {
    try {
      // Note: Deletion requires signed requests, typically done on the server
      // In a production app, you'd call your backend API to delete the image
    } catch (error) {
      console.error('Error deleting from Cloudinary:', error);
      throw error;
    }
  }

  // Generate optimized URLs for different use cases
  getOptimizedUrl(publicId: string, options: {
    width?: number;
    height?: number;
    crop?: string;
    quality?: string;
  } = {}): string {
    const {
      width = 800,
      height = 600,
      crop = 'fill',
      quality = 'auto'
    } = options;

    return `https://res.cloudinary.com/${this.cloudName}/image/upload/w_${width},h_${height},c_${crop},q_${quality}/${publicId}`;
  }

  // Get thumbnail URL
  getThumbnailUrl(publicId: string): string {
    return this.getOptimizedUrl(publicId, {
      width: 150,
      height: 150,
      crop: 'fill'
    });
  }

  // Get full-size URL
  getFullSizeUrl(publicId: string): string {
    return `https://res.cloudinary.com/${this.cloudName}/image/upload/${publicId}`;
  }
}

export const cloudinaryService = new CloudinaryService();
