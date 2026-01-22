import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IslamicService } from '../../services/islamic.service';

interface ImsakiyaDay {
  day: number;
  fajr: string;
  maghrib: string;
}

@Component({
  selector: 'app-ramadan',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="h-full bg-neutral-950 text-amber-100 flex flex-col font-amiri overflow-hidden">
      <!-- Header -->
      <div class="p-6 text-center border-b border-amber-900/30 bg-gradient-to-b from-neutral-900 to-black z-10 shadow-lg">
        <h2 class="text-3xl font-kufi text-amber-400 mb-1">رمضان مبارك</h2>
        <p class="text-xs text-gray-500">تقبل الله صيامكم وقيامكم</p>
      </div>

      <!-- Tabs -->
      <div class="flex p-2 bg-neutral-900 border-b border-white/5 justify-center gap-4">
         <button (click)="activeTab.set('imsakiya')" class="px-6 py-2 rounded-full text-xs font-bold transition-all"
                 [class.bg-amber-700]="activeTab() === 'imsakiya'" [class.text-white]="activeTab() === 'imsakiya'" [class.bg-neutral-800]="activeTab() !== 'imsakiya'">
            📅 الإمساكية
         </button>
         <button (click)="activeTab.set('fiqh')" class="px-6 py-2 rounded-full text-xs font-bold transition-all"
                 [class.bg-blue-700]="activeTab() === 'fiqh'" [class.text-white]="activeTab() === 'fiqh'" [class.bg-neutral-800]="activeTab() !== 'fiqh'">
            📚 فقه الصيام
         </button>
      </div>

      <div class="flex-1 overflow-y-auto custom-scrollbar p-4 pb-24">
         
         <!-- IMSAKIYA -->
         @if (activeTab() === 'imsakiya') {
             <div class="animate-fade-in space-y-6">
                 <!-- Today Card -->
                 <div class="bg-gradient-to-br from-neutral-900 to-amber-900/40 border border-amber-600/30 rounded-3xl p-8 text-center shadow-lg relative overflow-hidden">
                     <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10"></div>
                     <h3 class="text-amber-200 font-bold mb-6 relative z-10">مواقيت اليوم (بتوقيت مصر)</h3>
                     <div class="flex justify-center gap-12 relative z-10">
                         <div>
                             <p class="text-gray-400 text-xs mb-1">الإمساك (الفجر)</p>
                             <p class="text-3xl font-mono text-white">{{ todayFajr }}</p>
                         </div>
                         <div class="w-px bg-white/10"></div>
                         <div>
                             <p class="text-gray-400 text-xs mb-1">الإفطار (المغرب)</p>
                             <p class="text-3xl font-mono text-amber-400">{{ todayMaghrib }}</p>
                         </div>
                     </div>
                 </div>

                 <!-- List -->
                 <div class="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden">
                     <div class="flex bg-neutral-800 p-3 text-xs font-bold text-gray-400">
                         <div class="flex-1 text-center">اليوم</div>
                         <div class="flex-1 text-center">الفجر</div>
                         <div class="flex-1 text-center">المغرب</div>
                     </div>
                     <div class="divide-y divide-white/5">
                         @for (day of ramadanDays; track day.day) {
                             <div class="flex p-3 text-sm hover:bg-white/5 transition-colors">
                                 <div class="flex-1 text-center text-amber-100 font-bold">{{ day.day }} رمضان</div>
                                 <div class="flex-1 text-center font-mono">{{ day.fajr }}</div>
                                 <div class="flex-1 text-center font-mono text-amber-400">{{ day.maghrib }}</div>
                             </div>
                         }
                     </div>
                 </div>
             </div>
         }

         <!-- FASTING FIQH -->
         @if (activeTab() === 'fiqh') {
             <div class="animate-fade-in space-y-4">
                 @for (topic of fastingBook().topics; track topic.title) {
                     <div class="bg-neutral-900 border border-white/5 rounded-2xl p-6 hover:border-blue-500/30 transition-colors">
                         <h3 class="text-blue-400 font-bold mb-2 text-lg">{{ topic.title }}</h3>
                         <p class="text-gray-300 leading-loose text-sm text-justify">{{ topic.content }}</p>
                     </div>
                 }
                 @if (fastingBook().topics.length === 0) {
                     <div class="text-center text-gray-500 py-10">جاري إضافة المحتوى...</div>
                 }
             </div>
         }

      </div>
    </div>
  `,
  styles: [` .animate-fade-in { animation: fadeIn 0.5s ease-out; } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } } `]
})
export class RamadanComponent implements OnInit {
  service = inject(IslamicService);
  activeTab = signal<'imsakiya' | 'fiqh'>('imsakiya');
  
  ramadanDays: ImsakiyaDay[] = [];
  todayFajr = '--:--';
  todayMaghrib = '--:--';

  // Computed to safely get the fasting book regardless of array index
  fastingBook = computed(() => {
      const book = this.service.fiqhBooks.find(b => b.title.includes('الصيام'));
      return book || { title: 'فقه الصيام', topics: [] };
  });

  ngOnInit() {
      // Get base times from service (Assuming Egypt timings loaded)
      const baseFajr = this.service.prayerTimes().find(p => p.name === 'الفجر')?.time || '04:30';
      const baseMaghrib = this.service.prayerTimes().find(p => p.name === 'المغرب')?.time || '18:00';
      
      this.todayFajr = baseFajr;
      this.todayMaghrib = baseMaghrib;

      // Populate dummy days based on current base time for demo purposes
      // In production, this would calculate times per specific Gregorian date for Ramadan
      for(let i=1; i<=30; i++) {
          this.ramadanDays.push({
              day: i,
              fajr: baseFajr,
              maghrib: baseMaghrib
          });
      }
  }
}