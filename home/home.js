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

const data = loadData();
const debts = getDebts(data);

let receivable = 0;
let payable = 0;
let incoming = 0;
let outgoing = 0;

debts.forEach(function (debt) {
    if (debt.to === 'Вы') {
        receivable = receivable + debt.sum;
        incoming = incoming + 1;
    }
    if (debt.from === 'Вы') {
        payable = payable + debt.sum;
        outgoing = outgoing + 1;
    }
});

document.querySelector('.receivable').textContent = money(receivable);
document.querySelector('.payable').textContent = money(payable);

if (incoming > 0) {
    document.querySelector('.receivable-note').textContent = 'Ждём переводов: ' + incoming;
} else {
    document.querySelector('.receivable-note').textContent = 'Все рассчитались с вами';
}

if (outgoing > 0) {
    document.querySelector('.payable-note').textContent = 'Нужно перевести: ' + outgoing;
} else {
    document.querySelector('.payable-note').textContent = 'У вас нет долгов';
}

const feed = document.querySelector('.feed');

function addFeedRow(title, note, sum) {
    const row = document.createElement('li');
    const text = document.createElement('div');
    text.classList.add('feed-text');
    const name = document.createElement('b');
    name.textContent = title;
    const small = document.createElement('small');
    small.textContent = note;
    text.append(name, small);
    const amount = document.createElement('p');
    amount.classList.add('feed-sum');
    amount.textContent = money(sum);
    row.append(text, amount);
    feed.append(row);
}

data.expenses.forEach(function (expense) {
    const group = findGroup(data, expense.group);
    let payer = 'Оплатил(а) ' + expense.payer;
    if (expense.payer === 'Вы') {
        payer = 'Вы оплатили';
    }
    addFeedRow(expense.title, group.title + ' · ' + payer, expense.sum);
});

data.payments.forEach(function (payment) {
    const group = findGroup(data, payment.group);
    addFeedRow(payment.from + ' → ' + payment.to, group.title + ' · Перевод отмечен', payment.sum);
});

if (feed.children.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'Пока нет операций';
    feed.append(empty);
}

const splitForm = document.querySelector('.split-form');
const splitResult = document.querySelector('.split-result');

splitForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const sum = Number(splitForm.elements.sum.value);
    const people = Number(splitForm.elements.people.value);
    if (sum > 0 && people >= 2) {
        splitResult.textContent = 'Каждый платит по ' + money(Math.round(sum / people));
    } else {
        splitResult.textContent = 'Введите сумму больше нуля и от 2 человек.';
    }
});
