// ---------- STATE ----------
let cards = [];
let currentIndex = 0;
let showAnswer = false;
let editingId = null; // null = add mode

// ---------- DOM References ----------
const $ = (sel) => document.querySelector(sel);
const cardContent = $('#cardContent');
const showAnswerBtn = $('#showAnswerBtn');
const prevBtn = $('#prevBtn');
const nextBtn = $('#nextBtn');
const navCounter = $('#navCounter');
const cardCount = $('#cardCount');
const addBtn = $('#addBtn');
const editBtn = $('#editBtn');
const deleteBtn = $('#deleteBtn');
const modalOverlay = $('#modalOverlay');
const modalTitle = $('#modalTitle');
const modalForm = $('#modalForm');
const modalQuestion = $('#modalQuestion');
const modalAnswer = $('#modalAnswer');
const modalCancelBtn = $('#modalCancelBtn');
const modalSaveBtn = $('#modalSaveBtn');

// ---------- Local Storage ----------
function loadCards() {
    try {
        const data = localStorage.getItem('flashcards');
        if (data) {
            cards = JSON.parse(data);
            if (!Array.isArray(cards)) cards = [];
        } else {
            // Seed sample cards
            cards = [
                { id: Date.now() + 1, question: 'What is the capital of France?', answer: 'Paris' },
                { id: Date.now() + 2, question: 'What is 7 × 8?', answer: '56' },
                { id: Date.now() + 3, question: 'Who wrote "Romeo and Juliet"?', answer: 'William Shakespeare' },
            ];
        }
    } catch {
        cards = [];
    }
    if (cards.length === 0) {
        cards.push({ id: Date.now(), question: 'Add your first flashcard!', answer: 'Click "Add" to create one.' });
    }
    sortCards();
    saveCards();
}

function saveCards() {
    try {
        localStorage.setItem('flashcards', JSON.stringify(cards));
    } catch { /* ignore */ }
    updateUI();
}

function sortCards() {
    cards.sort((a, b) => a.id - b.id);
}

function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

