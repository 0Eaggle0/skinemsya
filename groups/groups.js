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




function getDebts(data) {
    const balances = new Map();
    function addBalance(groupId, member, amount) {
        const key = groupId + '\u0000' + member;
        balances.set(key, (balances.get(key) || 0) + amount);
    }

    data.expenses.forEach(function (expense) {
        const group = findGroup(data, expense.group);
        if (!group || !Array.isArray(group.members) || group.members.length === 0 ||
            !Number.isFinite(Number(expense.sum)) || Number(expense.sum) <= 0 ||
            !group.members.includes(expense.payer)) return;
        const cents = Math.round(Number(expense.sum) * 100);
        const base = Math.floor(cents / group.members.length);
        let remainder = cents - base * group.members.length;
        group.members.forEach(function (member) {
            const share = base + (remainder-- > 0 ? 1 : 0);
            addBalance(group.id, member, -share);
        });
        addBalance(group.id, expense.payer, cents);
    });

    (data.payments || []).forEach(function (payment) {
        if (!Number.isFinite(Number(payment.sum)) || Number(payment.sum) <= 0) return;
        const cents = Math.round(Number(payment.sum) * 100);
        addBalance(payment.group, payment.from, cents);
        addBalance(payment.group, payment.to, -cents);
    });

    const debts = [];
    data.groups.forEach(function (group) {
        const creditors = [];
        const debtors = [];
        group.members.forEach(function (member) {
            const cents = Math.round(balances.get(group.id + '\u0000' + member) || 0);
            if (cents > 0) creditors.push({ member: member, cents: cents });
            if (cents < 0) debtors.push({ member: member, cents: -cents });
        });
        let ci = 0;
        let di = 0;
        while (ci < creditors.length && di < debtors.length) {
            const cents = Math.min(creditors[ci].cents, debtors[di].cents);
            if (cents > 0) debts.push({ group: group.id, from: debtors[di].member,
                to: creditors[ci].member, sum: cents / 100 });
            creditors[ci].cents -= cents;
            debtors[di].cents -= cents;
            if (!creditors[ci].cents) ci++;
            if (!debtors[di].cents) di++;
        }
    });
    return debts;
}

document.querySelectorAll('.close-modal').forEach(function (button) {
    button.addEventListener('click', function () {
        button.closest('dialog').close();
    });
});

let data = loadData();
saveData(data);
let currentGroup = null;

const groupsList = document.querySelector('.groups');
const groupModal = document.querySelector('.group-modal');
const groupFormModal = document.querySelector('.group-form-modal');
const groupForm = document.querySelector('.group-form');
const expenseModal = document.querySelector('.expense-modal');
const expenseForm = document.querySelector('.expense-form');

function groupTotal(id) {
    let total = 0;
    data.expenses.forEach(function (expense) {
        if (expense.group === id) {
            total = total + expense.sum;
        }
    });
    return total;
}

function myBalance(id) {
    let balance = 0;
    getDebts(data).forEach(function (debt) {
        if (debt.group === id && debt.to === 'Вы') {
            balance = balance + debt.sum;
        }
        if (debt.group === id && debt.from === 'Вы') {
            balance = balance - debt.sum;
        }
    });
    return balance;
}

function createCard(group) {
    const card = document.createElement('article');
    card.classList.add('group');
    card.dataset.id = group.id;

    const pic = document.createElement('div');
    pic.classList.add('group-pic', 'group-pic-icon');
    const icon = document.createElement('img');
    icon.src = '../img/group-add.svg';
    icon.alt = '';
    pic.append(icon);

    const info = document.createElement('div');
    info.classList.add('group-info');
    const title = document.createElement('h3');
    const link = document.createElement('button');
    link.classList.add('group-link');
    link.type = 'button';
    link.textContent = group.title;
    title.append(link);
    const total = document.createElement('p');
    total.classList.add('group-total');
    info.append(title, total);

    const balance = document.createElement('div');
    balance.classList.add('group-balance');
    const label = document.createElement('p');
    label.classList.add('label');
    label.textContent = 'Ваш баланс';
    const sum = document.createElement('p');
    sum.classList.add('group-sum');
    balance.append(label, sum);

    card.append(pic, info, balance);
    groupsList.append(card);
    return card;
}

function showGroups() {
    groupsList.querySelectorAll('.group').forEach(function (card) {
        if (!findGroup(data, card.dataset.id)) {
            card.remove();
        }
    });

    data.groups.forEach(function (group) {
        let card = groupsList.querySelector('[data-id="' + group.id + '"]');
        if (!card) {
            card = createCard(group);
        }
        card.querySelector('.group-total').textContent =
            'Участников: ' + group.members.length + ' · Общие траты: ' + money(groupTotal(group.id));

        const balance = myBalance(group.id);
        const sum = card.querySelector('.group-sum');
        if (balance > 0) {
            sum.textContent = '+' + money(balance);
            sum.classList.add('plus');
        } else {
            sum.textContent = money(balance);
            sum.classList.remove('plus');
        }
    });

    let empty = document.querySelector('.groups-empty');
    if (data.groups.length === 0) {
        if (!empty) {
            empty = document.createElement('p');
            empty.className = 'groups-empty';
            empty.textContent = 'Активных групп нет. Создайте новую группу.';
            groupsList.after(empty);
        }
    } else if (empty) {
        empty.remove();
    }
}

