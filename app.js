// State Management
let records = [];
const STORAGE_KEY = 'chicken_manure_billing_records';

// Default Pricing Configuration (can be overridden manually in the form)
const CONFIG = {
    pricePerBag: 50,      // 每包 50 元
    hoistSurcharge: 500   // 吊桶子加收 500 元
};

// DOM Elements
const elements = {
    // Navigation
    navItems: document.querySelectorAll('.nav-item'),
    menuToggle: document.getElementById('menu-toggle'),
    navMenu: document.getElementById('nav-menu'),
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    
    // Actions
    btnAddRecord: document.getElementById('btn-add-record'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    importFileInput: document.getElementById('import-file-input'),
    
    // Metrics
    metricTotalSales: document.getElementById('metric-total-sales'),
    metricTotalRecords: document.getElementById('metric-total-records'),
    metricTotalBags: document.getElementById('metric-total-bags'),
    metricAvgBags: document.getElementById('metric-avg-bags'),
    metricTotalPaid: document.getElementById('metric-total-paid'),
    metricPaidRatio: document.getElementById('metric-paid-ratio'),
    metricTotalArrears: document.getElementById('metric-total-arrears'),
    metricArrearsRecords: document.getElementById('metric-arrears-records'),
    
    // Filters
    filterSearch: document.getElementById('filter-search'),
    filterDateStart: document.getElementById('filter-date-start'),
    filterDateEnd: document.getElementById('filter-date-end'),
    filterStatus: document.getElementById('filter-status'),
    filteredCountDisplay: document.getElementById('filtered-count-display'),
    
    // Table
    recordsTableBody: document.getElementById('records-table-body'),
    tableEmptyState: document.getElementById('table-empty-state'),
    tableTitle: document.getElementById('table-title'),
    
    // Record Modal
    recordModal: document.getElementById('record-modal'),
    recordForm: document.getElementById('record-form'),
    recordId: document.getElementById('record-id'),
    modalTitle: document.getElementById('modal-title'),
    inputCustomer: document.getElementById('input-customer'),
    inputDate: document.getElementById('input-date'),
    inputLocation: document.getElementById('input-location'),
    inputBags: document.getElementById('input-bags'),
    inputHoist: document.getElementById('input-hoist'),
    hoistDetailsGroup: document.getElementById('hoist-details-group'),
    inputHoistDesc: document.getElementById('input-hoist-desc'),
    inputFee: document.getElementById('input-fee'),
    inputPaid: document.getElementById('input-paid'),
    calculatedArrears: document.getElementById('calculated-arrears'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnCancelModal: document.getElementById('btn-cancel-modal'),
    
    // Receipt Modal
    receiptModal: document.getElementById('receipt-modal'),
    receiptModalBody: document.getElementById('receipt-modal-body'),
    btnCloseReceiptModal: document.getElementById('btn-close-receipt-modal'),
    btnCloseReceipt: document.getElementById('btn-close-receipt'),
    btnPrintReceipt: document.getElementById('btn-print-receipt'),
    
    // Toast Container
    toastContainer: document.getElementById('toast-container')
};

// Initialize Application
function init() {
    loadRecords();
    setupEventListeners();
    setDefaultDates();
    render();
    showToast('歡迎使用雞屎清理收費系統！', 'info');
}

// Load records from LocalStorage
function loadRecords() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        try {
            records = JSON.parse(data);
        } catch (e) {
            console.error('Failed to parse records data', e);
            records = [];
        }
    } else {
        // Load some sample data if empty to show functionality
        records = [
            {
                id: 'rec_' + Date.now() + '_1',
                customer: '陳福來',
                date: getOffsetDateString(0),
                location: '一號雞舍',
                bags: 150,
                hoist: true,
                hoistDesc: '吊重二樓',
                fee: 8000,
                paid: 8000,
                arrears: 0
            },
            {
                id: 'rec_' + Date.now() + '_2',
                customer: '林旺財',
                date: getOffsetDateString(-2),
                location: '後山二舍',
                bags: 80,
                hoist: false,
                hoistDesc: '',
                fee: 4000,
                paid: 2000,
                arrears: 2000
            },
            {
                id: 'rec_' + Date.now() + '_3',
                customer: '張大春',
                date: getOffsetDateString(-5),
                location: '山腳新舍',
                bags: 200,
                hoist: true,
                hoistDesc: '吊桶使用計次',
                fee: 10500,
                paid: 0,
                arrears: 10500
            }
        ];
        saveRecordsToStorage();
    }
}

