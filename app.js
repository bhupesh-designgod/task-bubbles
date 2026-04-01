document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    // tasks have properties: id, title, desc, time, priority, color, x, y, z, rotation, isAccomplished, isDeleted
    let tasks = JSON.parse(localStorage.getItem('taskBoard_tasks')) || [];
    let currentActiveTaskId = null; 
    let zIndexCounter = 10;

    // --- DOM Elements ---
    const form = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const descInput = document.getElementById('task-desc');
    
    const taskStats = document.getElementById('task-stats');
    
    // Views
    const btnBoard = document.getElementById('toggle-board');
    const btnList = document.getElementById('toggle-list');
    const boardView = document.getElementById('board-view');
    const listViewEl = document.getElementById('list-view');
    const stickyBoard = document.getElementById('sticky-board');
    const taskListEl = document.getElementById('task-list');
    const completedSection = document.getElementById('completed-section');
    const completedList = document.getElementById('completed-list');
    const completedCount = document.getElementById('completed-count');
    const toggleCompletedBtn = document.getElementById('toggle-completed-btn');
    const todoHeader = document.getElementById('todo-section-header');
    const todoCount = document.getElementById('todo-count');
    
    completedList.style.display = 'flex';
    toggleCompletedBtn.addEventListener('click', () => {
        toggleCompletedBtn.classList.toggle('collapsed');
        if (toggleCompletedBtn.classList.contains('collapsed')) {
            completedList.style.display = 'none';
        } else {
            completedList.style.display = 'flex';
        }
    });

    // Trash Bin (Board)
    const trashBin = document.getElementById('trash-bin');

    // Modals
    const taskModal = document.getElementById('task-modal');
    const binModal = document.getElementById('bin-modal');
    
    const mPriority = document.getElementById('modal-priority');
    const mColor = document.getElementById('modal-color');
    const mStatusBadge = document.getElementById('modal-status-badge');
    const mTitle = document.getElementById('modal-title');
    const mDesc = document.getElementById('modal-desc');
    
    // Actions
    const btnDone = document.getElementById('modal-btn-done');
    const btnCal = document.getElementById('modal-btn-cal');
    const btnDel = document.getElementById('modal-btn-del');

    // Recycle Bin
    const btnEmptyBin = document.getElementById('bin-empty-btn');
    const binList = document.getElementById('bin-list');

    const pad = n => n < 10 ? '0'+n : n;

    // --- Global Handlers ---
    window.toggleTaskStatusGlobal = function(id, e) {
        if (e) e.stopPropagation();
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.isAccomplished = !task.isAccomplished;
            saveTasks();
            renderBoard();
            renderList();
            updateStats();
        }
    };

    window.deleteTaskGlobal = function(id, e) {
        if (e) e.stopPropagation();
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.isDeleted = true;
            saveTasks();
            renderBoard();
            renderList();
            updateStats();
            renderBin();
        }
    };

    window.openTaskDetailsGlobal = function(id, e) {
        if (e) e.stopPropagation();
        const task = tasks.find(t => t.id === id);
        if (task) {
            openModal(task);
        }
    };

    window.openCalendarGlobal = function(id, e) {
        if (e) e.stopPropagation();
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        const text = encodeURIComponent(task.title);
        const details = encodeURIComponent(task.desc ? task.desc : 'Created via Task Board');
        window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&details=${details}`, '_blank');
    };

    window.restoreTaskGlobal = function(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.isDeleted = false;
            saveTasks();
            renderBoard();
            renderList();
            updateStats();
            renderBin();
        }
    };

    window.permaDeleteTaskGlobal = function(id) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderBin();
    };


    // --- Init ---
    function init() {
        renderBoard();
        renderList();
        updateStats();
    }

    // --- Mobile Sidebar Drawer ---
    const sidebar = document.querySelector('.sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');

    function openSidebar() {
        sidebar.classList.add('open');
        sidebarOverlay.classList.add('visible');
        document.body.style.overflow = 'hidden';
    }
    function closeSidebar() {
        sidebar.classList.remove('open');
        sidebarOverlay.classList.remove('visible');
        document.body.style.overflow = '';
    }

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
        });
    }
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', closeSidebar);
    }

    // --- Create Task ---
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const title = taskInput.value.trim();
        const desc = descInput.value.trim();

        const priority = document.querySelector('input[name="priority"]:checked').value;
        const color = document.querySelector('input[name="color"]:checked').value;

        if (!title) return;

        const boardW = stickyBoard.clientWidth || window.innerWidth;
        const boardH = stickyBoard.clientHeight || window.innerHeight;
        
        const spawnX = (boardW / 2) - 100 + (Math.random() * 80 - 40);
        const spawnY = (boardH / 2) - 100 + (Math.random() * 80 - 40);
        const rotation = Math.random() * 10 - 5;

        const newTask = {
            id: Date.now().toString(),
            title,
            desc,
            priority,
            color,
            x: spawnX,
            y: spawnY,
            z: zIndexCounter++,
            rotation: rotation,
            isAccomplished: false,
            isDeleted: false,
            createdAt: new Date().toISOString()
        };

        tasks.push(newTask);
        saveTasks();
        
        renderBoard();
        renderList();
        updateStats();

        // Reset form and UI
        form.reset();
        document.getElementById('priority-mid').checked = true;
        document.getElementById('col-yellow').checked = true;
        taskInput.focus();

        // Auto-close sidebar on mobile after pinning
        if (window.innerWidth <= 768) closeSidebar();
    });

    function saveTasks() {
        localStorage.setItem('taskBoard_tasks', JSON.stringify(tasks));
    }

    function updateStats() {
        const activeTasks = tasks.filter(t => !t.isDeleted);
        const total = activeTasks.length;
        const done = activeTasks.filter(t => t.isAccomplished).length;
        taskStats.textContent = `${total} tasks pinned (${done} completed)`;
    }

    // --- Render Board (Sticky Notes) ---
    function renderBoard() {
        stickyBoard.innerHTML = '';
        
        const validTasks = tasks.filter(t => !t.isDeleted);
        
        validTasks.sort((a,b) => a.z - b.z).forEach(task => {
            const note = document.createElement('div');
            note.className = `sticky-note bg-${task.color}`;
            if (task.isAccomplished) note.classList.add('accomplished');
            
            note.style.left = `${task.x}px`;
            note.style.top = `${task.y}px`;
            note.style.zIndex = task.z || 10;
            note.style.transform = `rotate(${task.rotation || 0}deg)`;
            
            let descHtml = '';
            if (task.desc && !task.isAccomplished) {
                descHtml = `<div class="note-desc">${task.desc}</div>`;
            }

            let quickActIcon = task.isAccomplished ? 'fa-rotate-left' : 'fa-check';

            note.innerHTML = `
                <div class="note-title">${task.title}</div>
                ${descHtml}
                <div class="note-actions" onmousedown="event.stopPropagation()">
                    <button class="mini-btn quick-cal" onclick="openCalendarGlobal('${task.id}', event)" title="Add to Calendar">
                        <i class="fa-regular fa-calendar-plus"></i>
                    </button>
                    <button class="mini-btn quick-done" onclick="toggleTaskStatusGlobal('${task.id}', event)" title="Toggle Task">
                        <i class="fa-solid ${quickActIcon}"></i>
                    </button>
                </div>
                <div class="note-priority ${task.priority}"></div>
            `;
            
            setupNoteInteractions(note, task);
            stickyBoard.appendChild(note);
            
            if ((task.z || 0) >= zIndexCounter) zIndexCounter = task.z + 1;
        });
    }

    // Geometry & proximity check for Trash Bin
    function updateTrashBinProximity(x, y, w, h) {
        const binRect = trashBin.getBoundingClientRect();
        // Since x, y are absolute coords on the board, we need board rect
        const boardRect = document.querySelector('.view-container').getBoundingClientRect();
        
        const noteCenterX = boardRect.left + x + w/2;
        const noteCenterY = boardRect.top + y + h/2;
        
        const binCenterX = binRect.left + binRect.width / 2;
        const binCenterY = binRect.top + binRect.height / 2;

        const dist = Math.hypot(binCenterX - noteCenterX, binCenterY - noteCenterY);
        
        // Dynamically rotate lid based on proximity (positive to open outwards)
        let rotation = 0;
        if (dist < 350) {
            rotation = 70 - (dist / 350) * 70; // opens up to +70deg outwards
        }
        document.getElementById('trash-lid').style.transform = `rotate(${rotation}deg)`;

        // Highlight state and consider "dropped" if close enough
        if (dist < 80) {
            trashBin.classList.add('highlight');
            return true;
        } else {
            trashBin.classList.remove('highlight');
            return false;
        }
    }

    function setupNoteInteractions(el, task) {
        let isDragging = false;
        let startX, startY, initialX, initialY;
        let moved = false;
        
        const onPointerDown = (e) => {
            if (e.target.closest('button')) return;

            e.preventDefault();
            
            task.z = zIndexCounter++;
            el.style.zIndex = task.z;
            saveTasks();

            isDragging = true;
            moved = false;
            
            startX = e.clientX;
            startY = e.clientY;
            initialX = parseFloat(el.style.left) || 0;
            initialY = parseFloat(el.style.top) || 0;
            
            el.classList.add('dragging');
            el.style.transform = `scale(1.05) rotate(0deg)`;
            trashBin.classList.add('active-drag'); // Show the icon and hint initially

            document.addEventListener('pointermove', onPointerMove);
            document.addEventListener('pointerup', onPointerUp);
        };

        const onPointerMove = (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;

            const newX = initialX + dx;
            const newY = initialY + dy;
            el.style.left = `${newX}px`;
            el.style.top = `${newY}px`;
            
            // Check trash bin collision and rotate lid dynamically
            updateTrashBinProximity(newX, newY, 200, 200);
        };

        const onPointerUp = (e) => {
            if (!isDragging) return;
            isDragging = false;
            el.classList.remove('dragging');
            el.style.transform = `rotate(${task.rotation}deg)`;
            trashBin.classList.remove('active-drag');
            document.getElementById('trash-lid').style.transform = `rotate(0deg)`;

            document.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener('pointerup', onPointerUp);

            const currX = parseFloat(el.style.left);
            const currY = parseFloat(el.style.top);

            if (updateTrashBinProximity(currX, currY, 200, 200)) {
                // Throw in bin
                trashBin.classList.remove('highlight');
                document.getElementById('trash-lid').style.transform = `rotate(0deg)`;
                window.deleteTaskGlobal(task.id); // moves to bin
            } else if (moved) {
                // Save coordinates
                task.x = currX;
                task.y = currY;
                saveTasks();
            } else {
                openModal(task);
            }
        };

        el.addEventListener('pointerdown', onPointerDown);
    }

    // --- Render List View (Drag/Drop to reorder) ---
    const COLORS_MAP = {
        yellow: 'var(--note-yellow)',
        blue: 'var(--note-blue)',
        pink: 'var(--note-pink)',
        green: 'var(--note-green)',
        purple: 'var(--note-purple)'
    };

    let dragSrcEl = null;

    function handleDragStart(e) {
        dragSrcEl = this;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', this.innerHTML);
        this.classList.add('dragging');
    }

    function handleDragOver(e) {
        e.preventDefault(); // Necessary. Allows us to drop.
        e.dataTransfer.dropEffect = 'move';
        return false;
    }

    function handleDragEnter(e) { this.classList.add('over'); }
    function handleDragLeave(e) { this.classList.remove('over'); }

    function handleDrop(e) {
        e.stopPropagation();
        if (dragSrcEl !== this) {
            // Find indices in global tasks array
            const srcId = dragSrcEl.dataset.id;
            const destId = this.dataset.id;
            
            const srcIndex = tasks.findIndex(t => t.id === srcId);
            const destIndex = tasks.findIndex(t => t.id === destId);
            
            if (srcIndex > -1 && destIndex > -1) {
                // Swap or move logic. We'll splice element out and place it at new index
                const movedTask = tasks.splice(srcIndex, 1)[0];
                tasks.splice(destIndex, 0, movedTask);
                saveTasks();
                renderList(); // re-render DOM list
            }
        }
        return false;
    }

    function handleDragEnd(e) {
        this.classList.remove('dragging');
        document.querySelectorAll('.task-card').forEach(c => c.classList.remove('over'));
    }

    function renderList() {
        const validTasks = tasks.filter(t => !t.isDeleted);
        
        taskListEl.innerHTML = '';
        completedList.innerHTML = '';

        if (validTasks.length === 0) {
            taskListEl.innerHTML = '<div class="empty-list">No tasks mapped yet.</div>';
            completedSection.style.display = 'none';
            if (todoHeader) todoHeader.style.display = 'none';
            return;
        }
        
        const todoTasks = validTasks.filter(t => !t.isAccomplished);
        const doneTasks = validTasks.filter(t => t.isAccomplished);

        if (todoTasks.length === 0) {
            taskListEl.innerHTML = '<div class="empty-list" style="padding:1.5rem">All caught up!</div>';
            if (todoHeader) todoHeader.style.display = 'none';
        } else {
            if (todoHeader) {
                todoHeader.style.display = 'flex';
                todoCount.textContent = todoTasks.length;
            }
        }

        const buildCard = (task, isDone) => {
            const card = document.createElement('div');
            card.className = 'task-card';
            if (isDone) card.classList.add('accomplished');
            card.dataset.id = task.id;
            
            const checkIcon = isDone ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-check" style="opacity:0"></i>';
            const dragHandle = isDone ? '' : `<div class="drag-handle"><i class="fa-solid fa-grip-vertical"></i></div>`;

            card.innerHTML = `
                ${dragHandle}
                <div class="task-checklist" onclick="toggleTaskStatusGlobal('${task.id}', event)">
                    ${checkIcon}
                </div>
                <div class="task-details">
                    <h3><span class="list-color-indicator bg-${task.color}"></span> ${task.title}</h3>
                    <div class="task-meta">
                        <span><i class="fa-solid fa-layer-group"></i> ${task.priority.toUpperCase()}</span>
                    </div>
                </div>
                <div class="list-actions">
                    <button class="list-action-btn cal-btn" onclick="openCalendarGlobal('${task.id}', event)" title="Add to Cal"><i class="fa-regular fa-calendar-plus"></i></button>
                    ${!isDone ? `<button class="list-action-btn" onclick="openTaskDetailsGlobal('${task.id}', event)" title="Details"><i class="fa-solid fa-expand"></i></button>` : ''}
                    <button class="list-action-btn del-btn" onclick="deleteTaskGlobal('${task.id}', event)" title="Remove"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            `;
            
            if (!isDone) {
                card.draggable = true;
                card.addEventListener('dragstart', handleDragStart);
                card.addEventListener('dragenter', handleDragEnter);
                card.addEventListener('dragover', handleDragOver);
                card.addEventListener('dragleave', handleDragLeave);
                card.addEventListener('drop', handleDrop);
                card.addEventListener('dragend', handleDragEnd);
            }
            
            return card;
        };

        todoTasks.forEach(task => taskListEl.appendChild(buildCard(task, false)));

        if (doneTasks.length > 0) {
            completedSection.style.display = 'block';
            completedCount.textContent = doneTasks.length;
            doneTasks.forEach(task => completedList.appendChild(buildCard(task, true)));
        } else {
            completedSection.style.display = 'none';
        }
    }

    // --- Detailed Task Modal ---
    function openModal(task) {
        currentActiveTaskId = task.id;
        
        mTitle.textContent = task.title;
        mDesc.textContent = task.desc || 'No description provided.';
        mDesc.style.fontStyle = task.desc ? 'normal' : 'italic';
        mDesc.style.color = task.desc ? '#334155' : '#94a3b8';
        
        mPriority.textContent = task.priority + ' Priority';
        mPriority.className = `modal-badge badge-${task.priority}`; 
        mColor.style.backgroundColor = COLORS_MAP[task.color];
        
        if (task.isAccomplished) {
            taskModal.classList.add('accomplished');
            mStatusBadge.classList.remove('hidden');
            btnDone.innerHTML = `<i class="fa-solid fa-rotate-left"></i> <span>Re-open Task</span>`;
            btnDone.className = 'btn success undo';
        } else {
            taskModal.classList.remove('accomplished');
            mStatusBadge.classList.add('hidden');
            btnDone.innerHTML = `<i class="fa-solid fa-check"></i> <span>Mark Accomplished</span>`;
            btnDone.className = 'btn success';
        }

        taskModal.classList.add('visible');
    }

    function closeModal() {
        taskModal.classList.remove('visible');
        setTimeout(() => { currentActiveTaskId = null; taskModal.classList.remove('accomplished'); }, 200);
    }

    document.querySelectorAll('.modal-close:not(.bin-close), .modal-backdrop:not(.bin-backdrop)').forEach(el => el.addEventListener('click', closeModal));

    btnDone.addEventListener('click', () => {
        if (!currentActiveTaskId) return;
        window.toggleTaskStatusGlobal(currentActiveTaskId);
        const task = tasks.find(t => t.id === currentActiveTaskId);
        if (task) openModal(task); 
    });

    btnDel.addEventListener('click', () => {
        if (!currentActiveTaskId) return;
        window.deleteTaskGlobal(currentActiveTaskId);
        closeModal();
    });

    if (btnCal) {
        btnCal.addEventListener('click', () => {
            if (!currentActiveTaskId) return;
            window.openCalendarGlobal(currentActiveTaskId);
        });
    }

    // --- Recycle Bin Modal ---
    function renderBin() {
        binList.innerHTML = '';
        const deletedTasks = tasks.filter(t => t.isDeleted);
        
        if (deletedTasks.length === 0) {
            binList.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:2rem;">Bin is empty</div>';
            return;
        }

        deletedTasks.forEach(task => {
            const item = document.createElement('div');
            item.className = 'bin-item';
            item.innerHTML = `
                <div class="bin-item-title">${task.title}</div>
                <div class="bin-item-actions">
                    <button class="list-action-btn" onclick="restoreTaskGlobal('${task.id}')" title="Restore"><i class="fa-solid fa-rotate-left"></i></button>
                    <button class="list-action-btn del-btn" onclick="permaDeleteTaskGlobal('${task.id}')" title="Delete Permanently"><i class="fa-solid fa-xmark"></i></button>
                </div>
            `;
            binList.appendChild(item);
        });
    }

    trashBin.addEventListener('click', () => {
        // Can open bin directly by clicking the animated trash can
        renderBin();
        binModal.classList.add('visible');
    });

    document.querySelectorAll('.bin-close, .bin-backdrop').forEach(el => {
        el.addEventListener('click', () => {
            binModal.classList.remove('visible');
        });
    });

    btnEmptyBin.addEventListener('click', () => {
        tasks = tasks.filter(t => !t.isDeleted);
        saveTasks();
        renderBin();
    });

    // --- View Toggles ---
    btnBoard.addEventListener('click', () => {
        btnBoard.classList.add('active');
        btnList.classList.remove('active');
        boardView.classList.add('active');
        boardView.classList.remove('hidden');
        listViewEl.classList.remove('active');
        listViewEl.classList.add('hidden');
        renderBoard(); 
    });

    btnList.addEventListener('click', () => {
        btnList.classList.add('active');
        btnBoard.classList.remove('active');
        listViewEl.classList.add('active');
        listViewEl.classList.remove('hidden');
        boardView.classList.remove('active');
        boardView.classList.add('hidden');
        renderList();
    });

    init();
});
