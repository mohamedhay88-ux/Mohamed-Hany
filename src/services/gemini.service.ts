import { Injectable, signal } from '@angular/core';
import { GoogleGenAI } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private readonly API_KEY = process.env['API_KEY'] || 'AIzaSyCrX14J1I_fxxb2dJFcqukjOyCxDfjJ7pc'; 
  private ai: GoogleGenAI;

  isLoading = signal<boolean>(false);
  
  constructor() {
    this.ai = new GoogleGenAI({ apiKey: this.API_KEY });
  }

  // --- 1. Smart Chat (Text, Search, Maps) ---
  async chat(prompt: string, options: { useThinking?: boolean, useSearch?: boolean, useMaps?: boolean } = {}): Promise<{ text: string, mapUrls?: string[], sourceUrls?: string[] }> {
    this.isLoading.set(true);
    try {
      // استخدام الموديل المستقر gemini-2.5-flash لضمان العمل
      let model = 'gemini-2.5-flash'; 
      let config: any = {
        systemInstruction: 'أنت "الباحث الذهبي"، مساعد إسلامي ذكي وموسوعي. إجاباتك دقيقة، موثقة من الكتاب والسنة، وبليغة. لا تفتِ بغير علم.'
      };

      // إعداد الأدوات حسب الحاجة
      if (options.useMaps) {
        config.tools = [{ googleMaps: {} }];
      } else if (options.useSearch) {
        config.tools = [{ googleSearch: {} }];
      }

      const response = await this.ai.models.generateContent({
        model: model,
        contents: prompt,
        config: config
      });

      // Extract Metadata
      const mapUrls: string[] = [];
      const sourceUrls: string[] = [];
      
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      
      if (groundingMetadata?.groundingChunks) {
          groundingMetadata.groundingChunks.forEach((chunk: any) => {
              if (chunk.web?.uri) {
                 if (options.useMaps) mapUrls.push(chunk.web.uri);
                 else sourceUrls.push(chunk.web.uri);
              }
          });
      }

      return { 
        text: response.text || 'عذراً، لم أتمكن من استخلاص إجابة.',
        mapUrls,
        sourceUrls
      };

    } catch (error) {
      console.error('Gemini Chat Error:', error);
      return { text: 'حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة لاحقاً.' };
    } finally {
      this.isLoading.set(false);
    }
  }

  // --- 2. Image Generation ---
  async generateImage(prompt: string, aspectRatio: string = '1:1'): Promise<string | null> {
    this.isLoading.set(true);
    try {
      const response = await this.ai.models.generateImages({
        model: 'imagen-3.0-generate-001', // استخدام موديل الصور المتاح
        prompt: prompt + ' , islamic art style, high quality, golden theme, photorealistic, 8k details',
        config: {
          numberOfImages: 1,
          aspectRatio: aspectRatio as any, 
          outputMimeType: 'image/jpeg'
        }
      });

      const base64 = response.generatedImages?.[0]?.image?.imageBytes;
      return base64 ? `data:image/jpeg;base64,${base64}` : null;
    } catch (error) {
      console.error('Image Gen Error:', error);
      return null;
    } finally {
      this.isLoading.set(false);
    }
  }

  // --- 3. Multimodal Analysis ---
  async analyzeMedia(base64Data: string, mimeType: string, prompt: string): Promise<string> {
    this.isLoading.set(true);
    try {
        const cleanBase64 = base64Data.split(',')[1] || base64Data;
        
        const response = await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: cleanBase64 } },
                    { text: prompt }
                ]
            }
        });
        return response.text || 'لم أتمكن من تحليل الملف.';
    } catch (error) {
        console.error('Analysis Error:', error);
        return 'حدث خطأ في التحليل.';
    } finally {
        this.isLoading.set(false);
    }
  }
}