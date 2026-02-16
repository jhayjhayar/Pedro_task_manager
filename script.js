const taskInput = document.getElementById('task-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const totalTasksEl = document.getElementById('total-tasks');
const completedTasksEl = document.getElementById('completed-tasks');
const deletedTasksEl = document.getElementById('deleted-tasks');
const editedTasksEl = document.getElementById('edited-tasks');
const themeToggle = document.getElementById('theme-toggle');
const sortAscBtn = document.getElementById('sort-asc');
const sortDescBtn = document.getElementById('sort-desc');
const resetOrderBtn = document.getElementById('reset-order');
/* add */
const deleteAll = document.getElementById('delete-all');

// State Variables
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let originalTasks = [...tasks]; // For reset
let deletedCount = parseInt(localStorage.getItem('deletedCount')) || 0;
let editedCount = parseInt(localStorage.getItem('editedCount')) || 0;
let isDarkMode = localStorage.getItem('darkMode') === 'true';

// Initialize
document.body.classList.toggle('dark', isDarkMode);
themeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
renderTasks();
updateStats();

// Event Listeners
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

taskList.addEventListener('click', handleTaskClick);
taskList.addEventListener('dblclick', handleTaskDblClick);
taskList.addEventListener('keydown', handleKeyDown);
taskList.addEventListener('blur', handleBlur, true); // For edit save on blur

// Mobile touch events
taskList.addEventListener('touchstart', handleTouchStart);
taskList.addEventListener('touchend', handleTouchEnd);

// Drag and Drop
taskList.addEventListener('dragstart', handleDragStart);
taskList.addEventListener('dragover', handleDragOver);
taskList.addEventListener('drop', handleDrop);

themeToggle.addEventListener('click', toggleTheme);
sortAscBtn.addEventListener('click', () => sortTasks('asc'));
sortDescBtn.addEventListener('click', () => sortTasks('desc'));
resetOrderBtn.addEventListener('click', resetOrder);
deleteAll.addEventListener('click', deleteSelectedTasks); /* add */


// Functions
function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;
    
    // Check for duplicates (case insensitive)
    if (tasks.some(task => task.text.toLowerCase() === text.toLowerCase())) {
        alert('Task already exists!');
        return;
    }
    
    const newTask = { id: Date.now(), text, completed: false, selected: false };
    tasks.push(newTask);
    originalTasks.push(newTask);
    taskInput.value = '';
    saveToStorage();
    renderTasks();
    updateStats();
}

function renderTasks() {
    taskList.innerHTML = '';
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task ${task.completed ? 'completed' : ''} ${task.selected ? 'selected' : ''}`;
        li.draggable = true;
        li.dataset.id = task.id;
        
        li.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.selected ? 'checked' : ''}>
            <span class="task-text">${task.text}</span>
            <div class="task-actions">
                <button class="complete-btn"><i class="fas fa-check"></i></button>
                <button class="remove-btn"><i class="fas fa-xmark"></i></button>
            </div>
        `;
        
        taskList.appendChild(li);
    });
}

function handleTaskClick(e) {
    const li = e.target.closest('.task');
    if (!li) return;
    const id = parseInt(li.dataset.id);
    const task = tasks.find(t => t.id === id);
    
    if (e.target.classList.contains('task-checkbox')) {
        task.selected = e.target.checked;
        li.classList.toggle('selected', task.selected);
        saveToStorage();
    } else if (e.target.closest('.complete-btn')) {
        task.completed = !task.completed;
        li.classList.toggle('completed', task.completed);
        saveToStorage();
        updateStats();
    } else if (e.target.closest('.remove-btn')) {
        if (confirm(`Delete task: "${task.text}"?`)) {
            removeTask(id);
        }
    }
}

function handleTaskDblClick(e) {
    if (e.target.classList.contains('task-text')) {
        startEdit(e.target);
    }
}

