document.addEventListener('DOMContentLoaded', function() {
    const summarizeBtn = document.getElementById('summarizeBtn');
    const retryBtn = document.getElementById('retryBtn');
    const optionsBtn = document.getElementById('optionsBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const historyBtn = document.getElementById('historyBtn');
    const popoutBtn = document.getElementById('popoutBtn');
    const saveToHistoryBtn = document.getElementById('saveToHistoryBtn');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const backFromHistoryBtn = document.getElementById('backFromHistoryBtn');
    
    const initialDiv = document.getElementById('initial');
    const loadingDiv = document.getElementById('loading');
    const errorDiv = document.getElementById('error');
    const summaryDiv = document.getElementById('summary');
    const historyDiv = document.getElementById('history');
    const errorMessage = document.getElementById('errorMessage');
    const summaryContent = document.getElementById('summaryContent');
    const historyList = document.getElementById('historyList');

    let currentSummary = null;
    let currentUrl = '';
    let currentTitle = '';

    summarizeBtn.addEventListener('click', summarizeCurrentPage);
    retryBtn.addEventListener('click', summarizeCurrentPage);
    optionsBtn.addEventListener('click', openOptions);
    settingsBtn.addEventListener('click', openOptions);
    historyBtn.addEventListener('click', showHistory);
    popoutBtn.addEventListener('click', openPopoutWindow);
    saveToHistoryBtn.addEventListener('click', saveCurrentSummary);
    clearHistoryBtn.addEventListener('click', clearAllHistory);
    backFromHistoryBtn.addEventListener('click', () => showSection('initial'));

    async function summarizeCurrentPage() {
        try {
            // Show loading state
            showSection('loading');
            
            // Check if we're in a standalone window by trying to get current window tabs
            let activeTabData;
            try {
                const tabs = await browser.tabs.query({ active: true, currentWindow: true });
                if (tabs.length > 0) {
                    // We're in the main browser window
                    const activeTab = tabs[0];
                    const response = await browser.tabs.sendMessage(activeTab.id, { 
                        action: 'extractContent' 
                    });
                    
                    activeTabData = {
                        success: true,
                        tab: {
                            url: activeTab.url,
                            title: activeTab.title
                        },
                        content: response?.content
                    };
                } else {
                    throw new Error('No tabs in current window');
                }
            } catch (tabError) {
                // We're likely in a standalone window, use background script to get active tab
                activeTabData = await browser.runtime.sendMessage({
                    action: 'getActiveTab'
                });
            }
            
            if (!activeTabData.success) {
                throw new Error(activeTabData.error || 'Could not access active tab');
            }
            
            if (!activeTabData.content) {
                throw new Error('Could not extract content from the page');
            }
            
            currentUrl = activeTabData.tab.url;
            currentTitle = activeTabData.tab.title;
            
            // Send content to background script for summarization
            const summaryResponse = await browser.runtime.sendMessage({
                action: 'summarizeContent',
                content: activeTabData.content
            });
            
            if (summaryResponse.error) {
                throw new Error(summaryResponse.error);
            }
            
            currentSummary = summaryResponse.summary;
            
            // Render markdown and display the summary
            summaryContent.innerHTML = renderMarkdown(currentSummary);
            
            // Auto-save to history by default
            await autoSaveToHistory();
            
            showSection('summary');
            
        } catch (error) {
            console.error('Error summarizing content:', error);
            errorMessage.textContent = error.message;
            showSection('error');
        }
    }

    // Safe markdown renderer that prevents XSS
    function renderMarkdown(text) {
        // First escape HTML characters to prevent XSS
        const escapeHtml = (str) => {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        };
        
        // Escape the entire text first
        let html = escapeHtml(text);
        
        // Then apply markdown formatting to the escaped text
        html = html
            // Headers
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            // Bold
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/__(.*?)__/g, '<strong>$1</strong>')
            // Italic
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/_(.*?)_/g, '<em>$1</em>')
            // Code blocks - keep these simple and safe
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            // Inline code
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            // Lists
            .replace(/^\* (.*)$/gim, '<li>$1</li>')
            .replace(/^\- (.*)$/gim, '<li>$1</li>')
            .replace(/^(\d+)\. (.*)$/gim, '<li>$2</li>')
            // Blockquotes
            .replace(/^&gt; (.*)$/gim, '<blockquote>$1</blockquote>')
            // Line breaks
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');
        
        // Wrap in paragraph tags and handle lists
        html = '<p>' + html + '</p>';
        
        // Fix list handling
        html = html.replace(/(<li>.*?<\/li>)/g, (match) => {
            return '<ul>' + match + '</ul>';
        });
        
        // Clean up empty paragraphs
        html = html.replace(/<p><\/p>/g, '');
        html = html.replace(/<p>\s*<\/p>/g, '');
        
        return html;
    }

    async function autoSaveToHistory() {
        if (!currentSummary) return;
        
        try {
            // Get max history items setting
            const settings = await browser.storage.sync.get(['maxHistoryItems']);
            const maxItems = settings.maxHistoryItems || 20;
            
            const result = await browser.storage.local.get(['summaryHistory']);
            let history = result.summaryHistory || [];
            
            const summaryItem = {
                id: Date.now(),
                url: currentUrl,
                title: currentTitle,
                summary: currentSummary,
                date: new Date().toISOString()
            };
            
            // Check if this URL already exists in history (to avoid duplicates)
            history = history.filter(item => item.url !== currentUrl);
            
            // Add to beginning of array
            history.unshift(summaryItem);
            
            // Limit to configured max items
            if (history.length > maxItems) {
                history = history.slice(0, maxItems);
            }
            
            await browser.storage.local.set({ summaryHistory: history });
            
        } catch (error) {
            console.error('Error auto-saving to history:', error);
        }
    }

    async function saveCurrentSummary() {
        if (!currentSummary) return;
        
        try {
            // Get max history items setting
            const settings = await browser.storage.sync.get(['maxHistoryItems']);
            const maxItems = settings.maxHistoryItems || 20;
            
            const result = await browser.storage.local.get(['summaryHistory']);
            let history = result.summaryHistory || [];
            
            const summaryItem = {
                id: Date.now(),
                url: currentUrl,
                title: currentTitle,
                summary: currentSummary,
                date: new Date().toISOString()
            };
            
            // Add to beginning of array
            history.unshift(summaryItem);
            
            // Limit to configured max items
            if (history.length > maxItems) {
                history = history.slice(0, maxItems);
            }
            
            await browser.storage.local.set({ summaryHistory: history });
            
            // Update button text temporarily
            const originalText = saveToHistoryBtn.textContent;
            saveToHistoryBtn.textContent = 'Saved!';
            saveToHistoryBtn.disabled = true;
            
            setTimeout(() => {
                saveToHistoryBtn.textContent = originalText;
                saveToHistoryBtn.disabled = false;
            }, 2000);
            
        } catch (error) {
            console.error('Error saving to history:', error);
        }
    }

    async function showHistory() {
        try {
            const result = await browser.storage.local.get(['summaryHistory']);
            const history = result.summaryHistory || [];
            
            if (history.length === 0) {
                historyList.innerHTML = '<div class="history-empty">No summaries saved yet</div>';
            } else {
                historyList.innerHTML = history.map(item => `
                    <div class="history-item" data-id="${item.id}">
                        <div class="history-item-title">${escapeHtml(item.title || 'Untitled')}</div>
                        <div class="history-item-url">${escapeHtml(item.url || '')}</div>
                        <div class="history-item-summary">${escapeHtml(item.summary.substring(0, 200))}${item.summary.length > 200 ? '...' : ''}</div>
                        <div class="history-item-date">${formatDate(item.date)}</div>
                    </div>
                `).join('');
                
                // Add click handlers for history items
                historyList.querySelectorAll('.history-item').forEach(item => {
                    item.addEventListener('click', () => {
                        const id = parseInt(item.dataset.id);
                        const historyItem = history.find(h => h.id === id);
                        if (historyItem) {
                            currentSummary = historyItem.summary;
                            currentUrl = historyItem.url;
                            currentTitle = historyItem.title;
                            summaryContent.innerHTML = renderMarkdown(historyItem.summary);
                            showSection('summary');
                        }
                    });
                });
            }
            
            showSection('history');
            
        } catch (error) {
            console.error('Error loading history:', error);
        }
    }

    async function clearAllHistory() {
        if (confirm('Are you sure you want to clear all saved summaries?')) {
            try {
                await browser.storage.local.set({ summaryHistory: [] });
                await showHistory(); // Refresh the history view
            } catch (error) {
                console.error('Error clearing history:', error);
            }
        }
    }

    async function openPopoutWindow() {
        try {
            const currentWindow = await browser.windows.getCurrent();
            await browser.windows.create({
                url: browser.runtime.getURL('html/standalone.html'),
                type: 'popup',
                width: 500,
                height: 600,
                left: currentWindow.left + currentWindow.width,
                top: currentWindow.top
            });
            
            // Close the current popup
            window.close();
            
        } catch (error) {
            console.error('Error opening popup window:', error);
        }
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function formatDate(isoString) {
        const date = new Date(isoString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    function showSection(section) {
        // Hide all sections
        initialDiv.classList.add('hidden');
        loadingDiv.classList.add('hidden');
        errorDiv.classList.add('hidden');
        summaryDiv.classList.add('hidden');
        historyDiv.classList.add('hidden');
        
        // Show the requested section
        document.getElementById(section).classList.remove('hidden');
    }
    
    function openOptions() {
        browser.runtime.openOptionsPage();
    }
    
    // Check if API key is configured on popup open
    browser.storage.sync.get(['apiKey']).then(result => {
        if (!result.apiKey) {
            errorMessage.textContent = 'Please configure your Open Router API key in the extension settings.';
            showSection('error');
        }
    });
});