// ---------- Render ----------
function renderCard() {
    if (!cards.length) {
        cardContent.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">📭</span>
                <p>No flashcards yet.</p>
                <p style="font-size:0.9rem; margin-top:6px;">Click <strong>＋ Add</strong> to create one.</p>
            </div>
        `;
        showAnswerBtn.style.display = 'none';
        return;
    }

    // Clamp index
    if (currentIndex >= cards.length) currentIndex = cards.length - 1;
    if (currentIndex < 0) currentIndex = 0;

    const card = cards[currentIndex];
    const isAnswerVisible = showAnswer && card.answer && card.answer.trim() !== '';

    cardContent.innerHTML = `
        <div class="${isAnswerVisible ? 'answer-visible' : 'answer-hidden'}">
            <div class="card-label">Question</div>
            <div class="card-question">${escapeHtml(card.question || 'Untitled')}</div>
            <div class="card-divider"></div>
            <div class="card-label" style="margin-top:6px;">Answer</div>
            <div class="card-answer">${isAnswerVisible ? escapeHtml(card.answer) : '⋯'}</div>
        </div>
    `;

    showAnswerBtn.style.display = 'block';
    showAnswerBtn.innerHTML = isAnswerVisible ? '🔒 Hide Answer' : '👁️ Show Answer';

    navCounter.textContent = `${cards.length > 0 ? currentIndex + 1 : 0} / ${cards.length}`;
    cardCount.textContent = cards.length;

    // Enable/disable navigation
    prevBtn.disabled = currentIndex <= 0;
    nextBtn.disabled = currentIndex >= cards.length - 1;
    prevBtn.style.opacity = prevBtn.disabled ? '0.4' : '1';
    nextBtn.style.opacity = nextBtn.disabled ? '0.4' : '1';

    // Enable/disable edit/delete
    const hasCards = cards.length > 0;
    editBtn.disabled = !hasCards;
    deleteBtn.disabled = !hasCards;
    editBtn.style.opacity = hasCards ? '1' : '0.4';
    deleteBtn.style.opacity = hasCards ? '1' : '0.4';
}

function updateUI() {
    renderCard();
}

// ---------- Helpers ----------
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

// ---------- Navigation ----------
function goToPrev() {
    if (currentIndex > 0) {
        currentIndex--;
        showAnswer = false;
        renderCard();
    }
}

function goToNext() {
    if (currentIndex < cards.length - 1) {
        currentIndex++;
        showAnswer = false;
        renderCard();
    }
}

function toggleShowAnswer() {
    if (!cards.length) return;
    const card = cards[currentIndex];
    if (!card.answer || card.answer.trim() === '') {
        // If answer empty, toggle anyway to show placeholder
        showAnswer = !showAnswer;
        renderCard();
        return;
    }
    showAnswer = !showAnswer;
    renderCard();
}

// ---------- CRUD ----------
function openModal(mode, cardData) {
    editingId = null;
    if (mode === 'add') {
        modalTitle.textContent = '➕ Add Flashcard';
        modalQuestion.value = '';
        modalAnswer.value = '';
        modalSaveBtn.textContent = 'Add Card';
    } else if (mode === 'edit' && cardData) {
        modalTitle.textContent = '✏️ Edit Flashcard';
        modalQuestion.value = cardData.question || '';
        modalAnswer.value = cardData.answer || '';
        editingId = cardData.id;
        modalSaveBtn.textContent = 'Update Card';
    }
    modalOverlay.classList.add('active');
    setTimeout(() => modalQuestion.focus(), 150);
}

function closeModal() {
    modalOverlay.classList.remove('active');
    editingId = null;
}

function handleModalSubmit(e) {
    e.preventDefault();
    const question = modalQuestion.value.trim();
    const answer = modalAnswer.value.trim();

    if (!question) {
        modalQuestion.focus();
        modalQuestion.style.borderColor = '#b13e4b';
        setTimeout(() => modalQuestion.style.borderColor = '', 1200);
        return;
    }

    if (editingId !== null) {
        // Edit existing
        const index = cards.findIndex(c => c.id === editingId);
        if (index !== -1) {
            cards[index].question = question;
            cards[index].answer = answer || '(empty)';
            sortCards();
            const newIndex = cards.findIndex(c => c.id === editingId);
            if (newIndex !== -1) currentIndex = newIndex;
            saveCards();
        }
    } else {
        // Add new
        const newCard = {
            id: generateId(),
            question: question,
            answer: answer || '(empty)',
        };
        cards.push(newCard);
        sortCards();
        currentIndex = cards.findIndex(c => c.id === newCard.id);
        if (currentIndex === -1) currentIndex = cards.length - 1;
        showAnswer = false;
        saveCards();
    }
    closeModal();
}

function deleteCurrentCard() {
    if (!cards.length || currentIndex >= cards.length) return;
    const card = cards[currentIndex];
    if (!confirm(`Delete this flashcard?\n\nQuestion: "${card.question}"`)) return;

    cards.splice(currentIndex, 1);
    if (cards.length === 0) {
        cards.push({ id: generateId(), question: 'Add your first flashcard!', answer: 'Click "Add" to create one.' });
        currentIndex = 0;
    } else if (currentIndex >= cards.length) {
        currentIndex = cards.length - 1;
    }
    showAnswer = false;
    saveCards();
}

function editCurrentCard() {
    if (!cards.length || currentIndex >= cards.length) return;
    openModal('edit', cards[currentIndex]);
}

// ---------- Keyboard Shortcuts ----------
function handleKeydown(e) {
    if (modalOverlay.classList.contains('active')) {
        if (e.key === 'Escape') closeModal();
        return;
    }
    switch (e.key) {
        case 'ArrowLeft':  e.preventDefault(); goToPrev(); break;
        case 'ArrowRight': e.preventDefault(); goToNext(); break;
        case ' ':
        case 'Space':      e.preventDefault(); toggleShowAnswer(); break;
        case 'Enter':
            if (e.ctrlKey || e.metaKey) { e.preventDefault(); toggleShowAnswer(); }
            break;
        case 'Delete':
        case 'Backspace':
            if (e.ctrlKey || e.metaKey) { e.preventDefault(); deleteCurrentCard(); }
            break;
    }
}

// ---------- Initialization ----------
function init() {
    loadCards();

    // Event listeners
    prevBtn.addEventListener('click', goToPrev);
    nextBtn.addEventListener('click', goToNext);
    showAnswerBtn.addEventListener('click', toggleShowAnswer);
    addBtn.addEventListener('click', () => openModal('add'));
    editBtn.addEventListener('click', editCurrentCard);
    deleteBtn.addEventListener('click', deleteCurrentCard);
    modalCancelBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });
    modalForm.addEventListener('submit', handleModalSubmit);
    document.addEventListener('keydown', handleKeydown);

    updateUI();
}

// Start when DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}