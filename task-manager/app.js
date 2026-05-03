// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyBX7KjjJDFHYC7NlP2ZKPIcmsmlxL8X4QI",
    authDomain: "task-manager-ag-f123.firebaseapp.com",
    projectId: "task-manager-ag-f123",
    storageBucket: "task-manager-ag-f123.firebasestorage.app",
    messagingSenderId: "561752329562",
    appId: "1:561752329562:web:7a41c6d643d9489fbd3763"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const tasksCollection = db.collection('tasks');

// State management
let tasks = [];
let currentUser = null;
let currentFilter = 'all';
let isSignUpMode = false;
let unsubscribe = null;

// DOM Elements
const taskInput = document.getElementById('task-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const taskStats = document.getElementById('task-stats');
const clearCompletedBtn = document.getElementById('clear-completed');
const filterBtns = document.querySelectorAll('.filter-btn');
const currentDateEl = document.getElementById('current-date');
const emptyState = document.getElementById('empty-state');

// Auth DOM Elements
const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authSwitch = document.getElementById('auth-switch');
const switchToSignUpLink = document.getElementById('switch-to-signup');
const modalTitle = document.getElementById('modal-title');
const loginTriggerBtn = document.getElementById('login-trigger-btn');
const logoutBtn = document.getElementById('logout-btn');
const closeModalBtn = document.getElementById('close-modal');
const userProfile = document.getElementById('user-profile');
const userEmailEl = document.getElementById('user-email');

// Initialize
function init() {
    displayDate();
    setupEventListeners();
    
    // Listen for Auth State
    auth.onAuthStateChanged(user => {
        console.log("Auth state changed:", user ? user.email : "logged out");
        currentUser = user;
        
        if (user) {
            // User is signed in
            userProfile.classList.remove('hidden');
            loginTriggerBtn.classList.add('hidden');
            userEmailEl.textContent = user.email;
            listenForTasks(user.uid);
        } else {
            // User is signed out
            userProfile.classList.add('hidden');
            loginTriggerBtn.classList.remove('hidden');
            userEmailEl.textContent = "";
            tasks = [];
            renderTasks();
            if (unsubscribe) unsubscribe();
        }
    });
}

// Display current date
function displayDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString(undefined, options);
}

// Listen for real-time updates from Firestore (scoped to user)
function listenForTasks(userId) {
    if (unsubscribe) unsubscribe();
    
    unsubscribe = tasksCollection
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .onSnapshot(snapshot => {
            tasks = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            renderTasks();
        }, error => {
            console.error("Snapshot error:", error);
        });
}

// Render tasks based on filter
function renderTasks() {
    taskList.innerHTML = '';
    
    const filteredTasks = tasks.filter(task => {
        if (currentFilter === 'active') return !task.completed;
        if (currentFilter === 'completed') return task.completed;
        return true;
    });

    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
        if (!currentUser) {
            emptyState.querySelector('p').textContent = "Sign in to save your tasks!";
        } else {
            emptyState.querySelector('p').textContent = "No tasks yet. Enjoy your day!";
        }
    } else {
        emptyState.classList.add('hidden');
        filteredTasks.forEach((task) => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.innerHTML = `
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTask('${task.id}')"></div>
                <div class="task-content">
                    <span class="task-text">${task.text}</span>
                    <span class="task-time">${task.timestamp}</span>
                </div>
                <button class="delete-btn" onclick="deleteTask('${task.id}')" aria-label="Delete task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y1="17"></line></svg>
                </button>
            `;
            taskList.appendChild(li);
        });
    }

    updateStats();
}

// Add new task to Firestore
async function addTask() {
    if (!currentUser) {
        openAuthModal();
        return;
    }

    const text = taskInput.value.trim();
    if (text) {
        const newTask = {
            text: text,
            completed: false,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            userId: currentUser.uid
        };
        
        try {
            await tasksCollection.add(newTask);
            taskInput.value = '';
        } catch (error) {
            console.error("Error adding task: ", error);
        }
    }
}

// Toggle task completion in Firestore
window.toggleTask = async function(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        try {
            await tasksCollection.doc(id).update({
                completed: !task.completed
            });
        } catch (error) {
            console.error("Error toggling task: ", error);
        }
    }
};

// Delete task from Firestore
window.deleteTask = async function(id) {
    try {
        await tasksCollection.doc(id).delete();
    } catch (error) {
        console.error("Error deleting task: ", error);
    }
};

// Update remaining stats
function updateStats() {
    const remaining = tasks.filter(task => !task.completed).length;
    taskStats.textContent = `${remaining} task${remaining !== 1 ? 's' : ''} remaining`;
}

// Auth Modal Functions
function openAuthModal() {
    authModal.classList.remove('hidden');
}

function closeAuthModal() {
    authModal.classList.add('hidden');
    authForm.reset();
}

function toggleAuthMode() {
    isSignUpMode = !isSignUpMode;
    modalTitle.textContent = isSignUpMode ? "Create Account" : "Sign In";
    authSubmitBtn.textContent = isSignUpMode ? "Sign Up" : "Sign In";
    authSwitch.innerHTML = isSignUpMode 
        ? 'Already have an account? <a href="#" id="switch-to-login">Sign In</a>'
        : 'Don\'t have an account? <a href="#" id="switch-to-signup">Sign Up</a>';
    
    document.getElementById('forgot-password-area').classList.toggle('hidden', isSignUpMode);
    
    const link = document.getElementById(isSignUpMode ? 'switch-to-login' : 'switch-to-signup');
    link.addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthMode();
    });
}

// Event Listeners
function setupEventListeners() {
    addBtn.addEventListener('click', addTask);
    
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    clearCompletedBtn.addEventListener('click', async () => {
        const completedTasks = tasks.filter(task => task.completed);
        const batch = db.batch();
        completedTasks.forEach(task => {
            batch.delete(tasksCollection.doc(task.id));
        });
        
        try {
            await batch.commit();
        } catch (error) {
            console.error("Error clearing completed tasks: ", error);
        }
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    // Auth Event Listeners
    loginTriggerBtn.addEventListener('click', openAuthModal);
    closeModalBtn.addEventListener('click', closeAuthModal);
    switchToSignUpLink.addEventListener('click', (e) => {
        e.preventDefault();
        toggleAuthMode();
    });

    document.getElementById('forgot-password-link').addEventListener('click', async (e) => {
        e.preventDefault();
        const email = authEmail.value;
        if (!email) {
            alert("Please enter your email address first.");
            return;
        }
        try {
            await auth.sendPasswordResetEmail(email);
            alert("Password reset email sent! Check your inbox.");
        } catch (error) {
            alert(error.message);
        }
    });

    logoutBtn.addEventListener('click', () => {
        auth.signOut();
    });

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = authEmail.value;
        const password = authPassword.value;

        try {
            if (isSignUpMode) {
                await auth.createUserWithEmailAndPassword(email, password);
            } else {
                await auth.signInWithEmailAndPassword(email, password);
            }
            closeAuthModal();
        } catch (error) {
            alert(error.message);
        }
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
    });
}

// Start the app
init();
