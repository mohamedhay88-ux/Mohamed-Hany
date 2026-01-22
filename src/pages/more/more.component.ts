import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IslamicService, Story, TasbihItem } from '../../services/islamic.service';

type Section = 'menu' | 'wird' | 'stories' | 'fiqh' | 'hadith' | 'duas' | 'zakat' | 'sebha' | 'learning';

@Component({
  selector: 'app-more',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-full bg-neutral-950 overflow-y-auto pb-32 custom-scrollbar relative font-amiri">
      <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-[0.03] pointer-events-none"></div>

      <!-- Header -->
      <div class="sticky top-0 bg-neutral-900/95 backdrop-blur z-20 border-b border-amber-900/30 p-4 shadow-lg flex items-center gap-3">
         @if (activeSection() !== 'menu') {
             <button (click)="resetSection()" class="text-amber-500 hover:bg-white/5 p-2 rounded-full transform hover:-translate-x-1 transition-transform">➜</button>
         }
         <div class="flex-1">
             <h2 class="text-2xl font-kufi text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">
                 {{ getSectionTitle() }}
             </h2>
         </div>
      </div>

      <!-- Sticky Search Bar (Only inside lists) -->
      @if (activeSection() !== 'menu' && activeSection() !== 'wird' && activeSection() !== 'zakat' && activeSection() !== 'sebha' && activeSection() !== 'learning') {
          <div class="sticky top-[73px] z-10 p-4 bg-neutral-950/80 backdrop-blur-md">
              <input type="text" [(ngModel)]="searchText" placeholder="ابحث في المحتوى..." 
                     class="w-full bg-neutral-800 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-amber-500 outline-none shadow-inner">
          </div>
      }

      <div class="p-4 max-w-4xl mx-auto min-h-[calc(100vh-150px)]">
      
        <!-- MAIN MENU -->
        @if (activeSection() === 'menu') {
            <div class="grid grid-cols-2 gap-4 animate-fade-in">
                
                <!-- Daily Wird (Featured) -->
                <div (click)="activeSection.set('wird')" class="col-span-2 bg-gradient-to-r from-amber-900 to-orange-900 rounded-3xl p-6 relative overflow-hidden cursor-pointer shadow-xl hover:scale-[1.01] transition-transform group border border-amber-600/30">
                    <div class="absolute -right-5 -bottom-5 text-9xl opacity-10 group-hover:opacity-20 transition-opacity">📖</div>
                    <div class="relative z-10">
                        <div class="flex items-center justify-between mb-2">
                            <h3 class="text-2xl font-kufi font-bold text-white">الورد القرآني اليومي</h3>
                            <span class="text-xs bg-amber-500/20 px-3 py-1 rounded-full text-amber-300 border border-amber-500/30">متجدد</span>
                        </div>
                        <p class="text-amber-100/80 text-sm mb-4">وردك اليومي لختم القرآن الكريم في شهر.</p>
                        <div class="bg-black/30 rounded-xl p-3 inline-block">
                           <span class="text-amber-400 font-bold block">{{ service.dailyWird().surahs }}</span>
                           <span class="text-xs text-gray-400">صفحات {{ service.dailyWird().pages }}</span>
                        </div>
                    </div>
                </div>

                <!-- Tasbih Widget -->
                <div (click)="activeSection.set('sebha')" class="col-span-2 md:col-span-1 bg-gradient-to-br from-neutral-800 to-neutral-900 border border-amber-500/30 rounded-2xl p-5 hover:border-amber-500/60 transition-all cursor-pointer group flex items-center justify-between">
                     <div>
                        <h4 class="font-bold text-amber-100 text-lg">السبحة الإلكترونية</h4>
                        <p class="text-xs text-gray-400 mt-1">عداد أذكار وتسبيح</p>
                     </div>
                     <div class="text-4xl group-hover:scale-110 transition-transform">📿</div>
                </div>

                <!-- Learning Widget -->
                <div (click)="activeSection.set('learning')" class="col-span-2 md:col-span-1 bg-gradient-to-br from-neutral-800 to-neutral-900 border border-amber-500/30 rounded-2xl p-5 hover:border-amber-500/60 transition-all cursor-pointer group flex items-center justify-between">
                     <div>
                        <h4 class="font-bold text-amber-100 text-lg">تعليم الصلاة</h4>
                        <p class="text-xs text-gray-400 mt-1">الوضوء، الفروض، والمحرمات</p>
                     </div>
                     <div class="text-4xl group-hover:scale-110 transition-transform">🕌</div>
                </div>

                <!-- Sections Grid -->
                <div (click)="activeSection.set('fiqh')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 transition-all cursor-pointer group">
                    <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">📚</div>
                    <h4 class="font-bold text-amber-100">فقه الصيام والعبادات</h4>
                    <p class="text-[10px] text-gray-500 mt-1">أحكام مفصلة</p>
                </div>

                <div (click)="activeSection.set('hadith')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 transition-all cursor-pointer group">
                    <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">ﷺ</div>
                    <h4 class="font-bold text-amber-100">صحيح البخاري ومسلم</h4>
                    <p class="text-[10px] text-gray-500 mt-1">الأحاديث الصحيحة فقط</p>
                </div>
                
                <div (click)="activeSection.set('stories')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 transition-all cursor-pointer group">
                    <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">📜</div>
                    <h4 class="font-bold text-amber-100">القصص والتاريخ</h4>
                    <p class="text-[10px] text-gray-500 mt-1">مكتبة شاملة</p>
                </div>

                <div (click)="activeSection.set('duas')" class="bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-amber-500/50 transition-all cursor-pointer group">
                    <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">🤲</div>
                    <h4 class="font-bold text-amber-100">الأذكار الشاملة</h4>
                    <p class="text-[10px] text-gray-500 mt-1">أذكار الصباح، المساء، وكافة الأحوال</p>
                </div>

                <div (click)="activeSection.set('zakat')" class="col-span-2 bg-neutral-900 border border-white/5 rounded-2xl p-5 hover:border-green-500/50 transition-all cursor-pointer flex items-center justify-between">
                    <div class="flex items-center gap-4">
                        <div class="text-3xl">⚖️</div>
                        <div>
                            <h4 class="font-bold text-green-100">حاسبة الزكاة الدقيقة</h4>
                            <p class="text-xs text-gray-500">حساب نصاب الذهب والمال</p>
                        </div>
                    </div>
                    <span class="text-xs bg-green-900/30 text-green-400 px-3 py-1 rounded-full">محسنة</span>
                </div>
            </div>
        }

        <!-- SEBHA (ELECTRONIC TASBIH) -->
        @if (activeSection() === 'sebha') {
            <div class="animate-fade-in flex flex-col items-center justify-center min-h-[60vh] relative z-10">
                 
                 <!-- Decorative Background Glow -->
                 <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-amber-600/10 blur-[80px] rounded-full pointer-events-none"></div>

                 <!-- Dhikr Selector -->
                 <div class="w-full max-w-sm mb-8 z-20">
                     <div class="relative">
                        <select (change)="resetTasbih($event)" class="w-full bg-neutral-900/90 backdrop-blur-md border border-amber-500/30 text-amber-100 rounded-2xl p-4 pr-10 font-bold outline-none text-center appearance-none shadow-[0_4px_20px_rgba(0,0,0,0.5)] focus:border-amber-500 transition-colors cursor-pointer text-lg font-kufi">
                            @for(item of service.tasbihAzkar; track item.text) {
                                <option [value]="item.text" class="bg-neutral-900 py-2">{{ item.text }}</option>
                            }
                        </select>
                        <div class="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500 pointer-events-none">▼</div>
                     </div>
                 </div>

                 <!-- Counter Ring (Interactive Area) -->
                 <button (click)="incrementTasbih()" class="relative w-72 h-72 rounded-full bg-gradient-to-br from-[#1a1a1a] to-black shadow-[0_10px_30px_rgba(0,0,0,0.8),inset_0_2px_5px_rgba(255,255,255,0.1)] flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all duration-150 group select-none outline-none z-20 ring-1 ring-white/5">
                      
                      <!-- Inner Glow -->
                      <div class="absolute inset-4 rounded-full bg-black/40 shadow-inner"></div>
                      
                      <!-- Progress Ring SVG -->
                      <svg class="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none filter drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                          <!-- Track -->
                          <circle cx="144" cy="144" r="125" stroke="rgba(255,255,255,0.03)" stroke-width="12" fill="none" />
                          
                          <!-- Progress -->
                          <circle cx="144" cy="144" r="125" stroke="url(#goldGradientSebha)" stroke-width="12" fill="none" 
                                  [attr.stroke-dasharray]="785" 
                                  [attr.stroke-dashoffset]="tasbihProgressOffset()" 
                                  stroke-linecap="round" class="transition-all duration-300 ease-out"/>
                          
                          <defs>
                            <linearGradient id="goldGradientSebha" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#fbbf24" />
                                <stop offset="100%" stop-color="#d97706" />
                            </linearGradient>
                          </defs>
                      </svg>
                      
                      <!-- Count Display -->
                      <div class="relative z-10 flex flex-col items-center">
                          <span class="text-8xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-400 drop-shadow-sm tracking-tighter">{{ tasbihCount() }}</span>
                          
                          <div class="flex items-center gap-2 mt-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
                             <span class="text-xs text-amber-500/80 font-kufi">الهدف</span>
                             <span class="text-sm font-bold text-amber-400 font-mono">{{ currentTasbihItem().count > 0 ? currentTasbihItem().count : '∞' }}</span>
                          </div>
                      </div>
                      
                      <!-- Click Feedback Ripple (Pure CSS/HTML) -->
                      <div class="absolute inset-0 rounded-full bg-amber-500/5 opacity-0 group-active:opacity-100 transition-opacity duration-75"></div>
                 </button>

                 <!-- Controls -->
                 <div class="flex gap-6 mt-12 z-20">
                     <button (click)="resetCount()" class="group flex flex-col items-center gap-2 text-gray-500 hover:text-amber-500 transition-colors">
                         <div class="w-12 h-12 rounded-full bg-neutral-900 border border-white/10 flex items-center justify-center group-hover:border-amber-500/50 group-hover:bg-amber-500/10 transition-all shadow-lg">
                             <span class="text-xl group-hover:rotate-180 transition-transform duration-500">↺</span>
                         </div>
                         <span class="text-[10px] font-bold">تصفير</span>
                     </button>
                     
                     <button (click)="toggleVibration()" class="group flex flex-col items-center gap-2 text-gray-500 hover:text-amber-500 transition-colors">
                         <div class="w-12 h-12 rounded-full bg-neutral-900 border border-white/10 flex items-center justify-center group-hover:border-amber-500/50 group-hover:bg-amber-500/10 transition-all shadow-lg">
                             <span class="text-xl">{{ isVibrationEnabled() ? '📳' : '🔕' }}</span>
                         </div>
                         <span class="text-[10px] font-bold">{{ isVibrationEnabled() ? 'الاهتزاز مفعل' : 'صامت' }}</span>
                     </button>
                 </div>
                 
                 <p class="text-xs text-neutral-600 mt-6 font-kufi">اضغط على الدائرة للتسبيح</p>
            </div>
        }

        <!-- LEARNING (Wudu, Salah, Fard, Haram) -->
        @if (activeSection() === 'learning') {
            <div class="animate-fade-in space-y-6">
                <!-- Tabs -->
                <div class="flex flex-wrap gap-2 justify-center">
                    <button (click)="learningTab.set('wudu')" [class.bg-amber-600]="learningTab() === 'wudu'" class="px-4 py-2 rounded-xl text-sm font-bold bg-neutral-800 transition-colors">الوضوء</button>
                    <button (click)="learningTab.set('salah')" [class.bg-amber-600]="learningTab() === 'salah'" class="px-4 py-2 rounded-xl text-sm font-bold bg-neutral-800 transition-colors">الصلاة</button>
                    <button (click)="learningTab.set('obligations')" [class.bg-amber-600]="learningTab() === 'obligations'" class="px-4 py-2 rounded-xl text-sm font-bold bg-neutral-800 transition-colors">الفروض</button>
                    <button (click)="learningTab.set('prohibitions')" [class.bg-red-900]="learningTab() === 'prohibitions'" class="px-4 py-2 rounded-xl text-sm font-bold bg-neutral-800 transition-colors">المحرمات</button>
                </div>

                <!-- Content -->
                <div class="bg-neutral-900 border border-white/5 rounded-3xl p-6 min-h-[50vh]">
                     @if (learningTab() === 'wudu') {
                         <h3 class="text-2xl font-kufi text-amber-400 mb-6 text-center border-b border-white/5 pb-4">صفة الوضوء الصحيح</h3>
                         <div class="space-y-6">
                             @for (step of service.learningContent.wudu; track step.title; let i = $index) {
                                 <div class="flex gap-4">
                                     <div class="w-8 h-8 rounded-full bg-amber-900/40 text-amber-500 flex items-center justify-center font-bold shrink-0">{{ i + 1 }}</div>
                                     <div>
                                         <h4 class="font-bold text-white text-lg mb-1">{{ step.title }}</h4>
                                         <ul class="list-disc list-inside text-gray-400 text-sm leading-loose">
                                             @for (s of step.steps; track s) { <li>{{ s }}</li> }
                                         </ul>
                                     </div>
                                 </div>
                             }
                         </div>
                     }

                     @if (learningTab() === 'salah') {
                        <h3 class="text-2xl font-kufi text-amber-400 mb-6 text-center border-b border-white/5 pb-4">صفة الصلاة</h3>
                        <div class="space-y-6">
                            @for (step of service.learningContent.salah; track step.title) {
                                <div class="bg-black/20 p-4 rounded-xl border border-white/5">
                                    <h4 class="font-bold text-amber-200 text-lg mb-2">{{ step.title }}</h4>
                                    <ul class="list-disc list-inside text-gray-400 text-sm leading-loose">
                                        @for (s of step.steps; track s) { <li>{{ s }}</li> }
                                    </ul>
                                </div>
                            }
                        </div>
                    }

                    @if (learningTab() === 'obligations') {
                        <h3 class="text-2xl font-kufi text-green-400 mb-6 text-center border-b border-white/5 pb-4">الواجبات والفروض</h3>
                        <div class="space-y-4">
                            @for (step of service.learningContent.obligations; track step.title) {
                                <ul class="space-y-3">
                                    @for (s of step.steps; track s) {
                                        <li class="flex items-center gap-3 bg-green-900/10 p-3 rounded-lg border border-green-500/20">
                                            <span class="text-green-500">✓</span>
                                            <span class="text-gray-200">{{ s }}</span>
                                        </li>
                                    }
                                </ul>
                            }
                        </div>
                    }

                    @if (learningTab() === 'prohibitions') {
                        <h3 class="text-2xl font-kufi text-red-500 mb-6 text-center border-b border-white/5 pb-4">المحرمات والكبائر (للاجتناب)</h3>
                        <div class="space-y-4">
                            @for (step of service.learningContent.prohibitions; track step.title) {
                                <ul class="space-y-3">
                                    @for (s of step.steps; track s) {
                                        <li class="flex items-center gap-3 bg-red-900/10 p-3 rounded-lg border border-red-500/20">
                                            <span class="text-red-500">⚠</span>
                                            <span class="text-gray-200">{{ s }}</span>
                                        </li>
                                    }
                                </ul>
                            }
                        </div>
                    }
                </div>
            </div>
        }

        <!-- DAILY WIRD DETAIL -->
        @if (activeSection() === 'wird') {
            <div class="animate-fade-in flex flex-col items-center min-h-[50vh]">
                
                @if (!wirdData() && !isLoadingWird) {
                    <div class="space-y-6 text-center mt-10">
                        <div class="relative w-32 h-32 flex items-center justify-center mx-auto">
                            <div class="absolute inset-0 border-4 border-amber-900/30 rounded-full animate-spin-slow"></div>
                            <div class="absolute inset-0 border-t-4 border-amber-500 rounded-full animate-spin"></div>
                            <div class="text-4xl">📖</div>
                        </div>
                        
                        <h3 class="text-3xl font-bold text-amber-400 font-kufi">وردك اليومي</h3>
                        <p class="text-gray-400 max-w-sm mx-auto">لختم القرآن الكريم في شهر واحد، اقرأ هذا الجزء اليوم.</p>
                        
                        <div class="bg-neutral-900 border border-amber-500/30 p-8 rounded-3xl w-full max-w-md shadow-2xl relative overflow-hidden mx-auto">
                            <div class="absolute top-0 right-0 w-20 h-20 bg-amber-500/10 rounded-bl-full"></div>
                            
                            <h2 class="text-5xl font-bold text-white mb-2">{{ service.dailyWird().juz }}</h2>
                            <p class="text-amber-500 font-kufi text-xl mb-6">الجزء</p>
                            
                            <div class="space-y-4">
                                <div class="flex justify-between items-center border-b border-white/10 pb-3">
                                    <span class="text-gray-400">النطاق</span>
                                    <span class="text-white font-mono">{{ service.dailyWird().pages }}</span>
                                </div>
                                <div class="flex justify-between items-center">
                                    <span class="text-gray-400">التلاوة</span>
                                    <span class="text-amber-300 font-bold">{{ service.dailyWird().surahs }}</span>
                                </div>
                            </div>
                        </div>

                        <button (click)="loadWird()" class="bg-amber-600 hover:bg-amber-500 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2 mx-auto">
                            <span>📖</span>
                            قراءة الورد الآن
                        </button>
                    </div>
                }

                @if (isLoadingWird) {
                    <div class="flex flex-col items-center mt-20 gap-4">
                        <div class="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-amber-500">جاري تحميل الآيات...</p>
                    </div>
                }

                @if (wirdData()) {
                    <div class="w-full max-w-3xl space-y-8 pb-20 mt-4">
                        @for (ayah of wirdData().ayahs; track ayah.number) {
                            <div class="text-center group hover:bg-white/5 p-4 rounded-xl transition-colors">
                                <div class="text-3xl font-amiri leading-[2.5] text-amber-100 dir-rtl">
                                    {{ ayah.text }}
                                    <span class="text-amber-500 text-2xl mx-2 font-mono">۝{{ ayah.numberInSurah }}</span>
                                </div>
                                <div class="text-xs text-gray-500 mt-2">
                                    {{ ayah.surah.name }}
                                </div>
                            </div>
                        }
                        <div class="text-center pt-8">
                            <button (click)="wirdData.set(null)" class="text-amber-500 underline text-sm">إغلاق القراءة</button>
                        </div>
                    </div>
                }

            </div>
        }

        <!-- STORIES -->
        @if (activeSection() === 'stories') {
             <div class="space-y-6 animate-fade-in">
                 <!-- Filter Tabs -->
                 <div class="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                    <button (click)="storyFilter.set('all')" [class.bg-amber-600]="storyFilter() === 'all'" class="px-3 py-1 bg-neutral-800 rounded-full text-xs whitespace-nowrap">الكل</button>
                    <button (click)="storyFilter.set('prophets')" [class.bg-amber-600]="storyFilter() === 'prophets'" class="px-3 py-1 bg-neutral-800 rounded-full text-xs whitespace-nowrap">قصص الأنبياء</button>
                    <button (click)="storyFilter.set('sahaba')" [class.bg-amber-600]="storyFilter() === 'sahaba'" class="px-3 py-1 bg-neutral-800 rounded-full text-xs whitespace-nowrap">الصحابة</button>
                    <button (click)="storyFilter.set('mothers')" [class.bg-amber-600]="storyFilter() === 'mothers'" class="px-3 py-1 bg-neutral-800 rounded-full text-xs whitespace-nowrap">أمهات المؤمنين</button>
                    <button (click)="storyFilter.set('battles')" [class.bg-amber-600]="storyFilter() === 'battles'" class="px-3 py-1 bg-neutral-800 rounded-full text-xs whitespace-nowrap">الغزوات</button>
                 </div>

                 @for (story of filteredStories(); track story.title) {
                     <div class="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden shadow-lg hover:border-amber-500/30 transition-all">
                         <div class="bg-neutral-800/50 p-4 border-b border-white/5 flex justify-between items-start">
                            <div>
                                <h3 class="text-xl font-bold text-amber-500">{{ story.title }}</h3>
                                <span class="text-[10px] bg-amber-900/20 text-amber-200 px-2 py-1 rounded mt-1 inline-block">
                                    {{ getCategoryName(story.category) }}
                                </span>
                            </div>
                         </div>
                         <div class="p-6 bg-black/20 text-gray-200 text-lg leading-9 text-justify font-amiri">
                             {{ story.content }}
                         </div>
                     </div>
                 }
                 @if (filteredStories().length === 0) {
                     <div class="text-center text-gray-500 py-10">لا توجد نتائج مطابقة للبحث.</div>
                 }
             </div>
        }

        <!-- FIQH -->
        @if (activeSection() === 'fiqh') {
            <div class="space-y-8 animate-fade-in">
                @for (book of filteredFiqh(); track book.title) {
                    <div class="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden">
                        <div class="bg-neutral-800 p-4 border-b border-amber-900/30 flex items-center gap-2 sticky top-0 z-10">
                            <span class="text-amber-500 text-xl">📘</span>
                            <h3 class="font-bold text-amber-100 text-lg">{{ book.title }}</h3>
                        </div>
                        <div class="divide-y divide-white/5">
                            @for (topic of book.topics; track topic.title) {
                                <div class="p-5 hover:bg-white/5 transition-colors">
                                    <h4 class="font-bold text-amber-500 text-base mb-2 border-r-2 border-amber-500 pr-2">{{ topic.title }}</h4>
                                    <p class="text-gray-300 text-sm leading-loose text-justify">{{ topic.content }}</p>
                                </div>
                            }
                        </div>
                    </div>
                }
            </div>
        }

        <!-- HADITH -->
        @if (activeSection() === 'hadith') {
            <div class="space-y-4 animate-fade-in">
                @for (h of filteredHadiths(); track h.number) {
                    <div class="bg-neutral-900 border border-white/5 rounded-2xl p-6 hover:border-amber-500/30 transition-colors relative overflow-hidden group">
                        <div class="absolute -left-4 -top-4 text-9xl text-white/5 font-kufi z-0 group-hover:text-amber-500/10 transition-colors">{{ h.number }}</div>
                        <div class="relative z-10">
                            <h3 class="text-lg font-bold text-amber-500 mb-3 border-b border-white/10 pb-2 inline-block">{{ h.title }}</h3>
                            <p class="text-white text-lg leading-10 font-amiri text-justify mb-4">
                                {{ h.text }}
                            </p>
                            <div class="flex justify-end">
                                <span class="text-xs bg-amber-900/20 text-amber-400 border border-amber-900/50 px-3 py-1 rounded-full">{{ h.narrator }}</span>
                            </div>
                        </div>
                    </div>
                }
            </div>
        }

        <!-- DUAS -->
        @if (activeSection() === 'duas') {
             <div class="space-y-8 animate-fade-in">
                 @for (cat of filteredDuas(); track cat.category) {
                     <div class="bg-neutral-900/50 rounded-3xl p-4">
                         <h3 class="text-xl font-kufi text-center text-amber-200 mb-4 bg-neutral-900 py-2 rounded-xl shadow-sm border border-white/5 sticky top-0 z-10">{{ cat.category }}</h3>
                         <div class="grid gap-3">
                             @for (dua of cat.duas; track dua) {
                                 <div class="bg-neutral-900 p-5 rounded-2xl border border-white/5 text-center text-xl leading-loose font-amiri hover:bg-neutral-800 transition-colors shadow-sm relative group">
                                     <span class="absolute top-2 right-2 text-6xl text-amber-500/5 group-hover:text-amber-500/10 font-serif">“</span>
                                     {{ dua }}
                                 </div>
                             }
                         </div>
                     </div>
                 }
             </div>
        }

        <!-- ZAKAT -->
        @if (activeSection() === 'zakat') {
             <div class="animate-fade-in">
                 <div class="bg-neutral-900 border border-white/5 rounded-3xl p-6 shadow-xl relative overflow-hidden">
                     <div class="text-center mb-8 relative z-10">
                         <div class="w-16 h-16 bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3 text-3xl border border-green-500/30">⚖️</div>
                         <h3 class="text-xl font-bold text-white">حاسبة الزكاة الشرعية</h3>
                         <p class="text-xs text-gray-500 mt-1">حساب دقيق للنقد والذهب والفضة</p>
                     </div>

                     <div class="space-y-6 relative z-10">
                         <!-- Gold Price Input -->
                         <div class="bg-neutral-800/50 p-4 rounded-xl border border-white/5">
                             <label class="text-xs text-amber-500 font-bold mb-2 block">سعر جرام الذهب (عيار 21 أو 24) في بلدك</label>
                             <input type="number" [(ngModel)]="goldPrice" placeholder="مثلاً: 3500" class="w-full bg-black/40 border border-neutral-700 rounded-xl p-3 text-white focus:border-amber-500 outline-none">
                         </div>

                         <!-- Assets -->
                         <div class="grid gap-4">
                             <div>
                                 <label class="text-xs text-gray-400 mb-1 block">إجمالي السيولة النقدية (في البنك واليد)</label>
                                 <input type="number" [(ngModel)]="zakatCash" class="w-full bg-black/40 border border-neutral-700 rounded-xl p-3 text-white focus:border-green-500 outline-none">
                             </div>
                             <div>
                                 <label class="text-xs text-gray-400 mb-1 block">وزن الذهب المدخر (بالجرام)</label>
                                 <input type="number" [(ngModel)]="goldWeight" class="w-full bg-black/40 border border-neutral-700 rounded-xl p-3 text-white focus:border-green-500 outline-none">
                             </div>
                             <div>
                                 <label class="text-xs text-gray-400 mb-1 block">الديون التي عليك (تُخصم)</label>
                                 <input type="number" [(ngModel)]="debts" class="w-full bg-black/40 border border-neutral-700 rounded-xl p-3 text-white focus:border-red-500 outline-none">
                             </div>
                         </div>

                         <button (click)="calculateZakat()" class="w-full bg-gradient-to-r from-green-700 to-green-600 hover:from-green-600 hover:to-green-500 text-white py-4 rounded-xl font-bold text-sm shadow-lg mt-4 transition-all transform active:scale-95">
                             احسب الزكاة الآن
                         </button>
                     </div>

                     <!-- Result -->
                     @if (zakatResult !== null) {
                         <div class="mt-8 pt-6 border-t border-white/10 animate-fade-in text-center">
                             <p class="text-gray-400 text-sm mb-2">قيمة النصاب المقدرة: <span class="text-amber-500">{{ nisabValue | number:'1.0-2' }}</span></p>
                             
                             @if (isEligible) {
                                 <div class="bg-green-900/20 border border-green-500/50 rounded-2xl p-6">
                                     <p class="text-green-400 font-bold text-sm mb-1">واجب عليك إخراج</p>
                                     <p class="text-4xl font-bold text-white mb-2">{{ zakatResult | number:'1.0-2' }}</p>
                                     <p class="text-[10px] text-green-300/60">عملة محلية</p>
                                 </div>
                             } @else {
                                 <div class="bg-neutral-800 p-4 rounded-xl">
                                     <p class="text-gray-300">لم يبلغ مالك النصاب، لا زكاة عليك.</p>
                                 </div>
                             }
                         </div>
                     }
                 </div>
             </div>
        }

      </div>
    </div>
  `,
  styles: [` .animate-fade-in { animation: fadeIn 0.3s ease-out; } @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } } 
             .animate-spin-slow { animation: spin 4s linear infinite; }
  `]
})
export class MoreComponent {
  service = inject(IslamicService);
  activeSection = signal<Section>('menu');
  searchText = signal<string>('');
  storyFilter = signal<string>('all');
  
  // Wird Logic
  isLoadingWird = false;
  wirdData = signal<any>(null);

  // Learning Logic
  learningTab = signal<'wudu' | 'salah' | 'obligations' | 'prohibitions'>('wudu');

  // Tasbih Logic
  tasbihCount = signal(0);
  currentTasbihItem = signal<TasbihItem>(this.service.tasbihAzkar[0]);
  isVibrationEnabled = signal(true);
  
  tasbihProgressOffset() {
     const max = this.currentTasbihItem().count;
     const circumference = 785; // 2 * pi * 125 (radius in updated SVG)
     if (max === 0) return circumference; 
     const progress = (this.tasbihCount() / max);
     return circumference - (circumference * progress);
  }

  incrementTasbih() {
     const max = this.currentTasbihItem().count;
     if (max > 0 && this.tasbihCount() >= max) {
         this.tasbihCount.set(0); // Reset loop
         if (this.isVibrationEnabled() && navigator.vibrate) navigator.vibrate(200); // Vibrate on complete
     } else {
         this.tasbihCount.update(c => c + 1);
         if (this.isVibrationEnabled() && navigator.vibrate) navigator.vibrate(40); // Small feedback
     }
  }

  toggleVibration() {
      this.isVibrationEnabled.update(v => !v);
      if (this.isVibrationEnabled() && navigator.vibrate) navigator.vibrate(50);
  }

  resetCount() {
      this.tasbihCount.set(0);
      if (this.isVibrationEnabled() && navigator.vibrate) navigator.vibrate(50);
  }

  resetTasbih(e: any) {
      const selected = this.service.tasbihAzkar.find(i => i.text === e.target.value);
      if (selected) {
          this.currentTasbihItem.set(selected);
          this.tasbihCount.set(0);
      }
  }

  loadWird() {
      this.isLoadingWird = true;
      this.service.getJuz(this.service.dailyWird().juz).subscribe({
          next: (data) => {
              this.wirdData.set(data);
              this.isLoadingWird = false;
          },
          error: () => {
              this.isLoadingWird = false;
              alert('حدث خطأ أثناء تحميل الورد، يرجى التحقق من الإنترنت.');
          }
      });
  }

  // Search Logic Computed
  filteredStories = computed(() => {
      let list = this.service.stories;
      // 1. Filter by category
      if (this.storyFilter() !== 'all') {
          list = list.filter(s => s.category === this.storyFilter());
      }
      // 2. Filter by search text
      if (this.searchText()) {
          const term = this.searchText().toLowerCase();
          list = list.filter(s => s.title.toLowerCase().includes(term) || s.content.toLowerCase().includes(term));
      }
      return list;
  });

  filteredHadiths = computed(() => {
      let list = this.service.nawawiHadiths;
      if (this.searchText()) {
          const term = this.searchText().toLowerCase();
          list = list.filter(h => h.title.toLowerCase().includes(term) || h.text.toLowerCase().includes(term));
      }
      return list;
  });

  filteredDuas = computed(() => {
      let categories = this.service.duas;
      if (this.searchText()) {
          const term = this.searchText().toLowerCase();
          // Filter categories that contain the dua or title
          return categories.map(cat => {
              const matchingDuas = cat.duas.filter(d => d.toLowerCase().includes(term));
              if (cat.category.toLowerCase().includes(term)) return cat; // Return all if title matches
              if (matchingDuas.length > 0) return { ...cat, duas: matchingDuas };
              return null;
          }).filter(Boolean) as any[];
      }
      return categories;
  });

  filteredFiqh = computed(() => {
      let books = this.service.fiqhBooks;
      if (this.searchText()) {
          const term = this.searchText().toLowerCase();
          return books.map(book => {
               const matchingTopics = book.topics.filter(t => t.title.toLowerCase().includes(term) || t.content.toLowerCase().includes(term));
               if (book.title.toLowerCase().includes(term)) return book;
               if (matchingTopics.length > 0) return { ...book, topics: matchingTopics };
               return null;
          }).filter(Boolean) as any[];
      }
      return books;
  });

  resetSection() {
      this.activeSection.set('menu');
      this.searchText.set('');
  }

  getCategoryName(cat: string) {
      switch(cat) {
          case 'prophets': return 'قصص الأنبياء';
          case 'sahaba': return 'قصص الصحابة';
          case 'mothers': return 'أمهات المؤمنين';
          case 'battles': return 'غزوات ومعارك';
          default: return '';
      }
  }

  // Zakat Logic
  goldPrice = 0;
  zakatCash = 0;
  goldWeight = 0;
  debts = 0;
  
  zakatResult: number | null = null;
  nisabValue = 0;
  isEligible = false;

  getSectionTitle() {
      switch(this.activeSection()) {
          case 'menu': return 'واحة المعرفة';
          case 'wird': return 'الورد اليومي';
          case 'stories': return 'القصص والتاريخ';
          case 'fiqh': return 'الموسوعة الفقهية';
          case 'hadith': return 'الأحاديث النبوية';
          case 'duas': return 'الأذكار الشاملة';
          case 'zakat': return 'حاسبة الزكاة';
          case 'sebha': return 'السبحة الإلكترونية';
          case 'learning': return 'التعليم الإسلامي';
          default: return '';
      }
  }

  calculateZakat() {
      const goldValue = this.goldWeight * this.goldPrice;
      const totalWealth = (this.zakatCash + goldValue) - this.debts;
      
      this.nisabValue = 85 * this.goldPrice; 

      if (totalWealth >= this.nisabValue && this.goldPrice > 0) {
          this.zakatResult = totalWealth * 0.025;
          this.isEligible = true;
      } else {
          this.zakatResult = 0;
          this.isEligible = false;
      }
  }
}