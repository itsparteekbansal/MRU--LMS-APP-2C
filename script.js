/**
 * MRU LMS - Vanilla JS App
 */

// --- Constants and Defaults ---
const STORAGE_KEYS = {
    BOOKS: 'lms_books',
    USERS: 'lms_users',
    SESSION: 'lms_session',
    THEME: 'lms_theme'
};

const INITIAL_BOOKS = [
    { id: '1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', status: 'available', borrower: null, dueDate: null },
    { id: '2', title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Fiction', status: 'available', borrower: null, dueDate: null },
    { id: '3', title: '1984', author: 'George Orwell', category: 'Fiction', status: 'available', borrower: null, dueDate: null },
    { id: '4', title: 'Pride and Prejudice', author: 'Jane Austen', category: 'Fiction', status: 'available', borrower: null, dueDate: null },
];

const ADMIN_CREDENTIALS = {
    username: 'admin',
    password: 'admin123'
};

// --- App State ---
const app = {
    books: [],
    users: [],
    currentUser: null, // { role: 'admin'|'user', username: string, name?: string }
    currentViewId: 'view-landing',

    // --- Initialization ---
    init() {
        this.loadTheme();
        this.loadData();
        this.checkSession();
        // Setup initial UI
        if(this.currentUser) {
            this.routeUserToDashboard();
        } else {
            this.showView('view-landing');
        }
    },

    loadData() {
        // Load Books
        const storedBooks = localStorage.getItem(STORAGE_KEYS.BOOKS);
        if (storedBooks) {
            this.books = JSON.parse(storedBooks);
        } else {
            this.books = [...INITIAL_BOOKS];
            this.saveBooks();
        }

        // Load Users
        const storedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
        if (storedUsers) {
            this.users = JSON.parse(storedUsers);
        } else {
            this.users = [];
            this.saveUsers();
        }
    },

    saveBooks() {
        localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(this.books));
    },

    saveUsers() {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(this.users));
    },

    loadTheme() {
        const theme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.getElementById('theme-toggle').innerText = '☀️';
        }
    },

    toggleTheme() {
        const root = document.documentElement;
        const currentTheme = root.getAttribute('data-theme');
        const themeToggleBtn = document.getElementById('theme-toggle');

        if (currentTheme === 'dark') {
            root.removeAttribute('data-theme');
            localStorage.setItem(STORAGE_KEYS.THEME, 'light');
            themeToggleBtn.innerText = '🌙';
        } else {
            root.setAttribute('data-theme', 'dark');
            localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
            themeToggleBtn.innerText = '☀️';
        }
    },

    // --- Utility Methods ---
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    },

    notify(message, type = 'success') {
        const area = document.getElementById('notification-area');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = '✅';
        if(type === 'error') icon = '❌';
        if(type === 'warning') icon = '⚠️';

        toast.innerHTML = `<span>${icon}</span> <div>${message}</div>`;
        area.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    showView(viewId) {
        // Hide all views
        document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
        // Show target View
        document.getElementById(viewId).classList.add('active');
        this.currentViewId = viewId;
    },

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    },

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    },

    // --- Authentication Flow ---
    checkSession() {
        const storedSession = localStorage.getItem(STORAGE_KEYS.SESSION);
        if (storedSession) {
            this.currentUser = JSON.parse(storedSession);
        }
    },

    setSession(userObj) {
        this.currentUser = userObj;
        localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(userObj));
    },

    clearSession() {
        this.currentUser = null;
        localStorage.removeItem(STORAGE_KEYS.SESSION);
    },

    logout() {
        this.clearSession();
        this.showView('view-landing');
        this.notify('Logged out successfully');
    },

    routeUserToDashboard() {
        if (!this.currentUser) return;
        if (this.currentUser.role === 'admin') {
            this.showView('view-admin-dashboard');
            this.renderAdminDashboard();
        } else if (this.currentUser.role === 'user') {
            this.showView('view-user-dashboard');
            this.renderUserDashboard();
        }
    },

    // --- Admin Authentication ---
    handleAdminLogin(e) {
        e.preventDefault();
        const user = document.getElementById('admin-username').value;
        const pass = document.getElementById('admin-password').value;

        if (user === ADMIN_CREDENTIALS.username && pass === ADMIN_CREDENTIALS.password) {
            this.setSession({ role: 'admin', username: user });
            document.getElementById('admin-login-form').reset();
            this.notify('Admin login successful');
            this.routeUserToDashboard();
        } else {
            this.notify('Invalid Admin Credentials', 'error');
        }
    },

    // --- User Authentication ---
    switchUserAuthTab(tab) {
        document.querySelectorAll('.auth-tabs .tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.auth-form').forEach(f => {
            f.style.display = 'none';
            f.classList.remove('active');
        });

        document.getElementById(`tab-${tab}`).classList.add('active');
        const activeForm = document.getElementById(`user-${tab}-form`);
        activeForm.style.display = 'block';
        // Need brief timeout to trigger CSS transition correctly (if any)
        setTimeout(() => activeForm.classList.add('active'), 10);
    },

    handleUserSignup(e) {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const username = document.getElementById('signup-username').value.trim();
        const password = document.getElementById('signup-password').value;

        // Check if user exists
        if (this.users.find(u => u.username === username)) {
            this.notify('Username already exists', 'error');
            return;
        }

        const newUser = { id: this.generateId(), name, username, password };
        this.users.push(newUser);
        this.saveUsers();
        
        document.getElementById('user-signup-form').reset();
        this.notify('Account created successfully! Please sign in.', 'success');
        this.switchUserAuthTab('login');
    },

    handleUserLogin(e) {
        e.preventDefault();
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;

        const user = this.users.find(u => u.username === username && u.password === password);
        
        if (user) {
            this.setSession({ role: 'user', username: user.username, name: user.name });
            document.getElementById('user-login-form').reset();
            this.notify('Login successful');
            this.routeUserToDashboard();
        } else {
            this.notify('Invalid username or password', 'error');
        }
    },


    // ==========================================
    // ADMIN DASHBOARD logic
    // ==========================================

    renderAdminDashboard() {
        this.updateAdminStats();
        this.renderAdminBooks();
        this.renderAdminBorrowedBooks();
    },

    updateAdminStats() {
        document.getElementById('stat-total-books').textContent = this.books.length;
        document.getElementById('stat-total-users').textContent = this.users.length;
        
        const borrowed = this.books.filter(b => b.status === 'borrowed').length;
        document.getElementById('stat-borrowed-books').textContent = borrowed;
        document.getElementById('stat-available-books').textContent = this.books.length - borrowed;
    },

    renderAdminBooks() {
        const tbody = document.getElementById('admin-books-table');
        const query = document.getElementById('admin-search').value.toLowerCase();
        const categoryFilter = document.getElementById('admin-category-filter').value;
        
        tbody.innerHTML = '';
        
        const filteredBooks = this.books.filter(b => {
             const matchSearch = b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query);
             const matchCategory = categoryFilter === "" || b.category === categoryFilter;
             return matchSearch && matchCategory;
        });

        if(filteredBooks.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No books found.</td></tr>`;
            return;
        }

        filteredBooks.forEach(book => {
            const tr = document.createElement('tr');
            
            const badgeClass = book.status === 'available' ? 'badge-success' : 'badge-warning';
            
            tr.innerHTML = `
                <td><strong>${book.title}</strong></td>
                <td>${book.author}</td>
                <td>${book.category || 'N/A'}</td>
                <td><span class="badge ${badgeClass}">${book.status.toUpperCase()}</span></td>
                <td>
                    ${book.status === 'available' ? 
                        `<button class="btn btn-sm btn-primary" onclick="app.openEditBookModal('${book.id}')">Edit</button>
                         <button class="btn btn-sm btn-danger" onclick="app.handleDeleteBook('${book.id}')">Delete</button>` 
                        : `<button class="btn btn-sm " disabled title="Cannot edit/delete borrowed book">Locked</button>`
                    }
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    renderAdminBorrowedBooks() {
        const tbody = document.getElementById('admin-borrowed-table');
        tbody.innerHTML = '';
        
        const borrowedBooks = this.books.filter(b => b.status === 'borrowed');

        if(borrowedBooks.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No books are currently borrowed.</td></tr>`;
            return;
        }

        borrowedBooks.forEach(book => {
            const tr = document.createElement('tr');
            
            // Check overdue
            const isOverdue = new Date(book.dueDate) < new Date(new Date().toDateString());
            const badgeClass = isOverdue ? 'badge-danger' : 'badge-warning';
            const statusText = isOverdue ? 'OVERDUE' : 'BORROWED';

            const user = this.users.find(u => u.username === book.borrower);
            const borrowerName = user ? user.name : 'Unknown User';
            const borrowerDisplay = `<strong>${borrowerName}</strong><br><small>@${book.borrower}</small>`;

            tr.innerHTML = `
                <td>
                    <strong>${book.title}</strong><br>
                    <small>by ${book.author} | ${book.category || 'N/A'}</small>
                </td>
                <td>${borrowerDisplay}</td>
                <td>${book.dueDate}</td>
                <td><span class="badge ${badgeClass}">${statusText}</span></td>
            `;
            tbody.appendChild(tr);
        });
    },

    handleAddBook(e) {
        e.preventDefault();
        const titleInput = document.getElementById('book-title');
        const authorInput = document.getElementById('book-author');
        const categoryInput = document.getElementById('book-category');

        const newBook = {
            id: this.generateId(),
            title: titleInput.value.trim(),
            author: authorInput.value.trim(),
            category: categoryInput.value,
            status: 'available',
            borrower: null,
            dueDate: null
        };

        this.books.push(newBook);
        this.saveBooks();
        this.notify('Book added successfully');

        // Reset and Update UI
        titleInput.value = '';
        authorInput.value = '';
        categoryInput.value = '';
        this.renderAdminDashboard();
    },

    handleDeleteBook(bookId) {
        if(confirm('Are you sure you want to delete this book?')) {
            this.books = this.books.filter(b => b.id !== bookId);
            this.saveBooks();
            this.notify('Book deleted');
            this.renderAdminDashboard();
        }
    },

    openEditBookModal(bookId) {
        const book = this.books.find(b => b.id === bookId);
        if(!book) return;

        document.getElementById('edit-book-id').value = book.id;
        document.getElementById('edit-book-title').value = book.title;
        document.getElementById('edit-book-author').value = book.author;
        document.getElementById('edit-book-category').value = book.category || 'Fiction';
        
        this.openModal('edit-book-modal');
    },

    handleEditBook(e) {
        e.preventDefault();
        const id = document.getElementById('edit-book-id').value;
        const title = document.getElementById('edit-book-title').value.trim();
        const author = document.getElementById('edit-book-author').value.trim();
        const category = document.getElementById('edit-book-category').value;

        const bookIndex = this.books.findIndex(b => b.id === id);
        if(bookIndex > -1) {
            this.books[bookIndex].title = title;
            this.books[bookIndex].author = author;
            this.books[bookIndex].category = category;
            this.saveBooks();
            this.notify('Book updated');
            this.closeModal('edit-book-modal');
            this.renderAdminDashboard();
        }
    },

    // ==========================================
    // USER DASHBOARD logic
    // ==========================================

    renderUserDashboard() {
        document.getElementById('user-greeting-name').textContent = this.currentUser.name;
        this.renderUserBooks();
        this.renderUserBorrowedBooks();
        this.checkDueDatesForNotifications();
    },

    renderUserBooks() {
        const listDiv = document.getElementById('user-available-books');
        const query = document.getElementById('user-search').value.toLowerCase();
        const categoryFilter = document.getElementById('user-category-filter').value;
        listDiv.innerHTML = '';
        
        // Filter available books based on search
        const availableBooks = this.books.filter(b => {
             const matchSearch = b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query);
             const matchCategory = categoryFilter === "" || b.category === categoryFilter;
             return b.status === 'available' && matchSearch && matchCategory;
        });

        if(availableBooks.length === 0) {
            listDiv.innerHTML = `<div class="empty-state">No available books match your search.</div>`;
            return;
        }

        availableBooks.forEach(book => {
            const card = document.createElement('div');
            card.className = 'book-card';
            card.innerHTML = `
                <div class="book-info">
                    <h4>${book.title}</h4>
                    <p>by ${book.author} <span style="font-size: 0.8rem; border-left: 1px solid #ccc; padding-left: 5px; margin-left: 5px;">${book.category || 'N/A'}</span></p>
                </div>
                <button class="btn btn-primary btn-sm" onclick="app.openBorrowModal('${book.id}')">Borrow</button>
            `;
            listDiv.appendChild(card);
        });
    },

    renderUserBorrowedBooks() {
        const listDiv = document.getElementById('user-my-books');
        listDiv.innerHTML = '';
        
        const myBooks = this.books.filter(b => b.borrower === this.currentUser.username);
        
        // Update Stats
        document.getElementById('user-borrowed-count').textContent = myBooks.length;

        if(myBooks.length === 0) {
            listDiv.innerHTML = `<div class="empty-state">You haven't borrowed any books yet.</div>`;
            return;
        }

        myBooks.forEach(book => {
            const isOverdue = new Date(book.dueDate) < new Date(new Date().toDateString());
            const dueClass = isOverdue ? 'color: var(--danger); font-weight: bold;' : '';
            
            const card = document.createElement('div');
            card.className = 'book-card';
            card.innerHTML = `
                <div class="book-info">
                    <h4>${book.title}</h4>
                    <p>by ${book.author} <span style="font-size: 0.8rem; border-left: 1px solid #ccc; padding-left: 5px; margin-left: 5px;">${book.category || 'N/A'}</span></p>
                    <p style="margin-top: 5px; font-size: 0.85rem; ${dueClass}">
                        Due Date: ${book.dueDate} ${isOverdue ? '(OVERDUE)' : ''}
                    </p>
                </div>
                <button class="btn btn-secondary btn-sm" onclick="app.handleReturnBook('${book.id}')">Return</button>
            `;
            listDiv.appendChild(card);
        });
    },

    openBorrowModal(bookId) {
        // Enforce 3 book limit
        const myBorrowedCount = this.books.filter(b => b.borrower === this.currentUser.username).length;
        if(myBorrowedCount >= 3) {
            this.notify('You have reached the limit of 3 borrowed books.', 'warning');
            return;
        }

        const book = this.books.find(b => b.id === bookId);
        if(!book) return;

        document.getElementById('borrow-book-id').value = book.id;
        document.getElementById('borrow-book-display').innerHTML = `You are borrowing: <strong>${book.title}</strong>`;
        
        // Suggest due date (7 days from now)
        const d = new Date();
        d.setDate(d.getDate() + 7);
        // Format to YYYY-MM-DD
        const formattedDate = d.toISOString().split('T')[0];
        document.getElementById('borrow-due-date').value = formattedDate;

        this.openModal('borrow-book-modal');
    },

    confirmBorrowBook(e) {
        e.preventDefault();
        const id = document.getElementById('borrow-book-id').value;
        const dueDate = document.getElementById('borrow-due-date').value;

        // Validation for past dates
        if(new Date(dueDate) < new Date(new Date().toDateString())) {
            this.notify('Due date cannot be in the past.', 'error');
            return;
        }

        const bookIndex = this.books.findIndex(b => b.id === id);
        if(bookIndex > -1) {
            this.books[bookIndex].status = 'borrowed';
            this.books[bookIndex].borrower = this.currentUser.username;
            this.books[bookIndex].dueDate = dueDate;
            
            this.saveBooks();
            this.notify(`Successfully borrowed "${this.books[bookIndex].title}"`);
            this.closeModal('borrow-book-modal');
            this.renderUserDashboard();
        }
    },

    handleReturnBook(bookId) {
        const bookIndex = this.books.findIndex(b => b.id === bookId);
        if(bookIndex > -1) {
            const title = this.books[bookIndex].title;
            this.books[bookIndex].status = 'available';
            this.books[bookIndex].borrower = null;
            this.books[bookIndex].dueDate = null;
            
            this.saveBooks();
            this.notify(`You have returned "${title}"`, 'success');
            this.renderUserDashboard();
        }
    },

    checkDueDatesForNotifications() {
        const myBooks = this.books.filter(b => b.borrower === this.currentUser.username);
        const today = new Date();
        today.setHours(0,0,0,0); // normalize time

        let alertTriggered = false;

        myBooks.forEach(book => {
            const dueDate = new Date(book.dueDate);
            dueDate.setHours(0,0,0,0);
            
            // Calculate difference in days
            const diffTime = dueDate.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if(diffDays < 0) {
                 setTimeout(()=> this.notify(`The book "${book.title}" is OVERDUE!`, 'error'), 1000);
                 alertTriggered = true;
            } else if (diffDays <= 2 && diffDays >= 0) {
                 setTimeout(()=> this.notify(`The book "${book.title}" is due soon (${diffDays} day(s))`, 'warning'), 1500);
                 alertTriggered = true;
            }
        });
    }

};

// Bootstrap the app
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
