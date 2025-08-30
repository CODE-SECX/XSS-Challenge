// Global state
let currentLevel = 'intro';

// DOM elements
const navButtons = document.querySelectorAll('.nav-btn');
const challengeSections = document.querySelectorAll('.challenge-section');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeEasyChallenge();
    initializeMediumChallenge();
    loadMediumComments();
});

// Navigation functionality
function initializeNavigation() {
    navButtons.forEach(button => {
        button.addEventListener('click', function() {
            const level = this.getAttribute('data-level');
            switchToLevel(level);
        });
    });
}

function switchToLevel(level) {
    // Update navigation
    navButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-level="${level}"]`).classList.add('active');
    
    // Update sections
    challengeSections.forEach(section => section.classList.remove('active'));
    document.getElementById(level).classList.add('active');
    
    currentLevel = level;
    
    // Load comments when switching to medium challenge
    if (level === 'medium') {
        loadMediumComments();
    }
}

// Easy Challenge functionality
function initializeEasyChallenge() {
    const input = document.getElementById('easy-input');
    const submitBtn = document.getElementById('easy-submit');
    const output = document.getElementById('easy-output');
    const feedback = document.getElementById('easy-feedback');

    
    submitBtn.addEventListener('click', function() {
        const userInput = input.value;
        submitEasyChallenge(userInput);
    });
    
    input.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const userInput = input.value;
            submitEasyChallenge(userInput);
        }
    });
}

async function submitEasyChallenge(userInput) {
    const output = document.getElementById('easy-output');
    const feedback = document.getElementById('easy-feedback');
    
    try {
        const response = await fetch('/api/xss/easy', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ input: userInput })
        });
        
        const data = await response.json();
        
        // Display the rendered content (this is where XSS happens)
        output.innerHTML = data.rendered_content;
        
        // Display feedback
        displayFeedback('easy', data.feedback);
        
    } catch (error) {
        console.error('Error:', error);
        feedback.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
    }
}

// Medium Challenge functionality
function initializeMediumChallenge() {
    const input = document.getElementById('medium-input');
    const submitBtn = document.getElementById('medium-submit');
    const clearBtn = document.getElementById('clear-comments');
    const feedback = document.getElementById('medium-feedback');
    
    submitBtn.addEventListener('click', function() {
        const userInput = input.value;
        submitMediumChallenge(userInput);
    });
    
    clearBtn.addEventListener('click', function() {
        clearMediumComments();
    });
}

async function submitMediumChallenge(userInput) {
    const input = document.getElementById('medium-input');
    const feedback = document.getElementById('medium-feedback');
    
    try {
        const response = await fetch('/api/xss/medium', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ input: userInput })
        });
        
        const data = await response.json();
        
        // Display feedback
        displayFeedback('medium', data.feedback);
        
        // Clear input and reload comments
        input.value = '';
        loadMediumComments();
        
    } catch (error) {
        console.error('Error:', error);
        feedback.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
    }
}

async function loadMediumComments() {
    const commentsContainer = document.getElementById('medium-comments');
    
    try {
        const response = await fetch('/api/xss/medium/comments');
        const data = await response.json();
        
        if (data.comments.length === 0) {
            commentsContainer.innerHTML = '<p style="color: #666; font-style: italic;">No comments yet. Be the first to leave a comment!</p>';
        } else {
            commentsContainer.innerHTML = '';
            data.comments.forEach(comment => {
                const commentDiv = document.createElement('div');
                commentDiv.className = 'comment';
                commentDiv.innerHTML = `
                    <div class="comment-id">Comment #${comment.id}</div>
                    <div class="comment-content">${comment.content}</div>
                `;
                commentsContainer.appendChild(commentDiv);
            });
        }
        
    } catch (error) {
        console.error('Error loading comments:', error);
        commentsContainer.innerHTML = '<p style="color: red;">Error loading comments</p>';
    }
}

async function clearMediumComments() {
    try {
        const response = await fetch('/api/xss/medium/comments/clear', {
            method: 'POST'
        });
        
        if (response.ok) {
            loadMediumComments();
            const feedback = document.getElementById('medium-feedback');
            feedback.innerHTML = '<p style="color: green;">All comments cleared successfully!</p>';
            feedback.className = 'feedback-box success';
        }
        
    } catch (error) {
        console.error('Error clearing comments:', error);
    }
}

// Feedback display functionality
function displayFeedback(level, feedbackData) {
    const feedbackElement = document.getElementById(`${level}-feedback`);
    
    let feedbackClass = 'feedback-box';
    if (feedbackData.success) {
        feedbackClass += ' success';
    } else if (feedbackData.message.includes('Error')) {
        feedbackClass += ' error';
    } else {
        feedbackClass += ' warning';
    }
    
    feedbackElement.className = feedbackClass;
    
    let feedbackHTML = `<p><strong>${feedbackData.success ? '✅ Success!' : '⚠️ Try Again'}</strong></p>`;
    feedbackHTML += `<p>${feedbackData.message}</p>`;
    
    if (feedbackData.success && feedbackData.flag) {
        feedbackHTML += `<p><strong>🏁 Flag:</strong> <code style="background: #ffeb3b; padding: 5px; border-radius: 3px; font-weight: bold;">${feedbackData.flag}</code></p>`;
    }
    
    if (feedbackData.payload_analysis) {
        feedbackHTML += `
            <div style="margin-top: 15px; padding: 10px; background: rgba(255,255,255,0.5); border-radius: 5px;">
                <p><strong>📊 Payload Analysis:</strong></p>
                <p><strong>Type:</strong> ${feedbackData.payload_analysis.type}</p>
                <p><strong>Technique:</strong> ${feedbackData.payload_analysis.technique}</p>
                <p><strong>Explanation:</strong> ${feedbackData.payload_analysis.explanation}</p>
            </div>
        `;
    }
    
    feedbackElement.innerHTML = feedbackHTML;
}



// Utility functions
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// Add some educational alerts for successful XSS
window.originalAlert = window.alert;
window.alert = function(message) {
    // Check if this is likely an XSS payload
    if (typeof message === 'string' && (message.toLowerCase().includes('xss') || message === 'XSS')) {
        // Show a custom success message
        showXSSSuccessModal(message);
    } else {
        // Show normal alert
        window.originalAlert(message);
    }
};

function showXSSSuccessModal(message) {
    // Create a custom modal for XSS success
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
    `;
    
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 15px;
        text-align: center;
        max-width: 500px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    `;
    
    // Determine which flag to show based on current level
    let flag = '';
    if (currentLevel === 'easy') {
        flag = 'FLAG{reflected_xss_easy_2024}';
    } else if (currentLevel === 'medium') {
        flag = 'FLAG{stored_xss_medium_2024}';
    }
    
    modalContent.innerHTML = `
        <h2 style="color: #28a745; margin-bottom: 20px;">🎉 XSS Attack Successful!</h2>
        <p style="margin-bottom: 15px;">You successfully executed: <code style="background: #f8f9fa; padding: 5px; border-radius: 3px;">${escapeHtml(message)}</code></p>
        ${flag ? `<p style="margin-bottom: 15px;"><strong>🏁 Flag:</strong> <code style="background: #ffeb3b; padding: 5px; border-radius: 3px; font-weight: bold;">${flag}</code></p>` : ''}
        <p style="margin-bottom: 20px; color: #666;">In a real application, this could be used to steal cookies, redirect users, or perform actions on their behalf.</p>
        <button onclick="this.parentElement.parentElement.remove()" style="background: #667eea; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">Close</button>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // Auto-close after 10 seconds
    setTimeout(() => {
        if (modal.parentElement) {
            modal.remove();
        }
    }, 10000);
}