// Save records to LocalStorage
function saveRecordsToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// Get Date String helper (yyyy-mm-dd)
function getOffsetDateString(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().split('T')[0];
}

// Set Default Dates in Forms/Filters
function setDefaultDates() {
    const today = getOffsetDateString(0);
    elements.inputDate.value = today;
}

// Event Listeners Setup
function setupEventListeners() {
    // Mobile navigation toggle
    elements.menuToggle.addEventListener('click', () => {
        elements.navMenu.classList.toggle('active');
    });

    // Navigation item clicks
    elements.navItems.forEach(item => {
        item.addEventListener('click', () => {
            elements.navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            elements.navMenu.classList.remove('active');
            
            const tab = item.dataset.tab;
            switchTab(tab);
        });
    });

    // Search and Filter updates
    elements.filterSearch.addEventListener('input', render);
    elements.filterDateStart.addEventListener('change', render);
    elements.filterDateEnd.addEventListener('change', render);
    elements.filterStatus.addEventListener('change', render);

    // Modal opens & closes
    elements.btnAddRecord.addEventListener('click', () => openRecordModal());
    elements.btnCloseModal.addEventListener('click', closeRecordModal);
    elements.btnCancelModal.addEventListener('click', closeRecordModal);
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === elements.recordModal) closeRecordModal();
        if (e.target === elements.receiptModal) closeReceiptModal();
    });

    // Form interactions
    elements.inputHoist.addEventListener('change', (e) => {
        if (e.target.checked) {
            elements.hoistDetailsGroup.style.display = 'block';
        } else {
            elements.hoistDetailsGroup.style.display = 'none';
            elements.inputHoistDesc.value = '';
        }
        autoCalculateFee();
    });

    elements.inputBags.addEventListener('input', autoCalculateFee);
    elements.inputFee.addEventListener('input', calculateArrears);
    elements.inputPaid.addEventListener('input', calculateArrears);

    elements.recordForm.addEventListener('submit', handleFormSubmit);

    // Import / Export
    elements.btnExportJson.addEventListener('click', exportJSON);
    elements.btnImportJson.addEventListener('click', () => elements.importFileInput.click());
    elements.importFileInput.addEventListener('change', importJSON);
    elements.btnExportCsv.addEventListener('click', exportCSV);

    // Receipt Modal Close & Print
    elements.btnCloseReceiptModal.addEventListener('click', closeReceiptModal);
    elements.btnCloseReceipt.addEventListener('click', closeReceiptModal);
    elements.btnPrintReceipt.addEventListener('click', printReceipt);
}

// Switch Sidebar tabs
function switchTab(tab) {
    if (tab === 'dashboard') {
        elements.pageTitle.textContent = '儀表板首頁';
        elements.pageSubtitle.textContent = '即時監控清理案件、帳款收付與欠款明細';
        elements.tableTitle.textContent = '最新清理收費明細';
        // Reset filters for dashboard view
        elements.filterStatus.value = 'all';
        elements.filterSearch.value = '';
        elements.filterDateStart.value = '';
        elements.filterDateEnd.value = '';
    } else if (tab === 'records') {
        elements.pageTitle.textContent = '清理紀錄明細';
        elements.pageSubtitle.textContent = '管理所有歷史農務清理數據與篩選列印收據';
        elements.tableTitle.textContent = '全體清理歷史清單';
    }
    render();
}

