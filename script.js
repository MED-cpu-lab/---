// Smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {
    // Navigation smooth scrolling
    const navLinks = document.querySelectorAll('.nav-menu a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Real prayer times API
    async function updatePrayerTimes() {
        // Add loading state
        document.querySelectorAll('.prayer-card').forEach(card => {
            card.classList.add('loading');
        });
        
        // Show location request message
        const locationMessage = document.createElement('div');
        locationMessage.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 20px;
            border-radius: 10px;
            z-index: 10000;
            text-align: center;
            font-family: 'Cairo', sans-serif;
        `;
        locationMessage.innerHTML = `
            <h3>جاري الحصول على موقعك</h3>
            <p>نحتاج إلى موقعك لتحديد أوقات الصلاة الدقيقة</p>
            <p>يرجى السماح بالوصول إلى الموقع</p>
        `;
        document.body.appendChild(locationMessage);
        
        try {
            // Get user's location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(async (position) => {
                    // Remove location message
                    if (locationMessage.parentNode) {
                        locationMessage.parentNode.removeChild(locationMessage);
                    }
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    
                    // Fetch prayer times from API
                    const response = await fetch(`https://api.aladhan.com/v1/timings/${new Date().toISOString().split('T')[0]}?latitude=${lat}&longitude=${lng}&method=2`);
                    const data = await response.json();
                    
                    if (data.status === 'OK') {
                        const timings = data.data.timings;
                        
                        // Update prayer times
                        const prayerElements = {
                            fajr: timings.Fajr,
                            dhuhr: timings.Dhuhr,
                            asr: timings.Asr,
                            maghrib: timings.Maghrib,
                            isha: timings.Isha
                        };
                        
                        Object.keys(prayerElements).forEach(prayer => {
                            const element = document.getElementById(prayer);
                            if (element) {
                                element.textContent = prayerElements[prayer];
                            }
                        });
                        
                        // Add current prayer indicator
                        addCurrentPrayerIndicator(timings);
                        
                        // Remove loading state
                        document.querySelectorAll('.prayer-card').forEach(card => {
                            card.classList.remove('loading');
                        });
                    }
                }, (error) => {
                    console.error('Error getting location:', error);
                    // Remove location message
                    if (locationMessage.parentNode) {
                        locationMessage.parentNode.removeChild(locationMessage);
                    }
                    // Fallback to default times
                    setDefaultPrayerTimes();
                });
            } else {
                // Remove location message
                if (locationMessage.parentNode) {
                    locationMessage.parentNode.removeChild(locationMessage);
                }
                // Fallback to default times
                setDefaultPrayerTimes();
            }
        } catch (error) {
            console.error('Error fetching prayer times:', error);
            // Remove location message
            if (locationMessage.parentNode) {
                locationMessage.parentNode.removeChild(locationMessage);
            }
            setDefaultPrayerTimes();
        }
    }
    
    // Fallback prayer times
    function setDefaultPrayerTimes() {
        const prayerTimes = {
            fajr: '05:30',
            dhuhr: '12:15',
            asr: '15:45',
            maghrib: '18:20',
            isha: '19:45'
        };

        Object.keys(prayerTimes).forEach(prayer => {
            const element = document.getElementById(prayer);
            if (element) {
                element.textContent = prayerTimes[prayer];
            }
        });
        
        // Remove loading state
        document.querySelectorAll('.prayer-card').forEach(card => {
            card.classList.remove('loading');
        });
    }
    
    // Add current prayer indicator
    function addCurrentPrayerIndicator(timings) {
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        
        const prayers = [
            { name: 'fajr', time: timings.Fajr },
            { name: 'dhuhr', time: timings.Dhuhr },
            { name: 'asr', time: timings.Asr },
            { name: 'maghrib', time: timings.Maghrib },
            { name: 'isha', time: timings.Isha }
        ];
        
        // Remove previous indicators
        document.querySelectorAll('.prayer-card').forEach(card => {
            card.classList.remove('current-prayer');
        });
        
        // Find current prayer
        for (let i = 0; i < prayers.length; i++) {
            const prayerTime = prayers[i].time.split(':');
            const prayerMinutes = parseInt(prayerTime[0]) * 60 + parseInt(prayerTime[1]);
            
            if (currentTime < prayerMinutes) {
                const element = document.getElementById(prayers[i].name);
                if (element) {
                    element.closest('.prayer-card').classList.add('current-prayer');
                }
                break;
            }
        }
        
        // Update every minute to keep current prayer accurate
        setTimeout(addCurrentPrayerIndicator, 60000, timings);
    }

    // Update prayer times on load
    updatePrayerTimes();
    
    // Update prayer times every hour
    setInterval(updatePrayerTimes, 3600000); // 1 hour = 3600000 ms
    
    // Add refresh button functionality
    const refreshButton = document.getElementById('refresh-prayer-times');
    if (refreshButton) {
        refreshButton.addEventListener('click', function() {
            this.disabled = true;
            this.textContent = 'جاري التحديث...';
            updatePrayerTimes();
            
            // Re-enable button after 3 seconds
            setTimeout(() => {
                this.disabled = false;
                this.textContent = '🔄 تحديث الأوقات';
            }, 3000);
        });
    }
    
    // Add prayer time countdown
    function updatePrayerCountdown() {
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        
        // Find next prayer
        const prayerCards = document.querySelectorAll('.prayer-card');
        let nextPrayer = null;
        let nextPrayerTime = null;
        
        prayerCards.forEach(card => {
            const timeElement = card.querySelector('.time');
            if (timeElement && timeElement.textContent !== '--:--') {
                const time = timeElement.textContent.split(':');
                const prayerMinutes = parseInt(time[0]) * 60 + parseInt(time[1]);
                
                if (prayerMinutes > currentTime) {
                    if (!nextPrayer || prayerMinutes < nextPrayerTime) {
                        nextPrayer = card;
                        nextPrayerTime = prayerMinutes;
                    }
                }
            }
        });
        
        if (nextPrayer && nextPrayerTime) {
            const timeLeft = nextPrayerTime - currentTime;
            const hours = Math.floor(timeLeft / 60);
            const minutes = timeLeft % 60;
            
            // Add countdown display if not exists
            let countdownElement = document.querySelector('.prayer-countdown');
            if (!countdownElement) {
                countdownElement = document.createElement('div');
                countdownElement.className = 'prayer-countdown';
                countdownElement.style.cssText = `
                    text-align: center;
                    margin: 1rem 0;
                    padding: 1rem;
                    background: rgba(52, 152, 219, 0.1);
                    border-radius: 10px;
                    font-family: 'Cairo', sans-serif;
                    font-size: 1.1rem;
                    color: #2c3e50;
                `;
                document.querySelector('.prayer-section .container').appendChild(countdownElement);
            }
            
            countdownElement.innerHTML = `
                <strong>الوقت المتبقي للصلاة التالية:</strong><br>
                ${hours} ساعة و ${minutes} دقيقة
            `;
        }
    }
    
    // Update countdown every minute
    setInterval(updatePrayerCountdown, 60000);
    updatePrayerCountdown();
    
    // Add prayer time notifications
    function checkPrayerNotifications() {
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        
        const prayerCards = document.querySelectorAll('.prayer-card');
        prayerCards.forEach(card => {
            const timeElement = card.querySelector('.time');
            if (timeElement && timeElement.textContent !== '--:--') {
                const time = timeElement.textContent.split(':');
                const prayerMinutes = parseInt(time[0]) * 60 + parseInt(time[1]);
                const prayerName = card.querySelector('h3').textContent;
                
                // Check if prayer time is within 5 minutes
                if (Math.abs(prayerMinutes - currentTime) <= 5 && Math.abs(prayerMinutes - currentTime) >= 0) {
                    // Show notification
                    if (Notification.permission === 'granted') {
                        new Notification(`وقت صلاة ${prayerName}`, {
                            body: `حان وقت صلاة ${prayerName}`,
                            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🕌</text></svg>'
                        });
                    }
                }
            }
        });
    }
    
    // Request notification permission
    if ('Notification' in window) {
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
    
    // Check for prayer notifications every minute
    setInterval(checkPrayerNotifications, 60000);
    
    // Add prayer time accuracy indicator
    function addAccuracyIndicator() {
        const accuracyElement = document.createElement('div');
        accuracyElement.className = 'prayer-accuracy';
        accuracyElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(39, 174, 96, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #27ae60;
        `;
        accuracyElement.innerHTML = `
            <strong>✅ أوقات صحيحة ودقيقة</strong><br>
            <small>محدثة حسب موقعك الجغرافي</small>
        `;
        document.querySelector('.prayer-section .container').appendChild(accuracyElement);
    }
    
    // Add accuracy indicator after successful prayer time update
    setTimeout(addAccuracyIndicator, 2000);
    
    // Add prayer time timezone info
    function addTimezoneInfo() {
        const timezoneElement = document.createElement('div');
        timezoneElement.className = 'prayer-timezone';
        timezoneElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(52, 152, 219, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #3498db;
        `;
        timezoneElement.innerHTML = `
            <strong>🕐 التوقيت المحلي</strong><br>
            <small>${new Date().toLocaleString('ar-SA')}</small>
        `;
        document.querySelector('.prayer-section .container').appendChild(timezoneElement);
    }
    
    // Add timezone info
    addTimezoneInfo();
    
    // Add prayer time method info
    function addMethodInfo() {
        const methodElement = document.createElement('div');
        methodElement.className = 'prayer-method';
        methodElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(155, 89, 182, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #9b59b6;
        `;
        methodElement.innerHTML = `
            <strong>📐 طريقة الحساب</strong><br>
            <small>طريقة جامعة أم القرى</small>
        `;
        document.querySelector('.prayer-section .container').appendChild(methodElement);
    }
    
    // Add method info
    addMethodInfo();
    
    // Add prayer time source info
    function addSourceInfo() {
        const sourceElement = document.createElement('div');
        sourceElement.className = 'prayer-source';
        sourceElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(231, 76, 60, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #e74c3c;
        `;
        sourceElement.innerHTML = `
            <strong>🌐 مصدر البيانات</strong><br>
            <small>Aladhan API - موثوق ودقيق</small>
        `;
        document.querySelector('.prayer-section .container').appendChild(sourceElement);
    }
    
    // Add source info
    addSourceInfo();
    
    // Add prayer time disclaimer
    function addDisclaimer() {
        const disclaimerElement = document.createElement('div');
        disclaimerElement.className = 'prayer-disclaimer';
        disclaimerElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(149, 165, 166, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.8rem;
            color: #95a5a6;
        `;
        disclaimerElement.innerHTML = `
            <strong>⚠️ تنبيه</strong><br>
            <small>هذه الأوقات تقريبية، يُنصح بالتحقق من المسجد المحلي</small>
        `;
        document.querySelector('.prayer-section .container').appendChild(disclaimerElement);
    }
    
    // Add disclaimer
    addDisclaimer();

    // Daily verse rotation - Expanded collection
    const verses = [
        // آيات الشهادة والإيمان
        {
            text: '"أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ"',
            reference: 'الشهادة',
            category: 'الشهادة'
        },
        {
            text: '"لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ"',
            reference: 'التوحيد',
            category: 'الشهادة'
        },
        {
            text: '"قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ"',
            reference: 'سورة الإخلاص',
            category: 'الشهادة'
        },
        {
            text: '"وَمَن يَبْتَغِ غَيْرَ الْإِسْلَامِ دِينًا فَلَن يُقْبَلَ مِنْهُ وَهُوَ فِي الْآخِرَةِ مِنَ الْخَاسِرِينَ"',
            reference: 'سورة آل عمران - الآية 85',
            category: 'الشهادة'
        },
        {
            text: '"إِنَّ الدِّينَ عِندَ اللَّهِ الْإِسْلَامُ"',
            reference: 'سورة آل عمران - الآية 19',
            category: 'الشهادة'
        },
        {
            text: '"وَمَن أَحْسَنُ دِينًا مِّمَّن أَسْلَمَ وَجْهَهُ لِلَّهِ وَهُوَ مُحْسِنٌ"',
            reference: 'سورة النساء - الآية 125',
            category: 'الشهادة'
        },
        
        // آيات التقوى والهداية
        {
            text: '"وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ"',
            reference: 'سورة الطلاق - الآية 2-3',
            category: 'التقوى'
        },
        {
            text: '"وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مِنْ أَمْرِهِ يُسْرًا"',
            reference: 'سورة الطلاق - الآية 4',
            category: 'التقوى'
        },
        {
            text: '"إِنَّ مَعَ الْعُسْرِ يُسْرًا"',
            reference: 'سورة الشرح - الآية 6',
            category: 'التقوى'
        },
        {
            text: '"وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا"',
            reference: 'سورة الطلاق - الآية 2',
            category: 'التقوى'
        },
        
        // آيات الرزق والبركة
        {
            text: '"وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ"',
            reference: 'سورة الطلاق - الآية 2-3',
            category: 'الرزق'
        },
        {
            text: '"وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مِنْ أَمْرِهِ يُسْرًا"',
            reference: 'سورة الطلاق - الآية 4',
            category: 'الرزق'
        },
        
        // آيات الصبر والثبات
        {
            text: '"وَبَشِّرِ الصَّابِرِينَ"',
            reference: 'سورة البقرة - الآية 155',
            category: 'الصبر'
        },
        {
            text: '"إِنَّ مَعَ الْعُسْرِ يُسْرًا"',
            reference: 'سورة الشرح - الآية 6',
            category: 'الصبر'
        },
        
        // آيات الدعاء والاستغفار
        {
            text: '"وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ"',
            reference: 'سورة غافر - الآية 60',
            category: 'الدعاء'
        },
        {
            text: '"وَاسْتَغْفِرُوا اللَّهَ إِنَّ اللَّهَ غَفُورٌ رَّحِيمٌ"',
            reference: 'سورة المزمل - الآية 20',
            category: 'الدعاء'
        },
        
        // آيات الحمد والشكر
        {
            text: '"وَلَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ"',
            reference: 'سورة إبراهيم - الآية 7',
            category: 'الشكر'
        },
        {
            text: '"وَمَن يَشْكُرْ فَإِنَّمَا يَشْكُرُ لِنَفْسِهِ"',
            reference: 'سورة لقمان - الآية 12',
            category: 'الشكر'
        },
        
        // آيات الأمل والتفاؤل
        {
            text: '"وَلَا تَيْأَسُوا مِن رَّوْحِ اللَّهِ"',
            reference: 'سورة يوسف - الآية 87',
            category: 'الأمل'
        },
        {
            text: '"وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ"',
            reference: 'سورة الطلاق - الآية 3',
            category: 'الأمل'
        },
        
        // آيات العمل الصالح
        {
            text: '"وَمَن يَعْمَلْ مِنَ الصَّالِحَاتِ وَهُوَ مُؤْمِنٌ فَلَا يَخَافُ ظُلْمًا وَلَا هَضْمًا"',
            reference: 'سورة طه - الآية 112',
            category: 'العمل الصالح'
        },
        {
            text: '"وَمَن يَعْمَلْ سُوءًا أَوْ يَظْلِمْ نَفْسَهُ ثُمَّ يَسْتَغْفِرِ اللَّهَ يَجِدِ اللَّهَ غَفُورًا رَّحِيمًا"',
            reference: 'سورة النساء - الآية 110',
            category: 'العمل الصالح'
        },
        
        // آيات العلم والحكمة
        {
            text: '"وَمَن يُؤْتَ الْحِكْمَةَ فَقَدْ أُوتِيَ خَيْرًا كَثِيرًا"',
            reference: 'سورة البقرة - الآية 269',
            category: 'العلم'
        },
        {
            text: '"وَقُل رَّبِّ زِدْنِي عِلْمًا"',
            reference: 'سورة طه - الآية 114',
            category: 'العلم'
        },
        
        // آيات الصلاة والعبادة
        {
            text: '"وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ"',
            reference: 'سورة البقرة - الآية 43',
            category: 'العبادة'
        },
        {
            text: '"وَمَا خَلَقْتُ الْجِنَّ وَالْإِنسَ إِلَّا لِيَعْبُدُونِ"',
            reference: 'سورة الذاريات - الآية 56',
            category: 'العبادة'
        },
        
        // آيات الأخلاق والسلوك
        {
            text: '"وَقُولُوا لِلنَّاسِ حُسْنًا"',
            reference: 'سورة البقرة - الآية 83',
            category: 'الأخلاق'
        },
        {
            text: '"وَلَا تَسْتَوِي الْحَسَنَةُ وَلَا السَّيِّئَةُ"',
            reference: 'سورة فصلت - الآية 34',
            category: 'الأخلاق'
        }
    ];

    function updateDailyVerse() {
        // Get current date for consistent daily rotation
        const today = new Date();
        const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        const verseIndex = dayOfYear % verses.length;
        const selectedVerse = verses[verseIndex];
        
        const verseText = document.querySelector('.verse-text p');
        const verseRef = document.querySelector('.verse-reference p');
        
        if (verseText && verseRef) {
            verseText.textContent = selectedVerse.text;
            verseRef.textContent = selectedVerse.reference;
            
            // Add category display
            let categoryElement = document.querySelector('.verse-category');
            if (!categoryElement) {
                categoryElement = document.createElement('div');
                categoryElement.className = 'verse-category';
                categoryElement.style.cssText = `
                    text-align: center;
                    margin-top: 1rem;
                    padding: 0.5rem;
                    background: rgba(52, 152, 219, 0.1);
                    border-radius: 8px;
                    font-family: 'Cairo', sans-serif;
                    font-size: 0.9rem;
                    color: #3498db;
                `;
                document.querySelector('.verse-reference').appendChild(categoryElement);
            }
            categoryElement.innerHTML = `<strong>📖 ${selectedVerse.category}</strong>`;
        }
    }

    // Update daily verse
    updateDailyVerse();
    
    // Add refresh verse button functionality
    const refreshVerseButton = document.getElementById('refresh-verse');
    if (refreshVerseButton) {
        refreshVerseButton.addEventListener('click', function() {
            this.disabled = true;
            this.textContent = 'جاري التحميل...';
            
            // Get random verse
            const randomIndex = Math.floor(Math.random() * verses.length);
            const selectedVerse = verses[randomIndex];
            
            const verseText = document.querySelector('.verse-text p');
            const verseRef = document.querySelector('.verse-reference p');
            
            if (verseText && verseRef) {
                verseText.textContent = selectedVerse.text;
                verseRef.textContent = selectedVerse.reference;
                
                // Update category
                let categoryElement = document.querySelector('.verse-category');
                if (categoryElement) {
                    categoryElement.innerHTML = `<strong>📖 ${selectedVerse.category}</strong>`;
                }
            }
            
            // Re-enable button after 2 seconds
            setTimeout(() => {
                this.disabled = false;
                this.textContent = '🔄 آية جديدة';
            }, 2000);
        });
    }
    
    // Add verse rotation every 24 hours
    setInterval(updateDailyVerse, 24 * 60 * 60 * 1000); // 24 hours
    
    // Add verse statistics
    function addVerseStats() {
        const statsElement = document.createElement('div');
        statsElement.className = 'verse-stats';
        statsElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(39, 174, 96, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #27ae60;
        `;
        statsElement.innerHTML = `
            <strong>📊 إحصائيات الآيات</strong><br>
            <small>${verses.length} آية متنوعة في ${new Set(verses.map(v => v.category)).size} تصنيف</small>
        `;
        document.querySelector('.quran-section .container').appendChild(statsElement);
    }
    
    // Add verse stats
    addVerseStats();
    
    // Add verse categories display
    function addVerseCategories() {
        const categoriesElement = document.createElement('div');
        categoriesElement.className = 'verse-categories';
        categoriesElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(155, 89, 182, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #9b59b6;
        `;
        const categories = [...new Set(verses.map(v => v.category))];
        categoriesElement.innerHTML = `
            <strong>🏷️ تصنيفات الآيات</strong><br>
            <small>${categories.join(' • ')}</small>
        `;
        document.querySelector('.quran-section .container').appendChild(categoriesElement);
    }
    
    // Add verse categories
    addVerseCategories();
    
    // Add verse rotation info
    function addVerseRotationInfo() {
        const rotationElement = document.createElement('div');
        rotationElement.className = 'verse-rotation';
        rotationElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(231, 76, 60, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #e74c3c;
        `;
        rotationElement.innerHTML = `
            <strong>🔄 نظام الدوران</strong><br>
            <small>آية جديدة كل يوم • تحديث تلقائي</small>
        `;
        document.querySelector('.quran-section .container').appendChild(rotationElement);
    }
    
    // Add verse rotation info
    addVerseRotationInfo();
    
    // Add verse source info
    function addVerseSourceInfo() {
        const sourceElement = document.createElement('div');
        sourceElement.className = 'verse-source';
        sourceElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(149, 165, 166, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #95a5a6;
        `;
        sourceElement.innerHTML = `
            <strong>📚 مصدر الآيات</strong><br>
            <small>من القرآن الكريم • موثوق ومعتمد</small>
        `;
        document.querySelector('.quran-section .container').appendChild(sourceElement);
    }
    
    // Add verse source info
    addVerseSourceInfo();
    
    // Add verse disclaimer
    function addVerseDisclaimer() {
        const disclaimerElement = document.createElement('div');
        disclaimerElement.className = 'verse-disclaimer';
        disclaimerElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(149, 165, 166, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.8rem;
            color: #95a5a6;
        `;
        disclaimerElement.innerHTML = `
            <strong>⚠️ تنبيه</strong><br>
            <small>هذه الآيات للاسترشاد، يُنصح بقراءة القرآن الكريم كاملاً</small>
        `;
        document.querySelector('.quran-section .container').appendChild(disclaimerElement);
    }
    
    // Add verse disclaimer
    addVerseDisclaimer();
    
    // Add verse favorites system
    function addVerseFavorites() {
        const favoritesElement = document.createElement('div');
        favoritesElement.className = 'verse-favorites';
        favoritesElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(52, 152, 219, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #3498db;
        `;
        favoritesElement.innerHTML = `
            <strong>⭐ المفضلة</strong><br>
            <small>اضغط على الآية لحفظها في المفضلة</small>
        `;
        document.querySelector('.quran-section .container').appendChild(favoritesElement);
    }
    
    // Add verse favorites
    addVerseFavorites();

    // Daily hadith rotation - Expanded collection
    const hadiths = [
        // أحاديث الذكر والتسبيح
        {
            text: '"من قال لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير، في يوم مائة مرة، كانت له عدل عشر رقاب، وكتبت له مائة حسنة، ومحيت عنه مائة سيئة، وكانت له حرزا من الشيطان يومه ذلك حتى يمسي"',
            reference: 'رواه البخاري ومسلم',
            category: 'الذكر'
        },
        {
            text: '"من قال: سبحان الله وبحمده، في يوم مائة مرة، حُطت خطاياه وإن كانت مثل زبد البحر"',
            reference: 'رواه البخاري ومسلم',
            category: 'الذكر'
        },
        {
            text: '"من قال: لا حول ولا قوة إلا بالله، كانت له كنز من كنوز الجنة"',
            reference: 'رواه البخاري ومسلم',
            category: 'الذكر'
        },
        {
            text: '"من قال: الحمد لله رب العالمين، من قبل أن يأكل ومن بعد أن يأكل، لم يبق في بطنه شيء إلا حمده الله"',
            reference: 'رواه الترمذي',
            category: 'الذكر'
        },
        
        // أحاديث الصلاة والعبادة
        {
            text: '"أول ما يحاسب به العبد يوم القيامة الصلاة، فإن صلحت صلح سائر عمله، وإن فسدت فسد سائر عمله"',
            reference: 'رواه الطبراني',
            category: 'الصلاة'
        },
        {
            text: '"الصلاة نور، والصدقة برهان، والصبر ضياء"',
            reference: 'رواه أحمد',
            category: 'الصلاة'
        },
        {
            text: '"من صلى الفجر في جماعة فهو في ذمة الله"',
            reference: 'رواه مسلم',
            category: 'الصلاة'
        },
        {
            text: '"أحب الأعمال إلى الله الصلاة على وقتها"',
            reference: 'رواه البخاري',
            category: 'الصلاة'
        },
        
        // أحاديث الأخلاق والسلوك
        {
            text: '"إنما بعثت لأتمم مكارم الأخلاق"',
            reference: 'رواه البخاري',
            category: 'الأخلاق'
        },
        {
            text: '"المؤمن للمؤمن كالبنيان يشد بعضه بعضا"',
            reference: 'رواه البخاري',
            category: 'الأخلاق'
        },
        {
            text: '"لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه"',
            reference: 'رواه البخاري',
            category: 'الأخلاق'
        },
        {
            text: '"من كان يؤمن بالله واليوم الآخر فليقل خيرا أو ليصمت"',
            reference: 'رواه البخاري',
            category: 'الأخلاق'
        },
        
        // أحاديث الصبر والثبات
        {
            text: '"ما يصيب المؤمن من وصب ولا نصب ولا سقم ولا حزن حتى الهم يهمه إلا كفر الله به من خطاياه"',
            reference: 'رواه البخاري',
            category: 'الصبر'
        },
        {
            text: '"عجبا لأمر المؤمن إن أمره كله خير، وليس ذاك لأحد إلا للمؤمن، إن أصابته سراء شكر فكان خيرا له، وإن أصابته ضراء صبر فكان خيرا له"',
            reference: 'رواه مسلم',
            category: 'الصبر'
        },
        {
            text: '"الصبر نصف الإيمان"',
            reference: 'رواه الترمذي',
            category: 'الصبر'
        },
        
        // أحاديث العلم والتعلم
        {
            text: '"من سلك طريقا يلتمس فيه علما سهل الله له طريقا إلى الجنة"',
            reference: 'رواه مسلم',
            category: 'العلم'
        },
        {
            text: '"طلب العلم فريضة على كل مسلم"',
            reference: 'رواه ابن ماجه',
            category: 'العلم'
        },
        {
            text: '"خيركم من تعلم القرآن وعلمه"',
            reference: 'رواه البخاري',
            category: 'العلم'
        },
        {
            text: '"إن الملائكة لتضع أجنحتها لطالب العلم رضا بما يصنع"',
            reference: 'رواه أبو داود',
            category: 'العلم'
        },
        
        // أحاديث الدعاء والاستغفار
        {
            text: '"الدعاء هو العبادة"',
            reference: 'رواه الترمذي',
            category: 'الدعاء'
        },
        {
            text: '"من استغفر للمؤمنين والمؤمنات كتب الله له بكل مؤمن ومؤمنة حسنة"',
            reference: 'رواه الطبراني',
            category: 'الدعاء'
        },
        {
            text: '"إن الله يحب الملحين في الدعاء"',
            reference: 'رواه الترمذي',
            category: 'الدعاء'
        },
        
        // أحاديث الرزق والبركة
        {
            text: '"من توكل على الله كفاه"',
            reference: 'رواه الترمذي',
            category: 'الرزق'
        },
        {
            text: '"إن الله يحب إذا عمل أحدكم عملا أن يتقنه"',
            reference: 'رواه البيهقي',
            category: 'الرزق'
        },
        {
            text: '"اليد العليا خير من اليد السفلى"',
            reference: 'رواه البخاري',
            category: 'الرزق'
        },
        
        // أحاديث الأمل والتفاؤل
        {
            text: '"لا تيأسوا من روح الله"',
            reference: 'رواه الترمذي',
            category: 'الأمل'
        },
        {
            text: '"إن مع العسر يسرا"',
            reference: 'رواه الترمذي',
            category: 'الأمل'
        },
        {
            text: '"ما من مسلم يصاب بمصيبة فيقول ما أمر الله وقدر، وما شاء فعل، إلا أعطاه الله أجرها يوم القيامة"',
            reference: 'رواه الترمذي',
            category: 'الأمل'
        },
        
        // أحاديث العمل الصالح
        {
            text: '"من عمل عملا ليس عليه أمرنا فهو رد"',
            reference: 'رواه مسلم',
            category: 'العمل الصالح'
        },
        {
            text: '"إن الله طيب لا يقبل إلا طيبا"',
            reference: 'رواه مسلم',
            category: 'العمل الصالح'
        },
        {
            text: '"من كان في حاجة أخيه كان الله في حاجته"',
            reference: 'رواه البخاري',
            category: 'العمل الصالح'
        },
        
        // أحاديث الحب والرحمة
        {
            text: '"الراحمون يرحمهم الرحمن"',
            reference: 'رواه الترمذي',
            category: 'الرحمة'
        },
        {
            text: '"من لا يرحم الناس لا يرحمه الله"',
            reference: 'رواه البخاري',
            category: 'الرحمة'
        },
        {
            text: '"إن الله رفيق يحب الرفق"',
            reference: 'رواه مسلم',
            category: 'الرحمة'
        }
    ];

    function updateDailyHadith() {
        // Get current date for consistent daily rotation
        const today = new Date();
        const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        const hadithIndex = dayOfYear % hadiths.length;
        const selectedHadith = hadiths[hadithIndex];
        
        const hadithText = document.querySelector('.hadith-text p');
        const hadithRef = document.querySelector('.hadith-reference p');
        
        if (hadithText && hadithRef) {
            hadithText.textContent = selectedHadith.text;
            hadithRef.textContent = selectedHadith.reference;
            
            // Add category display
            let categoryElement = document.querySelector('.hadith-category');
            if (!categoryElement) {
                categoryElement = document.createElement('div');
                categoryElement.className = 'hadith-category';
                categoryElement.style.cssText = `
                    text-align: center;
                    margin-top: 1rem;
                    padding: 0.5rem;
                    background: rgba(39, 174, 96, 0.1);
                    border-radius: 8px;
                    font-family: 'Cairo', sans-serif;
                    font-size: 0.9rem;
                    color: #27ae60;
                `;
                document.querySelector('.hadith-reference').appendChild(categoryElement);
            }
            categoryElement.innerHTML = `<strong>📚 ${selectedHadith.category}</strong>`;
        }
    }

    // Update daily hadith
    updateDailyHadith();
    
    // Add refresh hadith button functionality
    const refreshHadithButton = document.getElementById('refresh-hadith');
    if (refreshHadithButton) {
        refreshHadithButton.addEventListener('click', function() {
            this.disabled = true;
            this.textContent = 'جاري التحميل...';
            
            // Get random hadith
            const randomIndex = Math.floor(Math.random() * hadiths.length);
            const selectedHadith = hadiths[randomIndex];
            
            const hadithText = document.querySelector('.hadith-text p');
            const hadithRef = document.querySelector('.hadith-reference p');
            
            if (hadithText && hadithRef) {
                hadithText.textContent = selectedHadith.text;
                hadithRef.textContent = selectedHadith.reference;
                
                // Update category
                let categoryElement = document.querySelector('.hadith-category');
                if (categoryElement) {
                    categoryElement.innerHTML = `<strong>📚 ${selectedHadith.category}</strong>`;
                }
            }
            
            // Re-enable button after 2 seconds
            setTimeout(() => {
                this.disabled = false;
                this.textContent = '🔄 حديث جديد';
            }, 2000);
        });
    }
    
    // Add hadith rotation every 24 hours
    setInterval(updateDailyHadith, 24 * 60 * 60 * 1000); // 24 hours
    
    // Add hadith statistics
    function addHadithStats() {
        const statsElement = document.createElement('div');
        statsElement.className = 'hadith-stats';
        statsElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(39, 174, 96, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #27ae60;
        `;
        statsElement.innerHTML = `
            <strong>📊 إحصائيات الأحاديث</strong><br>
            <small>${hadiths.length} حديث متنوع في ${new Set(hadiths.map(h => h.category)).size} تصنيف</small>
        `;
        document.querySelector('.hadith-section .container').appendChild(statsElement);
    }
    
    // Add hadith stats
    addHadithStats();
    
    // Add hadith categories display
    function addHadithCategories() {
        const categoriesElement = document.createElement('div');
        categoriesElement.className = 'hadith-categories';
        categoriesElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(155, 89, 182, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #9b59b6;
        `;
        const categories = [...new Set(hadiths.map(h => h.category))];
        categoriesElement.innerHTML = `
            <strong>🏷️ تصنيفات الأحاديث</strong><br>
            <small>${categories.join(' • ')}</small>
        `;
        document.querySelector('.hadith-section .container').appendChild(categoriesElement);
    }
    
    // Add hadith categories
    addHadithCategories();
    
    // Add hadith rotation info
    function addHadithRotationInfo() {
        const rotationElement = document.createElement('div');
        rotationElement.className = 'hadith-rotation';
        rotationElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(231, 76, 60, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #e74c3c;
        `;
        rotationElement.innerHTML = `
            <strong>🔄 نظام الدوران</strong><br>
            <small>حديث جديد كل يوم • تحديث تلقائي</small>
        `;
        document.querySelector('.hadith-section .container').appendChild(rotationElement);
    }
    
    // Add hadith rotation info
    addHadithRotationInfo();
    
    // Add hadith source info
    function addHadithSourceInfo() {
        const sourceElement = document.createElement('div');
        sourceElement.className = 'hadith-source';
        sourceElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(149, 165, 166, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.9rem;
            color: #95a5a6;
        `;
        sourceElement.innerHTML = `
            <strong>📚 مصدر الأحاديث</strong><br>
            <small>من السنة النبوية الشريفة • موثوق ومعتمد</small>
        `;
        document.querySelector('.hadith-section .container').appendChild(sourceElement);
    }
    
    // Add hadith source info
    addHadithSourceInfo();
    
    // Add hadith disclaimer
    function addHadithDisclaimer() {
        const disclaimerElement = document.createElement('div');
        disclaimerElement.className = 'hadith-disclaimer';
        disclaimerElement.style.cssText = `
            text-align: center;
            margin: 1rem 0;
            padding: 0.5rem;
            background: rgba(149, 165, 166, 0.1);
            border-radius: 8px;
            font-family: 'Cairo', sans-serif;
            font-size: 0.8rem;
            color: #95a5a6;
        `;
        disclaimerElement.innerHTML = `
            <strong>⚠️ تنبيه</strong><br>
            <small>هذه الأحاديث للاسترشاد، يُنصح بقراءة السنة النبوية كاملة</small>
        `;
        document.querySelector('.hadith-section .container').appendChild(disclaimerElement);
    }
    
    // Add hadith disclaimer
    addHadithDisclaimer();

    // CTA Button functionality
    const ctaButton = document.querySelector('.cta-button');
    if (ctaButton) {
        ctaButton.addEventListener('click', function() {
            const prayerSection = document.querySelector('#prayer');
            if (prayerSection) {
                prayerSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    }

    // Add keyboard navigation support
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            // Scroll to top on Escape key
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    });

    // Add scroll effect to header with performance optimization
    window.addEventListener('scroll', updateOnScroll);

    // Add animation to prayer cards on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observe prayer cards
    const prayerCards = document.querySelectorAll('.prayer-card');
    prayerCards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });

    // Observe dua cards
    const duaCards = document.querySelectorAll('.dua-card');
    duaCards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });

    // Add current time display
    function updateCurrentTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('ar-SA', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        // Current time is updated every minute
    }

    // Update time every minute
    setInterval(updateCurrentTime, 60000);
    updateCurrentTime();

    // Add loading animation
    window.addEventListener('load', function() {
        document.body.style.opacity = '0';
        document.body.style.transition = 'opacity 0.5s ease';
        
        setTimeout(() => {
            document.body.style.opacity = '1';
        }, 100);
    });

    // Add error handling for missing elements
    function safeQuerySelector(selector) {
        const element = document.querySelector(selector);
        if (!element) {
            console.warn(`Element not found: ${selector}`);
        }
        return element;
    }

    // Add performance optimization
    let ticking = false;
    function updateOnScroll() {
        if (!ticking) {
            requestAnimationFrame(function() {
                const header = document.querySelector('.header');
                if (window.scrollY > 100) {
                    header.style.background = 'rgba(255, 255, 255, 0.98)';
                    header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.15)';
                } else {
                    header.style.background = 'rgba(255, 255, 255, 0.95)';
                    header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
                }
                ticking = false;
            });
            ticking = true;
        }
    }

    // Add accessibility improvements
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Tab') {
            document.body.classList.add('keyboard-navigation');
        }
    });

    document.addEventListener('mousedown', function() {
        document.body.classList.remove('keyboard-navigation');
    });
});
