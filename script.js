const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const profileDiv = document.getElementById("profile");
const reposDiv = document.getElementById("repos");
const themeToggle = document.getElementById("themeToggle");
const searchHistoryDiv = document.getElementById("searchHistory");

let searchHistory = JSON.parse(localStorage.getItem("githubSearchHistory")) || [];

// Theme toggle
const currentTheme = localStorage.getItem("theme") || "dark";
if (currentTheme === "light") {
    document.body.classList.add("light");
}

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light");
    const theme = document.body.classList.contains("light") ? "light" : "dark";
    localStorage.setItem("theme", theme);
});

// Event listeners
searchBtn.addEventListener("click", getProfile);
searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") getProfile();
});

// Display search history on load
displaySearchHistory();

async function getProfile() {
    const username = searchInput.value.trim();
    
    if (!username) {
        showError("Please enter a username");
        return;
    }

    profileDiv.innerHTML = '<div class="loading">Loading profile...</div>';
    reposDiv.innerHTML = "";

    try {
        const response = await fetch(`https://api.github.com/users/${username}`);
        
        if (response.status === 404) {
            throw new Error("User not found");
        }
        
        if (response.status === 403) {
            throw new Error("API rate limit exceeded. Please try again later.");
        }
        
        if (!response.ok) {
            throw new Error("Failed to fetch user data");
        }

        const data = await response.json();
        displayProfile(data);
        await getRepos(username);
        
        // Add to search history
        addToHistory(username, data.avatar_url);

    } catch (error) {
        showError(error.message);
    }
}

function displayProfile(data) {
    const joinDate = new Date(data.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    profileDiv.innerHTML = `
        <div class="profile-card">
            <img src="${data.avatar_url}" alt="${data.login}" class="avatar">
            <div class="profile-info">
                <h2>${data.name || data.login}</h2>
                <p class="username">@${data.login}</p>
                <p class="bio">${data.bio || "No bio available"}</p>
                
                <div class="stats">
                    <div class="stat">
                        <span class="stat-value">${data.public_repos}</span>
                        <span class="stat-label">Repositories</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value">${data.followers}</span>
                        <span class="stat-label">Followers</span>
                    </div>
                    <div class="stat">
                        <span class="stat-value">${data.following}</span>
                        <span class="stat-label">Following</span>
                    </div>
                </div>
                
                <div class="details">
                    ${data.company ? `<p>🏢 ${data.company}</p>` : ''}
                    ${data.location ? `<p>📍 ${data.location}</p>` : ''}
                    ${data.blog ? `<p>🔗 <a href="${data.blog.startsWith('http') ? data.blog : 'https://' + data.blog}" target="_blank">${data.blog}</a></p>` : ''}
                    ${data.twitter_username ? `<p>🐦 <a href="https://twitter.com/${data.twitter_username}" target="_blank">@${data.twitter_username}</a></p>` : ''}
                    <p>📅 Joined ${joinDate}</p>
                </div>
                
                <a href="${data.html_url}" target="_blank" class="profile-link">View GitHub Profile</a>
            </div>
        </div>
    `;
}

async function getRepos(username) {
    reposDiv.innerHTML = '<div class="loading">Loading repositories...</div>';

    try {
        const response = await fetch(
            `https://api.github.com/users/${username}/repos?sort=updated&per_page=10`
        );

        if (!response.ok) {
            throw new Error("Failed to fetch repositories");
        }

        const repos = await response.json();

        if (repos.length === 0) {
            reposDiv.innerHTML = '<p class="no-repos">No public repositories found</p>';
            return;
        }

        reposDiv.innerHTML = '<h3>Latest Repositories</h3><div class="repos-grid"></div>';
        const reposGrid = reposDiv.querySelector('.repos-grid');

        repos.slice(0, 10).forEach(repo => {
            const repoCard = document.createElement('div');
            repoCard.className = 'repo';
            repoCard.innerHTML = `
                <h4>${repo.name}</h4>
                <p class="repo-desc">${repo.description || "No description available"}</p>
                <div class="repo-stats">
                    ${repo.language ? `<span class="language">${repo.language}</span>` : ''}
                    <span>⭐ ${repo.stargazers_count}</span>
                    <span>🍴 ${repo.forks_count}</span>
                </div>
                <a href="${repo.html_url}" target="_blank" class="repo-link">View Repository</a>
            `;
            reposGrid.appendChild(repoCard);
        });

    } catch (error) {
        reposDiv.innerHTML = `<p class="error">Failed to load repositories</p>`;
    }
}

function showError(message) {
    profileDiv.innerHTML = `<div class="error">❌ ${message}</div>`;
    reposDiv.innerHTML = "";
}

function addToHistory(username, avatar) {
    // Remove if already exists
    searchHistory = searchHistory.filter(item => item.username !== username);
    
    // Add to beginning
    searchHistory.unshift({ username, avatar });
    
    // Keep only last 5
    searchHistory = searchHistory.slice(0, 5);
    
    localStorage.setItem("githubSearchHistory", JSON.stringify(searchHistory));
    displaySearchHistory();
}

function displaySearchHistory() {
    if (searchHistory.length === 0) {
        searchHistoryDiv.innerHTML = "";
        return;
    }

    searchHistoryDiv.innerHTML = `
        <div class="history">
            <p class="history-title">Recent Searches:</p>
            <div class="history-items">
                ${searchHistory.map(item => `
                    <div class="history-item" onclick="searchFromHistory('${item.username}')">
                        <img src="${item.avatar}" alt="${item.username}">
                        <span>${item.username}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function searchFromHistory(username) {
    searchInput.value = username;
    getProfile();
}
