// Database Initial Setup
const studentNames = [
    "Basit Ali", "Mudassir Ali", "Ali Mehdi", "Atif Hussain", "M. Hassan",
    "Ali Muhammad", "Syed Mustafa", "Aqib Javeed", "Sami Jaffer", "Fayyaz Ali",
    "Shakeela Ali", "Azan Abbas", "Syed Arsalan", "Mussayib", "M. Naqi",
    "Aliyan Abbas", "Sagheer Ahmed", "Khadija Ahmed", "Ali Mehdi", "Ali Waris"
];

const students = studentNames.map((name, i) => ({
    id: `CIT25-${(i + 1).toString().padStart(3, '0')}`,
    name: name,
    rollNo: (i + 1).toString().padStart(2, '0')
}));

// State
let currentStatus = {};
const datePicker = document.getElementById('attendance-date');
const tableBody = document.getElementById('student-table-body');
const searchInput = document.getElementById('search-input');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    datePicker.value = today;

    loadAttendance(today);
    renderStudents(students);
    updateSummary();
});

// Navigation Logic
window.switchTab = (tab) => {
    const markSec = document.getElementById('mark-section');
    const histSec = document.getElementById('history-section');
    const markBtn = document.getElementById('tab-mark');
    const histBtn = document.getElementById('tab-history');

    if (tab === 'mark') {
        markSec.style.display = 'block';
        histSec.style.display = 'none';
        markBtn.classList.add('active');
        histBtn.classList.remove('active');
    } else {
        markSec.style.display = 'none';
        histSec.style.display = 'block';
        markBtn.classList.remove('active');
        histBtn.classList.add('active');
        loadHistory();
        renderCumulativeStats();
    }
};