// Auto calculation logic for Form Fee suggestion
function autoCalculateFee() {
    const bags = parseInt(elements.inputBags.value) || 0;
    const hasHoist = elements.inputHoist.checked;
    
    if (bags > 0) {
        // Calculate dynamic fee suggestion
        let calculated = bags * CONFIG.pricePerBag;
        if (hasHoist) {
            calculated += CONFIG.hoistSurcharge;
        }
        
        // Auto populate total fee if it is empty or was previous estimate
        const currentFee = parseFloat(elements.inputFee.value);
        // We auto-fill if current value is empty or 0 or if the user hasn't typed in a custom fee yet
        if (!currentFee || currentFee === 0 || elements.recordForm.dataset.isFeeAutoFilled === 'true') {
            elements.inputFee.value = calculated;
            elements.recordForm.dataset.isFeeAutoFilled = 'true';
        }
    }
    calculateArrears();
}

// Dynamic arrears calculation
function calculateArrears() {
    const fee = parseFloat(elements.inputFee.value) || 0;
    const paid = parseFloat(elements.inputPaid.value) || 0;
    
    // Mark that fee has been customized if the user manually typed in
    if (document.activeElement === elements.inputFee) {
        elements.recordForm.dataset.isFeeAutoFilled = 'false';
    }
    
    const arrears = Math.max(0, fee - paid);
    elements.calculatedArrears.textContent = `$${arrears.toLocaleString()}`;
    
    if (arrears > 0) {
        elements.calculatedArrears.style.color = 'var(--danger)';
    } else {
        elements.calculatedArrears.style.color = 'var(--success)';
    }
}

// Toast helper
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-check-circle';
    if (type === 'info') iconClass = 'fa-info-circle';
    if (type === 'danger') iconClass = 'fa-exclamation-circle';
    
    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    elements.toastContainer.appendChild(toast);
    
    // Auto remove toast
    setTimeout(() => {
        toast.remove();
    }, 3500);
}

// Open Record Modal
function openRecordModal(record = null) {
    elements.recordForm.reset();
    elements.recordForm.dataset.isFeeAutoFilled = 'true';
    elements.hoistDetailsGroup.style.display = 'none';
    
    if (record) {
        elements.modalTitle.textContent = '編輯清理雞屎紀錄';
        elements.recordId.value = record.id;
        elements.inputCustomer.value = record.customer;
        elements.inputDate.value = record.date;
        elements.inputLocation.value = record.location;
        elements.inputBags.value = record.bags;
        
        elements.inputHoist.checked = record.hoist;
        if (record.hoist) {
            elements.hoistDetailsGroup.style.display = 'block';
            elements.inputHoistDesc.value = record.hoistDesc || '';
        }
        
        elements.inputFee.value = record.fee;
        elements.inputPaid.value = record.paid;
        elements.recordForm.dataset.isFeeAutoFilled = 'false'; // Don't auto fill edited values
    } else {
        elements.modalTitle.textContent = '新增清理雞屎紀錄';
        elements.recordId.value = '';
        setDefaultDates();
    }
    
    calculateArrears();
    elements.recordModal.classList.add('active');
}

// Close Record Modal
function closeRecordModal() {
    elements.recordModal.classList.remove('active');
}

// Handle Form Submission
function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = elements.recordId.value;
    const customer = elements.inputCustomer.value.trim();
    const date = elements.inputDate.value;
    const location = elements.inputLocation.value.trim();
    const bags = parseInt(elements.inputBags.value);
    const hoist = elements.inputHoist.checked;
    const hoistDesc = hoist ? elements.inputHoistDesc.value.trim() : '';
    const fee = parseFloat(elements.inputFee.value) || 0;
    const paid = parseFloat(elements.inputPaid.value) || 0;
    const arrears = Math.max(0, fee - paid);
    
    if (!customer || !date || !location || isNaN(bags) || bags <= 0) {
        showToast('請填寫所有必要欄位且包數須大於0！', 'danger');
        return;
    }
    
    if (id) {
        // Edit Mode
        const index = records.findIndex(r => r.id === id);
        if (index > -1) {
            records[index] = { id, customer, date, location, bags, hoist, hoistDesc, fee, paid, arrears };
            showToast('清理紀錄修改成功！');
        }
    } else {
        // Create Mode
        const newRecord = {
            id: 'rec_' + Date.now(),
            customer,
            date,
            location,
            bags,
            hoist,
            hoistDesc,
            fee,
            paid,
            arrears
        };
        records.unshift(newRecord);
        showToast('清理紀錄新增成功！');
    }
    
    saveRecordsToStorage();
    closeRecordModal();
    render();
}

