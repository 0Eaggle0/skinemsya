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

document.querySelectorAll('.close-modal').forEach(function (button) {
    button.addEventListener('click', function () {
        button.closest('dialog').close();
    });
});

let data = loadData();
let currentCollection = null;

const collectionsList = document.querySelector('.collections');
const collectionFormModal = document.querySelector('.collection-form-modal');
const collectionForm = document.querySelector('.collection-form');
const contributionModal = document.querySelector('.contribution-modal');
const contributionForm = document.querySelector('.contribution-form');

function findCollection(id) {
    let found = null;
    data.collections.forEach(function (collection) {
        if (collection.id === id) {
            found = collection;
        }
    });
    return found;
}

function createCard(collection) {
    const card = document.createElement('article');
    card.classList.add('card', 'collection');
    card.dataset.id = collection.id;

    const title = document.createElement('h3');
    title.textContent = collection.title;
    const text = document.createElement('p');
    text.classList.add('collection-text');
    const progress = document.createElement('progress');
    progress.classList.add('collection-progress');
    const done = document.createElement('p');
    done.classList.add('small', 'done-text', 'hide');
    done.textContent = 'Цель достигнута';
    const button = document.createElement('button');
    button.classList.add('chip-button', 'add-contribution');
    button.type = 'button';
    button.textContent = 'Отметить взнос';

    card.append(title, text, progress, done, button);
    collectionsList.append(card);
    return card;
}

function showCollections() {
    data.collections.forEach(function (collection) {
        let card = collectionsList.querySelector('[data-id="' + collection.id + '"]');
        if (!card) {
            card = createCard(collection);
        }
        card.querySelector('.collection-text').textContent =
            'Собрано ' + money(collection.raised) + ' из ' + money(collection.goal);
        const progress = card.querySelector('.collection-progress');
        progress.max = collection.goal;
        progress.value = collection.raised;

        if (collection.raised >= collection.goal) {
            card.querySelector('.done-text').classList.remove('hide');
            card.querySelector('.add-contribution').classList.add('hide');
        }
    });
}

showCollections();

document.querySelector('.open-collection-form').addEventListener('click', function () {
    collectionForm.reset();
    collectionForm.querySelector('.error').classList.add('hide');
    collectionFormModal.showModal();
});

collectionForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const title = collectionForm.elements.title.value.trim();
    const goal = Number(collectionForm.elements.goal.value);

    if (title === '' || !(goal > 0)) {
        collectionForm.querySelector('.error').classList.remove('hide');
        return;
    }

    data.collections.push({ id: 'collection-' + Date.now(), title: title, goal: goal, raised: 0 });
    saveData(data);
    showCollections();
    collectionFormModal.close();
});

collectionsList.addEventListener('click', function (event) {
    const button = event.target.closest('.add-contribution');
    if (!button) {
        return;
    }
    currentCollection = findCollection(button.closest('.collection').dataset.id);
    contributionForm.reset();
    contributionForm.querySelector('.error').classList.add('hide');
    document.querySelector('.contribution-note').textContent =
        currentCollection.title + ' · Осталось ' + money(currentCollection.goal - currentCollection.raised);
    contributionModal.showModal();
});

contributionForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const sum = Number(contributionForm.elements.sum.value);
    const left = currentCollection.goal - currentCollection.raised;

    if (!(sum > 0) || sum > left) {
        contributionForm.querySelector('.error').classList.remove('hide');
        return;
    }

    currentCollection.raised = currentCollection.raised + sum;
    saveData(data);
    showCollections();
    contributionModal.close();
});