showGroups();

const demoGroupId = new URLSearchParams(window.location.search).get('demo');
if (demoGroupId && findGroup(data, demoGroupId)) {
    openGroup(demoGroupId);
}

function openGroup(id) {
    currentGroup = findGroup(data, id);
    groupModal.querySelector('.group-title').textContent = currentGroup.title;
    groupModal.querySelector('.group-members').textContent = 'Участники: ' + currentGroup.members.join(', ');

    const list = groupModal.querySelector('.group-expenses');
    list.textContent = '';
    data.expenses.forEach(function (expense) {
        if (expense.group === currentGroup.id) {
            const row = document.createElement('li');
            row.textContent = expense.title + ' — ' + money(expense.sum) + ', оплатил(а): ' + expense.payer;
            if (expense.receipt) {
                const receiptLink = document.createElement('a');
                receiptLink.href = expense.receipt;
                receiptLink.target = '_blank';
                receiptLink.rel = 'noopener';
                receiptLink.textContent = ' Посмотреть чек';
                row.append(receiptLink);
            }
            list.append(row);
        }
    });
    if (list.children.length === 0) {
        const empty = document.createElement('li');
        empty.textContent = 'Здесь появятся расходы группы.';
        list.append(empty);
    }
    groupModal.showModal();
}

groupsList.addEventListener('click', function (event) {
    const link = event.target.closest('.group-link');
    if (link) {
        openGroup(link.closest('.group').dataset.id);
    }
});

document.querySelector('.copy-demo-link').addEventListener('click', async function () {
    const status = document.querySelector('.demo-link-status');
    const url = new URL(window.location.href);
    url.searchParams.set('demo', currentGroup.id);
    try {
        await navigator.clipboard.writeText(url.href);
        status.textContent = 'Ссылка скопирована. Она открывает эту демогруппу в браузере с демоданными.';
    } catch {
        status.textContent = url.href;
    }
});

document.querySelector('.open-group-form').addEventListener('click', function () {
    groupForm.reset();
    groupForm.querySelector('.error').classList.add('hide');
    groupFormModal.showModal();
});

groupForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const title = groupForm.elements.title.value.trim();
    const members = ['Вы'];
    groupForm.elements.members.value.split(',').forEach(function (name) {
        if (name.trim() !== '' && !members.includes(name.trim())) {
            members.push(name.trim());
        }
    });

    if (title === '' || members.length < 2) {
        groupForm.querySelector('.error').classList.remove('hide');
        return;
    }

    data.groups.push({ id: 'group-' + Date.now(), title: title, members: members });
    saveData(data);
    showGroups();
    groupFormModal.close();
});

document.querySelector('.open-expense-form').addEventListener('click', function () {
    groupModal.close();
    expenseForm.reset();
    expenseForm.querySelector('.error').classList.add('hide');
    expenseModal.showModal();
});

expenseForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const title = expenseForm.elements.title.value.trim();
    const sum = Number(expenseForm.elements.sum.value);
    const payer = expenseForm.elements.payer.value.trim();
    const receiptFile = expenseForm.elements.receipt.files[0];
    const error = expenseForm.querySelector('.error');

    if (title === '' || !(sum > 0)) {
        error.textContent = 'Введите название и сумму больше нуля.';
        error.classList.remove('hide');
        return;
    }
    if (!currentGroup.members.includes(payer)) {
        error.textContent = 'Кто оплатил — должен быть участником группы.';
        error.classList.remove('hide');
        return;
    }

    const addExpense = function (receipt) {
        data.expenses.push({ title: title, sum: sum, group: currentGroup.id, payer: payer, receipt: receipt || '' });
        saveData(data);
        showGroups();
        expenseModal.close();
    };

    if (!receiptFile) {
        addExpense('');
        return;
    }

    if (!receiptFile.type.startsWith('image/')) {
        error.textContent = 'Выберите файл изображения.';
        error.classList.remove('hide');
        return;
    }

    const reader = new FileReader();
    reader.onload = function () {
        addExpense(reader.result);
    };
    reader.onerror = function () {
        error.textContent = 'Не удалось прочитать файл чека.';
        error.classList.remove('hide');
    };
    reader.readAsDataURL(receiptFile);
});

document.querySelector('.delete-group').addEventListener('click', function () {
    if (!currentGroup) {
        return;
    }

    const agree = window.confirm(
        'Удалить группу «' + currentGroup.title + '»?\n' +
        'Вместе с ней удалятся её расходы и расчёты.'
    );
    if (!agree) {
        return;
    }

    const id = currentGroup.id;
    data.groups = data.groups.filter(function (group) {
        return group.id !== id;
    });
    data.expenses = data.expenses.filter(function (expense) {
        return expense.group !== id;
    });
    data.payments = (data.payments || []).filter(function (payment) {
        return payment.group !== id;
    });
    saveData(data);

    const card = groupsList.querySelector('[data-id="' + id + '"]');
    if (card) {
        card.remove();
    }

    currentGroup = null;
    groupModal.close();
    showGroups();
});