// Delete Record
function deleteRecord(id) {
    const record = records.find(r => r.id === id);
    if (!record) return;
    
    if (confirm(`確定要刪除「${record.customer}」於 ${record.date} 在 ${record.location} 的這筆清理紀錄嗎？\n刪除後將無法還原。`)) {
        records = records.filter(r => r.id !== id);
        saveRecordsToStorage();
        showToast('紀錄已成功刪除。', 'danger');
        render();
    }
}

// Main Render Function
function render() {
    const searchValue = elements.filterSearch.value.trim().toLowerCase();
    const startDate = elements.filterDateStart.value;
    const endDate = elements.filterDateEnd.value;
    const statusFilter = elements.filterStatus.value;
    
    // Filter records
    const filteredRecords = records.filter(record => {
        // Search matches
        const matchesSearch = record.customer.toLowerCase().includes(searchValue) || 
                              record.location.toLowerCase().includes(searchValue);
                              
        // Date range matches
        const matchesStartDate = !startDate || record.date >= startDate;
        const matchesEndDate = !endDate || record.date <= endDate;
        
        // Payment status matches
        let matchesStatus = true;
        if (statusFilter === 'paid') {
            matchesStatus = record.arrears === 0;
        } else if (statusFilter === 'arrears') {
            matchesStatus = record.arrears > 0;
        } else if (statusFilter === 'none') {
            matchesStatus = record.paid === 0;
        }
        
        return matchesSearch && matchesStartDate && matchesEndDate && matchesStatus;
    });

    // Update Dashboard Metrics (Based on filtered records to reflect search queries)
    let totalSales = 0;
    let totalBags = 0;
    let totalPaid = 0;
    let totalArrears = 0;
    let arrearsRecordsCount = 0;
    
    filteredRecords.forEach(r => {
        totalSales += r.fee;
        totalBags += r.bags;
        totalPaid += r.paid;
        totalArrears += r.arrears;
        if (r.arrears > 0) {
            arrearsRecordsCount++;
        }
    });
    
    const avgBags = filteredRecords.length > 0 ? Math.round(totalBags / filteredRecords.length) : 0;
    const collectionRate = totalSales > 0 ? Math.round((totalPaid / totalSales) * 100) : 0;

    elements.metricTotalSales.textContent = `$${totalSales.toLocaleString()}`;
    elements.metricTotalRecords.textContent = `共 ${filteredRecords.length} 筆清理案`;
    
    elements.metricTotalBags.textContent = `${totalBags.toLocaleString()} 包`;
    elements.metricAvgBags.textContent = `平均單次 ${avgBags} 包`;
    
    elements.metricTotalPaid.textContent = `$${totalPaid.toLocaleString()}`;
    elements.metricPaidRatio.textContent = `收款率: ${collectionRate}%`;
    
    elements.metricTotalArrears.textContent = `$${totalArrears.toLocaleString()}`;
    elements.metricArrearsRecords.textContent = `欠款 ${arrearsRecordsCount} 筆`;
    
    elements.filteredCountDisplay.textContent = `共 ${filteredRecords.length} 筆篩選紀錄`;

    // Render Table Rows
    elements.recordsTableBody.innerHTML = '';
    
    if (filteredRecords.length === 0) {
        elements.tableEmptyState.style.display = 'block';
    } else {
        elements.tableEmptyState.style.display = 'none';
        
        filteredRecords.forEach(record => {
            const tr = document.createElement('tr');
            
            // Hoist cell layout
            let hoistHtml = '<span style="color:#aaa;">無</span>';
            if (record.hoist) {
                hoistHtml = `<span class="hoist-indicator" title="${record.hoistDesc || '已使用吊桶子'}">
                                <i class="fa-solid fa-up-long"></i> 吊桶
                             </span>`;
            }
            
            // Status cell layout
            let statusHtml = '';
            if (record.arrears === 0) {
                statusHtml = `<span class="badge badge-success"><i class="fa-solid fa-circle-check"></i> 已結清</span>`;
            } else if (record.paid > 0) {
                statusHtml = `<span class="badge badge-warning"><i class="fa-solid fa-circle-exclamation"></i> 欠 $${record.arrears.toLocaleString()}</span>`;
            } else {
                statusHtml = `<span class="badge badge-danger"><i class="fa-solid fa-circle-xmark"></i> 未付款</span>`;
            }
            
            tr.innerHTML = `
                <td style="font-weight: 600;">${record.customer}</td>
                <td><i class="fa-regular fa-calendar" style="color:var(--text-muted); margin-right:5px;"></i>${record.date}</td>
                <td>${record.location}</td>
                <td style="font-weight: 500;">${record.bags} 包</td>
                <td>${hoistHtml}</td>
                <td style="font-weight: 600;">$${record.fee.toLocaleString()}</td>
                <td style="color: var(--success); font-weight: 500;">$${record.paid.toLocaleString()}</td>
                <td style="${record.arrears > 0 ? 'color: var(--danger); font-weight: 700;' : 'color: var(--text-muted);'}">
                    $${record.arrears.toLocaleString()}
                </td>
                <td>${statusHtml}</td>
                <td style="text-align: center;">
                    <div class="row-actions">
                        <button class="btn-action" onclick="openReceipt('${record.id}')" title="查看收據/列印">
                            <i class="fa-solid fa-receipt"></i>
                        </button>
                        <button class="btn-action" onclick="editRecordById('${record.id}')" title="編輯紀錄">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button class="btn-action delete" onclick="deleteRecord('${record.id}')" title="刪除紀錄">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            `;
            elements.recordsTableBody.appendChild(tr);
        });
    }
}

