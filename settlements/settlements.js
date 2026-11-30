const burger = document.querySelector('.burger');
const menu = document.querySelector('.menu');

burger.addEventListener('click', function () {
    menu.classList.toggle('open');
});

const demoData = {
    groups: [
        { id: 'altai', title: 'Поездка на Алтай', members: ['Вы', 'Максим', 'Даша', 'Катя', 'Артём', 'Лена'] },
        { id: 'bar', title: 'Бар в пятницу', members: ['Вы', 'Лена', 'Даша', 'Максим'] },
        { id: 'cottage', title: 'Коттедж на майские', members: ['Вы', 'Лена', 'Даша', 'Максим', 'Артём', 'Катя', 'Миша', 'Оля'] }
    ],
    expenses: [
        { title: 'Билеты до Алтая', sum: 4080, group: 'altai', payer: 'Вы' },
        { title: 'Чек в баре', sum: 3400, group: 'bar', payer: 'Лена' }
    ],
    payments: [],
    collections: [
        { id: 'gift', title: 'Подарок Саше на день рождения', goal: 25000, raised: 18000 },
        { id: 'travel', title: 'Фонд поездки на Алтай', goal: 15000, raised: 15000 }
    ]
};

function loadData() {
    const saved = localStorage.getItem('split');
    if (saved === null) {
        return JSON.parse(JSON.stringify(demoData));
    }
    try {
        return JSON.parse(saved);
    } catch {
        return JSON.parse(JSON.stringify(demoData));
    }
}

function saveData(data) {
    localStorage.setItem('split', JSON.stringify(data));
}

function money(sum) {
    return sum.toLocaleString('ru-RU') + ' ₽';
}

function findGroup(data, id) {
    let found = null;
    data.groups.forEach(function (group) {
        if (group.id === id) {
            found = group;
        }
    });
    return found;
}

function addDebt(debts, group, from, to, sum) {
    let found = null;
    debts.forEach(function (debt) {
        if (debt.group === group && debt.from === from && debt.to === to) {
            found = debt;
        }
    });
    if (found) {
        found.sum = found.sum + sum;
    } else {
        debts.push({ group: group, from: from, to: to, sum: sum });
    }
}

function getDebts(data) {
    const debts = [];
    data.expenses.forEach(function (expense) {
        const group = findGroup(data, expense.group);
        if (!group) {
            return;
        }
        const share = Math.round(expense.sum / group.members.length);
        group.members.forEach(function (member) {
            if (member !== expense.payer) {
                addDebt(debts, group.id, member, expense.payer, share);
            }
        });
    });
    data.payments.forEach(function (payment) {
        addDebt(debts, payment.group, payment.from, payment.to, -payment.sum);
    });
    return debts.filter(function (debt) {
        return debt.sum > 0;
    });
}

document.querySelectorAll('.close-modal').forEach(function (button) {
    button.addEventListener('click', function () {
        button.closest('dialog').close();
    });
});

let data = loadData();
let currentDebt = null;

const settlementsList = document.querySelector('.settlements');
const emptyText = document.querySelector('.empty-text');
const paymentModal = document.querySelector('.payment-modal');
const paymentForm = document.querySelector('.payment-form');
const reminderModal = document.querySelector('.reminder-modal');

function createDebtCard(debt) {
    const group = findGroup(data, debt.group);
    const card = document.createElement('article');
    card.classList.add('card', 'debt');

    const groupName = document.createElement('p');
    groupName.classList.add('small');
    groupName.textContent = group.title;
    const who = document.createElement('h3');
    who.textContent = debt.from + ' → ' + debt.to;
    const sum = document.createElement('p');
    sum.classList.add('debt-sum');
    sum.textContent = money(debt.sum);
    const button = document.createElement('button');
    button.classList.add('chip-button');
    button.type = 'button';
    button.textContent = 'Отметить перевод';

    button.addEventListener('click', function () {
        currentDebt = debt;
        document.querySelector('.payment-note').textContent =
            group.title + ' · ' + debt.from + ' → ' + debt.to + ' · ' + money(debt.sum);
        paymentModal.showModal();
    });

    card.append(groupName, who, sum, button);
    settlementsList.append(card);
}

function showDebts() {
    settlementsList.textContent = '';
    const debts = getDebts(data);
    debts.forEach(createDebtCard);
    if (debts.length === 0) {
        emptyText.classList.remove('hide');
    } else {
        emptyText.classList.add('hide');
    }
}

showDebts();

paymentForm.addEventListener('submit', function (event) {
    event.preventDefault();
    data.payments.push({ group: currentDebt.group, from: currentDebt.from, to: currentDebt.to, sum: currentDebt.sum });
    saveData(data);
    showDebts();
    paymentModal.close();
});

document.querySelector('.open-reminder').addEventListener('click', function () {
    const lines = [];
    getDebts(data).forEach(function (debt) {
        if (debt.to === 'Вы') {
            const group = findGroup(data, debt.group);
            lines.push(debt.from + ', напоминание о переводе ' + money(debt.sum) + ' за «' + group.title + '».');
        }
    });
    if (lines.length === 0) {
        lines.push('Вам никто не должен.');
    }
    reminderModal.querySelector('textarea').value = lines.join('\n');
    reminderModal.querySelector('.copy-status').textContent = '';
    reminderModal.showModal();
});

document.querySelector('.copy-button').addEventListener('click', function () {
    navigator.clipboard.writeText(reminderModal.querySelector('textarea').value);
    reminderModal.querySelector('.copy-status').textContent = 'Текст скопирован.';
});
