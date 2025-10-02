let allDeals = [];
let currentFilter = 0;

// Инициализация
document.addEventListener('DOMContentLoaded', function() {
    if (typeof BX24 !== 'undefined') {
        BX24.init(function() {
            console.log('Bitrix24 инициализирован');
            loadDeals();
        });
    } else {
        // Для тестирования вне Bitrix24
        console.log('Режим тестирования (вне Bitrix24)');
        showError('Приложение должно запускаться в Bitrix24');
        return;
    }

    document.getElementById('showButton').addEventListener('click', applyFilter);
    document.getElementById('resetButton').addEventListener('click', resetFilter);
    document.getElementById('minAmount').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            applyFilter();
        }
    });
});

// Загрузка сделок из Bitrix24
function loadDeals() {
    showLoading(true);
    hideError();

    // Правильный вызов REST API Bitrix24
    BX24.callMethod(
        'crm.deal.list',
        {
            'select': ['ID', 'TITLE', 'OPPORTUNITY', 'CURRENCY_ID'],
            'order': {'DATE_CREATE': 'DESC'},
            'filter': {'CATEGORY_ID': 0}
        },
        function(result) {
            showLoading(false);
            
            if (result.error()) {
                console.error('Ошибка API:', result.error());
                showError('Ошибка API: ' + result.error().error_description);
                return;
            }

            if (result.data() && result.data().length > 0) {
                allDeals = result.data();
                displayDeals(allDeals);
                console.log('Загружено сделок:', allDeals.length);
            } else {
                allDeals = [];
                displayDeals([]);
                showError('Сделки не найдены или у вас нет к ним доступа');
            }
        }
    );
}

function displayDeals(deals) {
    const tableBody = document.getElementById('dealsTableBody');
    
    if (!deals || deals.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="3" class="no-data">Сделки не найдены</td></tr>';
        return;
    }

    let html = '';
    deals.forEach(deal => {
        const amount = parseFloat(deal.OPPORTUNITY) || 0;
        const currency = deal.CURRENCY_ID || 'руб.';
        const dealTitle = deal.TITLE || 'Без названия';
        
        html += `
            <tr>
                <td>${deal.ID}</td>
                <td>${escapeHtml(dealTitle)}</td>
                <td>${formatNumber(amount)} ${currency}</td>
            </tr>
        `;
    });

    tableBody.innerHTML = html;
}

// Фильтр
function applyFilter() {
    const minAmountInput = document.getElementById('minAmount');
    const minAmount = parseFloat(minAmountInput.value);

    if (isNaN(minAmount) || minAmount < 0) {
        showError('Введите корректную сумму (число ≥ 0)');
        return;
    }

    currentFilter = minAmount;
    
    const filteredDeals = allDeals.filter(deal => {
        const amount = parseFloat(deal.OPPORTUNITY) || 0;
        return amount >= minAmount;
    });

    displayDeals(filteredDeals);
    hideError();
    
    // Сколько сделок отфильтровано
    if (filteredDeals.length === 0) {
        showError('Нет сделок с суммой ≥ ' + minAmount);
    }
}

// Сброс фильтра
function resetFilter() {
    document.getElementById('minAmount').value = '';
    currentFilter = 0;
    displayDeals(allDeals);
    hideError();
}

// Вспомогательные функции
function showLoading(show) {
    const loadingElement = document.getElementById('loadingMessage');
    const showButton = document.getElementById('showButton');
    
    if (show) {
        loadingElement.style.display = 'block';
        showButton.disabled = true;
    } else {
        loadingElement.style.display = 'none';
        showButton.disabled = false;
    }
}

function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

function hideError() {
    const errorElement = document.getElementById('errorMessage');
    errorElement.style.display = 'none';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatNumber(number) {
    return new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(number);
}

// Функция для тестирования (можно удалить в продакшене)
function testWithMockData() {
    console.log('Используются тестовые данные');
    allDeals = [
        { ID: '1', TITLE: 'Тестовая сделка 1', OPPORTUNITY: '10000', CURRENCY_ID: 'RUB' },
        { ID: '2', TITLE: 'Тестовая сделка 2', OPPORTUNITY: '25000', CURRENCY_ID: 'RUB' },
        { ID: '3', TITLE: 'Тестовая сделка 3', OPPORTUNITY: '5000', CURRENCY_ID: 'RUB' },
        { ID: '4', TITLE: 'Сделка без суммы', OPPORTUNITY: '', CURRENCY_ID: 'RUB' }
    ];
    displayDeals(allDeals);
    showLoading(false);
}