// Helper called by inline HTML onclicks to bypass scoping
window.openReceipt = function(id) {
    const record = records.find(r => r.id === id);
    if (!record) return;
    
    const hoistNote = record.hoist ? `使用吊桶子服務 (${record.hoistDesc || '無備註'})` : '未使用吊桶服務';
    const statusText = record.arrears === 0 ? '【 已結清 】' : `【 尚欠款 $${record.arrears} 元 】`;
    
    elements.receiptModalBody.innerHTML = `
        <div class="receipt-card">
            <div class="receipt-header">
                <h2>農事清理服務收據</h2>
                <p>明細編號: ${record.id}</p>
                <p>列印時間: ${new Date().toLocaleString('zh-TW')}</p>
            </div>
            <div class="receipt-body">
                <div class="receipt-row">
                    <span>客戶名稱:</span>
                    <strong>${record.customer}</strong>
                </div>
                <div class="receipt-row">
                    <span>服務日期:</span>
                    <span>${record.date}</span>
                </div>
                <div class="receipt-row">
                    <span>工作地點:</span>
                    <span>${record.location}</span>
                </div>
                <div class="receipt-row">
                    <span>清理包數:</span>
                    <span>${record.bags} 包</span>
                </div>
                <div class="receipt-row">
                    <span>吊桶吊掛:</span>
                    <span>${hoistNote}</span>
                </div>
                <br>
                <div class="receipt-row">
                    <span>預估單價:</span>
                    <span>約 $${CONFIG.pricePerBag}/包 (吊桶+$${CONFIG.hoistSurcharge})</span>
                </div>
                <div class="receipt-row total">
                    <span>應收費用金額:</span>
                    <span>NT$ ${record.fee.toLocaleString()} 元</span>
                </div>
                <div class="receipt-row" style="color: var(--success); font-weight: bold; margin-top: 0.5rem;">
                    <span>本次已收付款:</span>
                    <span>NT$ ${record.paid.toLocaleString()} 元</span>
                </div>
                <div class="receipt-row" style="color: var(--danger); font-weight: bold;">
                    <span>目前剩餘欠款:</span>
                    <span>NT$ ${record.arrears.toLocaleString()} 元</span>
                </div>
                <div class="receipt-row" style="justify-content: center; font-weight: bold; margin-top: 1rem; font-size: 1.1rem; color: ${record.arrears === 0 ? 'var(--success)' : 'var(--danger)'}">
                    <span>${statusText}</span>
                </div>
            </div>
            <div class="receipt-footer">
                <p>感謝您的支持！如有帳務疑問，請與服務人員聯絡。</p>
                <p>簽名蓋章：________________________</p>
            </div>
        </div>
    `;
    
    elements.receiptModal.classList.add('active');
};

