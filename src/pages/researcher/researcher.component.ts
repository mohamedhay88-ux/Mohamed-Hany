import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeminiService } from '../../services/gemini.service';

@Component({
  selector: 'app-researcher',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-full flex flex-col pb-24 bg-neutral-950 font-amiri overflow-hidden">
      <!-- Header -->
      <div class="bg-neutral-900 border-b border-amber-900/30 p-4 shadow-lg z-20 flex justify-between items-center">
         <h2 class="text-2xl font-kufi text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">الباحث الإسلامي الذكي</h2>
         <span class="text-[10px] bg-amber-900/20 text-amber-500 border border-amber-900/50 px-2 py-1 rounded font-mono">AI PRO</span>
      </div>

      <!-- Chat Area -->
      <div class="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
         @if (chatHistory().length === 0) {
             <div class="flex flex-col items-center justify-center h-full text-center opacity-60">
                 <div class="w-24 h-24 bg-gradient-to-br from-amber-900/20 to-neutral-800 rounded-full flex items-center justify-center mb-6 text-5xl animate-pulse-slow border border-white/5">💡</div>
                 <h3 class="text-amber-100 font-bold mb-2 text-xl">مرحباً بك</h3>
                 <p class="text-sm text-gray-400 max-w-xs leading-relaxed">اسألني في الفقه، العقيدة، أو التفسير.<br>أنا مدعم بأحدث تقنيات الذكاء الاصطناعي.</p>
             </div>
         }

         @for (msg of chatHistory(); track $index) {
             <div class="flex gap-3 animate-fade-in" [class.flex-row-reverse]="msg.role === 'user'">
                 <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 border border-white/10" 
                      [class.bg-amber-700]="msg.role === 'model'" 
                      [class.bg-neutral-700]="msg.role === 'user'">
                   {{ msg.role === 'user' ? '👤' : '🤖' }}
                 </div>
                 <div class="p-4 rounded-2xl text-sm leading-relaxed shadow-sm max-w-[85%]"
                      [class.bg-neutral-800]="msg.role === 'model'"
                      [class.rounded-tr-none]="msg.role === 'model'"
                      [class.border]="msg.role === 'model'"
                      [class.border-white-5]="msg.role === 'model'"
                      [class.bg-amber-900]="msg.role === 'user'"
                      [class.rounded-tl-none]="msg.role === 'user'"
                      [class.text-amber-50]="msg.role === 'model'"
                      [class.text-white]="msg.role === 'user'">
                   {{ msg.text }}
                 </div>
             </div>
         }
         
         @if (gemini.isLoading()) {
             <div class="flex justify-center p-4">
                 <div class="flex gap-1">
                     <span class="w-2 h-2 bg-amber-500 rounded-full animate-bounce"></span>
                     <span class="w-2 h-2 bg-amber-500 rounded-full animate-bounce delay-100"></span>
                     <span class="w-2 h-2 bg-amber-500 rounded-full animate-bounce delay-200"></span>
                 </div>
             </div>
         }
      </div>

      <!-- Input Area -->
      <div class="p-4 bg-neutral-900 border-t border-white/5">
          <div class="flex gap-2">
              <input [(ngModel)]="userInput" (keyup.enter)="sendMessage()" type="text" placeholder="اكتب سؤالك هنا..." 
                     class="flex-1 bg-black/40 text-white rounded-xl px-4 py-3 border border-neutral-700 focus:border-amber-500 outline-none text-sm shadow-inner">
              <button (click)="sendMessage()" [disabled]="!userInput.trim() || gemini.isLoading()"
                      class="bg-amber-600 hover:bg-amber-500 text-white w-12 rounded-xl flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg">
                  ➤
              </button>
          </div>
      </div>
    </div>
  `,
  styles: [` .animate-fade-in { animation: fadeIn 0.3s ease-out; } @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } } `]
})
export class ResearcherComponent {
  gemini = inject(GeminiService);
  userInput = '';
  chatHistory = signal<{role: 'user' | 'model', text: string}[]>([]);

  async sendMessage() {
    if (!this.userInput.trim()) return;
    const text = this.userInput;
    this.userInput = '';
    
    this.chatHistory.update(p => [...p, { role: 'user', text }]);
    // Use Thinking model for deep religious queries
    const res = await this.gemini.chat(text, { useThinking: true }); 
    this.chatHistory.update(p => [...p, { role: 'model', text: res.text }]);
  }
}