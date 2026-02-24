document.addEventListener('DOMContentLoaded', () => {
    const SESSION_KEY = 'app_authenticated';
    const CHECKIN_DATA_KEY = 'checkin_records';
    const APP_PASSWORD = '123456'; // 默认密码

    // --- DOM Elements ---
    const loginScreen = document.getElementById('login-screen');
    const loginForm = document.getElementById('login-form');
    const passwordInput = document.getElementById('password-input');
    const errorMessage = document.getElementById('error-message');
    const appContainer = document.getElementById('app-container');
    const checkinBtn = document.getElementById('checkin-btn');
    const addPastCheckinBtn = document.getElementById('add-past-checkin-btn');
    const calendarGrid = document.getElementById('calendar-grid');
    const calendarTitle = document.getElementById('calendar-title');
    const detailsTitle = document.getElementById('details-title');
    const detailsList = document.getElementById('details-list');
    const formModal = document.getElementById('form-modal');
    const modalTitle = document.getElementById('modal-title');
    const checkinForm = document.getElementById('checkin-form');
    const recordIdInput = document.getElementById('record-id-input');
    const datetimeInput = document.getElementById('datetime-input');
    const cancelBtn = document.getElementById('cancel-btn');
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');
    const statsWeek = document.getElementById('stats-week');
    const statsMonth = document.getElementById('stats-month');
    const statsYear = document.getElementById('stats-year');
    const statsTotal = document.getElementById('stats-total');

    // --- App State ---
    let selectedDate = null;
    let currentDate = new Date();

    // --- Local Storage Helper Functions ---
    function getCheckinRecords() {
        const data = localStorage.getItem(CHECKIN_DATA_KEY);
        return data ? JSON.parse(data) : [];
    }

    function saveCheckinRecords(records) {
        localStorage.setItem(CHECKIN_DATA_KEY, JSON.stringify(records));
    }

    function addCheckinRecord(record) {
        const records = getCheckinRecords();
        const newRecord = {
            id: Date.now(),
            timestamp: record.timestamp || new Date().toISOString(),
            remarks: record.remarks || ''
        };
        records.push(newRecord);
        saveCheckinRecords(records);
        return newRecord;
    }

    function updateCheckinRecord(id, updates) {
        const records = getCheckinRecords();
        const index = records.findIndex(r => r.id === parseInt(id));
        if (index !== -1) {
            records[index] = { ...records[index], ...updates };
            saveCheckinRecords(records);
            return true;
        }
        return false;
    }

    function deleteCheckinRecord(id) {
        const records = getCheckinRecords();
        const filteredRecords = records.filter(r => r.id !== parseInt(id));
        saveCheckinRecords(filteredRecords);
        return true;
    }

    function getCheckinDataByMonth(year, month) {
        const records = getCheckinRecords();
        const checkinData = {};
        
        records.forEach(record => {
            const recordDate = new Date(record.timestamp);
            if (recordDate.getFullYear() === year && recordDate.getMonth() === month) {
                const dateStr = recordDate.toISOString().slice(0, 10);
                checkinData[dateStr] = (checkinData[dateStr] || 0) + 1;
            }
        });
        
        return checkinData;
    }

    function getCheckinRecordsByDate(date) {
        const records = getCheckinRecords();
        return records.filter(record => {
            return record.timestamp.slice(0, 10) === date;
        }).map(record => {
            const recordDate = new Date(record.timestamp);
            return {
                ...record,
                time: `${String(recordDate.getHours()).padStart(2, '0')}:${String(recordDate.getMinutes()).padStart(2, '0')}`
            };
        });
    }

    function calculateStats() {
        const records = getCheckinRecords();
        const now = new Date();
        const today = now.toISOString().slice(0, 10);
        
        const stats = {
            thisWeek: 0,
            thisMonth: 0,
            thisYear: 0,
            total: records.length,
            monthlyData: Array(12).fill(0) // 初始化12个月的数据
        };
        
        records.forEach(record => {
            const recordDate = new Date(record.timestamp);
            const recordDateStr = recordDate.toISOString().slice(0, 10);
            
            // 今年
            if (recordDate.getFullYear() === now.getFullYear()) {
                stats.thisYear++;
                
                // 本月
                if (recordDate.getMonth() === now.getMonth()) {
                    stats.thisMonth++;
                    
                    // 本周
                    const weekDiff = Math.floor((new Date(today) - new Date(recordDateStr)) / (1000 * 60 * 60 * 24 * 7));
                    if (weekDiff === 0) {
                        stats.thisWeek++;
                    }
                }
                
                // 月度统计
                stats.monthlyData[recordDate.getMonth()]++;
            }
        });
        
        return stats;
    }

    // --- Main App Logic ---
    function runApp() {
        loginScreen.classList.add('hidden');
        appContainer.classList.remove('hidden');
        selectedDate = getBeijingTimeISOString().slice(0, 10);
        updateCalendar();
        updateStats();
    }

    // --- Calendar & Stats Update ---
    function updateCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
        calendarTitle.textContent = `${year}年 ${month + 1}月`;

        const checkinData = getCheckinDataByMonth(year, month);
        renderCalendar(checkinData);
        if (selectedDate) {
            updateDetailsSection(selectedDate);
        }
    }

    function renderMonthlyChart(monthlyData) {
        const chartContainer = document.getElementById('monthly-chart');
        chartContainer.innerHTML = '';
        
        const maxValue = Math.max(...monthlyData, 1); // 确保至少为1
        
        monthlyData.forEach((value, index) => {
            const barHeight = (value / maxValue) * 100;
            const bar = document.createElement('div');
            bar.className = 'flex-1 mx-1 transition-all duration-500 ease-out flex flex-col items-center';
            bar.innerHTML = `
                <div class="w-full flex-1 flex flex-col justify-end">
                    <div class="w-full rounded-t-lg transition-all duration-500 ease-out" 
                         style="height: ${barHeight}%; background-color: #4f46e5; min-height: 2px;">
                    </div>
                </div>
                <div class="text-center text-xs mt-1 text-gray-600">${value}</div>
            `;
            chartContainer.appendChild(bar);
        });
    }

    function updateStats() {
        const stats = calculateStats();
        statsWeek.textContent = stats.thisWeek;
        statsMonth.textContent = stats.thisMonth;
        statsYear.textContent = stats.thisYear;
        statsTotal.textContent = stats.total;
        renderMonthlyChart(stats.monthlyData);
    }

    // --- UI Rendering ---
    function renderCalendar(checkinData) {
        calendarGrid.innerHTML = '';
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();

        for (let i = 0; i < firstDayOfMonth; i++) {
            calendarGrid.insertAdjacentHTML('beforeend', '<div></div>');
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const isToday = (i === today.getDate() && month === today.getMonth() && year === today.getFullYear());
            const count = checkinData[dateStr] || 0;
            
            let dayClasses = 'day cursor-pointer rounded-lg transition-all duration-200';
            if (count > 0) dayClasses += ' bg-green-200 text-green-800 font-bold hover:bg-green-300';
            else dayClasses += ' bg-gray-100 hover:bg-gray-200';
            if (isToday) dayClasses += ' ring-2 ring-indigo-500';
            if (dateStr === selectedDate) dayClasses += ' ring-2 ring-blue-500 scale-110 shadow-md';

            const dayElement = `
                <div class="${dayClasses}" data-date="${dateStr}">
                    <div class="day-number">${i}</div>
                    ${count > 0 ? `<div class="day-count">${count}次</div>` : ''}
                </div>`;
            calendarGrid.insertAdjacentHTML('beforeend', dayElement);
        }
    }

    function updateDetailsSection(date) {
        selectedDate = date;
        if (!date) {
            detailsTitle.textContent = '点击日期查看详情';
            detailsList.innerHTML = '';
            return;
        }
        detailsTitle.textContent = `${date} 的打卡记录`;
        
        const records = getCheckinRecordsByDate(date);
        if (records.length > 0) {
            const listHtml = records.map(rec => `
                <li class="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-md shadow-sm">
                    <span>运动于 <span class="font-semibold text-indigo-600">${rec.time}</span>
                    ${rec.remarks ? `<p class="text-gray-600 text-sm mt-1">备注: ${rec.remarks}</p>` : ''}
                    </span>
                    <div class="flex gap-2">
                        <button class="edit-btn text-sm text-blue-600 hover:text-blue-800" data-id="${rec.id}" data-timestamp="${rec.timestamp}" data-remarks="${rec.remarks || ''}">编辑</button>
                        <button class="delete-btn text-sm text-red-600 hover:text-red-800" data-id="${rec.id}">删除</button>
                    </div>
                </li>`).join('');
            detailsList.innerHTML = listHtml;
        } else {
            detailsList.innerHTML = '<li class="text-gray-500">当天没有打卡记录。</li>';
        }
    }

    // Helper to get current Beijing time in YYYY-MM-DDTHH:mm format
    function getBeijingTimeISOString() {
        const now = new Date();
        // Adjust to Beijing time (UTC+8)
        const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
        const beijingTime = new Date(utc + (3600000 * 8));

        const year = beijingTime.getFullYear();
        const month = String(beijingTime.getMonth() + 1).padStart(2, '0');
        const day = String(beijingTime.getDate()).padStart(2, '0');
        const hours = String(beijingTime.getHours()).padStart(2, '0');
        const minutes = String(beijingTime.getMinutes()).padStart(2, '0');

        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    // --- Modal Handling ---
    function showModal(isEdit = false, recordId = null, timestamp = '', remarks = '') {
        modalTitle.textContent = isEdit ? '编辑打卡记录' : '补打卡';
        recordIdInput.value = recordId;
        datetimeInput.value = timestamp ? timestamp.slice(0, 16) : getBeijingTimeISOString();
        document.getElementById('modal-remarks-input').value = remarks;
        formModal.classList.remove('hidden');
    }

    function hideModal() {
        formModal.classList.add('hidden');
    }

    // --- Event Listeners ---
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        updateCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        updateCalendar();
    });

    checkinBtn.addEventListener('click', () => {
        const remarks = document.getElementById('remarks-input').value;
        addCheckinRecord({ remarks });
        document.getElementById('remarks-input').value = ''; // Clear remarks after successful check-in
        updateCalendar();
        updateStats();
    });

    addPastCheckinBtn.addEventListener('click', () => showModal(false));

    calendarGrid.addEventListener('click', (event) => {
        const target = event.target.closest('[data-date]');
        if (target) {
            const date = target.dataset.date;
            updateDetailsSection(date === selectedDate ? null : date);
            updateCalendar(); // Re-render to update selection highlight
        }
    });

    detailsList.addEventListener('click', (event) => {
        const target = event.target;
        const recordId = target.dataset.id;

        if (target.classList.contains('delete-btn')) {
            deleteCheckinRecord(recordId);
            updateCalendar();
            updateStats();
            updateDetailsSection(selectedDate);
        } else if (target.classList.contains('edit-btn')) {
            const remarks = target.dataset.remarks;
            showModal(true, recordId, target.dataset.timestamp, remarks);
        }
    });

    checkinForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const id = recordIdInput.value;
        const localDateTime = datetimeInput.value;
        const modalRemarks = document.getElementById('modal-remarks-input').value;
        const utcTimestamp = new Date(localDateTime).toISOString();

        if (id) { // Edit
            updateCheckinRecord(id, { timestamp: utcTimestamp, remarks: modalRemarks });
        } else { // Add past check-in
            addCheckinRecord({ timestamp: utcTimestamp, remarks: modalRemarks });
        }
        
        hideModal();
        updateCalendar();
        updateStats();
        if (selectedDate) {
            updateDetailsSection(selectedDate);
        }
    });

    cancelBtn.addEventListener('click', hideModal);

    // --- Authentication ---
    if (sessionStorage.getItem(SESSION_KEY) === 'true') {
        runApp();
    } else {
        loginForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const password = passwordInput.value;
            errorMessage.textContent = '';
            
            if (password === APP_PASSWORD) {
                sessionStorage.setItem(SESSION_KEY, 'true');
                runApp();
            } else {
                errorMessage.textContent = '密码错误，请重试';
            }
        });
    }
});