window.editRecordById = function(id) {
    const record = records.find(r => r.id === id);
    if (record) {
        openRecordModal(record);
    }
};

// Close Receipt Modal
function closeReceiptModal() {
    elements.receiptModal.classList.remove('active');
}

// Print Receipt logic
function printReceipt() {
    window.print();
}

// Export data to JSON file
function exportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(records, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    
    const dateStr = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute("download", `雞屎清理收費備份_${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('備份 JSON 導出成功！');
}

// Import data from JSON file
function importJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            if (Array.isArray(importedData)) {
                // Perform a basic validation of imported objects
                const isValid = importedData.every(item => 
                    item.id && 
                    typeof item.customer === 'string' && 
                    typeof item.location === 'string' &&
                    !isNaN(item.bags) &&
                    !isNaN(item.fee) &&
                    !isNaN(item.paid)
                );
                
                if (isValid) {
                    if (confirm(`讀取到 ${importedData.length} 筆清理紀錄，是否要覆蓋目前所有數據？`)) {
                        records = importedData;
                        saveRecordsToStorage();
                        render();
                        showToast('成功從備份還原所有清理數據！');
                    }
                } else {
                    showToast('導入失敗：JSON 結構格式不符合要求！', 'danger');
                }
            } else {
                showToast('導入失敗：備份檔必須是紀錄陣列！', 'danger');
            }
        } catch (err) {
            console.error(err);
            showToast('導入失敗：非有效的 JSON 格式檔案！', 'danger');
        }
        elements.importFileInput.value = ''; // Reset file input
    };
    reader.readAsText(file);
}

// Export data to CSV file
function exportCSV() {
    if (records.length === 0) {
        showToast('目前暫無清理紀錄可導出！', 'info');
        return;
    }
    
    // CSV headers
    let csvContent = "\ufeff"; // BOM for Excel UTF-8 Chinese characters compatibility
    csvContent += "明細編號,日期,客戶名稱,工作地點,清理包數,使用吊桶子,吊桶備註,應收總費用,已收付款,未收欠款\n";
    
    records.forEach(r => {
        const hoistStr = r.hoist ? '是' : '否';
        // Clean customer & location strings from commas to avoid CSV shifting
        const customerSafe = `"${r.customer.replace(/"/g, '""')}"`;
        const locationSafe = `"${r.location.replace(/"/g, '""')}"`;
        const hoistDescSafe = `"${(r.hoistDesc || '').replace(/"/g, '""')}"`;
        
        csvContent += `${r.id},${r.date},${customerSafe},${locationSafe},${r.bags},${hoistStr},${hoistDescSafe},${r.fee},${r.paid},${r.arrears}\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", url);
    
    const dateStr = new Date().toISOString().split('T')[0];
    downloadAnchor.setAttribute("download", `雞屎清理收費明細_${dateStr}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('報表 CSV 導出成功！');
}

// Run Initializer
document.addEventListener('DOMContentLoaded', init);
// Run in case DOM is already loaded
if (document.readyState === 'interactive' || document.readyState === 'complete') {
    init();
}