// Render Logic
function renderStudents(filteredStudents) {
    tableBody.innerHTML = '';
    filteredStudents.forEach(student => {
        const status = currentStatus[student.id] || null;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="roll-no">${student.rollNo}</td>
            <td class="student-name">${student.name}</td>
            <td>
                <div class="status-group">
                    <button class="status-btn present ${status === 'Present' ? 'active' : ''}" onclick="setStatus('${student.id}', 'Present')">P</button>
                    <button class="status-btn absent ${status === 'Absent' ? 'active' : ''}" onclick="setStatus('${student.id}', 'Absent')">A</button>
                    <button class="status-btn leave ${status === 'Leave' ? 'active' : ''}" onclick="setStatus('${student.id}', 'Leave')">L</button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

window.setStatus = (studentId, status) => {
    if (currentStatus[studentId] === status) delete currentStatus[studentId];
    else currentStatus[studentId] = status;

    // Update UI buttons specifically to avoid full re-render
    renderStudents(students); // Simple approach for 20 students
    updateSummary();
};

function updateSummary() {
    const counts = { Present: 0, Absent: 0, Leave: 0 };
    Object.values(currentStatus).forEach(s => counts[s]++);
    document.getElementById('count-present').textContent = counts.Present;
    document.getElementById('count-absent').textContent = counts.Absent;
    document.getElementById('count-leave').textContent = counts.Leave;
}

// Database Operations
function saveToDB() {
    const date = datePicker.value;
    const db = JSON.parse(localStorage.getItem('attendance_db') || '{}');

    db[date] = {
        stats: {
            present: document.getElementById('count-present').textContent,
            absent: document.getElementById('count-absent').textContent,
            leave: document.getElementById('count-leave').textContent
        },
        records: { ...currentStatus }
    };

    localStorage.setItem('attendance_db', JSON.stringify(db));
    showToast();
    // Refresh stats if we are in history mode
    renderCumulativeStats();
}

function loadAttendance(date) {
    const db = JSON.parse(localStorage.getItem('attendance_db') || '{}');
    currentStatus = db[date] ? db[date].records : {};
    renderStudents(students);
    updateSummary();
}

function loadHistory() {
    const container = document.getElementById('history-container');
    const db = JSON.parse(localStorage.getItem('attendance_db') || '{}');
    const dates = Object.keys(db).sort().reverse();

    if (dates.length === 0) {
        container.innerHTML = `<div style="text-align: center; padding: 3rem; color: var(--text-dim);">No records in database.</div>`;
        return;
    }

    container.innerHTML = dates.map(date => {
        const data = db[date];

        // Generate detailed student breakdown
        const studentDetails = students.map(s => {
            const status = data.records[s.id] || '---';
            let statusColor = 'var(--text-dim)';
            if (status === 'Present') statusColor = 'var(--success)';
            if (status === 'Absent') statusColor = 'var(--danger)';
            if (status === 'Leave') statusColor = 'var(--warning)';

            return `<div class="history-student-item">
                <span>${s.rollNo}. ${s.name}</span>
                <span style="color: ${statusColor}; font-weight: 700;">${status.charAt(0)}</span>
            </div>`;
        }).join('');

        return `
            <div class="history-card" onclick="editRecord('${date}')">
                <div class="history-header">
                    <div>
                        <h2 style="color: var(--primary)">${date}</h2>
                        <p style="font-size: 0.8rem; color: var(--text-dim);">Click anywhere to Edit this record</p>
                    </div>
                    <div style="display: flex; gap: 1rem; text-align: right;">
                        <div class="stat-pill">P: ${data.stats.present}</div>
                        <div class="stat-pill">A: ${data.stats.absent}</div>
                        <div class="stat-pill">L: ${data.stats.leave}</div>
                    </div>
                </div>
                <div class="history-details-grid">
                    ${studentDetails}
                </div>
            </div>
        `;
    }).join('');
}

window.editRecord = (date) => {
    datePicker.value = date;
    loadAttendance(date);
    switchTab('mark');

    // Auto scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Global Actions
window.clearAllData = () => {
    if (confirm("Are you sure? This will delete the entire attendance history!")) {
        localStorage.removeItem('attendance_db');
        loadHistory();
        renderCumulativeStats();
    }
};

function showToast() {
    const toast = document.getElementById('toast');
    toast.style.transform = 'translateY(0)';
    setTimeout(() => toast.style.transform = 'translateY(100px)', 3000);
}

// Events
document.getElementById('save-attendance').addEventListener('click', saveToDB);
datePicker.addEventListener('change', (e) => loadAttendance(e.target.value));
searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = students.filter(s => s.name.toLowerCase().includes(term) || s.rollNo.includes(term));
    renderStudents(filtered);
});

function renderCumulativeStats() {
    const container = document.getElementById('performance-summary-container');
    const db = JSON.parse(localStorage.getItem('attendance_db') || '{}');
    const dates = Object.keys(db);
    const totalDays = dates.length;

    if (totalDays === 0) {
        container.innerHTML = `<p style="color: var(--text-dim);">Start saving records to see performance analytics.</p>`;
        return;
    }

    const stats = students.map(student => {
        let pCount = 0;
        let lCount = 0;

        dates.forEach(date => {
            const record = db[date].records[student.id];
            if (record === 'Present') pCount++;
            if (record === 'Leave') lCount++;
        });

        const percentage = totalDays > 0 ? ((pCount / totalDays) * 100).toFixed(1) : 0;
        const color = percentage >= 75 ? 'var(--success)' : (percentage >= 50 ? 'var(--warning)' : 'var(--danger)');

        return `
            <div class="performance-metric-card">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <h3>${student.rollNo}. ${student.name}</h3>
                    <span class="percent-text" style="color: ${color}">${percentage}%</span>
                </div>
                <div class="metric-stats">
                    <span>Presents: <b>${pCount}</b></span>
                    <span>Leaves: <b>${lCount}</b></span>
                    <span>Total Days: <b>${totalDays}</b></span>
                </div>
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${percentage}%; background: ${color}"></div>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = stats;
}