function startEdit(span) {
    const li = span.closest('.task');
    const id = parseInt(li.dataset.id);
    const task = tasks.find(t => t.id === id);
    
    // Disable delete while editing
    li.querySelector('.remove-btn').disabled = true;
    
    span.style.display = 'none';
    const input = document.createElement('input');
    input.className = 'task-edit';
    input.value = task.text;
    li.insertBefore(input, span);
    input.focus();
    input.select();
    
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveEdit(input, span, task);
    });
}

function saveEdit(input, span, task) {
    const newText = input.value.trim();
    if (!newText) return;
    
    // Check for duplicates (case insensitive, excluding self)
    if (tasks.some(t => t.id !== task.id && t.text.toLowerCase() === newText.toLowerCase())) {
        alert('Task already exists!');
        return;
    }
    
    task.text = newText;
    editedCount++;
    localStorage.setItem('editedCount', editedCount);
    span.textContent = newText;
    input.remove();
    span.style.display = 'inline';
    task.querySelector('.remove-btn').disabled = false;
    saveToStorage();
    updateStats();
}

function handleBlur(e) {
    if (e.target.classList.contains('task-edit')) {
        const input = e.target;
        const span = input.nextElementSibling;
        const task = tasks.find(t => t.id === parseInt(input.closest('.task').dataset.id));
        saveEdit(input, span, task);
    }
}

function handleKeyDown(e) {
    if (e.key === 'Delete') {
        deleteSelectedTasks();
    }
}


function removeTask(id) {
    const index = tasks.findIndex(t => t.id === id);
    if (index > -1) {
        tasks.splice(index, 1);
        deletedCount++;
        localStorage.setItem('deletedCount', deletedCount);
        saveToStorage();
        renderTasks();
        updateStats();
    }
}

function updateStats() {
    totalTasksEl.textContent = `Total Tasks: ${tasks.length}`;
    completedTasksEl.textContent = `Completed: ${tasks.filter(t => t.completed).length}`;
    deletedTasksEl.textContent = `Deleted: ${deletedCount}`;
    editedTasksEl.textContent = `Edited: ${editedCount}`;
}

function saveToStorage() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function toggleTheme() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('dark', isDarkMode);
    themeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    localStorage.setItem('darkMode', isDarkMode);
}

function sortTasks(order) {
    tasks.sort((a, b) => order === 'asc' ? a.text.localeCompare(b.text) : b.text.localeCompare(a.text));
    renderTasks();
}

function resetOrder() {
    tasks = [...originalTasks];
    saveToStorage();
    renderTasks();
}
/* add */
function deleteSelectedTasks() {
    const selectedTasks = tasks.filter(task => task.selected);

    if (selectedTasks.length === 0) {
        alert('No tasks selected.');
        return;
    }

    const confirmDelete = confirm(
        `Delete ${selectedTasks.length} selected task(s)?`
    );

    if (!confirmDelete) return;

    tasks = tasks.filter(task => !task.selected);

    deletedCount += selectedTasks.length;
    localStorage.setItem('deletedCount', deletedCount);

    saveToStorage();
    renderTasks();
    updateStats();
}


// Drag and Drop
let draggedIndex = null;

function handleDragStart(e) {
    draggedIndex = Array.from(taskList.children).indexOf(e.target);
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e) {
    e.preventDefault();
    const targetIndex = Array.from(taskList.children).indexOf(e.target.closest('.task'));
    if (draggedIndex !== null && targetIndex !== null && draggedIndex !== targetIndex) {
        const [removed] = tasks.splice(draggedIndex, 1);
        tasks.splice(targetIndex, 0, removed);
        saveToStorage();
        renderTasks();
    }
    draggedIndex = null;
}

// Mobile Touch Handling
let touchStartTime = 0;
let touchStartElement = null;

function handleTouchStart(e) {
    touchStartTime = Date.now();
    touchStartElement = e.target;
}

function handleTouchEnd(e) {
    const touchEndTime = Date.now();
    const duration = touchEndTime - touchStartTime;
    if (duration > 500 && e.target === touchStartElement && e.target.classList.contains('task-text')) { // Tap and hold
        startEdit(e.target);
    }
}