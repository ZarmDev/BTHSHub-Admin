// Global variables
let token = localStorage.getItem('token');
let isAdmin = false;
let isModerator = false;
let allTeams = [];

// API endpoints
const API_BASE_URL = 'http://localhost:4221';

// Helper functions
function setMessage(elementId, message, isError = false) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = 'message ' + (isError ? 'error' : 'success');
    element.style.display = message ? 'block' : 'none';
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');

    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.nav-btn[data-page="${pageId.replace('-page', '')}"]`).classList.add('active');
}

async function fetchWithAuth(url, options = {}) {
    if (!options.headers) options.headers = {};
    if (token) options.headers.Authorization = token;

    try {
        const response = await fetch(url, options);
        const text = await response.text();

        if (!response.ok) {
            // If 401 Unauthorized, redirect to login
            if (response.status === 401) {
                setTimeout(() => {
                    localStorage.removeItem('token');
                    window.location.reload();
                }, 2000);
                return null;
            }
            throw new Error(text || response.statusText);
        }

        return text;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth functions
async function login(username, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: `${username}\n${password}`
        });

        const text = await response.text();
        if (!response.ok) throw new Error(text);

        token = text;
        localStorage.setItem('token', token);
        return true;
    } catch (error) {
        console.error('Login error:', error);
        return false;
    }
}

async function register(username, password, email) {
    try {
        const response = await fetch(`${API_BASE_URL}/createuser`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: `${username}\n${password}\n${email}`
        });

        const text = await response.text();
        if (!response.ok) throw new Error(text);

        return true;
    } catch (error) {
        console.error('Register error:', error);
        return false;
    }
}

// Team functions
async function getAllTeams() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/getallteams`, {
            method: 'GET',
            headers: { 
                'Authorization': token,
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}`);
        }
        
        const teamsJson = await response.text();
        console.log("DONE! Response:", teamsJson);
        return JSON.parse(teamsJson);
    } catch (error) {
        console.error('Get teams error:', error);
        return [];
    }
}

async function createTeam(name, isPrivate) {
    try {
        await fetchWithAuth(`${API_BASE_URL}/mod/createteam`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: `${name}\n${isPrivate}`
        });
        return true;
    } catch (error) {
        console.error('Create team error:', error);
        return false;
    }
}

async function joinTeam(teamName) {
    try {
        await fetchWithAuth(`${API_BASE_URL}/api/addusertoteam`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: teamName
        });
        return true;
    } catch (error) {
        console.error('Join team error:', error);
        return false;
    }
}

async function addUserToTeam(teamName, username) {
    try {
        await fetchWithAuth(`${API_BASE_URL}/mod/addotherusertoteam`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: `${teamName}\n${username}`
        });
        return true;
    } catch (error) {
        console.error('Add user to team error:', error);
        return false;
    }
}

async function getTeamInfo(teamName) {
    try {
        const infoJson = await fetchWithAuth(`${API_BASE_URL}/api/getteaminfo`, {
            method: 'GET',
            headers: { 'Content-Type': 'text/plain' },
            body: teamName
        });
        return JSON.parse(infoJson);
    } catch (error) {
        console.error('Get team info error:', error);
        return null;
    }
}

// Announcement functions
async function createAnnouncement(teamName, content, mentions) {
    try {
        const data = {
            teamName,
            content,
            mentions: mentions.split(',').map(m => m.trim()).filter(Boolean)
        };

        await fetchWithAuth(`${API_BASE_URL}/api/createannoucement`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(data)
        });
        return true;
    } catch (error) {
        console.error('Create announcement error:', error);
        return false;
    }
}

async function getAnnouncements(teamName) {
    try {
        const announcementsJson = await fetchWithAuth(`${API_BASE_URL}/api/getannoucements`, {
            method: 'GET',
            headers: { 'Content-Type': 'text/plain' },
            body: teamName
        });
        return JSON.parse(announcementsJson);
    } catch (error) {
        console.error('Get announcements error:', error);
        return [];
    }
}

async function getDailyAnnouncement() {
    try {
        return await fetchWithAuth(`${API_BASE_URL}/api/getdailyannoucement`);
    } catch (error) {
        console.error('Get daily announcement error:', error);
        return "No daily announcement available";
    }
}

// Admin functions
async function setDailyAnnouncement(content) {
    try {
        await fetchWithAuth(`${API_BASE_URL}/admin/setdailyannoucement`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: content
        });
        return true;
    } catch (error) {
        console.error('Set daily announcement error:', error);
        return false;
    }
}

async function updateUserPermission(username, level) {
    try {
        await fetchWithAuth(`${API_BASE_URL}/admin/updateotheruseradminlevel`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: `${username}\n${level}`
        });
        return true;
    } catch (error) {
        console.error('Update permission error:', error);
        return false;
    }
}

async function uploadSchedule(file) {
    try {
        const formData = new FormData();
        formData.append('file', file);

        await fetchWithAuth(`${API_BASE_URL}/api/uploadschedule`, {
            method: 'POST',
            body: formData
        });
        return true;
    } catch (error) {
        console.error('Upload schedule error:', error);
        return false;
    }
}

// UI functions
function populateTeamSelects() {
    const selects = [
        'join-team-select',
        'add-user-team-select',
        'announcement-team-select',
        'view-announcements-team-select'
    ];

    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        select.innerHTML = '<option value="">Select a team</option>';

        allTeams.forEach(team => {
            const option = document.createElement('option');
            option.value = team;
            option.textContent = team;
            select.appendChild(option);
        });
    });
}

function updateTeamsList(teams) {
    const teamsList = document.getElementById('all-teams-list');
    teamsList.innerHTML = '';

    if (teams.length === 0) {
        teamsList.textContent = 'No teams available';
        return;
    }

    teams.forEach(team => {
        const teamItem = document.createElement('div');
        teamItem.className = 'team-item';

        const teamName = document.createElement('div');
        teamName.textContent = team;

        const teamInfo = document.createElement('div');
        teamInfo.className = 'team-info';

        const infoButton = document.createElement('button');
        infoButton.textContent = 'Info';
        infoButton.addEventListener('click', () => fetchTeamInfo(team));

        teamInfo.appendChild(infoButton);
        teamItem.appendChild(teamName);
        teamItem.appendChild(teamInfo);
        teamsList.appendChild(teamItem);
    });
}

async function fetchTeamInfo(teamName) {
    try {
        const info = await getTeamInfo(teamName);
        if (info) {
            alert(`Team Info for ${teamName}:\n${JSON.stringify(info, null, 2)}`);
        }
    } catch (error) {
        alert(`Failed to get team info: ${error.message}`);
    }
}

async function displayAnnouncements(teamName) {
    const announcementsList = document.getElementById('announcements-list');
    announcementsList.innerHTML = 'Loading...';

    try {
        const announcements = await getAnnouncements(teamName);
        announcementsList.innerHTML = '';

        if (!announcements || announcements.length === 0) {
            announcementsList.textContent = 'No announcements available';
            return;
        }

        announcements.forEach(announcement => {
            const announcementElement = document.createElement('div');
            announcementElement.className = 'announcement';

            const header = document.createElement('div');
            header.className = 'announcement-header';

            const datePosted = new Date(parseInt(announcement.created_at) * 1000);
            header.textContent = `Posted: ${datePosted.toLocaleString()}`;

            const content = document.createElement('div');
            content.textContent = announcement.content;

            announcementElement.appendChild(header);
            announcementElement.appendChild(content);
            announcementsList.appendChild(announcementElement);
        });
    } catch (error) {
        announcementsList.textContent = `Error loading announcements: ${error.message}`;
    }
}

// App initialization
async function initApp() {
    console.log("initApp running");
    // Check if user is authenticated
    if (!token) {
        document.getElementById('auth-container').classList.remove('hidden');
        document.getElementById('main-container').classList.add('hidden');
        console.log("No token!")
        return;
    }

    try {
        // Try to access protected endpoint to confirm token is valid
        console.log("waiting...")
        allTeams = await getAllTeams();

        document.getElementById('auth-container').classList.add('hidden');
        document.getElementById('main-container').classList.remove('hidden');
        document.getElementById('user-info').classList.remove('hidden');

        // Initialize dashboard
        console.log("wtf");
        const dailyAnnouncement = await getDailyAnnouncement();
        document.getElementById('daily-announcement-content').textContent = dailyAnnouncement;

        // Initialize teams page
        updateTeamsList(allTeams);
        populateTeamSelects();

        // Show dashboard by default
        showPage('dashboard-page');
    } catch (error) {
        console.log("invalid token...")
        // Token invalid or expired
        // localStorage.removeItem('token');
        // window.location.reload();
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            button.classList.add('active');

            const tabId = button.getAttribute('data-tab');
            document.querySelectorAll('.auth-form').forEach(form => form.classList.add('hidden'));
            document.getElementById(`${tabId}-form`).classList.remove('hidden');
        });
    });

    // Navigation
    document.querySelectorAll('.nav-btn').forEach(button => {
        button.addEventListener('click', () => {
            const pageId = button.getAttribute('data-page');
            showPage(`${pageId}-page`);
        });
    });

    // Login form
    document.getElementById('login-btn').addEventListener('click', async () => {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        if (!username || !password) {
            setMessage('login-message', 'Please enter username and password', true);
            return;
        }

        setMessage('login-message', 'Logging in...');
        const success = await login(username, password);

        if (success) {
            console.log(token);
            setTimeout(() => {window.location.reload();}, 1000)
        } else {
            setMessage('login-message', 'Login failed. Please check your credentials.', true);
        }
    });

    // Register form
    document.getElementById('register-btn').addEventListener('click', async () => {
        const username = document.getElementById('register-username').value;
        const password = document.getElementById('register-password').value;
        const email = document.getElementById('register-email').value;

        if (!username || !password) {
            setMessage('register-message', 'Please enter username and password', true);
            return;
        }

        setMessage('register-message', 'Creating account...');
        const success = await register(username, password, email);

        if (success) {
            setMessage('register-message', 'Account created successfully! You can now login.');
            document.querySelector('.tab-btn[data-tab="login"]').click();
        } else {
            setMessage('register-message', 'Registration failed. Please try again.', true);
        }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.reload();
    });

    // Create team
    document.getElementById('create-team-btn').addEventListener('click', async () => {
        const teamName = document.getElementById('team-name').value;
        const isPrivate = document.getElementById('team-privacy').value;

        if (!teamName) {
            setMessage('create-team-message', 'Please enter a team name', true);
            return;
        }

        setMessage('create-team-message', 'Creating team...');
        const success = await createTeam(teamName, isPrivate);

        if (success) {
            setMessage('create-team-message', 'Team created successfully!');
            allTeams = await getAllTeams();
            updateTeamsList(allTeams);
            populateTeamSelects();
            document.getElementById('team-name').value = '';
        } else {
            setMessage('create-team-message', 'Failed to create team', true);
        }
    });

    // Join team
    document.getElementById('join-team-btn').addEventListener('click', async () => {
        const teamName = document.getElementById('join-team-select').value;

        if (!teamName) {
            setMessage('join-team-message', 'Please select a team', true);
            return;
        }

        setMessage('join-team-message', 'Joining team...');
        const success = await joinTeam(teamName);

        if (success) {
            setMessage('join-team-message', 'Joined team successfully!');
        } else {
            setMessage('join-team-message', 'Failed to join team', true);
        }
    });

    // Add user to team
    document.getElementById('add-user-btn').addEventListener('click', async () => {
        const teamName = document.getElementById('add-user-team-select').value;
        const username = document.getElementById('add-user-username').value;

        if (!teamName || !username) {
            setMessage('add-user-message', 'Please select a team and enter a username', true);
            return;
        }

        setMessage('add-user-message', 'Adding user...');
        const success = await addUserToTeam(teamName, username);

        if (success) {
            setMessage('add-user-message', 'User added successfully!');
            document.getElementById('add-user-username').value = '';
        } else {
            setMessage('add-user-message', 'Failed to add user to team', true);
        }
    });

    // Create announcement
    document.getElementById('create-announcement-btn').addEventListener('click', async () => {
        const teamName = document.getElementById('announcement-team-select').value;
        const content = document.getElementById('announcement-content').value;
        const mentions = document.getElementById('announcement-mentions').value;

        if (!teamName || !content) {
            setMessage('create-announcement-message', 'Please select a team and enter content', true);
            return;
        }

        setMessage('create-announcement-message', 'Creating announcement...');
        const success = await createAnnouncement(teamName, content, mentions);

        if (success) {
            setMessage('create-announcement-message', 'Announcement created successfully!');
            document.getElementById('announcement-content').value = '';
            document.getElementById('announcement-mentions').value = '';
        } else {
            setMessage('create-announcement-message', 'Failed to create announcement', true);
        }
    });

    // Load announcements
    document.getElementById('load-announcements-btn').addEventListener('click', async () => {
        const teamName = document.getElementById('view-announcements-team-select').value;

        if (!teamName) {
            alert('Please select a team');
            return;
        }

        await displayAnnouncements(teamName);
    });

    // Admin: Set daily announcement
    document.getElementById('set-daily-announcement-btn').addEventListener('click', async () => {
        const content = document.getElementById('daily-announcement-input').value;

        if (!content) {
            setMessage('set-daily-announcement-message', 'Please enter an announcement', true);
            return;
        }

        setMessage('set-daily-announcement-message', 'Setting announcement...');
        const success = await setDailyAnnouncement(content);

        if (success) {
            setMessage('set-daily-announcement-message', 'Daily announcement set successfully!');
            document.getElementById('daily-announcement-input').value = '';
            document.getElementById('daily-announcement-content').textContent = content;
        } else {
            setMessage('set-daily-announcement-message', 'Failed to set daily announcement', true);
        }
    });

    // Admin: Update user permission
    document.getElementById('update-permission-btn').addEventListener('click', async () => {
        const username = document.getElementById('permission-username').value;
        const level = document.getElementById('permission-level').value;

        if (!username) {
            setMessage('update-permission-message', 'Please enter a username', true);
            return;
        }

        setMessage('update-permission-message', 'Updating permission...');
        const success = await updateUserPermission(username, level);

        if (success) {
            setMessage('update-permission-message', 'Permission updated successfully!');
            document.getElementById('permission-username').value = '';
        } else {
            setMessage('update-permission-message', 'Failed to update permission', true);
        }
    });

    // Admin: Upload schedule
    document.getElementById('upload-schedule-btn').addEventListener('click', async () => {
        const fileInput = document.getElementById('schedule-file');

        if (!fileInput.files || fileInput.files.length === 0) {
            setMessage('upload-schedule-message', 'Please select a file', true);
            return;
        }

        setMessage('upload-schedule-message', 'Uploading schedule...');
        const success = await uploadSchedule(fileInput.files[0]);

        if (success) {
            setMessage('upload-schedule-message', 'Schedule uploaded successfully!');
            fileInput.value = '';
        } else {
            setMessage('upload-schedule-message', 'Failed to upload schedule', true);
        }
    });

    // Initialize the app
    initApp();
});